import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Miniflare } from 'miniflare';
const require = createRequire(import.meta.url);
function compile(path, overrides = {}) {
  const out = ts.transpileModule(readFileSync(path, 'utf8'), { fileName: path, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText, m = { exports: {} };
  new Function('require', 'module', 'exports', out)(n => overrides[n] ?? require(n), m, m.exports);
  return m.exports;
}
let checks = 0;
function check(ok, label) { assert.ok(ok, label); checks++; console.log('PASS', label); }
const model = compile('app/course.ts'), base = compile('app/self-check-hematology-data.ts', { './course': model });
const data = compile('app/self-check-hematology-module1-data.ts', {
  './hematology-test-12': compile('app/hematology-test-12.ts'),
});
const documentKeys = new Map([
  [1, [1, 3, 1, 0, 2]], // 1.2: Б Г Б А В
]);
const flow = compile('app/self-check-flow.ts'), version = compile('app/content-version.ts');
const service = compile('app/self-check-service.ts', { './self-check-flow': flow, './content-version': version });
const schema = compile('app/validation.ts', { './course': model }).courseSchema;
const lesson = (id, title) => ({ id, title, type: 'video', minutes: 10, body: 'Авторский конспект', videoUrl: 'https://example.test/video.mp4', videoAutoplay: true, resources: [{ id: 'notes', kind: 'file', title: 'Конспект', url: 'https://example.test/notes.pdf' }], questions: [] });
const fixture = { title: 'Гематологические исследования - 120 часов', subtitle: '', organization: model.PLATFORM_NAME, author: 'Учебная редакция', level: 'Базовый', passScore: 80, commerce: { published: false, priceKzt: 0, paymentUrl: '', category: 'Лабораторная диагностика' }, modules: [
  { id: data.hematologyModule1Id, title: '1. Основы лабораторной гематологии', description: '', lessons: [lesson(base.hematologyLesson11Id, '1.1 Клетки периферической крови'), lesson('qa-hematology-12', '1.2 Как читать бланк ОАК'), lesson('qa-hematology-13', '1.3 Референсные интервалы')] },
  { id: 'module2', title: 'Другой модуль', description: '', lessons: [lesson('untouched', '1.2 Как читать бланк ОАК')] },
] };
function attach(c) { return data.attachHematologyModule1Practice(base.attachHematologySelfChecks(c, base.hematologyCourseId), base.hematologyCourseId); }
const enriched = attach(structuredClone(fixture)), lessons = enriched.modules[0].lessons;
check(lessons.every((l, i) => l.selfCheck.stages.some(s => s.id === data.module1Practice[i].stage.id)), 'all three document tasks attach to their own lesson in module one');
check(lessons[0].selfCheck.stages.flatMap(s => s.questions).length === 8 && lessons[0].selfCheck.stages[0].questions.length === 5, 'the existing five questions and two practical tasks remain alongside the new photo task');
check(lessons.slice(1).every(l => l.selfCheck.stages.at(-1).questions[0].kind === 'open'), 'new self-checks preserve the two source tasks as written responses');
for (let i = 0; i < 3; i++) { const { selfCheck, ...rest } = lessons[i]; assert.deepEqual(rest, fixture.modules[0].lessons[i]); }
check(!enriched.commerce.published && !enriched.modules[1].lessons[0].selfCheck, 'lesson text, video, attachments, order, draft status and other modules remain unchanged');
check(JSON.stringify(attach(structuredClone(enriched))) === JSON.stringify(enriched), 'reloading or saving the course cannot duplicate tasks, instructions or credits');
for (const id of ['main', 'another-course']) assert.deepEqual(data.attachHematologyModule1Practice(structuredClone(fixture), id), fixture);
check(true, 'PCR and all other courses remain unchanged');
const removed = structuredClone(enriched); removed.modules[0].lessons[1].selfCheck = null;
check(attach(removed).modules[0].lessons[1].selfCheck === null, 'explicit author removal is respected');
const edited = structuredClone(enriched); edited.modules[0].lessons[2].selfCheck.stages.at(-1).questions[0].prompt = 'Редакция автора';
check(attach(edited).modules[0].lessons[2].selfCheck.stages.at(-1).questions[0].prompt === 'Редакция автора', 'saved edits to imported questions are preserved');
const duplicate = structuredClone(fixture); duplicate.modules[0].lessons.push(lesson('duplicate-12', '1.2 Как читать бланк ОАК'));
check(!attach(duplicate).modules[0].lessons[1].selfCheck, 'ambiguous duplicate titles do not attach a task to the wrong lesson');
const image = readFileSync('public/self-check/hematology-micrograph-lesson-1-1.png');
check(createHash('sha256').update(image).digest('hex') === 'ad16833eea97971668e722eea679345a8665285467f2560ad85f6b095e670c59', 'annotated microphotograph is unchanged from the document');
check(data.module1Practice[0].stage.image.caption.includes('El*Falaf') && data.module1Practice[0].reading.some(r => r.url === 'https://creativecommons.org/licenses/by/4.0'), 'photograph creator, original source and licence remain available');
check(data.module1Practice[1].stage.questions[0].explanation.includes('128 ÷ 10 = 12,8 г/дл') && data.module1Practice[1].stage.questions[0].explanation.includes('41 ÷ 100 = 0,41 л/л'), 'HGB and HCT answers include units and both reverse conversions');
check(data.module1Practice[2].stage.table.rows.length === 4 && data.module1Practice[2].stage.questions[0].explanation.includes('Срочное уведомление по условиям задачи не требуется'), 'all four reference rows and the independent notification decision remain in context');
check(await version.contentVersion(schema.parse(enriched)) === await version.contentVersion(enriched), 'all exercises survive editor schema validation unchanged');
const publicCourse = model.hideAnswerKeys(structuredClone(enriched));
check(publicCourse.modules[0].lessons.every(l => l.selfCheck.stages.flatMap(s => s.questions).every(q => !('correct' in q) && !('rubric' in q) && !('explanation' in q))), 'all solutions and criteria stay out of the learner payload before submission');
function render(exercise, result = null, history = [], stage = exercise.stages.length - 1) {
  const values = [stage, {}, result, history, false, false, '']; let i = 0;
  const hooks = { ...React, useState() { return [values[i++], () => {}]; }, useEffect() {}, useRef() { return { current: null }; } };
  const UI = compile('app/self-check.tsx', { react: hooks, './self-check-flow': flow }).default;
  return renderToStaticMarkup(React.createElement(UI, { exercise, lessonId: 'qa-lesson', courseId: base.hematologyCourseId, signedIn: true, onReading() {} }));
}
for (let i = 0; i < 3; i++) {
  const exercise = lessons[i].selfCheck, qs = exercise.stages.flatMap(s => s.questions), answers = Object.fromEntries(qs.map(q => [q.id, q.kind === 'open' ? 'Мой самостоятельный ответ' : q.correct]));
  assert.throws(() => service.gradeSelfCheck(exercise, { ...answers, [qs.at(-1).id]: ' ' }), /INCOMPLETE/);
  const r = service.gradeSelfCheck(exercise, answers), publicExercise = publicCourse.modules[0].lessons[i].selfCheck;
  const before = render(publicExercise), after = render(publicExercise, { id: 'attempt1', createdAt: '2026-12-18T00:00:00Z', ...r }, [{ id: 'attempt1', createdAt: '2026-12-18T00:00:00Z', ...r }]);
  assert.ok(before.includes('<textarea') && !before.includes(data.module1Practice[i].stage.questions[0].explanation.split('\n\n')[0]));
  assert.ok(after.includes('Мой самостоятельный ответ') && data.module1Practice[i].stage.questions[0].rubric.every(text => after.includes(text)));
  if (i === 0) { assert.equal(r.total, 5); assert.ok(after.includes(' / 5') && before.includes(data.module1Practice[0].stage.image.url)); }
  else if (documentKeys.has(i)) {
    const keys = documentKeys.get(i);
    const test = exercise.stages[0];
    assert.equal(test.questions.length, 5);
    assert.deepEqual(test.questions.map(q => q.correct), keys);
    assert.deepEqual(qs.map(q => q.number), [1, 2, 3, 4, 5, 6]);
    assert.equal(new Set(exercise.reading.map(r => r.url)).size, 2);
    const form = render(publicExercise, null, [], 0);
    assert.equal((form.match(/type="radio"/g) ?? []).length, 20);
    assert.ok(test.questions.every(q => !form.includes(q.explanation) && after.includes(q.explanation)));
    assert.ok(after.includes(' / 5') && r.review.at(-1).isCorrect === null);
    for (let mask = 0; mask < 32; mask++) {
      const input = { ...answers };
      const expected = keys.filter((_, j) => mask & (1 << j)).length;
      test.questions.forEach((q, j) => { input[q.id] = mask & (1 << j) ? keys[j] : (keys[j] + 1) % 4; });
      const grade = service.gradeSelfCheck(exercise, input);
      assert.deepEqual([grade.correct, grade.total, grade.score], [expected, 5, expected * 20]);
    }
    const old = structuredClone(fixture);
    const authored = old.modules[0].lessons[i];
    authored.selfCheck = { ...structuredClone(exercise), stages: [structuredClone(data.module1Practice[i].stage)], reading: [], instructions: 'Авторская инструкция' };
    authored.selfCheck.stages[0].questions[0].prompt = 'Вопрос автора';
    authored.title = 'Уточнённое название урока';
    const upgraded = attach(old).modules[0].lessons[i].selfCheck;
    assert.equal(upgraded.stages.length, 2);
    assert.equal(upgraded.stages[1].questions[0].prompt, 'Вопрос автора');
    assert.ok(upgraded.instructions.includes('Авторская инструкция'));
    assert.deepEqual(attach(structuredClone(old)), old);
  }
  else { assert.equal(r.total, 0); assert.ok(!after.includes(' / 0') && !after.includes('0 из 0') && !after.includes('0%') && after.includes('Разбор сохранён') && !after.includes('выполнены верно')); }
}
check(true, 'three response forms hide feedback until submission and restore answers with the correct scored or written-only presentation');

const root = resolve('dist/server'), paths = ['index.js', ...(await readdir(root, { recursive: true })).filter(p => /\.m?js$/.test(p) && p !== 'index.js')];
const mf = new Miniflare({ modules: paths.map(p => ({ type: 'ESModule', path: resolve(root, p) })), modulesRoot: root, compatibilityDate: '2026-05-15', compatibilityFlags: ['nodejs_compat'], d1Databases: ['DB'], r2Buckets: ['BUCKET'], cf: false });
try {
  const db = await mf.getD1Database('DB');
  for (const file of (await readdir('drizzle')).filter(f => f.endsWith('.sql')).sort()) for (const sql of (await readFile('drizzle/' + file, 'utf8')).split('--> statement-breakpoint')) if (sql.trim()) await db.prepare(sql.trim()).run();
  const saved = structuredClone(fixture); saved.commerce.published = true;
  await db.prepare('INSERT INTO courses (id,owner_id,data,revision,updated_at) VALUES (?,?,?,?,?)').bind(base.hematologyCourseId, 'qa-owner', JSON.stringify(saved), 1, new Date().toISOString()).run();
  async function request(path, method = 'GET', body, user = 'qa-learner') {
    const response = await mf.dispatchFetch('https://academy.test/api/' + path + (path.includes('?') ? '&' : '?') + 'courseId=' + base.hematologyCourseId, { method, headers: { ...(user ? { 'oai-authenticated-user-id': user, 'oai-authenticated-user-email': user + '@example.test' } : {}), ...(body ? { 'Content-Type': 'application/json', Origin: 'https://academy.test' } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: response.status, data: await response.json() };
  }
  const state = (await request('state')).data;
  check(state.course.modules[0].lessons.every(l => l.selfCheck.stages.at(-1).questions[0].kind === 'open'), 'the real state API serves all three new tasks without changing lesson IDs');
  for (const l of lessons) {
    const qs = l.selfCheck.stages.flatMap(s => s.questions), answers = Object.fromEntries(qs.map(q => [q.id, q.kind === 'open' ? 'Сохранённый ответ слушателя' : q.correct]));
    const empty = await request('self-check?lessonId=' + l.id); assert.equal(empty.data.latest, null);
    assert.equal((await request('self-check', 'POST', { lessonId: l.id, answers: {} })).status, 400);
    const submit = await request('self-check', 'POST', { lessonId: l.id, answers }); assert.equal(submit.status, 200);
    if (documentKeys.has(lessons.indexOf(l))) {
      assert.deepEqual([submit.data.correct, submit.data.total, submit.data.score], [5, 5, 100]);
      assert.ok(submit.data.review.slice(0, 5).every(q => q.isCorrect && q.explanation));
      assert.equal(submit.data.review.at(-1).isCorrect, null);
    }
    const history = await request('self-check?lessonId=' + l.id); assert.equal(history.data.history.length, 1);
    assert.equal(history.data.latest.answers[qs.at(-1).id], 'Сохранённый ответ слушателя'); assert.ok(history.data.latest.review.at(-1).rubric.length);
    if (submit.data.total === 0) { assert.equal(history.data.bestScore, null); assert.equal(history.data.history[0].score, 0); }
    assert.equal((await request('self-check?lessonId=' + l.id, 'GET', undefined, 'qa-outsider')).data.history.length, 0);
    assert.equal((await request('self-check?lessonId=' + l.id, 'GET', undefined, null)).status, 401);
  }
  check(true, 'each task requires a complete response, stores it privately and restores review without invalid zero-denominator scores');
  const owner = (await request('state', 'GET', undefined, 'qa-owner')).data;
  check((await request('course', 'PUT', { course: owner.course, revision: owner.revision }, 'qa-owner')).status === 200, 'the author can save the complete enriched course');
  const reloaded = (await request('state')).data;
  check(reloaded.course.modules[0].lessons.every((l, i) => l.selfCheck.stages.filter(s => s.id === data.module1Practice[i].stage.id).length === 1), 'reopening a saved course retains exactly one copy of every new task');
} finally { await mf.dispose(); }
console.log(`${checks} module one practice checks passed.`);
