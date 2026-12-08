import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from 'typescript';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';
const nativeRequire=createRequire(import.meta.url);
function compile(path,overrides={}){const out=ts.transpileModule(readFileSync(path,'utf8'),{fileName:path,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,m={exports:{}};new Function('require','module','exports',out)(name=>overrides[name]??nativeRequire(name),m,m.exports);return m.exports;}
const course=compile('app/course.ts'),flow=compile('app/self-check-flow.ts'),version=compile('app/content-version.ts');
const service=compile('app/self-check-service.ts',{'./self-check-flow':flow,'./content-version':version}),data34=compile('app/self-check-lesson34-data.ts'),exercise=data34.lesson34SelfCheck;
const defaults=compile('app/self-check-data.ts',{'./course':course,'./self-check-lesson33-data':compile('app/self-check-lesson33-data.ts',{'./course':course}),...Object.fromEntries([12,13,14,22,23,24,31,32,34,41,42,43,44,51,52,53,54,61,62,63,64].map(n=>['./self-check-lesson'+n+'-data',compile('app/self-check-lesson'+n+'-data.ts')]))});
const schema=compile('app/validation.ts',{'./course':course}).courseSchema;
const questions=exercise.stages.flatMap(s=>s.questions),keys=[2,1,0,2,1,1,0],answers=Object.fromEntries(keys.map((v,i)=>['pcr34-q'+(i+1),v]));
let checks=0;function check(ok,label){assert.ok(ok,label);checks++;console.log('PASS',label);}
check(questions.length===7&&questions.every((q,i)=>q.options.length===3&&q.correct===keys[i]),'seven source questions retain the key В Б А В Б Б А');
check(exercise.stages.length===3&&exercise.stages.map(s=>s.questions.length).join(',')==='4,1,2','label, worksheet and journal tasks retain the source order');
check(JSON.stringify(exercise.stages[0].table)===JSON.stringify({headers:['Поле','Упаковка 1','Упаковка 2'],rows:[['REF','K-01','K-01'],['LOT','L-214','L-215'],['EXP','31.08.2027','30.09.2027']]}),'both package labels match the document exactly');
check(exercise.stages[2].table.rows[1].join('|')==='S-034|K-01|L-215|К+ и К− соответствуют критериям'&&exercise.stages[2].table.rows[2].join('|')==='S-035|K-01|L-215|У К− появился целевой сигнал','journal preserves the lot links and deviation record');
check(questions[1].prompt.includes('15.09.2027')&&exercise.stages[0].body.includes('15.09.2027'),'expiry question uses the fixed teaching date');
const times=['0:48–1:49','0:48–1:49 и 1:49–2:53','1:49–2:53 и 6:01–7:04','2:53–3:50','3:50–5:02','5:02–6:01','5:02–6:01'];
check(questions.every((q,i)=>q.reference==='По сценарию — '+times[i]&&!q.explanation.includes('По сценарию')),'all seven scenario timecodes are retained');
for(let mask=0;mask<128;mask++){const input=Object.fromEntries(keys.map((v,i)=>['pcr34-q'+(i+1),(mask&(1<<i))?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),n=keys.filter((_,i)=>mask&(1<<i)).length;assert.equal(r.correct,n);assert.equal(r.total,7);assert.equal(r.score,Math.round(n/7*100));assert.equal(r.message,exercise.resultMessages.find(m=>n>=m.minCorrect).text);}
check(true,'all answer combinations produce the source score and recommendation');
const first=Object.fromEntries(Object.entries(answers).slice(0,4));
check(!flow.canOpenSelfCheckStage(exercise,{},1)&&flow.canOpenSelfCheckStage(exercise,first,1)&&!flow.canOpenSelfCheckStage(exercise,first,2)&&flow.canOpenSelfCheckStage(exercise,{...first,'pcr34-q5':1},2),'journal remains locked until the worksheet question has an answer');
for(const invalid of [undefined,3,'1'])assert.throws(()=>service.gradeSelfCheck(exercise,{...answers,'pcr34-q6':invalid}),/INCOMPLETE/);check(true,'journal question requires a valid choice before submission');
const c=structuredClone(course.initialCourse),target={...structuredClone(c.modules[0].lessons[0]),id:data34.lesson34Id,title:'Реагенты и рабочая документация',body:'Авторский конспект',videoUrl:'https://example.test/reagents34.mp4'};c.modules[2].lessons.push(target);const resources=JSON.stringify(target.resources);defaults.attachDefaultSelfCheck(c,'main');
check(target.selfCheck.id===exercise.id&&target.body==='Авторский конспект'&&target.videoUrl.endsWith('reagents34.mp4')&&JSON.stringify(target.resources)===resources,'existing lesson keeps text, video and resources');
const disabled=structuredClone(c);course.allLessons(disabled).find(l=>l.id===target.id).selfCheck=null;defaults.attachDefaultSelfCheck(disabled,'main');check(course.allLessons(disabled).find(l=>l.id===target.id).selfCheck===null,'explicit author removal remains respected');
const other=structuredClone(c);delete course.allLessons(other).find(l=>l.id===target.id).selfCheck;defaults.attachDefaultSelfCheck(other,'other-course');check(!course.allLessons(other).find(l=>l.id===target.id).selfCheck,'default is confined to the main course');
const publicExercise=course.allLessons(course.hideAnswerKeys(structuredClone(c))).find(l=>l.id===target.id).selfCheck;
check(publicExercise.stages.flatMap(s=>s.questions).every(q=>!('correct'in q)&&!('explanation'in q)),'learner transport hides the source answers and explanations');
function renderAt(stage,result=null){const states=[stage,answers,result,[],false,false,''];let i=0;const hooks={...React,useState(){return [states[i++],()=>{}];},useEffect(){},useRef(){return {current:null};}};const C=compile('app/self-check.tsx',{'react':hooks,'./self-check-flow':flow}).default;return renderToStaticMarkup(React.createElement(C,{exercise:publicExercise,lessonId:target.id,courseId:'main',signedIn:false,onReading(){}}));}
const initial=renderAt(0),worksheet=renderAt(1),journal=renderAt(2);
check((initial.match(/type="radio"/g)??[]).length===12&&initial.includes('<caption>Этикетки двух упаковок</caption>')&&!initial.includes('S-035'),'first stage presents the source label table and four questions');
check((worksheet.match(/type="radio"/g)??[]).length===3&&!worksheet.includes('<table')&&!worksheet.includes('S-035'),'worksheet question does not prematurely reveal the journal');
check((journal.match(/type="radio"/g)??[]).length===6&&journal.includes('<caption>Фрагмент учебного журнала</caption>')&&journal.includes('S-035'),'journal stage shows its own accessible caption and two questions');
for(const n of [0,4,5,6,7]){const input=Object.fromEntries(keys.map((v,i)=>['pcr34-q'+(i+1),i<n?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),review=renderAt(2,{id:'saved',createdAt:'2026-12-04T00:00:00Z',...r});assert.ok(review.includes(r.message)&&questions.every(q=>review.includes(q.explanation)&&review.includes(q.reference))&&review.includes('Этикетки двух упаковок')&&review.includes('Фрагмент учебного журнала'));}
check(true,'review shows both tables, every explanation and every timecode at all score boundaries');
const saved=schema.parse(c);check(await version.contentVersion(course.allLessons(saved).find(l=>l.id===target.id).selfCheck)===await version.contentVersion(exercise),'author JSON roundtrip retains custom table captions and version');
console.log(`${checks} lesson 3.4 checks passed.`);
