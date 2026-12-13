import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  confirmedStays,
  createRequest,
  enterDemo,
  inDemo,
  joinedRequests,
  leaveDemo,
  lookupRequestStatus,
  normalizeRequestCode,
  validRequestCode,
  setDecision,
} from '../js/storage.js';
import { matches } from '../js/core.js';

const makeStorage = () => {
  const map = new Map();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
};
const guest = {
  room: 'Семейный',
  roomId: 'family',
  name: 'Тестовый Гость',
  from: '2026-12-12',
  to: '2026-12-14',
  guests: 3,
  total: 13800,
};
const base = '2026-12-10';
const family = { id: 'family', capacity: 4, busy: [[19, 22]] };
const standard = { id: 'standard', capacity: 2, busy: [[14, 17]] };
const filters = { max: '', category: '', features: [] };

test('Гостевая заявка и решение доступны при повторном чтении хранилища браузера', () => {
  globalThis.localStorage = makeStorage();
  const seed = { id: 'МД-024', status: 'new' };
  const a = createRequest(guest),
    b = createRequest(guest);
  assert.equal(validRequestCode(a.id), true);
  assert.equal(validRequestCode(b.id), true);
  assert.notEqual(a.id, b.id);
  assert.deepEqual(
    joinedRequests([seed]).map((x) => x.id),
    [b.id, a.id, seed.id],
  );
  assert.equal(setDecision(a.id, 'confirmed', family, [seed], base), 'saved');
  assert.equal(setDecision(a.id, 'rejected', family, [seed], base), 'unchanged');
  assert.equal(setDecision(seed.id, 'rejected', null, [seed], base), 'saved');
  assert.deepEqual(
    joinedRequests([seed]).map((x) => x.status),
    ['new', 'confirmed', 'rejected'],
  );
});
test('Подтверждённая заявка скрывает номер из выдачи и блокирует повторное подтверждение', () => {
  globalThis.localStorage = makeStorage();
  const a = createRequest(guest);
  const b = createRequest({ ...guest, from: '2026-12-13', to: '2026-12-15' });
  const otherRoom = { ...guest, guests: 2 };
  assert.equal(matches(family, guest, filters, base, confirmedStays()), true);
  assert.equal(setDecision(a.id, 'confirmed', family, [], base), 'saved');
  assert.equal(matches(family, guest, filters, base, confirmedStays()), false);
  assert.equal(matches(standard, otherRoom, filters, base, confirmedStays()), true);
  assert.equal(setDecision(b.id, 'confirmed', family, [], base), 'unavailable');
  assert.equal(joinedRequests().find((item) => item.id === b.id).status, 'new');
  const next = createRequest({ ...guest, from: guest.to, to: '2026-12-16' });
  assert.equal(setDecision(next.id, 'confirmed', family, [], base), 'saved');
});
test('Примеры с подтверждённым статусом учитываются, отклонённые заявки номер не занимают', () => {
  globalThis.localStorage = makeStorage();
  const seeds = [
    { ...guest, id: 'МД-022', status: 'confirmed' },
    { ...guest, id: 'МД-023', status: 'rejected', from: '2026-12-14', to: '2026-12-16' },
  ];
  assert.equal(matches(family, guest, filters, base, confirmedStays(seeds)), false);
  const item = createRequest({ ...guest, from: '2026-12-14', to: '2026-12-16' });
  assert.equal(setDecision(item.id, 'rejected', family, seeds, base), 'saved');
  assert.equal(matches(family, item, filters, base, confirmedStays(seeds)), true);
});
test('Смена вкладки не сбрасывает заявки, а вход сотрудника остаётся привязан к вкладке', () => {
  globalThis.sessionStorage = makeStorage();
  globalThis.localStorage = makeStorage();
  assert.equal(enterDemo('admin', 'wrong'), false);
  assert.equal(enterDemo('admin', 'demo'), true);
  const item = createRequest(guest);
  assert.equal(inDemo(), true);
  globalThis.sessionStorage = makeStorage();
  assert.equal(inDemo(), false);
  assert.equal(lookupRequestStatus(item.id).status, 'new');
  enterDemo('admin', 'demo');
  leaveDemo();
  assert.equal(inDemo(), false);
  assert.equal(joinedRequests().length, 1);
  globalThis.localStorage = makeStorage();
  assert.equal(joinedRequests().length, 0);
});


test('Номер заявки находит только её номер и статус, без контактных данных', () => {
  globalThis.localStorage = makeStorage();
  const a = createRequest({ ...guest, email: 'guest@example.com' });
  assert.equal(normalizeRequestCode('  ' + a.id.toLowerCase()), a.id);
  assert.deepEqual(lookupRequestStatus('  ' + a.id.toLowerCase()), { id: a.id, status: 'new' });
  assert.equal(setDecision(a.id, 'rejected', family, [], base), 'saved');
  assert.deepEqual(lookupRequestStatus(a.id), { id: a.id, status: 'rejected' });
  assert.equal(lookupRequestStatus('МД-024'), null);
  const missing = (a.id[0] === 'A' ? 'B' : 'A') + a.id.slice(1);
  assert.equal(lookupRequestStatus(missing), null);
  assert.equal(lookupRequestStatus(''), null);
});
