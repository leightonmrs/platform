import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from 'typescript';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';
const nativeRequire=createRequire(import.meta.url);
function compile(path,overrides={}){const out=ts.transpileModule(readFileSync(path,'utf8'),{fileName:path,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,m={exports:{}};new Function('require','module','exports',out)(name=>overrides[name]??nativeRequire(name),m,m.exports);return m.exports;}
const course=compile('app/course.ts'),flow=compile('app/self-check-flow.ts'),version=compile('app/content-version.ts');
const service=compile('app/self-check-service.ts',{'./self-check-flow':flow,'./content-version':version}),data41=compile('app/self-check-lesson41-data.ts'),exercise=data41.lesson41SelfCheck;
const defaults=compile('app/self-check-data.ts',{'./course':course,'./self-check-lesson33-data':compile('app/self-check-lesson33-data.ts',{'./course':course}),...Object.fromEntries([12,13,14,22,23,24,31,32,34,41,42,43,44,51,52,53,54,61,62,63,64].map(n=>['./self-check-lesson'+n+'-data',compile('app/self-check-lesson'+n+'-data.ts')]))});
const schema=compile('app/validation.ts',{'./course':course}).courseSchema;
const questions=exercise.stages.flatMap(s=>s.questions),keys=[1,0,2,1,2,0,1],answers=Object.fromEntries(keys.map((v,i)=>['pcr41-q'+(i+1),v]));
let checks=0;function check(ok,label){assert.ok(ok,label);checks++;console.log('PASS',label);}
check(questions.length===7&&questions.every((q,i)=>q.options.length===3&&q.correct===keys[i]),'seven source questions retain the key Б А В Б В А Б');
check(exercise.stages.map(s=>s.questions.length).join(',')==='4,2,1','graph, data and draft-record questions retain source order');
check(questions[3].image.url==='/self-check/pcr-instrument-lesson-4-1.png'&&readFileSync('public'+questions[3].image.url).readUInt32BE(16)===1600,'question four retains the source graph at full width');
check(JSON.stringify(exercise.stages[2].table)===JSON.stringify({headers:['Запись','Позиция','Код пробы'],rows:[['Карта образцов','05','У-06'],['Рабочий лист','05','У-07']]}),'both conflicting draft codes remain unchanged');
const times=['0:00–0:48','0:48–1:45','1:45–2:50','2:50–3:45','3:45–5:00 и 5:57–6:56','5:00–5:57','6:56–7:30'];
check(questions.every((q,i)=>q.reference==='По сценарию — '+times[i]&&!q.explanation.includes('По сценарию')),'all seven scenario timecodes are retained');
for(let mask=0;mask<128;mask++){const input=Object.fromEntries(keys.map((v,i)=>['pcr41-q'+(i+1),(mask&(1<<i))?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),n=keys.filter((_,i)=>mask&(1<<i)).length;assert.equal(r.correct,n);assert.equal(r.total,7);assert.equal(r.score,Math.round(n/7*100));assert.equal(r.message,exercise.resultMessages.find(m=>n>=m.minCorrect).text);}
check(true,'all answer combinations produce exact source points and recommendations');
const first=Object.fromEntries(Object.entries(answers).slice(0,4));
check(!flow.canOpenSelfCheckStage(exercise,{},1)&&flow.canOpenSelfCheckStage(exercise,first,1)&&!flow.canOpenSelfCheckStage(exercise,first,2)&&!flow.canOpenSelfCheckStage(exercise,{...first,'pcr41-q5':2},2)&&flow.canOpenSelfCheckStage(exercise,{...first,'pcr41-q5':2,'pcr41-q6':0},2),'draft table stays locked until both data questions have answers');
for(const invalid of [undefined,3,'1'])assert.throws(()=>service.gradeSelfCheck(exercise,{...answers,'pcr41-q4':invalid}),/INCOMPLETE/);check(true,'graph question requires a valid explicit choice');
const c=structuredClone(course.initialCourse),target=course.allLessons(c).find(l=>l.id===data41.lesson41Id);target.title='Знакомство с прибором';target.body='Авторский конспект';target.videoUrl='https://example.test/instrument41.mp4';const resources=JSON.stringify(target.resources);defaults.attachDefaultSelfCheck(c,'main');
check(target.selfCheck.id===exercise.id&&target.body==='Авторский конспект'&&target.videoUrl.endsWith('instrument41.mp4')&&JSON.stringify(target.resources)===resources,'stable lesson l7 keeps text, video and resources');
const disabled=structuredClone(c);course.allLessons(disabled).find(l=>l.id===target.id).selfCheck=null;defaults.attachDefaultSelfCheck(disabled,'main');check(course.allLessons(disabled).find(l=>l.id===target.id).selfCheck===null,'explicit author removal remains respected');
const edited=structuredClone(c),authored=course.allLessons(edited).find(l=>l.id===target.id).selfCheck;authored.title='Редакция автора';defaults.attachDefaultSelfCheck(edited,'main');check(authored.title==='Редакция автора','existing author exercise is not overwritten');
const other=structuredClone(c);delete course.allLessons(other).find(l=>l.id===target.id).selfCheck;defaults.attachDefaultSelfCheck(other,'other-course');check(!course.allLessons(other).find(l=>l.id===target.id).selfCheck,'default is confined to the main course');
const publicExercise=course.allLessons(course.hideAnswerKeys(structuredClone(c))).find(l=>l.id===target.id).selfCheck;
check(publicExercise.stages.flatMap(s=>s.questions).every(q=>!('correct'in q)&&!('explanation'in q)),'learner transport hides all source answers and explanations');
function renderAt(stage,result=null){const states=[stage,answers,result,[],false,false,''];let i=0;const hooks={...React,useState(){return [states[i++],()=>{}];},useEffect(){},useRef(){return {current:null};}};const C=compile('app/self-check.tsx',{'react':hooks,'./self-check-flow':flow}).default;return renderToStaticMarkup(React.createElement(C,{exercise:publicExercise,lessonId:target.id,courseId:'main',signedIn:false,onReading(){}}));}
const initial=renderAt(0),records=renderAt(1),drafts=renderAt(2);
check((initial.match(/type="radio"/g)??[]).length===12&&initial.includes(questions[3].image.url)&&initial.includes('Увеличить график')&&!initial.includes('У-07'),'first stage presents four questions and accessible graph enlargement');
check((records.match(/type="radio"/g)??[]).length===6&&!records.includes('<table')&&!records.includes(questions[3].image.url),'second stage presents the two source research-data questions');
check((drafts.match(/type="radio"/g)??[]).length===3&&drafts.includes('<caption>Черновые записи запуска S-036</caption>')&&drafts.includes('У-06')&&drafts.includes('У-07'),'final stage shows the source table and mismatch question');
for(const n of [0,4,5,6,7]){const input=Object.fromEntries(keys.map((v,i)=>['pcr41-q'+(i+1),i<n?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),review=renderAt(2,{id:'saved',createdAt:'2026-12-04T00:00:00Z',...r});assert.ok(review.includes(r.message)&&questions.every(q=>review.includes(q.explanation)&&review.includes(q.reference))&&review.includes(questions[3].image.url)&&review.includes('Черновые записи запуска S-036'));}
check(true,'review retains graph, draft table and all source feedback at every score boundary');
const saved=schema.parse(c);check(await version.contentVersion(course.allLessons(saved).find(l=>l.id===target.id).selfCheck)===await version.contentVersion(exercise),'author JSON roundtrip retains graph, table captions and exercise version');
console.log(`${checks} lesson 4.1 checks passed.`);
