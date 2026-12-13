import { dateText, guestsText, money, nightCount, nightsText } from './core.js';

export function readRooms(root = document) {
  return [...root.querySelectorAll('#catalog [data-room]')].map((element) => {
    const { room, price, capacity, area, features, busy } = element.dataset;
    const photo = element.querySelector('.room-photo');
    return {
      element,
      id: room,
      price: +price,
      capacity: +capacity,
      area: +area,
      title: element.querySelector('[data-title]').textContent.trim(),
      image: photo.getAttribute('src'),
      alt: photo.alt,
      bed: element.querySelector('.room-bed').textContent.trim(),
      features: features.split(',').map((s) => s.trim()),
      busy: busy ? busy.split(/\s+/).map((range) => range.split(':').map(Number)) : [],
    };
  });
}
export async function fetchRooms() {
  const response = await fetch(new URL('../rooms.html', import.meta.url));
  if (!response.ok) throw new Error('Не удалось открыть каталог.');
  return readRooms(new DOMParser().parseFromString(await response.text(), 'text/html'));
}
export function fillSummary(
  root,
  room,
  stay,
  { total, prefix = '', showRoom = true } = {},
) {
  const set = (key, value) =>
    (root.querySelector('[data-' + key + ']').textContent = value);
  const nights = stay.from && stay.to ? nightCount(stay.from, stay.to) : 0;
  set('from', dateText(stay.from));
  set('to', dateText(stay.to));
  set('guests', guestsText(stay.guests));
  set('nights', nights ? 'Итого за ' + nightsText(nights) : 'Стоимость за ночь');
  set('price', nights ? money(room.price) + ' за ночь' : '');
  set('stay-total', money(total ?? (nights ? nights * room.price : room.price)));
  if (!showRoom) return;
  set('room-title', room.title);
  set('room-meta', 'До ' + room.capacity + ' гостей · ' + room.area + ' м²');
  const line = root.querySelector('[data-stay-room]');
  if (room.image) line.querySelector('img').src = prefix + room.image;
  else line.querySelector('img').hidden = true;
  line.hidden = false;
}
export function pageError(message, href = 'rooms.html', label = 'К подбору номеров') {
  const box = document.querySelector('#page-error');
  const text = document.createElement('p'),
    link = document.createElement('a');
  text.textContent = message;
  link.href = href;
  link.textContent = label;
  link.className = 'btn btn-outline-hotel';
  box.replaceChildren(text, link);
  box.hidden = false;
}
