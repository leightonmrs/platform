import assert from 'node:assert/strict';
import { checkModule2Lesson, verifyDeliveryPlacement } from './hematology-module2-checks.mjs';

const exercise = await checkModule2Lesson({
  lessonId: 'delivery-lesson',
  title: 'Доставка и регистрация отклонений',
  index: 2,
  bankKey: 'hematologyLesson23SelfCheck',
  keys: [3, 2, 0, 1, 0], // Г В А Б А
  writtenCount: 4,
  table: {
    headers: ['Взятие', 'Приготовление мазка', 'Поступление'],
    rows: [['11:10', '11:40', '12:20']],
  },
});
const [test, practice] = exercise.stages;
assert.deepEqual(test.questions.map(q => q.number), [1, 2, 3, 4, 5]);
assert.deepEqual(practice.questions.map(q => q.number), [6, 7, 8, 9]);
assert.equal(test.questions[1].options[test.questions[1].correct], '35 минут');
const times = practice.table.rows[0].map(value => {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
});
const [smear, arrival, missing, request] = practice.questions;
assert.ok(smear.explanation.includes((times[1] - times[0]) + ' минут'));
assert.ok(arrival.explanation.includes((times[2] - times[0]) + ' минут'));
assert.match(missing.explanation, /от взятия до измерения пока неизвестен/);
assert.match(request.explanation, /по журналу прибора фактическое время измерения образца Д-18/);
console.log('PASS D-18 timestamps, both known intervals, missing interval and sample request');

verifyDeliveryPlacement();
