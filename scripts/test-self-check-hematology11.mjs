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
  const out = ts.transpileModule(readFileSync(path, 'utf8'), { fileName: path, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  const m = { exports: {} };
  new Function('require', 'module', 'exports', out)(name => overrides[name] ?? require(name), m, m.exports);
  return m.exports;
}
let checks = 0;
function check(ok, label) { assert.ok(ok, label); checks++; console.log('PASS', label); }
const model = compile('app/course.ts');
const data = compile('app/self-check-hematology-data.ts', { './course': model });
const flow = compile('app/self-check-flow.ts'), version = compile('app/content-version.ts');
const service = compile('app/self-check-service.ts', { './self-check-flow': flow, './content-version': version });
const schema = compile('app/validation.ts', { './course': model }).courseSchema;
const exercise = data.hematologyLesson11SelfCheck, questions = exercise.stages.flatMap(s => s.questions);
const keys = [3, 0, 3, 2, 1];
const answers = Object.fromEntries(questions.map((q, i) => [q.id, i < 5 ? keys[i] : `Мой письменный ответ ${i}`]));
check(questions.length === 7 && questions.slice(0, 5).every((q, i) => q.options.length === 4 && q.correct === keys[i]), 'source test has five four-option questions and key Г А Г В Б');
check(questions.slice(5).every(q => q.kind === 'open' && q.rubric.length === 3), 'both source practical tasks accept written answers with complete model answers');
check(exercise.durationLabel === 'Без ограничения времени' && !exercise.resultMessages, 'self-check has no invented timer or passing bands');
const figure = readFileSync('public/self-check/hematology-cells-lesson-1-1.png');
check(createHash('sha256').update(figure).digest('hex') === 'f757e1ddd9f6d204f5555a6c495d0fc797a280c549ead3d4f8590520e42f726e', 'original document figure is preserved byte-for-byte');
for (let code = 0; code < 1024; code++) {
  const input = { ...answers }; let n = code, correct = 0;
  for (let i = 0; i < 5; i++) { const selected = n % 4; n = Math.floor(n / 4); input[questions[i].id] = selected; if (selected === keys[i]) correct++; }
  const result = service.gradeSelfCheck(exercise, input);
  assert.equal(result.correct, correct); assert.equal(result.total, 5); assert.equal(result.score, correct * 20);
  assert.ok(result.review.slice(5).every(q => q.isCorrect === null));
}
check(true, 'all 1024 test combinations score only the five automated questions');
for (const invalid of ['', '   ', undefined, 1]) assert.throws(() => service.gradeSelfCheck(exercise, { ...answers, [questions[5].id]: invalid }), /INCOMPLETE/);
check(true, 'submission requires both written tasks to be filled in');
check(!flow.canOpenSelfCheckStage(exercise, {}, 1) && flow.canOpenSelfCheckStage(exercise, answers, 1), 'practice opens after the five test questions');

const authored = { title: 'Гематологические исследования - 120 часов', subtitle: '', organization: model.PLATFORM_NAME, author: 'Учебная редакция', level: 'Базовый уровень', passScore: 80, commerce: { priceKzt: 0, paymentUrl: '', published: false, category: 'Лабораторная диагностика' }, modules: [{ id: 'hematology-module-1', title: '1. Основы лабораторной гематологии', description: '', lessons: [{ id: data.hematologyLesson11Id, title: '1.1 Клетки периферической крови', type: 'reading', minutes: 5, body: 'Авторский конспект', videoUrl: 'https://example.test/lecture.mp4', videoAutoplay: true, resources: [{ id: 'resource1', title: 'Конспект', url: 'https://example.test/notes.pdf', kind: 'file' }], questions: [] }] }] };
const enriched = data.attachHematologySelfChecks(structuredClone(authored), data.hematologyCourseId);
const attached = enriched.modules[0].lessons[0], { selfCheck, ...unchanged } = attached;
check(JSON.stringify(unchanged) === JSON.stringify(authored.modules[0].lessons[0]) && !enriched.commerce.published, 'lesson text, media, resources, order and course draft status remain unchanged');
check(selfCheck.id === exercise.id && selfCheck !== exercise, 'stable course and lesson IDs attach an independent exercise copy');
for (const courseId of ['main', 'another-course']) check(!data.attachHematologySelfChecks(structuredClone(authored), courseId).modules[0].lessons[0].selfCheck, `other course ${courseId} receives no hematology exercise`);
const differentLesson = structuredClone(authored); differentLesson.modules[0].lessons[0].id = 'different-lesson';
check(!data.attachHematologySelfChecks(differentLesson, data.hematologyCourseId).modules[0].lessons[0].selfCheck, 'same title with another stable lesson ID is not changed');
for (const saved of [null, { ...exercise, title: 'Редакция автора' }]) {
  const edited = structuredClone(authored); edited.modules[0].lessons[0].selfCheck = saved;
  assert.equal(data.attachHematologySelfChecks(edited, data.hematologyCourseId).modules[0].lessons[0].selfCheck, saved);
}
check(true, 'saved author edits and explicit removal are respected');
check(await version.contentVersion(schema.parse(enriched).modules[0].lessons[0].selfCheck) === await version.contentVersion(exercise), 'author save roundtrip preserves the complete exercise');
const publicExercise = model.hideAnswerKeys(structuredClone(enriched)).modules[0].lessons[0].selfCheck;
check(publicExercise.stages.flatMap(s => s.questions).every(q => !('correct' in q) && !('explanation' in q) && !('rubric' in q)), 'learner state contains no answer keys, model answers or rubric');
function render(stage, result = null) {
  const values = [stage, answers, result, [], false, false, '']; let index = 0;
  const hooks = { ...React, useState() { return [values[index++], () => {}]; }, useEffect() {}, useRef() { return { current: null }; } };
  const UI = compile('app/self-check.tsx', { react: hooks, './self-check-flow': flow }).default;
  return renderToStaticMarkup(React.createElement(UI, { exercise: publicExercise, lessonId: data.hematologyLesson11Id, courseId: data.hematologyCourseId, signedIn: true, onReading() {} }));
}
const testHtml = render(0), practiceHtml = render(1);
check((testHtml.match(/type="radio"/g) ?? []).length === 20 && !testHtml.includes(questions[0].explanation), 'test shows all twenty choices without worked explanations');
check((practiceHtml.match(/<textarea/g) ?? []).length === 2 && practiceHtml.includes(questions[5].image.url) && !practiceHtml.includes(questions[5].explanation), 'practice shows two text fields and original figure without model answers');
const graded = service.gradeSelfCheck(exercise, answers);
const reviewHtml = render(1, { id: 'qa-result', createdAt: '2026-12-16T10:00:00Z', ...graded });
check(reviewHtml.includes(' / 5') && questions.every(q => reviewHtml.includes(q.explanation)) && questions.slice(5).every(q => q.rubric.every(r => reviewHtml.includes(r))), 'results show score out of five, all explanations and practical criteria');

// Use a fresh local database: never modify the live course or its audience in tests.
const root = resolve('dist/server'), paths = ['index.js', ...(await readdir(root, { recursive: true })).filter(p => /\.m?js$/.test(p) && p !== 'index.js')];
const mf = new Miniflare({ modules: paths.map(p => ({ type: 'ESModule', path: resolve(root, p) })), modulesRoot: root, compatibilityDate: '2026-05-15', compatibilityFlags: ['nodejs_compat'], d1Databases: ['DB'], r2Buckets: ['BUCKET'], cf: false });
try {
  const db = await mf.getD1Database('DB');
  for (const f of (await readdir('drizzle')).filter(f => f.endsWith('.sql')).sort()) for (const sql of (await readFile('drizzle/' + f, 'utf8')).split('--> statement-breakpoint')) if (sql.trim()) await db.prepare(sql.trim()).run();
  await db.prepare('INSERT INTO courses (id,owner_id,data,revision,updated_at) VALUES (?,?,?,?,?)').bind(data.hematologyCourseId, 'hematology-owner', JSON.stringify(authored), 2, new Date().toISOString()).run();
  const owner = { 'oai-authenticated-user-id': 'hematology-owner', 'oai-authenticated-user-email': 'owner@example.test' };
  const learner = { 'oai-authenticated-user-id': 'hematology-learner', 'oai-authenticated-user-email': 'learner@example.test' };
  const outsider = { 'oai-authenticated-user-id': 'hematology-outsider', 'oai-authenticated-user-email': 'outsider@example.test' };
  async function request(path, method = 'GET', body, user = learner) {
    const response = await mf.dispatchFetch('https://academy.test/api/' + path + (path.includes('?') ? '&' : '?') + 'courseId=' + data.hematologyCourseId, { method, headers: { ...user, ...(body ? { 'Content-Type': 'application/json', Origin: 'https://academy.test' } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: response.status, data: await response.json() };
  }
  const ownerState = await request('state', 'GET', undefined, owner);
  check(ownerState.status === 200 && ownerState.data.course.modules[0].lessons[0].selfCheck.id === exercise.id, 'real state API attaches the hematology exercise to the existing draft');
  check((await request('state')).status === 404, 'adding a self-check does not publish the draft to learners');
  const published = structuredClone(authored); published.commerce.published = true;
  await db.prepare('UPDATE courses SET data=? WHERE id=?').bind(JSON.stringify(published), data.hematologyCourseId).run();
  const state = await request('state');
  check(state.status === 200 && state.data.course.modules[0].lessons[0].selfCheck.stages.flatMap(s => s.questions).every(q => !('correct' in q) && !('explanation' in q) && !('rubric' in q)), 'published fixture exposes questions while keeping all answers private');
  const historyPath = 'self-check?lessonId=' + data.hematologyLesson11Id;
  check((await request(historyPath)).data.latest === null, 'new learner has no feedback before submission');
  check((await request('self-check', 'POST', { lessonId: data.hematologyLesson11Id, answers: { ...answers, [questions[6].id]: '' } })).status === 400, 'API rejects an incomplete practical task');
  const submitted = await request('self-check', 'POST', { lessonId: data.hematologyLesson11Id, answers });
  check(submitted.status === 200 && submitted.data.correct === 5 && submitted.data.total === 5 && submitted.data.review.length === 7 && submitted.data.review[5].isCorrect === null, 'API grades five choices and returns both practical model answers after submission');
  const history = await request(historyPath);
  check(history.data.history.length === 1 && history.data.latest.answers[questions[5].id] === answers[questions[5].id] && history.data.latest.correct === 5, 'submitted written answers, result and review restore on a later request');
  check((await request(historyPath, 'GET', undefined, outsider)).data.history.length === 0, 'attempts are private to the learner');
  check((await request(historyPath, 'GET', undefined, {})).status === 401, 'anonymous users cannot read exercise attempts');
  check(!(await request('state')).data.completed.includes(data.hematologyLesson11Id), 'formative exercise does not change existing lesson completion rules');
  const saved = await request('course', 'PUT', { course: ownerState.data.course, revision: ownerState.data.revision }, owner);
  check(saved.status === 200, 'author editor can save the imported test and both written tasks');
} finally { await mf.dispose(); }
console.log(`${checks} hematology lesson 1.1 checks passed.`);
