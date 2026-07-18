import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { collection, getDocs, doc, setDoc, getDoc, deleteDoc, updateDoc, arrayRemove, orderBy, query } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { auth, db } from './firebaseConfig.js';
import { standardHours } from './hours.js';

// Populate the "close entire day / specific hour" dropdown with the
// full hour list instead of a hardcoded couple of times.
function populateBlockTimeOptions() {
  const select = document.getElementById('block-time');
  standardHours.forEach(hour => {
    const option = document.createElement('option');
    option.value = hour;
    option.text = hour;
    select.appendChild(option);
  });
}
populateBlockTimeOptions();

window.login = async function() {
  const e = document.getElementById('email').value;
  const p = document.getElementById('password').value;
  try {
    await signInWithEmailAndPassword(auth, e, p);
    document.getElementById('loginSection').style.display = 'none';
    document.getElementById('dashboardSection').style.display = 'block';
    document.getElementById('logout-btn').style.display = 'inline-block';
    loadBookings();
  } catch (err) {
    alert("Login failed: " + err.message);
  }
};
window.loadRestrictionsForDate = async function(date) {
  const container = document.getElementById('restrictions-list');
  if (!date) { container.innerHTML = ''; return; }
  container.innerHTML = '<span style="color:var(--text-muted); font-size:0.8rem;">Loading...</span>';

  const daySnap = await getDoc(doc(db, "availability", date));
  if (!daySnap.exists()) {
    container.innerHTML = '<span style="color:var(--text-muted); font-size:0.8rem;">No restrictions on this date.</span>';
    return;
  }

  const data = daySnap.data();
  const chips = [];

  if (data.isClosed) {
    chips.push(`<span class="restriction-chip">Entire day closed <button onclick="removeFullDayClose('${date}')">✕</button></span>`);
  }
  (data.blockedHours || []).forEach(hour => {
    chips.push(`<span class="restriction-chip">${hour} blocked <button onclick="removeBlockedHour('${date}','${hour}')">✕</button></span>`);
  });

  container.innerHTML = chips.length
    ? chips.join('')
    : '<span style="color:var(--text-muted); font-size:0.8rem;">No restrictions on this date.</span>';
};

window.removeFullDayClose = async function(date) {
  await updateDoc(doc(db, "availability", date), { isClosed: false });
  loadRestrictionsForDate(date);
};

window.removeBlockedHour = async function(date, hour) {
  await updateDoc(doc(db, "availability", date), { blockedHours: arrayRemove(hour) });
  loadRestrictionsForDate(date);
};

window.loadBookings = async function() {
  const tbody = document.getElementById('bookingsTableBody');
  tbody.innerHTML = '<tr><td colspan="5" class="empty-state">Loading...</td></tr>';

  const q = query(collection(db, "bookings"), orderBy("date", "desc"));
  const querySnapshot = await getDocs(q);

  if (querySnapshot.empty) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No bookings yet.</td></tr>';
    return;
  }

  tbody.innerHTML = '';
  querySnapshot.forEach((docSnap) => {
    const data = docSnap.data();
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${data.date}<br><strong>${data.time}</strong></td>
      <td>${data.name} ${data.surname || ''}${data.fatherName ? ' (' + data.fatherName + ')' : ''}</td>
      <td>${data.phone}</td>
      <td>${data.complaints || '—'}</td>
      <td><button class="cancel-btn" data-id="${docSnap.id}" data-date="${data.date}" data-time="${data.time}">Cancel</button></td>
    `;
    tbody.appendChild(tr);
  });

  // Wire up cancel buttons
  tbody.querySelectorAll('.cancel-btn').forEach(btn => {
    btn.addEventListener('click', () => cancelBooking(btn.dataset.id, btn.dataset.date, btn.dataset.time));
  });
};

async function cancelBooking(bookingId, date, time) {
  if (!confirm(`Cancel the ${time} appointment on ${date}?`)) return;
  try {
    // Remove the booking record itself
    await deleteDoc(doc(db, "bookings", bookingId));
    // Free up the slot again on the public availability doc
    await updateDoc(doc(db, "availability", date), {
      bookedHours: arrayRemove(time)
    }).catch(() => { /* availability doc may not have this field yet, safe to ignore */ });

    loadBookings();
  } catch (err) {
    console.error(err);
    alert("Failed to cancel: " + err.message);
  }
}
window.togglePasswordVisibility = function() {
  const pwd = document.getElementById('password');
  const eye = document.getElementById('eye-icon');
  if (pwd.type === 'password') {
    pwd.type = 'text';
    eye.innerHTML = '<path d="M17.94 17.94A10.94 10.94 0 0112 19c-7 0-11-7-11-7a21.8 21.8 0 015.06-6.06M9.9 4.24A10.94 10.94 0 0112 4c7 0 11 7 11 7a21.8 21.8 0 01-2.16 3.19M14.12 14.12a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>';
  } else {
    pwd.type = 'password';
    eye.innerHTML = '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/>';
  }
};

window.blockSchedule = async function() {
  const date = document.getElementById('block-date').value;
  const time = document.getElementById('block-time').value;
  if (!date) return alert("Select a date");

  const dayRef = doc(db, "availability", date);
  const docSnap = await getDoc(dayRef);
  let data = docSnap.exists() ? docSnap.data() : { isClosed: false, blockedHours: [] };
  if (!data.blockedHours) data.blockedHours = [];

  if (time === "ALL") {
    data.isClosed = true;
  } else {
    if (!data.blockedHours.includes(time)) {
      data.blockedHours.push(time);
    }
  }

await setDoc(dayRef, data);
  alert("Schedule updated!");
  loadRestrictionsForDate(date);   // ← add this line
};

