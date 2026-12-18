import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { Miniflare } from 'miniflare';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url);
function compile(path, imports = {}) {
  const { outputText } = ts.transpileModule(readFileSync(path, 'utf8'), {
    fileName: path, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  });
  const m = { exports: {} };
  new Function('require', 'module', 'exports', outputText)(name => imports[name] ?? require(name), m, m.exports);
  return m.exports;
}

const model = compile('app/course.ts');
const data = compile('app/self-check-hematology-data.ts', { './course': model });
const flow = compile('app/self-check-flow.ts');
const { gradeSelfCheck } = compile('app/self-check-service.ts', {
  './self-check-flow': flow, './content-version': compile('app/content-version.ts'),
});
const courseId = '60c41406-910e-4a65-ba45-25f11b561261';

export async function checkModule2Lesson({ lessonId, title, index, bankKey, keys, imageHash, writtenCount = 3, table }) {
  const lesson = { id: lessonId, title, type: 'video', minutes: 5,
    body: 'Авторский текст', videoUrl: 'https://example.test/lesson.mp4', videoAutoplay: true, resources: [], questions: [] };
  const draft = {
    title: 'Гематологические исследования - 120 часов', subtitle: '', organization: model.PLATFORM_NAME,
    author: 'Учебная редакция', level: 'Базовый уровень', passScore: 80,
    commerce: { priceKzt: 0, paymentUrl: '', published: false, category: 'Лабораторная диагностика' },
    modules: [
      { id: 'first', title: 'Модуль 1', description: '', lessons: [{ ...lesson, id: 'same-title' }] },
      { id: 'second', title: 'Преаналитический этап гематологических исследований', description: '',
        lessons: [0, 1, 2].map(i => i === index ? lesson : { ...lesson, id: 'other-' + i, title: 'Соседний урок' }) },
    ],
  };
  const selfCheck = course => course.modules[1].lessons[index].selfCheck;
  const enriched = data.attachHematologySelfChecks(structuredClone(draft), courseId);
  const exercise = selfCheck(enriched);
  assert.ok(exercise && exercise.title === title);
  assert.deepEqual(data.attachHematologySelfChecks(structuredClone(enriched), courseId), enriched);
  const expected = structuredClone(draft);
  expected.modules[1].lessons[index].selfCheck = data[bankKey];
  assert.deepEqual(enriched, expected);
  assert.deepEqual(data.attachHematologySelfChecks(structuredClone(draft), 'main'), draft);
  for (const saved of [null, { ...exercise, title: 'Сохранённая редакция' }]) {
    const edited = structuredClone(draft);
    edited.modules[1].lessons[index].selfCheck = saved;
    assert.equal(selfCheck(data.attachHematologySelfChecks(edited, courseId)), saved);
  }

  const [test, practice] = exercise.stages;
  assert.deepEqual(test.questions.map(q => q.correct), keys);
  assert.deepEqual(practice.questions.map(q => q.kind), Array(writtenCount).fill('open'));
  if (imageHash) {
    const figure = readFileSync('dist/client' + practice.image.url);
    assert.equal(createHash('sha256').update(figure).digest('hex'), imageHash);
  }
  if (table) assert.deepEqual(practice.table, table);
  const choices = Object.fromEntries(test.questions.map((q, i) => [q.id, keys[i]]));
  const writing = Object.fromEntries(practice.questions.map(q => [q.id, 'Мой ответ ' + q.number]));
  const answers = { ...choices, ...writing };
  assert.ok(!flow.canOpenSelfCheckStage(exercise, {}, 1) && flow.canOpenSelfCheckStage(exercise, choices, 1));
  for (let n = 0; n < 4 ** 5; n++) {
    const input = { ...answers };
    let count = 0;
    test.questions.forEach((q, i) => {
      input[q.id] = (n >> (2 * i)) & 3;
      if (input[q.id] === keys[i]) count++;
    });
    const result = gradeSelfCheck(exercise, input);
    assert.deepEqual([result.correct, result.total, result.score], [count, 5, count * 20]);
    assert.ok(result.review.slice(5).every(q => q.isCorrect === null));
  }
  console.log('PASS lesson binding, source material and all 1,024 answer combinations');

  // Test the built worker against isolated storage. No live attempts or enrolments.
  const root = resolve('dist/server');
  const paths = ['index.js', ...(await readdir(root, { recursive: true })).filter(p => /\.m?js$/.test(p) && p !== 'index.js')];
  const mf = new Miniflare({
    modules: paths.map(p => ({ type: 'ESModule', path: resolve(root, p) })), modulesRoot: root,
    compatibilityDate: '2026-05-15', compatibilityFlags: ['nodejs_compat'], d1Databases: ['DB'], r2Buckets: ['BUCKET'], cf: false,
  });
  try {
    const db = await mf.getD1Database('DB');
    for (const file of (await readdir('drizzle')).filter(f => f.endsWith('.sql')).sort()) {
      for (const sql of (await readFile('drizzle/' + file, 'utf8')).split('--> statement-breakpoint')) {
        if (sql.trim()) await db.prepare(sql.trim()).run();
      }
    }
    await db.prepare('INSERT INTO courses (id,owner_id,data,revision,updated_at) VALUES (?,?,?,?,?)')
      .bind(courseId, 'qa-owner', JSON.stringify(draft), 1, new Date().toISOString()).run();
    async function request(path, { user = 'qa-student', method = 'GET', body, status = 200 } = {}) {
      const url = new URL('/api/' + path, 'https://academy.test');
      url.searchParams.set('courseId', courseId);
      const res = await mf.dispatchFetch(url.href, { method, headers: {
        'oai-authenticated-user-id': user, 'oai-authenticated-user-email': user + '@example.test',
        ...(body && { 'Content-Type': 'application/json', Origin: url.origin }),
      }, body: body && JSON.stringify(body) });
      assert.equal(res.status, status, method + ' ' + path);
      return res.json();
    }
    const owner = await request('state', { user: 'qa-owner' });
    assert.deepEqual(selfCheck(owner.course), exercise);
    await request('state', { status: 404 });
    owner.course.commerce.published = true;
    await request('course', { user: 'qa-owner', method: 'PUT', body: { course: owner.course, revision: owner.revision } });
    const publicExercise = selfCheck((await request('state')).course);
    assert.deepEqual(publicExercise, selfCheck(model.hideAnswerKeys(structuredClone(enriched))));
    assert.ok(publicExercise.stages.flatMap(s => s.questions).every(q => !('correct' in q || 'explanation' in q || 'rubric' in q)));
    function render(stage, result = null) {
      const values = [stage, answers, result, [], false, false, ''];
      const react = { ...React, useState: () => [values.shift(), () => {}], useEffect() {}, useRef: () => ({ current: null }) };
      const UI = compile('app/self-check.tsx', { react, './self-check-flow': flow }).default;
      return renderToStaticMarkup(React.createElement(UI, { exercise: publicExercise, lessonId, courseId, signedIn: true, onReading() {} }));
    }
    const firstPage = render(0);
    assert.equal((firstPage.match(/type="radio"/g) ?? []).length, 20);
    const html = render(1);
    assert.equal((html.match(/<textarea/g) ?? []).length, writtenCount);
    if (imageHash) assert.ok(html.includes(practice.image.url) && html.includes('Увеличить изображение'));
    if (table) {
      assert.ok(html.includes('<table') && html.includes(practice.tableCaption));
      for (const cell of [...table.headers, ...table.rows.flat()]) assert.ok(html.includes(cell));
    }
    assert.ok(!html.includes('Пример ответа.') && !html.includes('Пример запроса.'));
    assert.ok(exercise.stages.flatMap(stage => stage.questions).every(q => !firstPage.includes(q.explanation) && !html.includes(q.explanation)));
    assert.ok(practice.questions.every(q => q.rubric.every(text => !html.includes(text))));
    const submit = (input, status) => request('self-check', { method: 'POST', body: { lessonId, answers: input }, status });
    for (const q of practice.questions) await submit({ ...answers, [q.id]: '   ' }, 400);
    const history = 'self-check?lessonId=' + lessonId;
    assert.equal((await request(history)).latest, null);
    const result = await submit({ ...answers, [test.questions[0].id]: (keys[0] + 1) % 4 }, 200);
    assert.deepEqual([result.correct, result.total, result.score], [4, 5, 80]);
    const review = render(1, result);
    assert.ok(review.includes(' / 5') && practice.questions.every(q => review.includes(q.explanation) && review.includes(writing[q.id])));
    assert.ok(test.questions.every(q => review.includes(q.explanation)));
    assert.ok(practice.questions.every(q => q.rubric.every(text => review.includes(text))));
    assert.deepEqual((await request(history)).latest.answers, result.answers);
    assert.deepEqual((await request(history)).latest.review, result.review);
    await submit(answers, 200);
    const retried = await request(history);
    assert.deepEqual([retried.bestScore, retried.history.length], [100, 2]);
    assert.equal((await request(history, { user: 'another-student' })).latest, null);
    assert.deepEqual(selfCheck((await request('state', { user: 'qa-owner' })).course), exercise);
    console.log('PASS draft access, editor save, answer privacy, written fields, feedback, persistence and retries');
  } finally {
    await mf.dispose();
  }
  return exercise;
}

export function verifyDeliveryPlacement() {
  const make = (id, title) => ({ id, title, type: 'video' });
  const lesson21 = make(data.hematologyLesson21Id, '2.1 Идентификация и безопасность');
  const lesson22 = make(data.hematologyLesson22Id, '2.2 Пригодность образца');
  const lesson23 = make('authored-23', '2.3 Доставка и регистрация отклонений');
  function attach(...lessons) {
    const course = structuredClone({ modules: [
      { lessons: [make('other-module', lesson23.title)] },
      { lessons: [lesson21, lesson22, ...lessons] },
    ] });
    data.attachHematologySelfChecks(course, courseId);
    assert.equal(course.modules[0].lessons[0].selfCheck, undefined);
    const [first, second, ...others] = course.modules[1].lessons;
    assert.deepEqual(first.selfCheck, data.hematologyLesson21SelfCheck);
    assert.deepEqual(second.selfCheck, data.hematologyLesson22SelfCheck);
    return others;
  }
  assert.deepEqual(attach(), []);
  assert.deepEqual(attach(lesson23)[0].selfCheck, data.hematologyLesson23SelfCheck);
  assert.deepEqual(attach(make('short-title', 'Доставка образца'))[0].selfCheck, data.hematologyLesson23SelfCheck);
  const moved = attach(make('elsewhere', '2.4'), lesson23);
  assert.equal(moved[0].selfCheck, undefined);
  assert.deepEqual(moved[1].selfCheck, data.hematologyLesson23SelfCheck);
  assert.equal(attach(make('not-23', '2.30 Доставка образцов'))[0].selfCheck, undefined);
  assert.equal(attach(make('unrelated', 'Другой урок'))[0].selfCheck, undefined);
  assert.ok(attach(lesson23, make('duplicate', lesson23.title)).every(l => l.selfCheck === undefined));
  assert.equal(attach({ ...lesson23, selfCheck: null })[0].selfCheck, null);
  assert.equal(attach({ ...lesson23, selfCheck: data.hematologyLesson23SelfCheck }, make('copy', lesson23.title))[1].selfCheck, undefined);
  console.log('PASS module 2 ordering, saved checks, ambiguous titles and explicit removal');
}
