import { dateText, nightCount } from './core.js';
import { fetchRooms, fillSummary, pageError } from './catalog.js';
import {
  fetchRequestSeeds,
  joinedRequests,
  paintStatus,
  requireDemo,
  setDecision,
} from './storage.js';

if (requireDemo()) {
  const id = new URLSearchParams(location.search).get('id');
  const panel = document.querySelector('#request-page'),
    message = document.querySelector('#decision-message');
  try {
    const [seeds, rooms] = await Promise.all([fetchRequestSeeds(), fetchRooms()]);
    const record = () => joinedRequests(seeds).find((x) => x.id === id);
    const item = record();
    if (!item) throw new Error('Заявка не найдена в этом браузере.');
    const catalogRoom = rooms.find((x) => x.id === item.roomId);
    const room = catalogRoom || {
      title: item.room,
      capacity: item.guests,
      area: '—',
      price: item.total / nightCount(item.from, item.to),
    };
    document.querySelector('#request-title').textContent = 'Заявка № ' + item.id;
    document.querySelector('#request-caption').textContent =
      item.room + ' · ' + dateText(item.from) + ' — ' + dateText(item.to);
    for (const p of panel.querySelectorAll('[data-contact]'))
      p.textContent = item[p.dataset.contact] || '—';
    fillSummary(panel, room, item, { prefix: '../', total: item.total });
    function redraw() {
      const current = record();
      if (!current) return;
      paintStatus(document.querySelector('#request-status'), current.status);
      document.querySelector('#decision-actions').hidden = current.status !== 'new';
      document.querySelector('#decision-note').textContent =
        current.status === 'new'
          ? 'Перед подтверждением система проверит, свободен ли номер на эти даты.'
          : 'Решение принято. Статус также обновлён в списке заявок.';
    }
    panel.querySelectorAll('[data-decision]').forEach(
      (button) =>
        (button.onclick = () => {
          try {
            const result = setDecision(id, button.dataset.decision, catalogRoom, seeds);
            redraw();
            if (result === 'unchanged') return;
            const messages = {
              saved: 'Решение сохранено. Гость может проверить статус по номеру заявки.',
              unavailable:
                'Номер уже занят на эти даты. Заявка осталась в статусе «Новая».',
              invalid:
                'Номер не найден или срок заявки недействителен. Заявка осталась в статусе «Новая».',
            };
            message.textContent = messages[result];
            message.classList.toggle('field-error', result !== 'saved');
            message.hidden = false;
          } catch {
            message.textContent = 'Не удалось сохранить решение.';
            message.classList.add('field-error');
            message.hidden = false;
          }
        }),
    );
    window.addEventListener('pageshow', () => {
      if (requireDemo()) redraw();
    });
    redraw();
    panel.hidden = false;
  } catch (e) {
    pageError(e.message, 'index.html', 'К списку заявок');
  }
}
