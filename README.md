# Институт Лабораторной Медицины КАМЛАБ

A Russian language learning platform with an editable multi-course catalogue and the existing PCR fundamentals course.

Features: author course editor, modules and lessons, YouTube/Vimeo or uploaded video, protected attachments, quizzes graded by the server, private notes, persistent individual progress, learner results, JSON export/import and a printable completion confirmation.

## Runtime

Vinext / React, Cloudflare D1 (`DB`) and R2 (`BUCKET`). Hosted sign-in and access are managed by Sites. The Site starts owner-private. On the first authenticated visit to the empty private Site, the owner initializes the course and becomes its author. Initialize the course before sharing. Author operations are checked against that stable user ID; learner data is scoped to the current signed-in user. Never trust identity headers from a direct public origin; hosted dispatch owns their injection.

## Content

Six modules contain eleven short, editable introductory texts and one ten-question quiz. These are starter teaching materials, not a full clinical training programme. Sources are linked in the lessons. No third-party videos are bundled. Add your own lecture recordings, course name, author and organization through the editor. The printable confirmation is not a continuing education credential.

Lesson 1.1 also includes staged self-check questions and the two-part situational case “Кому принадлежит результат ПЦР” from the supplied teaching documents. Learners write four open responses before submitting to reveal the worked solution. Submitted responses and earlier solutions are private and stored in D1, scoped to user, course, lesson and content version. Open responses receive no automatic grade. The server overlays default exercises on the existing main-course lesson without replacing its saved text or video; JSON exports and author saves preserve the exercises. Student state and initial server rendering omit model answers. `/api/case-study` returns the solution only after a saved submission. Migration 0003 adds the submissions table without changing existing records.

Lesson 1.2 includes six tasks from “Самопроверка по циклу ПЦР”, including the original primer diagram: event ordering, matching reaction participants to roles, two single-choice questions, a two-answer multiple-choice task and a written explanation. Tasks 1–5 each earn one point only when fully correct (maximum 5); task 6 reveals the two source criteria for manual comparison without an automatic grade. Mixed answers and explanations use the existing private, versioned self-check attempt storage. No new database migration is needed.

The lesson “Классическая ПЦР, ПЦР в реальном времени и обратная транскрипция” (stable lesson ID `l3`) includes five tasks from “Самопроверка по вариантам ПЦР”. Task 1 matches all four descriptions to method names for one point; tasks 2–4 are single-choice questions. The maximum automatic score is 4. Task 5 saves a written method name and reveals the source example plus three review criteria after submission. Results, answers, retry history and the best score use the existing user-private self-check storage.

The main PCR course places that lesson at the end of module 1. A one-time `layoutVersion` content update moves the existing lesson object and persists it using the current course revision, preserving custom lessons, uploads and personal records. The version is retained by author saves, so later author rearrangements are respected. Other course records are not reorganized.

The author-created lesson “От флуоресценции до графика” (`5d699120-c4ae-4c1e-b374-9c49e5597f0a`) includes five tasks from the lesson 1.4 self-check document. The original unannotated graph is shown with the questions; its original annotated counterpart is kept server-side and returned only for a valid submitted attempt. Both graphs support enlargement. Tasks 1–4 score a maximum of 4 points; the written comparison is saved for self-review using the source example and two criteria. Learner state and public client assets omit the annotated image. Author JSON export/import preserves it as a validated inline PNG.

The lesson “Путь образца и идентификация” includes the three-stage practical exercise “Проверьте записи об образце” from the supplied lesson 2.1 document. Learners enter written reasoning for all three tasks and choose a journal entry in the last task. Submission reveals the source model answers and one self-review criterion per task, without assigning an automatic grade to written reasoning. Private saved attempts restore both text and the selected entry. Choice-bearing submissions use a versioned envelope in the existing answers column; older case submissions remain compatible and no database migration is required. A one-time `layoutVersion: 2` update reuses a matching lesson or adds it at the start of module 2 with stable ID `pcr-sample-journey-identification`, preserving later author edits.

The existing lesson “Выбор материала для исследования” (`aa92f672-2ae1-483c-95e9-71a90a1f8498`) includes seven single-choice questions from the lesson 2.2 self-check document. Each correct answer earns one point, for a maximum of 7. After submission, learners see all seven source explanations and the original recommendation for scores 7, 5–6 or 0–4. Private attempts, retries and the best score use the existing self-check storage. The default attaches only when the main-course lesson has no saved exercise, preserving lesson text, video and explicit author removal. Optional score-based messages survive validated author export/import; older exercise versions and response formats stay unchanged.

The lesson “Доставка, хранение и критерии приемки” (`31bb1760-6dc2-490e-99b0-b4cea78d2cf1`) includes the seven single-choice questions and explanations from the lesson 2.3 document. The existing self-check flow awards up to 7 points, shows the original recommendation for scores 7, 5–6 or 0–4, saves private attempts and supports retries. It attaches to the existing lesson without replacing teaching materials or author customizations. No storage or grading changes are required.

The existing lesson about PCR laboratory layout (`f0a164d6-1472-44b9-be35-a2b0c1d74d42`) includes seven single-choice questions from the lesson 2.4 document. It uses the same private self-check flow: a maximum of 7 points, post-submission explanations, the three original score recommendations, saved attempts and retries. Lesson media, text, ordering and other exercises remain intact.

The author-renamed lesson “От первичной пробирки до элюата” (stable ID `l5`) includes the seven questions, explanations and score recommendations from lesson 3.1. Learners select one answer per question and submit to receive up to 7 points, review every answer and retry. Responses and history use the existing private, versioned self-check storage. The default preserves the current lesson text, video, attachments and author overrides.

The author-renamed lesson “Внутренний контроль и ингибирование” (stable ID `l6`) includes the seven lesson 3.2 questions in two stages. The original graph appears within question 6 and supports enlargement. The two supplied reading links remain clickable. Submission awards up to 7 points, reveals the original explanations and recommendations, and saves private retry history. Optional reading links are validated during author save without changing older exercise versions.

Lesson 3.3 “Положительные и отрицательные контроли” includes seven source questions, the original two-panel graph and per-question lecture timecodes in the worked review. A one-time `layoutVersion: 3` update reuses an existing lesson with that title or adds it immediately after the internal-control lesson (`l6`), preserving existing courses and later author edits. The same private self-check storage supports scoring out of 7 and retry history.

Lesson 3.4 “Реагенты и рабочая документация” (`dff75c7c-8f47-42d2-acec-b8e2c7d37c77`) includes seven source questions in three stages: package labels, the worksheet and the run journal. Both source tables are retained with their own captions. The journal opens after the worksheet question, preserving the document order. The fixed teaching date is 15 September 2027. Submission reveals the original explanations, scenario timecodes and score recommendations, with private attempts and retries. Optional table captions preserve existing exercise versions.

Lesson 4.1 “Знакомство с прибором” (`l7`) includes seven source questions in three stages: instrument signals, research data and conflicting draft sample records. Question 4 retains the original two-channel graph with accessible enlargement. The source table, explanations, scenario timecodes and score bands are preserved; server grading and private retry history use the existing self-check service. Existing lesson text, video and resources remain intact.

Lesson 4.2 “Создание файла исследования и карты образцов” (`l8`) includes seven source questions in three stages. The confirmed-position table opens after questions 1–3, followed by the draft control-role table for questions 5–7. Original source explanations, scenario timecodes and score bands appear after submission. Existing lesson media and resources are preserved; private attempts, restoration and retry history use the existing server service.

Lesson 4.3 “Проверка шаблона и запуск” (`3c1ad42a-f1e3-43df-84b2-8578fa0aefd0`) includes seven source questions and both source tables in three stages: template checks, position comparison and repeat verification before launch. The existing custom lesson keeps its text, video, resources and position in module 4. Source explanations, scenario timecodes and result bands appear after submission, with private saved attempts and retries.

Lesson 4.4 “Наблюдение за запуском и сохранение данных” (`281a9438-64a9-4830-b28c-784885d18671`) includes seven source questions in three stages: run statuses, the S-042 event log and saved materials. Both source tables preserve event times, series codes and the position-to-sample mapping. Source explanations, scenario timecodes and score recommendations appear after submission. The existing lesson text, video, resources and location remain unchanged; attempts and retries use the existing private server storage.

Lesson 5.1 self-check “Форма кривой, фон и пороговый цикл Cq/Ct” attaches to the existing lesson “Результат анализа и клинический вывод” (`l9`). Its eight source questions retain the two PNG graphs embedded in the document body, accessible enlargement and the per-question video timecodes. Three stages preserve the source order (3 + 1 + 4). Scores are out of 8; the source specifies no pass threshold or score bands. Existing lesson title, text, video and resources are retained, and private attempts use the existing self-check service.

Lesson 5.2 “Валидность серии и отдельного образца” (`l10`) includes eight source questions in three stages (2 + 4 + 2): series controls, individual samples in S-057 and the common-control deviation in S-058. The original positive-control graph and both source tables are retained. The changed condition for question 6 stays explicit beside the original S-057 table. Scores are out of 8 with source explanations after submission; no score bands, pass threshold or timecodes are invented. Existing lesson media and private attempt history use the established service.

Lesson 5.3 “Поздний сигнал и расхождение повторов” includes eight source questions, the original two-panel graph and the S-061 repeat table. A bounded `layoutVersion: 4` update reuses an existing exact-title lesson or adds it after `l10`, preserving all other lesson text, media and later author edits. The self-check has two stages (4 + 4), private attempts and scoring out of 8. No thresholds or timecodes are invented.

Lesson 5.4 “Качественное и количественное исследование” (`8d3f2949-f67c-4cdd-9d09-e8e752a53ea7`) includes eight source questions in two stages (4 + 4), the original calibration graph, the sample-result table and all three video review ranges. The existing lesson keeps its text, media and position. Private attempt history and scoring out of 8 use the established service; no score bands or pass threshold are invented.

Lesson 6.1 “Оформление лабораторного заключения” (`l11`) includes eight source questions in two stages (4 + 4), both original identification and report-preview figures, and four video review ranges. The existing authored lesson keeps its title, text, media, resources and position. Private attempts and scoring out of 8 use the established service; no result bands or pass threshold are invented.

Lesson 6.2 “Обсуждение результата с клиницистом” (`557293f7-5ac8-437a-9a03-f9f5e3fc95ce`) includes eight source questions in two stages (4 + 4), both original full-report/summary and B-214 report figures, and four video review ranges. The existing authored lesson retains its title, text, media, resources and position. Private attempts and scoring out of 8 use the established service; no result bands or pass threshold are invented.

Lesson 6.3 “Внутренний контроль качества и внешняя оценка” (`48e14640-ac44-44bd-8113-08a7fa3eb025`) includes eight source questions in two stages (4 + 4), the original IQC journal/chart and EQA report, and all three video review ranges. The authored lesson retains its text, video, resources and position. Private attempts and scoring out of 8 use the established service; the 95–105 interval remains explicitly educational, with no invented score bands or pass threshold.

Lesson 6.4 “Несоответствия и корректирующие действия” (`6b74cb63-34c8-4d01-9d6f-e7300f56f6b0`) includes eight source questions in three stages (4 + 2 + 2), the original full-report/summary comparison and the separate B-426 mobile-summary case for questions 7–8. All source explanations and three video review ranges appear after submission. The existing authored lesson retains its text, video, resources and position; private attempts and scoring out of 8 use the established service, without invented score bands or a pass threshold.

The “Итоговая аттестация” section contains the 20-question final test from `KAMLAB_Itogovyy_Test_20(1).docx`, all six source module groups and the original question 13 graph. Passing requires at least 16 correct answers out of 20. A persistent server-side run starts only on “Начать тест” and expires after 1,800 seconds. Individual choices are autosaved; refreshing or reopening retains the original deadline. Expiry grades only answers saved before the deadline, with omissions worth zero. Submitted results are immutable and duplicate requests are idempotent; explicit retries retain the best passing completion. Answer keys appear only after submission. The existing author editor preserves the timer, pass count and graph. A bounded `finalExamVersion: 1` content update adds the assessment to the main course without replacing its authored lessons or uploaded media. The schema-only `quiz_sessions` migration is applied by Sites before deployment.

Email/password accounts are available at `/auth` on the public Site. Registration creates a learner identity; it cannot claim existing author rights by matching an email. Existing ChatGPT users can explicitly add a password from their account page, retaining the same user ID, course ownership, progress, notes and attempts. Every protected endpoint recognizes durable email sessions as well as the original trusted provider. Cookies use `__Host-`, Secure, HttpOnly and SameSite=Lax; 256-bit random session tokens are stored only as SHA-256 hashes and expire after 30 days. Passwords use native scrypt with OWASP's 16 MiB configuration (`N=16384`, `r=8`, `p=5`) and independent salts. Password changes rotate the current session and revoke other sessions. Rate limits are stored in D1. Recovery is administrator assisted: only the platform owner can issue a 30-minute, single-use reset link, and completing it revokes old sessions. Email delivery and email verification are not configured; the administrator shares a recovery link after checking the learner's request. The additive `0005_nosy_santa_claus` migration leaves existing course and learner records intact.

Guest visitors can browse the public course catalogue and summaries. Opening any course, including a free course, requires an authenticated email or existing provider session. The server returns 401 for anonymous course-state requests and the catalogue marks course access as false until sign-in. Public HTML and the client bootstrap contain no default lesson text, video links, questions or model answers; deep lesson links retain their destination through sign-in. Existing learner records and author rights are unchanged.

## Development and validation

Use the Sites setup and build helpers. Generate migrations with `npm run db:generate`. After building, run:

```
node node_modules/typescript/bin/tsc --noEmit
node --import ./scripts/sites-env.mjs scripts/test-academy.mjs
node scripts/test-guest-gate.mjs
node scripts/test-auth-ui.mjs
node --import ./scripts/sites-env.mjs scripts/test-email-auth.mjs
node scripts/test-final-exam.mjs
node scripts/test-self-check.mjs
node scripts/test-self-check-lesson12.mjs
node scripts/test-self-check-lesson13.mjs
node scripts/test-self-check-lesson14.mjs
node scripts/test-self-check-lesson22.mjs
node scripts/test-self-check-lesson23.mjs
node scripts/test-self-check-lesson24.mjs
node scripts/test-self-check-lesson31.mjs
node scripts/test-self-check-lesson32.mjs
node scripts/test-self-check-lesson33.mjs
node scripts/test-self-check-lesson34.mjs
node scripts/test-self-check-lesson41.mjs
node scripts/test-self-check-lesson42.mjs
node scripts/test-self-check-lesson43.mjs
node scripts/test-self-check-lesson44.mjs
node scripts/test-self-check-lesson51.mjs
node scripts/test-self-check-lesson52.mjs
node scripts/test-self-check-lesson53.mjs
node scripts/test-self-check-lesson54.mjs
node scripts/test-self-check-lesson61.mjs
node scripts/test-self-check-lesson62.mjs
node scripts/test-self-check-lesson63.mjs
node scripts/test-self-check-lesson64.mjs
node scripts/test-course-layout.mjs
node scripts/test-case-study.mjs
node scripts/test-practicum-lesson21.mjs
```

The smoke suite runs the built Worker in an isolated Miniflare instance with disposable D1 and R2. It does not call the hosted Site or modify production data.

## Launch scope

This version supports multiple independent courses and native ChatGPT sign-in. Owners add draft courses, edit programmes, configure categories, set KZT prices, attach HTTPS payment links and publish courses. Free courses are accessible directly; paid course lessons, files, progress and certificates require an enrollment. A pending order does not grant access. A platform owner verifies receipt in the external payment service and confirms the order to grant access. No card data is collected and no payment is inferred from redirects. Payment-provider accounts, payment links, automatic payment webhooks, email marketing, custom domains, standalone password accounts and formal certificates are not configured. Long videos should use an external video host; single uploads are limited to 50 MB. Author changes require an explicit save. Quiz changes or a new pass threshold invalidate affected results. The current Site audience must be changed explicitly before inviting learners.

Course-specific lesson storage keys preserve existing PCR progress and notes while separating records from other courses, including imports with matching lesson IDs. Additive migration 0001 creates enrollments/orders and associates existing assets with the main course. Original curriculum and historical data are retained.
