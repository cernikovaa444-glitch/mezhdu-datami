import { dateText, urlFor, word } from './core.js';
import {
  joinedRequests,
  leaveDemo,
  paintStatus,
  readSeeds,
  recordsKey,
  requireDemo,
} from './storage.js';

if (requireDemo()) {
  const body = document.querySelector('#requests'),
    seed = readSeeds(document);
  const search = document.querySelector('#request-search'),
    rowTemplate = document.querySelector('#request-row');
  const tabs = [...document.querySelectorAll('[data-tab]')];
  let tab = 'all';
  function row(item) {
    const tr = rowTemplate.content.firstElementChild.cloneNode(true);
    const values = [
      item.id,
      item.name,
      item.room,
      dateText(item.from) + ' — ' + dateText(item.to),
      item.guests,
    ];
    values.forEach((value, i) => (tr.cells[i].textContent = value));
    paintStatus(tr.querySelector('.status'), item.status);
    const link = tr.querySelector('a');
    link.href = urlFor('request.html', { id: item.id });
    link.setAttribute('aria-label', 'Открыть заявку ' + item.id);
    return tr;
  }
  function draw() {
    const all = joinedRequests(seed);
    const pattern = search.value.trim().toLocaleLowerCase('ru');
    const hasStatus = (x) =>
      tab === 'all' || (tab === 'new' ? x.status === 'new' : x.status !== 'new');
    const visible = all.filter(
      (x) =>
        hasStatus(x) && (x.id + ' ' + x.name).toLocaleLowerCase('ru').includes(pattern),
    );
    body.replaceChildren(...visible.map(row));
    document.querySelector('#requests-empty').hidden = visible.length > 0;
    body.closest('table').hidden = visible.length === 0;
    const count = all.filter((x) => x.status === 'new').length;
    const counts = { all: all.length, new: count, handled: all.length - count };
    for (const b of tabs) {
      b.setAttribute('aria-pressed', String(tab === b.dataset.tab));
      b.querySelector('span').textContent = counts[b.dataset.tab];
    }
    document.querySelector('#request-count').textContent =
      'В списке: ' + word(visible.length, 'заявка', 'заявки', 'заявок');
  }
  tabs.forEach(
    (b) =>
      (b.onclick = () => {
        tab = b.dataset.tab;
        draw();
      }),
  );
  search.oninput = draw;
  window.addEventListener('storage', (event) => {
    if (event.key === recordsKey || event.key === null) draw();
  });
  document.querySelector('[data-logout]').onclick = () => {
    leaveDemo();
    location.replace('login.html');
  };
  window.addEventListener('pageshow', () => {
    if (requireDemo()) draw();
  });
  draw();
  document.querySelector('#admin-list').hidden = false;
}
