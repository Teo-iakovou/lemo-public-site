// Hands the just-booked details to /success without putting name/phone in the URL.
// Kept in sessionStorage (this tab only) and ignored after 30 minutes.
const KEY = "lemo:lastBooking";
const MAX_AGE_MS = 30 * 60 * 1000;

export function saveLastBooking(booking) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...booking, savedAt: Date.now() }));
  } catch {}
}

export function readLastBooking() {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data?.savedAt || Date.now() - data.savedAt > MAX_AGE_MS) return null;
    if (!Array.isArray(data.slots) || !data.slots.length) return null;
    return data;
  } catch {
    return null;
  }
}

// "YYYY-MM-DD" + "HH:MM" + minutes -> calendar file (.ics) text, in shop-local time.
export function buildIcs({ slots, title, location, description }) {
  const pad = (n) => String(n).padStart(2, "0");
  const stamp = (d) =>
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00`;
  const local = (date, time, addMin = 0) => {
    const [y, m, d] = date.split("-").map(Number);
    const [hh, mm] = time.split(":").map(Number);
    return stamp(new Date(Date.UTC(y, m - 1, d, hh, mm + addMin)));
  };
  const esc = (s = "") => String(s).replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
  const now = new Date();
  const events = slots.map((s, i) =>
    [
      "BEGIN:VEVENT",
      `UID:lemo-${s.date}-${s.time.replace(":", "")}-${i}-${now.getTime()}@lemobarbershop.com`,
      `DTSTAMP:${stamp(now)}Z`,
      `DTSTART;TZID=Asia/Nicosia:${local(s.date, s.time)}`,
      `DTEND;TZID=Asia/Nicosia:${local(s.date, s.time, s.duration || 40)}`,
      `SUMMARY:${esc(s.title || title)}`,
      `LOCATION:${esc(location)}`,
      `DESCRIPTION:${esc(description)}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT1H",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(s.title || title)}`,
      "END:VALARM",
      "END:VEVENT",
    ].join("\r\n")
  );
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Lemo Barbershop//Booking//EL",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...events,
    "END:VCALENDAR",
  ].join("\r\n");
}
