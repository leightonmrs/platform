import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import ts from 'typescript';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';
const nativeRequire=createRequire(import.meta.url);
function compile(path,overrides={}){const out=ts.transpileModule(readFileSync(path,'utf8'),{fileName:path,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,m={exports:{}};new Function('require','module','exports',out)(name=>overrides[name]??nativeRequire(name),m,m.exports);return m.exports;}
const course=compile('app/course.ts'),flow=compile('app/self-check-flow.ts'),version=compile('app/content-version.ts');
const service=compile('app/self-check-service.ts',{'./self-check-flow':flow,'./content-version':version}),data54=compile('app/self-check-lesson54-data.ts'),exercise=data54.lesson54SelfCheck;
const defaults=compile('app/self-check-data.ts',{'./course':course,'./self-check-lesson33-data':compile('app/self-check-lesson33-data.ts',{'./course':course}),...Object.fromEntries([12,13,14,22,23,24,31,32,34,41,42,43,44,51,52,53,54,61,62,63,64].map(n=>['./self-check-lesson'+n+'-data',compile('app/self-check-lesson'+n+'-data.ts')]))});
const schema=compile('app/validation.ts',{'./course':course}).courseSchema;
const questions=exercise.stages.flatMap(s=>s.questions),keys=[1,0,2,1,2,0,0,1],answers=Object.fromEntries(keys.map((v,i)=>['pcr54-q'+(i+1),v]));
let checks=0;function check(ok,label){assert.ok(ok,label);checks++;console.log('PASS',label);}
check(questions.length===8&&questions.every((q,i)=>q.options.length===3&&q.correct===keys[i]),'eight source questions retain the key Б А В Б В А А Б');
check(exercise.stages.map(s=>s.questions.length).join(',')==='4,4','four introductory questions precede the source sample table');
check(questions[2].image.url==='/self-check/pcr-quantification-lesson-5-4.png'&&createHash('sha256').update(readFileSync('public'+questions[2].image.url)).digest('hex')==='143fb24321cb1629f1bbfb500a69062d4ce47bea6804f0b4a37022dd01785eee','original amplification and calibration panels are retained byte-for-byte');
check(JSON.stringify(exercise.stages[1].table)===JSON.stringify({headers:['Проба','Вид исследования','Данные, проверенные перед записью'],rows:[['У-101','Качественное','Сигнал мишени отсутствует. Условия валидного отрицательного результата выполнены.'],['У-102','Количественное','Мишень обнаружена. Расчётное значение ниже нижнего предела количественного определения.'],['У-103','Количественное','Мишень обнаружена. Значение 7,2 × 10² копий/мл находится в количественном диапазоне.']]}),'sample identifiers, test types, limits and quantitative units match the source');
const ranges=['0:00–1:42','0:00–1:42','1:42–3:40','1:42–3:40','0:00–1:42','3:40–5:40','3:40–5:40','0:00–1:42'];
check(questions.every((q,i)=>q.reference.includes(ranges[i]))&&!exercise.resultMessages&&exercise.durationLabel==='Около 10 минут','all source video ranges remain attached without invented result bands');
for(let mask=0;mask<256;mask++){const input=Object.fromEntries(keys.map((v,i)=>['pcr54-q'+(i+1),(mask&(1<<i))?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),n=keys.filter((_,i)=>mask&(1<<i)).length;assert.equal(r.correct,n);assert.equal(r.total,8);assert.equal(r.score,Math.round(n/8*100));}
check(true,'all 256 answer combinations produce exact scores out of eight');
check(!flow.canOpenSelfCheckStage(exercise,Object.fromEntries(Object.entries(answers).slice(0,3)),1)&&flow.canOpenSelfCheckStage(exercise,Object.fromEntries(Object.entries(answers).slice(0,4)),1),'sample data open after all four introductory choices');
for(const invalid of [undefined,3,'2'])assert.throws(()=>service.gradeSelfCheck(exercise,{...answers,'pcr54-q3':invalid}),/INCOMPLETE/);check(true,'calibration graph requires a valid explicit choice');
const c=structuredClone(course.initialCourse),target={...structuredClone(c.modules[4].lessons[0]),id:data54.lesson54Id,title:exercise.title,body:'Авторский конспект',videoUrl:'https://example.test/quantification54.mp4',videoAutoplay:true};c.modules[4].lessons.push(target);const before=JSON.stringify(c),resources=JSON.stringify(target.resources);defaults.attachDefaultSelfCheck(c,'main');
check(target.selfCheck.id===exercise.id&&target.body==='Авторский конспект'&&target.videoUrl.endsWith('quantification54.mp4')&&target.videoAutoplay&&JSON.stringify(target.resources)===resources&&c.modules[4].lessons.at(-1)===target,'existing custom lesson retains its ID, text, media, autoplay, resources and position');
const absent=JSON.parse(before);absent.modules[4].lessons.pop();defaults.attachDefaultSelfCheck(absent,'main');check(!course.allLessons(absent).some(l=>l.id===data54.lesson54Id),'attaching defaults does not create or reorder authored lessons');
const disabled=JSON.parse(before);course.allLessons(disabled).find(l=>l.id===target.id).selfCheck=null;defaults.attachDefaultSelfCheck(disabled,'main');check(course.allLessons(disabled).find(l=>l.id===target.id).selfCheck===null,'explicit author exercise removal remains respected');
const edited=structuredClone(c);course.allLessons(edited).find(l=>l.id===target.id).selfCheck.title='Редакция автора';defaults.attachDefaultSelfCheck(edited,'main');check(course.allLessons(edited).find(l=>l.id===target.id).selfCheck.title==='Редакция автора','saved author exercises are not overwritten');
const other=JSON.parse(before);defaults.attachDefaultSelfCheck(other,'another-course');check(!course.allLessons(other).find(l=>l.id===target.id).selfCheck,'default exercise is confined to the main course');
const publicExercise=course.allLessons(course.hideAnswerKeys(structuredClone(c))).find(l=>l.id===target.id).selfCheck;
check(publicExercise.stages.flatMap(s=>s.questions).every(q=>!('correct'in q)&&!('explanation'in q)),'learner payload hides all answer keys and worked explanations');
function renderAt(stage,result=null){const states=[stage,answers,result,[],false,false,''];let i=0;const hooks={...React,useState(){return [states[i++],()=>{}];},useEffect(){},useRef(){return {current:null};}};const C=compile('app/self-check.tsx',{'react':hooks,'./self-check-flow':flow}).default;return renderToStaticMarkup(React.createElement(C,{exercise:publicExercise,lessonId:target.id,courseId:'main',signedIn:false,onReading(){}}));}
const initial=renderAt(0),samples=renderAt(1);
check((initial.match(/type="radio"/g)??[]).length===12&&initial.includes(questions[2].image.url)&&initial.includes('Увеличить график')&&!initial.includes('<table')&&!initial.includes('В видео —'),'first stage shows the original graph enlargement without sample data or review references');
check((samples.match(/type="radio"/g)??[]).length===12&&samples.includes('Учебная серия · задания 5–7')&&samples.includes('условия задания 8 указаны отдельно')&&!samples.includes(questions[2].image.url),'second stage keeps the three-sample table separate from the new U-104 condition');
for(const n of [0,4,7,8]){const input=Object.fromEntries(keys.map((v,i)=>['pcr54-q'+(i+1),i<n?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),review=renderAt(1,{id:'saved',createdAt:'2026-12-06T00:00:00Z',...r});assert.ok(review.includes(' / 8')&&questions.every(q=>review.includes(q.explanation)&&review.includes(q.reference))&&review.includes(questions[2].image.url)&&review.includes('Учебная серия · задания 5–7'));}
check(true,'completed review contains both graph panels, table, eight explanations and video references');
const saved=schema.parse(c);check(await version.contentVersion(course.allLessons(saved).find(l=>l.id===target.id).selfCheck)===await version.contentVersion(exercise),'author JSON roundtrip preserves the exercise version');
console.log(`${checks} lesson 5.4 checks passed.`);
