import {
  checkAvailability,
  invalidContact,
  nightCount,
  paramsStay,
  urlFor,
  validStay,
} from './core.js';
import { fetchRooms, fillSummary, pageError } from './catalog.js';
import { confirmedStays, createRequest, fetchRequestSeeds } from './storage.js';

const query = new URLSearchParams(location.search),
  id = query.get('room');
const stay = paramsStay(query),
  form = document.querySelector('#booking-form');
document.querySelector('#back-room').href = urlFor('room.html', { room: id, ...stay });
try {
  const [rooms, seeds] = await Promise.all([fetchRooms(), fetchRequestSeeds()]);
  const room = rooms.find((x) => x.id === id);
  const canBook = () =>
    room &&
    validStay(stay) &&
    checkAvailability(room, stay, undefined, confirmedStays(seeds));
  if (!canBook()) throw new Error('Проверьте даты и выберите свободный номер.');
  const total = nightCount(stay.from, stay.to) * room.price;
  fillSummary(document, room, stay, { total });
  document.querySelector('#booking-page').hidden = false;
  const submitError = document.querySelector('#booking-error');
  const controls = ['name', 'phone', 'email', 'comment'];
  const values = () =>
    Object.fromEntries(controls.map((key) => [key, form.elements[key].value.trim()]));
  function fieldState(key, bad) {
    const control = form.elements[key];
    control.classList.toggle('is-invalid', bad);
    control.setAttribute('aria-invalid', String(bad));
    document.querySelector('#' + key + '-error').hidden = !bad;
  }
  form.addEventListener('input', (e) => {
    if (e.target.classList.contains('is-invalid'))
      fieldState(e.target.name, invalidContact(values()).includes(e.target.name));
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const contact = values(),
      errors = invalidContact(contact);
    controls.forEach((key) => fieldState(key, errors.includes(key)));
    if (errors.length) {
      form.elements[errors[0]].focus();
      return;
    }
    if (!canBook()) {
      submitError.textContent =
        'Период больше недоступен. Вернитесь к подбору и проверьте даты.';
      submitError.hidden = false;
      return;
    }
    try {
      const item = createRequest({
        ...contact,
        ...stay,
        room: room.title,
        roomId: room.id,
        total,
      });
      location.href = urlFor('confirmation.html', { id: item.id });
    } catch {
      submitError.textContent =
        'Не удалось сохранить заявку в браузере. Проверьте настройки браузера.';
      submitError.hidden = false;
    }
  });
} catch (e) {
  pageError(e.message);
}
