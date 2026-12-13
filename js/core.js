const dayMs = 86_400_000;
const dayFormat = new Intl.DateTimeFormat('ru', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});
export const monthFormat = new Intl.DateTimeFormat('ru', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
export const iso = (date) => date.toISOString().slice(0, 10);
export const addDays = (date, days) => iso(new Date(Date.parse(date) + days * dayMs));
export const nightCount = (from, to) => (Date.parse(to) - Date.parse(from)) / dayMs;
export const dateText = (value) =>
  value ? dayFormat.format(new Date(value + 'T00:00:00Z')) : 'Выберите дату';
export const money = (value) => new Intl.NumberFormat('ru').format(value) + ' ₽';

export function todayISO(now = new Date()) {
  const localDay = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  return iso(localDay);
}
export function validDate(value) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    iso(new Date(value)) === value
  );
}
export function validStay({ from, to, guests }, start = todayISO()) {
  return (
    validDate(from) &&
    validDate(to) &&
    from >= start &&
    to > from &&
    to <= addDays(start, 366) &&
    Number.isInteger(+guests) &&
    guests >= 1 &&
    guests <= 4
  );
}
export function fallbackStay(start = todayISO()) {
  return { from: addDays(start, 1), to: addDays(start, 3), guests: 2 };
}
export function paramsStay(params = new URLSearchParams(location.search)) {
  return {
    from: params.get('from') || '',
    to: params.get('to') || '',
    guests: Number(params.get('guests') || 2),
  };
}
export function urlFor(page, options = {}) {
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(options)) if (v !== '' && v != null) query.set(k, v);
  return query.size ? page + '?' + query : page;
}
export function word(n, one, few, many) {
  const last = n % 10,
    tail = n % 100;
  const form =
    tail >= 11 && tail <= 14
      ? many
      : last === 1
        ? one
        : last >= 2 && last <= 4
          ? few
          : many;
  return n + ' ' + form;
}
export const guestsText = (n) => word(n, 'гость', 'гостя', 'гостей');
export const nightsText = (n) => word(n, 'ночь', 'ночи', 'ночей');
export const roomsText = (n) => word(n, 'номер', 'номера', 'номеров');

// Выезд освобождает номер в тот же день: соприкасающиеся интервалы не пересекаются.
export function overlaps(from, to, busyFrom, busyTo) {
  return from < busyTo && to > busyFrom;
}
export function checkAvailability(room, stay, start = todayISO(), confirmed = []) {
  return (
    stay.guests <= room.capacity &&
    !room.busy.some(([a, b]) =>
      overlaps(stay.from, stay.to, addDays(start, a), addDays(start, b)),
    ) &&
    !confirmed.some(
      (item) => item.roomId === room.id && overlaps(stay.from, stay.to, item.from, item.to),
    )
  );
}
export function matches(room, stay, filters, start = todayISO(), confirmed = []) {
  return (
    checkAvailability(room, stay, start, confirmed) &&
    (filters.max === '' || room.price <= Number(filters.max)) &&
    (!filters.category || room.id === filters.category) &&
    filters.features.every((feature) => room.features.includes(feature))
  );
}
export function sortRooms(rooms, mode) {
  const compare =
    mode === 'high'
      ? (a, b) => b.price - a.price
      : mode === 'area'
        ? (a, b) => b.area - a.area
        : (a, b) => a.price - b.price;
  return [...rooms].sort(compare);
}
export function invalidContact({ name = '', phone = '', email = '', comment = '' }) {
  const errors = [];
  if (name.length < 2 || name.length > 80) errors.push('name');
  const digits = phone.replace(/\D/g, '').length;
  if (!/^\+?[\d\s().-]+$/.test(phone) || digits < 10 || digits > 15 || phone.length > 32)
    errors.push('phone');
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('email');
  if (comment.length > 400) errors.push('comment');
  return errors;
}
