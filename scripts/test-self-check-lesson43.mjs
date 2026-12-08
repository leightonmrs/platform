import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from 'typescript';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';
const nativeRequire=createRequire(import.meta.url);
function compile(path,overrides={}){const out=ts.transpileModule(readFileSync(path,'utf8'),{fileName:path,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,m={exports:{}};new Function('require','module','exports',out)(name=>overrides[name]??nativeRequire(name),m,m.exports);return m.exports;}
const course=compile('app/course.ts'),flow=compile('app/self-check-flow.ts'),version=compile('app/content-version.ts');
const service=compile('app/self-check-service.ts',{'./self-check-flow':flow,'./content-version':version}),data43=compile('app/self-check-lesson43-data.ts'),exercise=data43.lesson43SelfCheck;
const defaults=compile('app/self-check-data.ts',{'./course':course,'./self-check-lesson33-data':compile('app/self-check-lesson33-data.ts',{'./course':course}),...Object.fromEntries([12,13,14,22,23,24,31,32,34,41,42,43,44,51,52,53,54,61,62,63,64].map(n=>['./self-check-lesson'+n+'-data',compile('app/self-check-lesson'+n+'-data.ts')]))});
const schema=compile('app/validation.ts',{'./course':course}).courseSchema;
const questions=exercise.stages.flatMap(s=>s.questions),keys=[1,2,0,2,1,0,2],answers=Object.fromEntries(keys.map((v,i)=>['pcr43-q'+(i+1),v]));
let checks=0;function check(ok,label){assert.ok(ok,label);checks++;console.log('PASS',label);}
check(questions.length===7&&questions.every((q,i)=>q.options.length===3&&q.correct===keys[i]),'seven questions retain the source key Б В А В Б А В');
check(exercise.stages.map(s=>s.questions.length).join(',')==='3,1,3','source ordering separates the initial discrepancy from the confirmed positions');
check(JSON.stringify(exercise.stages[1].table)===JSON.stringify({headers:['Серия','Позиции в карте','Позиции в шаблоне'],rows:[['S-038','01, 02, 04, 08','01, 02, 04, 09'],['Всего позиций','4','4']]}),'equal row counts preserve the source position 08 versus 09 discrepancy');
check(JSON.stringify(exercise.stages[2].table)===JSON.stringify({headers:['Позиция','Код по карте','Код в файле'],rows:[['05','У-07','У-06']]}),'position 05 retains the source code mismatch');
const times=['0:50–1:55 и 2:55–4:10','1:55–2:55','4:10–5:35','5:35–6:45','2:55–4:10','4:10–5:35','4:10–5:35 и 6:45–7:35'];
check(questions.every((q,i)=>q.reference==='По сценарию — '+times[i]&&!q.explanation.includes('По сценарию')),'all scenario references remain attached to the correct question');
for(let mask=0;mask<128;mask++){const input=Object.fromEntries(keys.map((v,i)=>['pcr43-q'+(i+1),(mask&(1<<i))?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),n=keys.filter((_,i)=>mask&(1<<i)).length;assert.equal(r.correct,n);assert.equal(r.total,7);assert.equal(r.score,Math.round(n/7*100));assert.equal(r.message,exercise.resultMessages.find(m=>n>=m.minCorrect).text);}
check(true,'all answer combinations produce exact points and source recommendations');
const first=Object.fromEntries(Object.entries(answers).slice(0,3));
check(!flow.canOpenSelfCheckStage(exercise,{},1)&&flow.canOpenSelfCheckStage(exercise,first,1)&&!flow.canOpenSelfCheckStage(exercise,first,2)&&flow.canOpenSelfCheckStage(exercise,{...first,'pcr43-q4':2},2),'tables open only after the preceding source questions are answered');
for(const invalid of [undefined,3,'1'])assert.throws(()=>service.gradeSelfCheck(exercise,{...answers,'pcr43-q4':invalid}),/INCOMPLETE/);check(true,'table question requires a valid explicit choice');
const c=structuredClone(course.initialCourse),target={...structuredClone(c.modules[0].lessons[0]),id:data43.lesson43Id,title:exercise.title};c.modules[3].lessons.push(target);target.body='Авторский конспект';target.videoUrl='https://example.test/template43.mp4';target.videoAutoplay=true;const resources=JSON.stringify(target.resources);defaults.attachDefaultSelfCheck(c,'main');
check(target.selfCheck.id===exercise.id&&target.body==='Авторский конспект'&&target.videoUrl.endsWith('template43.mp4')&&target.videoAutoplay===true&&JSON.stringify(target.resources)===resources,'existing custom lesson text, video, autoplay and resources remain intact');
const disabled=structuredClone(c);course.allLessons(disabled).find(l=>l.id===target.id).selfCheck=null;defaults.attachDefaultSelfCheck(disabled,'main');check(course.allLessons(disabled).find(l=>l.id===target.id).selfCheck===null,'author removal stays respected');
const edited=structuredClone(c),authored=course.allLessons(edited).find(l=>l.id===target.id).selfCheck;authored.title='Редакция автора';defaults.attachDefaultSelfCheck(edited,'main');check(authored.title==='Редакция автора','saved author exercises are not overwritten');
const other=structuredClone(c);delete course.allLessons(other).find(l=>l.id===target.id).selfCheck;defaults.attachDefaultSelfCheck(other,'another-course');check(!course.allLessons(other).find(l=>l.id===target.id).selfCheck,'default attaches only to the main course');
const publicExercise=course.allLessons(course.hideAnswerKeys(structuredClone(c))).find(l=>l.id===target.id).selfCheck;
check(publicExercise.stages.flatMap(s=>s.questions).every(q=>!('correct'in q)&&!('explanation'in q)),'initial learner payload excludes answer keys and worked explanations');
function renderAt(stage,result=null){const states=[stage,answers,result,[],false,false,''];let i=0;const hooks={...React,useState(){return [states[i++],()=>{}];},useEffect(){},useRef(){return {current:null};}};const C=compile('app/self-check.tsx',{'react':hooks,'./self-check-flow':flow}).default;return renderToStaticMarkup(React.createElement(C,{exercise:publicExercise,lessonId:target.id,courseId:'main',signedIn:false,onReading(){}}));}
const initial=renderAt(0),positions=renderAt(1),roles=renderAt(2);
check((initial.match(/type="radio"/g)??[]).length===9&&!initial.includes('<table')&&!initial.includes('Ответы и разбор'),'first screen has three questions without premature table answers');
check((positions.match(/type="radio"/g)??[]).length===3&&positions.includes('<caption>Сверка позиций для серии S-038</caption>')&&!positions.includes('Код по карте'),'second screen retains the source position table without revealing the next table');
check((roles.match(/type="radio"/g)??[]).length===9&&roles.includes('<caption>Проверка позиции 05 в серии S-036</caption>')&&roles.includes('Код по карте'),'last screen displays the code mismatch row and the three final questions');
for(const n of [0,4,5,6,7]){const input=Object.fromEntries(keys.map((v,i)=>['pcr43-q'+(i+1),i<n?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),review=renderAt(2,{id:'saved',createdAt:'2026-12-04T00:00:00Z',...r});assert.ok(review.includes(r.message)&&questions.every(q=>review.includes(q.explanation)&&review.includes(q.reference))&&review.includes('Сверка позиций для серии S-038')&&review.includes('Проверка позиции 05 в серии S-036'));}
check(true,'completed review contains both tables, all explanations and timecodes at every score boundary');
const saved=schema.parse(c);check(await version.contentVersion(course.allLessons(saved).find(l=>l.id===target.id).selfCheck)===await version.contentVersion(exercise),'author JSON roundtrip retains the exercise version and both table captions');
console.log(`${checks} lesson 4.3 checks passed.`);
