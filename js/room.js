import {
  checkAvailability,
  dateText,
  guestsText,
  money,
  nightCount,
  nightsText,
  paramsStay,
  urlFor,
  validStay,
} from './core.js';
import { fetchRooms, fillSummary, pageError } from './catalog.js';
import { mountGallery } from './gallery.js';
import { confirmedStays, fetchRequestSeeds } from './storage.js';

const query = new URLSearchParams(location.search),
  id = query.get('room');
const stay = paramsStay(query),
  valid = validStay(stay);
const back = { ...Object.fromEntries(query) };
delete back.room;
document.querySelector('#back-catalog').href = urlFor('rooms.html', back);

function showRoomDetails(room) {
  const getTemplate = (name) => room.element.querySelector('.' + name).content;
  const additionalPhotos = [...getTemplate('room-gallery-photos').querySelectorAll('img')];
  const photos = [
    { src: room.image, alt: room.alt, caption: 'Общий вид' },
    ...additionalPhotos.map((photo) => ({
      src: photo.getAttribute('src'),
      alt: photo.alt,
      caption: photo.dataset.caption,
    })),
  ];
  mountGallery(document.querySelector('#room-gallery'), photos);
  document
    .querySelector('#room-description')
    .append(getTemplate('room-description').cloneNode(true));
  document.querySelector('#room-capacity').textContent = 'До ' + room.capacity + ' гостей';
  document.querySelector('#room-area').textContent = room.area + ' м²';
  document.querySelector('#room-bed').textContent = room.bed;
  document
    .querySelector('#room-amenities')
    .append(getTemplate('room-amenities-list').cloneNode(true));
}

function showRelatedRooms(rooms, confirmed) {
  const related = rooms.filter(
    (room) =>
      room.id !== id && (!valid || checkAvailability(room, stay, undefined, confirmed)),
  );
  const nights = valid ? nightCount(stay.from, stay.to) : 0;
  const list = document.querySelector('#related-rooms');
  list.replaceChildren();

  for (const room of related) {
    const item = room.element.cloneNode(false);
    const card = room.element.querySelector('.room-card').cloneNode(true);
    const href = urlFor('room.html', { ...back, room: room.id });
    card
      .querySelectorAll('.room-link, .room-photo-link')
      .forEach((link) => (link.href = href));
    card.querySelector('img.room-photo').loading = 'lazy';
    if (nights) {
      card.querySelector('[data-total]').textContent = money(nights * room.price);
      card.querySelector('[data-period]').textContent = 'за ' + nightsText(nights);
    } else {
      card.querySelector('[data-night]').hidden = true;
    }
    item.append(card);
    list.append(item);
  }

  document.querySelector('#related-empty').hidden = related.length > 0;
  document.querySelector('#related-catalog').href = urlFor('rooms.html', valid ? stay : {});
  if (valid) {
    const context = document.querySelector('#related-stay');
    document.querySelector('#related-title').textContent = 'Другие номера на ваши даты';
    context.textContent =
      dateText(stay.from) + ' — ' + dateText(stay.to) + ' · ' + guestsText(stay.guests);
    context.hidden = false;
  }
}

function updateAvailability(rooms, room, seeds) {
  const confirmed = confirmedStays(seeds);
  showRelatedRooms(rooms, confirmed);
  const action = document.querySelector('#room-action');
  const note = document.querySelector('#room-action-note');
  if (valid && checkAvailability(room, stay, undefined, confirmed)) {
    action.textContent = 'Оставить заявку →';
    action.href = urlFor('booking.html', { room: id, ...stay });
    note.textContent = 'Перед отправкой проверьте даты и контактные данные.';
  } else {
    action.textContent = valid ? 'Изменить параметры поиска' : 'Выбрать даты';
    action.href = urlFor('rooms.html', back);
    note.textContent = valid
      ? 'Номер недоступен на этих условиях. Измените даты или число гостей.'
      : 'Выберите даты, чтобы узнать полную стоимость проживания.';
  }
}

try {
  const [rooms, seeds] = await Promise.all([fetchRooms(), fetchRequestSeeds()]);
  const room = rooms.find((x) => x.id === id);
  if (!room) throw new Error('Номер не найден. Выберите вариант из каталога.');
  document.title = 'Номер «' + room.title + '» — Между датами';
  document.querySelector('#room-title').textContent = 'Номер «' + room.title + '»';
  document.querySelector('#room-subtitle').textContent =
    'До ' + room.capacity + ' гостей · ' + room.area + ' м² · ' + room.bed;
  showRoomDetails(room);
  fillSummary(document, room, valid ? stay : { from: '', to: '', guests: 2 }, {
    showRoom: false,
  });
  updateAvailability(rooms, room, seeds);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) updateAvailability(rooms, room, seeds);
  });
  document.querySelector('#room-page').hidden = false;
} catch (e) {
  pageError(e.message);
}
