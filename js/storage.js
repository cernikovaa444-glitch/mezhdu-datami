import { checkAvailability, todayISO, validStay } from './core.js';

export const recordsKey = 'mezhdu-datami/requests';
const staffKey = 'mezhdu-datami/staff-demo';
const codeAlphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function randomRequestCode() {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (byte) => codeAlphabet[byte & 31]).join('');
}

export function normalizeRequestCode(value) {
  return String(value ?? '').toUpperCase().replace(/[\s-]+/g, '');
}

export function validRequestCode(code) {
  return /^[A-HJ-NP-Z2-9]{10}$/.test(code);
}

export const statusLabel = {
  new: 'Новая',
  confirmed: 'Подтверждена',
  rejected: 'Отклонена',
};
function stored() {
  const raw = localStorage.getItem(recordsKey);
  return raw ? JSON.parse(raw) : { items: [], decisions: {} };
}
export function localRequests() {
  return stored().items;
}
export function createRequest(values) {
  const snapshot = stored();
  let id;
  do {
    id = randomRequestCode();
  } while (snapshot.items.some((item) => item.id === id));
  const record = { ...values, id, status: 'new' };
  snapshot.items.unshift(record);
  localStorage.setItem(recordsKey, JSON.stringify(snapshot));
  return record;
}
export function lookupRequestStatus(value) {
  const code = normalizeRequestCode(value);
  if (!validRequestCode(code)) return null;
  const { items, decisions } = stored();
  const item = items.find((request) => request.id === code);
  return item ? { id: item.id, status: decisions[item.id] || item.status } : null;
}

export function readSeeds(root) {
  return [...root.querySelectorAll('[data-seed]')].map((tr) => ({
    ...tr.dataset,
    guests: Number(tr.dataset.guests),
    total: Number(tr.dataset.total),
  }));
}
export async function fetchRequestSeeds() {
  const response = await fetch(new URL('../admin/index.html', import.meta.url));
  if (!response.ok)
    throw new Error('Не удалось загрузить данные о заявках. Обновите страницу.');
  return readSeeds(new DOMParser().parseFromString(await response.text(), 'text/html'));
}
export function joinedRequests(seeds = []) {
  const { items, decisions } = stored();
  return [...items, ...seeds].map((item) => ({
    ...item,
    status: decisions[item.id] || item.status,
  }));
}
export function confirmedStays(seeds) {
  return joinedRequests(seeds).filter((item) => item.status === 'confirmed');
}
export function setDecision(id, status, room, seeds = [], start = todayISO()) {
  const requests = joinedRequests(seeds);
  const item = requests.find((record) => record.id === id);
  if (item?.status !== 'new' || !['confirmed', 'rejected'].includes(status))
    return 'unchanged';
  if (status === 'confirmed') {
    if (room?.id !== item.roomId || !validStay(item, start)) return 'invalid';
    const confirmed = requests.filter((record) => record.status === 'confirmed');
    if (!checkAvailability(room, item, start, confirmed)) return 'unavailable';
  }

  // Для демонстрации решения хранятся вместе с заявками в браузере.
  const snapshot = stored();
  snapshot.decisions[id] = status;
  localStorage.setItem(recordsKey, JSON.stringify(snapshot));
  return 'saved';
}
export function enterDemo(login, password) {
  if (login.trim() !== 'admin' || password !== 'demo') return false;
  sessionStorage.setItem(staffKey, 'active');
  return true;
}
export function inDemo() {
  return sessionStorage.getItem(staffKey) === 'active';
}
export function leaveDemo() {
  sessionStorage.removeItem(staffKey);
}
export function requireDemo() {
  if (inDemo()) return true;
  location.replace('login.html');
  return false;
}
export function paintStatus(node, status) {
  node.className = 'status status--' + status;
  node.textContent = statusLabel[status];
}
