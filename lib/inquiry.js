// Checks an inquiry. Used by the form in the browser and by the tests.
export function checkInquiry({ type, name, contact, date, guests }, today = new Date().toISOString().slice(0, 10)) {
  const errors = [];
  if (!["hall", "weddings"].includes(type)) errors.push("type");
  if (!name?.trim() || name.length > 80) errors.push("name");
  if (!/^\S+@\S+\.\S+$|^[\d ()+.-]{7,20}$/.test(contact?.trim() ?? "")) errors.push("contact");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? "") || date <= today) errors.push("date");
  const n = Number(guests);
  if (!Number.isInteger(n) || n < 1 || n > 1000) errors.push("guests");
  return errors;
}
// An inquiry always starts as "waiting". No code path can mark one as booked.
export const newInquiry = (data) => ({ type: data.type, name: data.name.trim(), contact: data.contact.trim(), date: data.date, guests: Number(data.guests), note: (data.note ?? "").slice(0, 500), status: "waiting" });
