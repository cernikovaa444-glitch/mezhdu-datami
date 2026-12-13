import { enterDemo, inDemo } from './storage.js';
if (inDemo()) location.replace('index.html');
document.querySelector('#login-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(e.currentTarget),
    error = document.querySelector('#login-error');
  if (enterDemo(data.get('login'), data.get('password'))) location.replace('index.html');
  else {
    error.textContent = 'Проверьте логин и пароль. Для демонстрации: admin / demo.';
    error.hidden = false;
  }
});
document.querySelector('#open-demo').onclick = () => {
  if (enterDemo('admin', 'demo')) location.replace('index.html');
};
