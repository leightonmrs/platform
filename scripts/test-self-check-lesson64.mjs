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
const service=compile('app/self-check-service.ts',{'./self-check-flow':flow,'./content-version':version}),data64=compile('app/self-check-lesson64-data.ts'),exercise=data64.lesson64SelfCheck;
const defaults=compile('app/self-check-data.ts',{'./course':course,'./self-check-lesson33-data':compile('app/self-check-lesson33-data.ts',{'./course':course}),...Object.fromEntries([12,13,14,22,23,24,31,32,34,41,42,43,44,51,52,53,54,61,62,63,64].map(n=>['./self-check-lesson'+n+'-data',compile('app/self-check-lesson'+n+'-data.ts')]))});
const schema=compile('app/validation.ts',{'./course':course}).courseSchema;
const questions=exercise.stages.flatMap(s=>s.questions),keys=[1,2,0,1,0,2,1,0],answers=Object.fromEntries(keys.map((v,i)=>['pcr64-q'+(i+1),v]));
let checks=0;function check(ok,label){assert.ok(ok,label);checks++;console.log('PASS',label);}
check(questions.length===8&&questions.every((q,i)=>q.options.length===3&&q.correct===keys[i]),'eight source questions retain the key Б В А Б А В Б А');
check(exercise.stages.map(s=>s.questions.length).join(',')==='4,2,2','the separate mobile-summary case precedes only questions seven and eight');
const figure1=questions[0].image;
check(createHash('sha256').update(readFileSync('public'+figure1.url)).digest('hex')==='08e5981b14fc7809e520b5312be5b07aeee37f438a9a21ed8cb564b7a6f5c256','original full-report and summary figure is retained byte-for-byte');
check(figure1.alt.includes('ограничением количественного определения')&&exercise.stages[2].body.includes('Б‑426')&&exercise.stages[2].body.includes('в полном бланке и полученных данных единица была')&&questions[7].prompt.includes('В одной единица снова пропущена'),'figure description and separate mobile-summary case retain all decision context');
const ranges=['0:00–2:50','0:00–2:50','2:50–5:07','2:50–5:07','0:00–2:50','2:50–5:07','5:07–7:48','5:07–7:48'];
check(questions.every((q,i)=>q.reference.includes(ranges[i]))&&!exercise.resultMessages&&exercise.durationLabel==='Около 10 минут','three source video ranges remain attached without invented score bands');
for(let mask=0;mask<256;mask++){const input=Object.fromEntries(keys.map((v,i)=>['pcr64-q'+(i+1),(mask&(1<<i))?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),n=keys.filter((_,i)=>mask&(1<<i)).length;assert.equal(r.correct,n);assert.equal(r.total,8);assert.equal(r.score,Math.round(n/8*100));}
check(true,'all 256 answer combinations produce exact scores out of eight');
check(!flow.canOpenSelfCheckStage(exercise,Object.fromEntries(Object.entries(answers).slice(0,3)),1)&&flow.canOpenSelfCheckStage(exercise,Object.fromEntries(Object.entries(answers).slice(0,4)),1),'cause analysis opens after all four initial questions');
check(!flow.canOpenSelfCheckStage(exercise,Object.fromEntries(Object.entries(answers).slice(0,5)),2)&&flow.canOpenSelfCheckStage(exercise,Object.fromEntries(Object.entries(answers).slice(0,6)),2),'the separate mobile-summary case opens only after the first six answers');
for(const invalid of [undefined,3,'1'])assert.throws(()=>service.gradeSelfCheck(exercise,{...answers,'pcr64-q1':invalid}),/INCOMPLETE/);check(true,'identification question requires a valid explicit choice');
const c=structuredClone(course.initialCourse),target={...structuredClone(course.allLessons(c).find(l=>l.id==='l11')),id:data64.lesson64Id};c.modules[5].lessons.splice(1,0,target);target.title=exercise.title;target.body='Авторский конспект';target.videoUrl='https://example.test/quality64.mp4';target.videoAutoplay=true;const before=JSON.stringify(c),resources=JSON.stringify(target.resources),order=c.modules.flatMap(m=>m.lessons.map(l=>l.id)).join(',');defaults.attachDefaultSelfCheck(c,'main');
check(target.selfCheck.id===exercise.id&&target.title===exercise.title&&target.body==='Авторский конспект'&&target.videoUrl.endsWith('quality64.mp4')&&target.videoAutoplay&&JSON.stringify(target.resources)===resources&&c.modules.flatMap(m=>m.lessons.map(l=>l.id)).join(',')===order,'authored lesson retains its stable ID, title, text, media, autoplay, resources and position');
const disabled=JSON.parse(before);course.allLessons(disabled).find(l=>l.id===target.id).selfCheck=null;defaults.attachDefaultSelfCheck(disabled,'main');check(course.allLessons(disabled).find(l=>l.id===target.id).selfCheck===null,'explicit author exercise removal remains respected');
const edited=structuredClone(c);course.allLessons(edited).find(l=>l.id===target.id).selfCheck.title='Редакция автора';defaults.attachDefaultSelfCheck(edited,'main');check(course.allLessons(edited).find(l=>l.id===target.id).selfCheck.title==='Редакция автора','saved author exercises are not overwritten');
const other=JSON.parse(before);defaults.attachDefaultSelfCheck(other,'another-course');check(!course.allLessons(other).find(l=>l.id===target.id).selfCheck,'default exercise is confined to the main course');
const publicExercise=course.allLessons(course.hideAnswerKeys(structuredClone(c))).find(l=>l.id===target.id).selfCheck;
check(publicExercise.stages.flatMap(s=>s.questions).every(q=>!('correct'in q)&&!('explanation'in q)),'learner payload hides all answer keys and worked explanations');
function renderAt(stage,result=null){const states=[stage,answers,result,[],false,false,''];let i=0;const hooks={...React,useState(){return [states[i++],()=>{}];},useEffect(){},useRef(){return {current:null};}};const C=compile('app/self-check.tsx',{'react':hooks,'./self-check-flow':flow}).default;return renderToStaticMarkup(React.createElement(C,{exercise:publicExercise,lessonId:target.id,courseId:'main',signedIn:false,onReading(){}}));}
const initial=renderAt(0),cause=renderAt(1),mobile=renderAt(2);
check((initial.match(/type="radio"/g)??[]).length===12&&initial.includes(figure1.url)&&!initial.includes('В видео —')&&!initial.includes(exercise.stages[2].body),'first stage shows four questions and the comparison without premature feedback or mobile case');
check((cause.match(/type="radio"/g)??[]).length===6&&!cause.includes(figure1.url)&&cause.includes(exercise.stages[1].body)&&!cause.includes(exercise.stages[2].body),'second stage shows only the scope and corrective-action questions');
check((mobile.match(/type="radio"/g)??[]).length===6&&mobile.includes(exercise.stages[2].body)&&mobile.includes(questions[7].prompt)&&!mobile.includes(figure1.url),'third stage shows the complete separate B-426 case and the four-of-five outcome');
for(const n of [0,4,7,8]){const input=Object.fromEntries(keys.map((v,i)=>['pcr64-q'+(i+1),i<n?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),review=renderAt(2,{id:'saved',createdAt:'2026-12-08T00:00:00Z',...r});assert.ok(review.includes(' / 8')&&questions.every(q=>review.includes(q.explanation)&&review.includes(q.reference))&&review.includes(figure1.url)&&review.includes(exercise.stages[2].body));}
check(true,'completed review contains the original figure, mobile case, eight explanations and all source timecodes at score boundaries');
const saved=schema.parse(c);check(await version.contentVersion(course.allLessons(saved).find(l=>l.id===target.id).selfCheck)===await version.contentVersion(exercise),'author JSON roundtrip preserves the exercise version');
console.log(`${checks} lesson 6.4 checks passed.`);
