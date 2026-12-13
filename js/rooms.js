import {
  dateText,
  fallbackStay,
  guestsText,
  matches,
  money,
  nightCount,
  nightsText,
  paramsStay,
  roomsText,
  sortRooms,
  todayISO,
  urlFor,
  validStay,
} from './core.js';
import { pageError, readRooms } from './catalog.js';
import { mountSearch } from './calendar.js';
import { confirmedStays, fetchRequestSeeds } from './storage.js';

const params = new URLSearchParams(location.search),
  filterForm = document.querySelector('#filters-form');
const results = document.querySelector('#catalog'),
  sort = document.querySelector('#sort'),
  cards = readRooms();
const features = [...filterForm.querySelectorAll('[name=feature]')],
  categories = [...filterForm.elements.category.options];
const original = paramsStay(params);
let stay = validStay(original) ? original : fallbackStay();
if (matchMedia('(max-width: 991px)').matches && location.hash !== '#filters')
  document.querySelector('#filters').open = false;
const filterValues = () => {
  const data = new FormData(filterForm);
  return {
    max: data.get('max'),
    category: data.get('category'),
    features: data.getAll('feature'),
  };
};
filterForm.elements.max.value = /^\d+$/.test(params.get('max') || '')
  ? params.get('max')
  : '';
filterForm.elements.category.value = categories.some(
  (x) => x.value === params.get('category'),
)
  ? params.get('category')
  : '';
for (const node of features)
  node.checked =
    params.getAll('feature').includes(node.value) ||
    (params.get('feature') || '').split('|').includes(node.value);
sort.value = ['low', 'high', 'area'].includes(params.get('sort'))
  ? params.get('sort')
  : 'low';
let active = filterValues();
const seeds = await fetchRequestSeeds().catch(() => {
  pageError(
    'Не удалось проверить доступность номеров.',
    location.href,
    'Обновить страницу',
  );
  return null;
});
function redraw() {
  if (!seeds) return;
  const confirmed = confirmedStays(seeds);
  const today = todayISO();
  const ordered = sortRooms(cards, sort.value);
  const nights = nightCount(stay.from, stay.to);
  let count = 0;
  for (const room of ordered) {
    const show = matches(room, stay, active, today, confirmed);
    room.element.hidden = !show;
    if (show) count++;
    room.element.querySelector('[data-total]').textContent = money(room.price * nights);
    room.element.querySelector('[data-period]').textContent = 'за ' + nightsText(nights);
    const href = urlFor('room.html', {
      room: room.id,
      ...stay,
      max: active.max,
      category: active.category,
      feature: active.features.join('|'),
      sort: sort.value,
    });
    room.element
      .querySelectorAll('.room-link,.room-photo-link')
      .forEach((a) => (a.href = href));
    results.append(room.element);
  }
  results.hidden = false;
  document.querySelector('#results-summary').textContent =
    dateText(stay.from) +
    ' — ' +
    dateText(stay.to) +
    ' · ' +
    guestsText(stay.guests) +
    ' · ' +
    roomsText(count);
  document.querySelector('#no-results').hidden = count > 0;
  const chips = document.querySelector('#filter-tags');
  const labels = [
    active.max !== '' ? 'До ' + money(Number(active.max)) + ' за ночь' : '',
    active.category ? categories.find((c) => c.value === active.category)?.textContent : '',
    ...active.features,
  ].filter(Boolean);
  chips.replaceChildren(
    ...labels.map((s) => Object.assign(document.createElement('li'), { textContent: s })),
  );
  chips.hidden = !labels.length;
  history.replaceState(
    null,
    '',
    urlFor('rooms.html', {
      ...stay,
      max: active.max,
      category: active.category,
      feature: active.features.join('|'),
      sort: sort.value,
    }) + location.hash,
  );
}
mountSearch(document.querySelector('#search-form'), stay, (selection) => {
  stay = selection;
  redraw();
});
filterForm.addEventListener('submit', (e) => {
  e.preventDefault();
  active = filterValues();
  redraw();
});
sort.addEventListener('change', redraw);
document.querySelectorAll('[data-reset]').forEach((b) =>
  b.addEventListener('click', () => {
    filterForm.reset();
    active = filterValues();
    redraw();
  }),
);
redraw();
window.addEventListener('pageshow', (event) => {
  if (event.persisted) redraw();
});
