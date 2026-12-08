import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from 'typescript';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';
const nativeRequire=createRequire(import.meta.url);
function compile(path,overrides={}){const out=ts.transpileModule(readFileSync(path,'utf8'),{fileName:path,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,m={exports:{}};new Function('require','module','exports',out)(name=>overrides[name]??nativeRequire(name),m,m.exports);return m.exports;}
const course=compile('app/course.ts'),flow=compile('app/self-check-flow.ts'),version=compile('app/content-version.ts');
const service=compile('app/self-check-service.ts',{'./self-check-flow':flow,'./content-version':version}),data32=compile('app/self-check-lesson32-data.ts'),exercise=data32.lesson32SelfCheck;
const defaults=compile('app/self-check-data.ts',{'./course':course,'./self-check-lesson33-data':compile('app/self-check-lesson33-data.ts',{'./course':course}),...Object.fromEntries([12,13,14,22,23,24,31,32,34,41,42,43,44,51,52,53,54,61,62,63,64].map(n=>['./self-check-lesson'+n+'-data',compile('app/self-check-lesson'+n+'-data.ts')]))});
const schema=compile('app/validation.ts',{'./course':course}).courseSchema;
const questions=exercise.stages.flatMap(s=>s.questions),keys=[1,2,0,1,0,2,2],answers=Object.fromEntries(keys.map((v,i)=>['pcr32-q'+(i+1),v]));
let checks=0;function check(ok,label){assert.ok(ok,label);checks++;console.log('PASS',label);}
check(questions.length===7&&questions.every((q,i)=>q.options.length===3&&q.correct===keys[i]),'seven source questions retain the answer key Б В А Б А В В');
for(let mask=0;mask<128;mask++){
 const input=Object.fromEntries(keys.map((v,i)=>['pcr32-q'+(i+1),(mask&(1<<i))?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),expected=keys.filter((_,i)=>mask&(1<<i)).length;
 assert.equal(r.correct,expected);assert.equal(r.total,7);assert.equal(r.score,Math.round(expected/7*100));assert.equal(r.message,exercise.resultMessages.find(m=>expected>=m.minCorrect).text);
}
check(true,'all score combinations retain one point per question and source recommendations');
check(!flow.canOpenSelfCheckStage(exercise,{},1)&&!flow.canOpenSelfCheckStage(exercise,{'pcr32-q1':1,'pcr32-q2':2,'pcr32-q3':0},1)&&flow.canOpenSelfCheckStage(exercise,answers,1),'interpretation stage requires all four introductory responses');
for(const input of [{...answers,'pcr32-q6':undefined},{...answers,'pcr32-q6':3},{...answers,'pcr32-q6':'2'}])assert.throws(()=>service.gradeSelfCheck(exercise,input),/INCOMPLETE/);
check(true,'graph question requires a valid explicit answer');
check(questions[5].image.url==='/self-check/pcr-internal-control-lesson-3-2.png'&&createHash('sha256').update(readFileSync('public'+questions[5].image.url)).digest('hex')==='844a7e4d0039b427e3ccc5e0ce7c41119e9f4117495068a4188abea8b014124c','question six retains the exact original graph PNG');
const c=structuredClone(course.initialCourse),target=course.allLessons(c).find(l=>l.id===data32.lesson32Id);target.title='Внутренний контроль и ингибирование';target.body='Авторский конспект';target.videoUrl='https://example.test/control32.mp4';
const resources=JSON.stringify(target.resources);defaults.attachDefaultSelfCheck(c,'main');
check(target.selfCheck.id===exercise.id&&target.body==='Авторский конспект'&&target.videoUrl.endsWith('control32.mp4')&&JSON.stringify(target.resources)===resources,'default exercise preserves existing lesson text, video and resources');
const other=structuredClone(c);delete course.allLessons(other).find(l=>l.id===data32.lesson32Id).selfCheck;defaults.attachDefaultSelfCheck(other,'other-course');check(!course.allLessons(other).find(l=>l.id===data32.lesson32Id).selfCheck,'exercise is confined to the main course');
const disabled=structuredClone(c);course.allLessons(disabled).find(l=>l.id===data32.lesson32Id).selfCheck=null;defaults.attachDefaultSelfCheck(disabled,'main');check(course.allLessons(disabled).find(l=>l.id===data32.lesson32Id).selfCheck===null,'explicit author removal remains respected');
const publicExercise=course.allLessons(course.hideAnswerKeys(structuredClone(c))).find(l=>l.id===data32.lesson32Id).selfCheck;
check(publicExercise.stages.flatMap(s=>s.questions).every(q=>!('correct'in q)&&!('explanation'in q)),'initial learner payload strips all keys and explanations');
const Component=compile('app/self-check.tsx',{'./self-check-flow':flow}).default;
const initial=renderToStaticMarkup(React.createElement(Component,{exercise:publicExercise,lessonId:data32.lesson32Id,courseId:'main',signedIn:false,onReading(){}}));
check((initial.match(/type="radio"/g)??[]).length===12&&!initial.includes(questions[5].image.url)&&initial.includes('Перейти к интерпретации'),'first stage presents four questions and the correct next-stage label');
check(exercise.reading.length===2&&exercise.reading.every(r=>initial.includes(r.url)&&initial.includes(r.title)),'both supplied reading links are clickable in the exercise');
function renderAt(stage,result=null){const states=[stage,answers,result,[],false,false,''];let i=0;const hooks={...React,useState(){return [states[i++],()=>{}];},useEffect(){},useRef(){return {current:null};}};const C=compile('app/self-check.tsx',{'react':hooks,'./self-check-flow':flow}).default;return renderToStaticMarkup(React.createElement(C,{exercise:publicExercise,lessonId:data32.lesson32Id,courseId:'main',signedIn:false,onReading(){}}));}
const second=renderAt(1);
check((second.match(/type="radio"/g)??[]).length===9&&second.includes(questions[5].image.url)&&second.includes('Увеличить график'),'second stage displays question six with accessible graph enlargement');
check(questions.every(q=>!second.includes(q.explanation)),'question view still hides worked answers');
for(const n of [0,4,5,6,7]){const input=Object.fromEntries(keys.map((v,i)=>['pcr32-q'+(i+1),i<n?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),review=renderAt(1,{id:'saved',createdAt:'2026-12-03T00:00:00Z',...r});assert.ok(review.includes(r.message)&&questions.every(q=>review.includes(q.explanation))&&review.includes(questions[5].image.url));}
check(true,'completed attempts display source feedback and the graph for every score band');
const saved=schema.parse(c);check(await version.contentVersion(course.allLessons(saved).find(l=>l.id===data32.lesson32Id).selfCheck)===await version.contentVersion(exercise),'author JSON roundtrip preserves graph and reading links without changing the version');
const invalid=structuredClone(c);course.allLessons(invalid).find(l=>l.id===data32.lesson32Id).selfCheck.reading[0].url='javascript:alert(1)';check(!schema.safeParse(invalid).success,'reading links reject executable URLs');
console.log(`${checks} lesson 3.2 checks passed.`);
