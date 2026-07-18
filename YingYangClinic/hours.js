// Single source of truth for appointment slots.
// Clinic is open 9:00-21:00; each slot is a 1-hour consultation,
// so the last bookable start time is 20:00.
// Edit this list (add/remove times) and both the booking page and
// the admin dashboard will stay in sync automatically.
export const standardHours = [
  "09:00", "10:00", "11:00", "12:00", "13:00", "14:00",
  "15:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00"
];