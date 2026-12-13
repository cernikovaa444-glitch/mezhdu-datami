import { mountSearch } from './calendar.js';
import { fetchRooms } from './catalog.js';
import { urlFor } from './core.js';
mountSearch(
  document.querySelector('#search-form'),
  { from: '', to: '', guests: 2 },
  (stay) => {
    location.href = urlFor('rooms.html', stay);
  },
);
try {
  const rooms = await fetchRooms();
  for (const { element } of rooms) {
    element.querySelector('[data-night]').hidden = true;
    document.querySelector('#home-rooms').append(element);
  }
} catch {
  document.querySelector('#home-error').hidden = false;
}
