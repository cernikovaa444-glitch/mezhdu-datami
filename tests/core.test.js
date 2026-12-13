import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays,
  checkAvailability,
  invalidContact,
  matches,
  nightCount,
  sortRooms,
  validStay,
} from '../js/core.js';

const base = '2026-12-09';
const stay = { from: '2026-12-12', to: '2026-12-14', guests: 2 };
const options = { max: '', category: '', features: [] };
const standard = {
  id: 'standard',
  capacity: 2,
  price: 3900,
  area: 20,
  busy: [[14, 17]],
  features: ['Кондиционер', 'Завтрак включён'],
};
const family = {
  id: 'family',
  capacity: 4,
  price: 6900,
  area: 36,
  busy: [[19, 22]],
  features: ['Кондиционер', 'Можно с питомцем'],
};
test('Период пересекает границу месяца; считаются ночи, а не количества дат', () => {
  assert.equal(addDays('2026-12-30', 4), '2027-01-03');
  assert.equal(nightCount('2026-12-30', '2027-01-03'), 4);
});
test('Проверка дат отвергает выезд раньше заезда, прошлое и несуществующий день', () => {
  assert.equal(validStay(stay, base), true);
  for (const selection of [
    { to: '2026-12-10' },
    { from: '2026-12-08' },
    { from: '2026-12-32' },
    { guests: 5 },
  ]) {
    assert.equal(validStay({ ...stay, ...selection }, base), false);
  }
});
test('Ограничение вместимости и занятые даты исключают номер; даты на границе допустимы', () => {
  assert.equal(checkAvailability(standard, { ...stay, guests: 3 }, base), false);
  assert.equal(
    checkAvailability(standard, { ...stay, from: '2026-12-22', to: '2026-12-24' }, base),
    false,
  );
  assert.equal(
    checkAvailability(standard, { ...stay, from: '2026-12-21', to: '2026-12-23' }, base),
    true,
  );
  assert.equal(
    checkAvailability(standard, { ...stay, from: '2026-12-26', to: '2026-12-28' }, base),
    true,
  );
});
test('Цена, категория и все выбранные удобства учитываются одновременно', () => {
  assert.equal(
    matches(
      family,
      stay,
      {
        ...options,
        max: '7000',
        category: 'family',
        features: ['Кондиционер', 'Можно с питомцем'],
      },
      base,
    ),
    true,
  );
  assert.equal(matches(family, stay, { ...options, max: '4500' }, base), false);
  assert.equal(
    matches(
      standard,
      stay,
      { ...options, features: ['Завтрак включён', 'Можно с питомцем'] },
      base,
    ),
    false,
  );
});
test('Сортировка по цене и площади не изменяет исходный массив', () => {
  const rooms = [family, standard];
  assert.deepEqual(sortRooms(rooms, 'low'), [standard, family]);
  assert.deepEqual(sortRooms(rooms, 'high'), [family, standard]);
  assert.deepEqual(
    sortRooms(
      [
        { price: 9000, area: 18 },
        { price: 5000, area: 36 },
      ],
      'area',
    ).map((x) => x.area),
    [36, 18],
  );
  assert.deepEqual(rooms, [family, standard]);
});
test('Проверяются имя, число цифр телефона и email, комментарий необязателен', () => {
  assert.deepEqual(invalidContact({ name: 'А', phone: '123', email: 'example.com' }), [
    'name',
    'phone',
    'email',
  ]);
  assert.deepEqual(
    invalidContact({
      name: 'Анна',
      phone: '+7 (900) 000-00-01',
      email: 'demo@example.com',
    }),
    [],
  );
});
