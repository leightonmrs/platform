import assert from 'node:assert/strict';
import { checkModule2Lesson } from './hematology-module2-checks.mjs';

const exercise = await checkModule2Lesson({
  lessonId: 'ee2627ce-8066-4717-8296-a687607d0d89',
  title: 'Пригодность образца',
  index: 1,
  bankKey: 'hematologyLesson22SelfCheck',
  keys: [2, 0, 3, 1, 3], // В А Г Б Г
  imageHash: 'd29aa342a0aa8d26c11520ed3090275a5915b550461f3bfaa4bed992af800f43',
});
const { image, questions } = exercise.stages[1];
assert.ok(image.caption.includes('CC BY-SA 4.0'));
for (const author of ['Whispyhistory', 'Ajay Kumar Chaurasiya', 'Awesomeguy78']) {
  assert.ok(image.caption.includes(author) && exercise.reading.some(link => link.title.includes(author)));
}
assert.deepEqual(questions.map(q => q.explanation), [
  'Пример ответа. А — запросить новую пробу.',
  'Б и В — уточнить данные.',
  'Г — продолжить проверку пригодности.',
]);
assert.match(questions[1].rubric.join(' '), /Для Б нужна маркировка с типом добавки, для В — видимый уровень наполнения/);
console.log('PASS four card decisions, clarification for both samples and photo credits');
