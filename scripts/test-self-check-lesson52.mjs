import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from 'typescript';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';
const nativeRequire=createRequire(import.meta.url);
function compile(path,overrides={}){const out=ts.transpileModule(readFileSync(path,'utf8'),{fileName:path,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,m={exports:{}};new Function('require','module','exports',out)(name=>overrides[name]??nativeRequire(name),m,m.exports);return m.exports;}
const course=compile('app/course.ts'),flow=compile('app/self-check-flow.ts'),version=compile('app/content-version.ts');
const service=compile('app/self-check-service.ts',{'./self-check-flow':flow,'./content-version':version}),data52=compile('app/self-check-lesson52-data.ts'),exercise=data52.lesson52SelfCheck;
const defaults=compile('app/self-check-data.ts',{'./course':course,'./self-check-lesson33-data':compile('app/self-check-lesson33-data.ts',{'./course':course}),...Object.fromEntries([12,13,14,22,23,24,31,32,34,41,42,43,44,51,52,53,54,61,62,63,64].map(n=>['./self-check-lesson'+n+'-data',compile('app/self-check-lesson'+n+'-data.ts')]))});
const schema=compile('app/validation.ts',{'./course':course}).courseSchema;
const questions=exercise.stages.flatMap(s=>s.questions),keys=[1,2,0,2,1,0,1,2],answers=Object.fromEntries(keys.map((v,i)=>['pcr52-q'+(i+1),v]));
let checks=0;function check(ok,label){assert.ok(ok,label);checks++;console.log('PASS',label);}
check(questions.length===8&&questions.every((q,i)=>q.options.length===3&&q.correct===keys[i]),'eight source questions retain the key Б В А В Б А Б В');
check(exercise.stages.map(s=>s.questions.length).join(',')==='2,4,2','series controls precede individual-sample and series-wide decisions');
const {createHash}=await import('node:crypto');
check(questions[1].image.url==='/self-check/pcr-validity-lesson-5-2.png'&&createHash('sha256').update(readFileSync('public'+questions[1].image.url)).digest('hex')==='0f599df9bb254c73b8a6f6a411ca49ef55af3d84ace6730c77f9ed9d19d4ac16','question two retains the byte-identical source graph');
check(JSON.stringify(exercise.stages[1].table)===JSON.stringify({headers:['Проба','Сигнал мишени','Сигнал ВК'],rows:[['У-41','Соответствует критерию','Соответствует критерию'],['У-42','Отсутствует','Соответствует критерию'],['У-43','Отсутствует','Отсутствует']]}),'S-057 sample and internal-control signals match the source');
check(JSON.stringify(exercise.stages[2].table)===JSON.stringify({headers:['Проба','Сигнал мишени','Сигнал ВК'],rows:[['У-51','Соответствует критерию','Соответствует критерию'],['У-52','Отсутствует','Соответствует критерию']]})&&exercise.stages[2].body.includes('У К− появился целевой сигнал'),'S-058 retains the common-control deviation alongside both sample rows');
check(!exercise.resultMessages&&questions.every(q=>!q.reference)&&exercise.durationLabel==='Около 10 минут','source duration is retained without invented bands or timecodes');
for(let mask=0;mask<256;mask++){const input=Object.fromEntries(keys.map((v,i)=>['pcr52-q'+(i+1),(mask&(1<<i))?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),n=keys.filter((_,i)=>mask&(1<<i)).length;assert.equal(r.correct,n);assert.equal(r.total,8);assert.equal(r.score,Math.round(n/8*100));assert.ok(!('message'in r));}
check(true,'all 256 combinations produce exact scores out of eight');
const first=Object.fromEntries(Object.entries(answers).slice(0,2)),throughFive=Object.fromEntries(Object.entries(answers).slice(0,5));
check(!flow.canOpenSelfCheckStage(exercise,{'pcr52-q1':1},1)&&flow.canOpenSelfCheckStage(exercise,first,1)&&!flow.canOpenSelfCheckStage(exercise,throughFive,2)&&flow.canOpenSelfCheckStage(exercise,answers,2),'series S-058 opens only after all S-057 questions are answered');
for(const invalid of [undefined,3,'2'])assert.throws(()=>service.gradeSelfCheck(exercise,{...answers,'pcr52-q2':invalid}),/INCOMPLETE/);check(true,'the positive-control graph requires a valid explicit response');
const c=structuredClone(course.initialCourse),target=course.allLessons(c).find(l=>l.id===data52.lesson52Id);target.title=exercise.title;target.body='Авторский конспект';target.videoUrl='https://example.test/validity52.mp4';target.videoAutoplay=true;const resources=JSON.stringify(target.resources);defaults.attachDefaultSelfCheck(c,'main');
check(target.title===exercise.title&&target.selfCheck.id===exercise.id&&target.body==='Авторский конспект'&&target.videoUrl.endsWith('validity52.mp4')&&target.videoAutoplay===true&&JSON.stringify(target.resources)===resources,'existing lesson title, text, video, autoplay and resources remain intact');
const disabled=structuredClone(c);course.allLessons(disabled).find(l=>l.id===target.id).selfCheck=null;defaults.attachDefaultSelfCheck(disabled,'main');check(course.allLessons(disabled).find(l=>l.id===target.id).selfCheck===null,'explicit author removal remains respected');
const edited=structuredClone(c),authored=course.allLessons(edited).find(l=>l.id===target.id).selfCheck;authored.title='Редакция автора';defaults.attachDefaultSelfCheck(edited,'main');check(authored.title==='Редакция автора','saved author exercises are not overwritten');
const other=structuredClone(c);delete course.allLessons(other).find(l=>l.id===target.id).selfCheck;defaults.attachDefaultSelfCheck(other,'another-course');check(!course.allLessons(other).find(l=>l.id===target.id).selfCheck,'the default is confined to the main course');
const publicExercise=course.allLessons(course.hideAnswerKeys(structuredClone(c))).find(l=>l.id===target.id).selfCheck;
check(publicExercise.stages.flatMap(s=>s.questions).every(q=>!('correct'in q)&&!('explanation'in q)),'initial learner payload excludes keys and worked explanations');
function renderAt(stage,result=null){const states=[stage,answers,result,[],false,false,''];let i=0;const hooks={...React,useState(){return [states[i++],()=>{}];},useEffect(){},useRef(){return {current:null};}};const C=compile('app/self-check.tsx',{'react':hooks,'./self-check-flow':flow}).default;return renderToStaticMarkup(React.createElement(C,{exercise:publicExercise,lessonId:target.id,courseId:'main',signedIn:false,onReading(){}}));}
const initial=renderAt(0),samples=renderAt(1),series=renderAt(2);
check((initial.match(/type="radio"/g)??[]).length===6&&initial.includes(questions[1].image.url)&&initial.includes('Увеличить график')&&!initial.includes('<table'),'first stage shows two questions and the source graph without premature sample tables');
check((samples.match(/type="radio"/g)??[]).length===12&&samples.includes('Серия S-057 · данные отдельных проб')&&samples.includes('В задании 6 используйте описанное в нём изменение условия')&&!samples.includes('У-51'),'all four S-057 questions share the table with an explicit question-six condition');
check((series.match(/type="radio"/g)??[]).length===6&&series.includes('Серия S-058 · данные отдельных проб')&&series.includes('У К− появился целевой сигнал')&&!series.includes('У-41'),'final stage presents the common-control deviation and the two final questions');
for(const n of [0,4,7,8]){const input=Object.fromEntries(keys.map((v,i)=>['pcr52-q'+(i+1),i<n?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),review=renderAt(2,{id:'saved',createdAt:'2026-12-06T00:00:00Z',...r});assert.ok(review.includes(' / 8')&&questions.every(q=>review.includes(q.explanation))&&review.includes(questions[1].image.url)&&review.includes('Серия S-057 · данные отдельных проб')&&review.includes('Серия S-058 · данные отдельных проб'));}
check(true,'completed review retains the graph, both tables and all eight source explanations');
const saved=schema.parse(c);check(await version.contentVersion(course.allLessons(saved).find(l=>l.id===target.id).selfCheck)===await version.contentVersion(exercise),'author JSON roundtrip preserves the source exercise version');
console.log(`${checks} lesson 5.2 checks passed.`);
