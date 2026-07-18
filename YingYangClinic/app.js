import { collection, addDoc, doc, getDoc, setDoc, arrayUnion } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { db } from './firebaseConfig.js';
import { standardHours } from './hours.js';

window.fetchAvailableHours = async function(selectedDate) {
  const timeSelect = document.getElementById('b-time');
  timeSelect.innerHTML = '<option value="">Loading...</option>';

  // Availability doc holds BOTH doctor-blocked hours and already-booked
  // hours (never patient info), so it's safe for anonymous visitors to read.
  const dayRef = doc(db, "availability", selectedDate);
  let daySnap;
  try {
    daySnap = await getDoc(dayRef);
  } catch (e) {
    console.error("Error fetching availability: ", e);
    timeSelect.innerHTML = '<option value="">Could not load hours, try again</option>';
    return;
  }

  let takenHours = [];
  if (daySnap.exists()) {
    const data = daySnap.data();
    if (data.isClosed) {
      timeSelect.innerHTML = '<option value="">Day is fully booked/closed</option>';
      return;
    }
    takenHours = [...(data.blockedHours || []), ...(data.bookedHours || [])];
  }

  // Populate dropdown with remaining hours
  timeSelect.innerHTML = '';
  const availableHours = standardHours.filter(h => !takenHours.includes(h));

  if (availableHours.length === 0) {
    timeSelect.innerHTML = '<option value="">No available hours</option>';
  } else {
    timeSelect.innerHTML = '<option value="">Select a time</option>';
    availableHours.forEach(hour => {
      const option = document.createElement('option');
      option.value = hour;
      option.text = hour;
      timeSelect.appendChild(option);
    });
  }
};

function pad(n) { return n.toString().padStart(2, '0'); }

// Builds a "Add to Google Calendar" link and a downloadable .ics file
// so patients can save their appointment without creating an account.
function buildCalendarLinks(date, time) {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const start = new Date(y, m - 1, d, hh, mm);
  const end = new Date(start.getTime() + 60 * 60 * 1000); // 1-hour appointment

  const fmt = (dt) => `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;

  const title = encodeURIComponent('Yin Yang Clinic Appointment');
  const details = encodeURIComponent('Consultation at Yin Yang Clinic, Davtashen, Yerevan.');
  const location = encodeURIComponent('Davtashen 2nd district, 1/8, Yerevan');

  const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${fmt(start)}/${fmt(end)}&details=${details}&location=${location}&ctz=Asia/Yerevan`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'BEGIN:VEVENT',
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    'SUMMARY:Yin Yang Clinic Appointment',
    'DESCRIPTION:Consultation at Yin Yang Clinic, Davtashen, Yerevan.',
    'LOCATION:Davtashen 2nd district, 1/8, Yerevan',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
  const icsUrl = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));

  return { gcalUrl, icsUrl };
}

window.submitBooking = async function() {
  const name = document.getElementById('b-name').value.trim();
  const surname = document.getElementById('b-surname').value.trim();
  const father = document.getElementById('b-father').value.trim();
  const phone = document.getElementById('b-phone').value.trim();
  const complaints = document.getElementById('b-complaints').value.trim();
  const date = document.getElementById('b-date').value;
  const time = document.getElementById('b-time').value;

  if (!name || !phone || !date || !time) {
    alert("Please fill all required fields.");
    return;
  }

  const submitBtn = document.getElementById('b-submit');
  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Booking...'; }

  try {
    await addDoc(collection(db, "bookings"), {
      name, surname, fatherName: father, phone, complaints, date, time,
      timestamp: new Date()
    });

    // Mark this slot as taken on the public availability doc (contains
    // no patient info, so it's fine for anyone to read/append to).
    const dayRef = doc(db, "availability", date);
    await setDoc(dayRef, { bookedHours: arrayUnion(time) }, { merge: true });

    // Show a calendar-add confirmation instead of a plain alert, so the
    // patient can save the appointment without needing an account.
    const { gcalUrl, icsUrl } = buildCalendarLinks(date, time);
    document.getElementById('booking-form-fields').style.display = 'none';
    const confirmDiv = document.getElementById('booking-confirmation');
    confirmDiv.style.display = 'block';
    document.getElementById('confirm-details').textContent = `${date} at ${time}`;
    const gcalLink = document.getElementById('gcal-link');
    const icsLink = document.getElementById('ics-link');
    gcalLink.href = gcalUrl;
    icsLink.href = icsUrl;
    icsLink.download = 'yin-yang-clinic-appointment.ics';
  } catch (e) {
    console.error("Error adding document: ", e);
    alert("Failed to book. Try again.");
  } finally {
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Send Request'; }
  }
};

// Resets the modal back to the booking form for the next use.
window.resetBookingModal = function() {
  document.getElementById('booking-form-fields').style.display = 'flex';
  document.getElementById('booking-confirmation').style.display = 'none';
  document.getElementById('b-name').value = '';
  document.getElementById('b-surname').value = '';
  document.getElementById('b-father').value = '';
  document.getElementById('b-phone').value = '';
  document.getElementById('b-complaints').value = '';
  document.getElementById('b-date').value = '';
  document.getElementById('b-time').innerHTML = '<option value="">Select a date first</option>';
};
