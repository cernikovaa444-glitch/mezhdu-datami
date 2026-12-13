import { fetchRooms, fillSummary, pageError } from './catalog.js';
import { urlFor } from './core.js';
import { joinedRequests, lookupRequestStatus, paintStatus, recordsKey } from './storage.js';

const statusNotes = {
  new: 'Заявка ожидает рассмотрения администратором. Номер ещё не забронирован.',
  confirmed: 'Администратор подтвердил заявку в демонстрационном режиме.',
  rejected:
    'Администратор отклонил заявку. Можно подобрать другой номер или изменить даты.',
};

try {
  const id = new URLSearchParams(location.search).get('id');
  const item = joinedRequests().find((x) => x.id === id);
  if (!item) throw new Error('Заявка не найдена в этом браузере.');
  const room = (await fetchRooms()).find((x) => x.id === item.roomId);
  if (!room) throw new Error('Не удалось найти выбранный номер.');
  document.querySelector('#number').textContent = item.id;
  const copyFeedback = document.querySelector('#copy-feedback');
  document.querySelector('#check-status').href = urlFor('status.html', { id: item.id });
  document.querySelector('#copy-code').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(item.id);
      copyFeedback.textContent = 'Номер скопирован.';
    } catch {
      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(document.querySelector('#number'));
        selection.removeAllRanges();
        selection.addRange(range);
      }
      copyFeedback.textContent = 'Номер можно скопировать вручную.';
    }
  });
  const status = document.querySelector('#status');
  const statusNote = document.querySelector('#status-note');
  const refreshStatus = () => {
    const current = lookupRequestStatus(id);
    if (!current) return;
    paintStatus(status, current.status);
    statusNote.textContent = statusNotes[current.status];
  };
  refreshStatus();
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) refreshStatus();
  });
  window.addEventListener('storage', (event) => {
    if (event.key === recordsKey || event.key === null) refreshStatus();
  });
  fillSummary(document, room, item, { total: item.total });
  document.querySelector('#confirmation').hidden = false;
} catch (e) {
  pageError(e.message);
}
