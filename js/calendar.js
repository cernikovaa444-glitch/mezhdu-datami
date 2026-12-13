import { addDays, dateText, monthFormat, todayISO, validStay } from './core.js';

const firstMonth = (date) => date.slice(0, 7) + '-01';
function shiftMonth(date, amount) {
  const at = new Date(date + 'T00:00:00Z');
  at.setUTCMonth(at.getUTCMonth() + amount);
  return at.toISOString().slice(0, 10);
}

export function mountSearch(form, initial, onSearch) {
  const calendar = form.querySelector('#calendar');
  const error = form.querySelector('#search-error');
  const triggers = [...form.querySelectorAll('[data-date]')];
  const today = todayISO(),
    last = addDays(today, 366);
  let committed = { ...initial },
    draft,
    month,
    trigger,
    choosingEnd = false;
  form.elements.guests.value = committed.guests;
  const redrawFields = () =>
    triggers.forEach((b) => {
      b.querySelector('[data-date-value]').textContent = dateText(
        committed[b.dataset.date],
      );
    });
  const close = (returnFocus = false) => {
    calendar.hidden = true;
    triggers.forEach((b) => b.setAttribute('aria-expanded', 'false'));
    if (returnFocus) trigger?.focus();
  };
  function render() {
    const hasRange = Boolean(draft.from && draft.to);
    const start = (new Date(month + 'T00:00:00Z').getUTCDay() + 6) % 7;
    const days = Number(addDays(shiftMonth(month, 1), -1).slice(8));
    let grid = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
      .map((d) => '<span>' + d + '</span>')
      .join('');
    grid += '<span></span>'.repeat(start);
    for (let i = 0; i < days; i++) {
      const date = addDays(month, i);
      const disabled =
        date < today || date > last || (!choosingEnd && date === last && date !== draft.to);
      const checked = date === draft.from || date === draft.to;
      const cls =
        date === draft.from
          ? 'edge start' + (hasRange ? ' range' : '')
          : date === draft.to
            ? 'edge end'
            : hasRange && date > draft.from && date < draft.to
              ? 'in-range'
              : '';
      grid += `
        <button type="button" class="${cls}" data-day="${date}"
          aria-label="${dateText(date)}" aria-pressed="${checked}"
          ${disabled ? 'disabled' : ''}>
          <span>${i + 1}</span>
        </button>`;
    }
    const prompt = choosingEnd
      ? 'Выберите дату выезда'
      : hasRange
        ? 'Проверьте выбранный период'
        : 'Выберите дату заезда';
    const monthTitle = monthFormat
      .format(new Date(month + 'T00:00:00Z'))
      .replace(' г.', '');
    const period = hasRange
      ? dateText(draft.from) + ' — ' + dateText(draft.to)
      : 'Укажите обе даты';

    calendar.innerHTML = `
      <div class="calendar-head">
        <button type="button" data-month="-1" aria-label="Предыдущий месяц"
          ${month <= firstMonth(today) ? 'disabled' : ''}>‹</button>
        <strong aria-live="polite">${monthTitle}</strong>
        <button type="button" data-month="1" aria-label="Следующий месяц"
          ${month >= firstMonth(last) ? 'disabled' : ''}>›</button>
      </div>
      <p class="calendar-prompt">${prompt}</p>
      <div class="calendar-grid">${grid}</div>
      <div class="calendar-footer">
        <span aria-live="polite">${period}</span>
        <button type="button" class="btn btn-hotel" data-apply
          ${hasRange ? '' : 'disabled'}>Применить</button>
      </div>`;
  }
  function open(button) {
    close();
    trigger = button;
    draft = { from: committed.from, to: committed.to };
    choosingEnd = trigger.dataset.date === 'to' && Boolean(draft.from);
    month = firstMonth((choosingEnd ? draft.to || draft.from : draft.from) || today);
    calendar.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    render();
    (
      calendar.querySelector('[data-day].edge:not(:disabled)') ||
      calendar.querySelector('[data-day]:not(:disabled)')
    )?.focus();
  }
  triggers.forEach(
    (b) => (b.onclick = () => (!calendar.hidden && trigger === b ? close(true) : open(b))),
  );
  calendar.addEventListener('click', (event) => {
    const b = event.target.closest('button');
    if (!b || b.disabled) return;
    if (b.hasAttribute('data-apply')) {
      committed = { ...committed, ...draft };
      redrawFields();
      error.hidden = true;
      close(true);
      return;
    }
    if (b.dataset.month) {
      month = shiftMonth(month, Number(b.dataset.month));
      render();
      (
        calendar.querySelector('[data-month="' + b.dataset.month + '"]:not(:disabled)') ||
        calendar.querySelector('[data-day]:not(:disabled)')
      )?.focus();
      return;
    }
    const date = b.dataset.day;
    if (!date) return;
    if (choosingEnd && date > draft.from) {
      draft.to = date;
      choosingEnd = false;
    } else {
      if (date === last) return;
      draft = { from: date, to: '' };
      choosingEnd = true;
      month = firstMonth(addDays(date, 1));
    }
    render();
    if (!choosingEnd) calendar.querySelector('[data-apply]').focus();
    else
      (
        calendar.querySelector('[data-day="' + addDays(date, 1) + '"]') ||
        calendar.querySelector('[data-day]:not(:disabled)')
      )?.focus();
  });
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !calendar.hidden) {
      e.preventDefault();
      close(true);
    }
    const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (offset && !calendar.hidden && e.target.dataset.day) {
      const target = addDays(e.target.dataset.day, offset);
      if (target >= today && target <= last) {
        e.preventDefault();
        month = firstMonth(target);
        render();
        calendar.querySelector('[data-day="' + target + '"]')?.focus();
      }
    }
  });
  form.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !form.contains(e.relatedTarget)) close();
  });
  document.addEventListener('pointerdown', (e) => {
    if (!calendar.hidden && !form.contains(e.target)) close();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!calendar.hidden) {
      calendar.querySelector('[data-apply]:not(:disabled)')?.focus();
      return;
    }
    const stay = { ...committed, guests: Number(form.elements.guests.value) };
    if (!validStay(stay, today)) {
      error.textContent = 'Выберите даты заезда и выезда и нажмите «Применить».';
      error.hidden = false;
      open(triggers[0]);
      return;
    }
    error.hidden = true;
    onSearch(stay);
  });
  redrawFields();
}
