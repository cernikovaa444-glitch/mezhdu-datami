import {
  lookupRequestStatus,
  normalizeRequestCode,
  paintStatus,
  recordsKey,
  validRequestCode,
} from './storage.js';

const form = document.querySelector('#status-search');
const input = document.querySelector('#request-code');
const error = document.querySelector('#code-error');
const result = document.querySelector('#request-result');
const note = document.querySelector('#result-note');

const details = {
  new: 'Заявка ожидает рассмотрения администратором.',
  confirmed: 'Администратор подтвердил заявку.',
  rejected: 'Администратор отклонил заявку. Можно подобрать другой номер или изменить даты.',
};

let searchedCode = '';

function reset() {
  error.hidden = true;
  error.textContent = '';
  result.hidden = true;
  input.removeAttribute('aria-invalid');
}

function showError(message, invalid) {
  error.textContent = message;
  error.hidden = false;
  if (invalid) {
    input.setAttribute('aria-invalid', 'true');
    input.focus();
  }
}

function showStatus(code) {
  reset();
  if (!validRequestCode(code)) {
    showError('Введите номер из 10 символов, который вы получили после оформления.', true);
    return;
  }
  try {
    const item = lookupRequestStatus(code);
    if (!item) {
      showError('Заявка не найдена. Проверьте номер и откройте сайт в том же браузере.', true);
      return;
    }
    document.querySelector('#result-code').textContent = item.id;
    paintStatus(document.querySelector('#result-status'), item.status);
    note.textContent = details[item.status];
    result.hidden = false;
  } catch {
    showError('Не удалось прочитать данные. Проверьте настройки браузера и попробуйте ещё раз.');
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  searchedCode = normalizeRequestCode(input.value);
  input.value = searchedCode;
  showStatus(searchedCode);
});
input.addEventListener('input', () => {
  searchedCode = '';
  reset();
});
window.addEventListener('storage', (event) => {
  if (searchedCode && (event.key === recordsKey || event.key === null)) showStatus(searchedCode);
});

const initialCode = normalizeRequestCode(new URLSearchParams(location.search).get('id'));
if (validRequestCode(initialCode)) {
  input.value = initialCode;
  searchedCode = initialCode;
  showStatus(searchedCode);
}
