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
const service=compile('app/self-check-service.ts',{'./self-check-flow':flow,'./content-version':version}),data33=compile('app/self-check-lesson33-data.ts',{'./course':course}),exercise=data33.lesson33SelfCheck;
const defaults=compile('app/self-check-data.ts',{'./course':course,'./self-check-lesson33-data':data33,...Object.fromEntries([12,13,14,22,23,24,31,32,34,41,42,43,44,51,52,53,54,61,62,63,64].map(n=>['./self-check-lesson'+n+'-data',compile('app/self-check-lesson'+n+'-data.ts')]))});
const updates=compile('app/course-content.ts',{'./course-layout':compile('app/course-layout.ts'),'./practicum-lesson21-data':compile('app/practicum-lesson21-data.ts',{'./course':course}),'./self-check-lesson33-data':data33,'./self-check-lesson53-data':compile('app/self-check-lesson53-data.ts')});
const schema=compile('app/validation.ts',{'./course':course}).courseSchema;
const questions=exercise.stages.flatMap(s=>s.questions),keys=[1,0,2,1,2,0,1],answers=Object.fromEntries(keys.map((v,i)=>['pcr33-q'+(i+1),v]));
let checks=0;function check(ok,label){assert.ok(ok,label);checks++;console.log('PASS',label);}
check(questions.length===7&&questions.every((q,i)=>q.options.length===3&&q.correct===keys[i]),'source key is Б А В Б В А Б');
const times=['0:00–0:50','0:50–1:45','1:45–2:40','2:40–3:50','3:50–4:43','4:43–5:43','4:43–5:43 и 5:43–6:43'];
check(questions.every((q,i)=>q.reference==='В лекции — '+times[i]&&!q.explanation.includes('В лекции')),'all seven lecture timecodes are preserved separately from their explanations');
for(let mask=0;mask<128;mask++){const input=Object.fromEntries(keys.map((v,i)=>['pcr33-q'+(i+1),(mask&(1<<i))?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),n=keys.filter((_,i)=>mask&(1<<i)).length;assert.equal(r.correct,n);assert.equal(r.total,7);assert.equal(r.message,exercise.resultMessages.find(m=>n>=m.minCorrect).text);}
check(true,'all score combinations retain seven points and source recommendations');
check(!flow.canOpenSelfCheckStage(exercise,{},1)&&flow.canOpenSelfCheckStage(exercise,answers,1),'interpretation stage unlocks after the first four questions');
assert.throws(()=>service.gradeSelfCheck(exercise,{...answers,'pcr33-q6':undefined}),/INCOMPLETE/);checks++;
check(createHash('sha256').update(readFileSync('public'+questions[5].image.url)).digest('hex')==='6e6f5cbe896671140f61af6efcdbae5918e452d1bdd857f775309ec25724aad8','original two-panel graph is byte-identical to the supplied PNG');
const c=structuredClone(course.initialCourse);updates.applyMainCourseContent(c);defaults.attachDefaultSelfCheck(c,'main');const target=data33.findLesson33(c),module=c.modules.find(m=>m.lessons.some(l=>l.id==='l6'));
check(c.layoutVersion===4&&module.lessons[module.lessons.findIndex(l=>l.id==='l6')+1]===target&&target.selfCheck.id===exercise.id,'missing lesson is added directly after internal control with the self-check');
const count=course.allLessons(c).length;updates.applyMainCourseContent(c);check(course.allLessons(c).length===count,'repeated course loads do not duplicate lesson 3.3');
const existing=structuredClone(course.initialCourse);existing.layoutVersion=2;existing.modules[0].lessons.push({...structuredClone(existing.modules[0].lessons[0]),id:'author-controls',title:data33.lesson33Title,body:'Авторский конспект',videoUrl:'https://example.test/controls33.mp4'});updates.applyMainCourseContent(existing);defaults.attachDefaultSelfCheck(existing,'main');const authored=data33.findLesson33(existing);
check(authored.id==='author-controls'&&authored.body==='Авторский конспект'&&authored.videoUrl.endsWith('controls33.mp4')&&course.allLessons(existing).filter(l=>l.title===data33.lesson33Title).length===1,'an existing named lesson keeps its ID, content and location without duplication');
check(target.id!=='l7'&&course.allLessons(c).find(l=>l.id==='l7').title===course.allLessons(course.initialCourse).find(l=>l.id==='l7').title&&course.allLessons(c).find(l=>l.id==='l7').selfCheck.id!==exercise.id,'existing stable lesson l7 remains separate from the series-control exercise');
const removed=structuredClone(c);removed.modules.forEach(m=>m.lessons=m.lessons.filter(l=>l.id!==target.id));updates.applyMainCourseContent(removed);check(!data33.findLesson33(removed),'later explicit author deletion is respected');
const disabled=structuredClone(c);data33.findLesson33(disabled).selfCheck=null;defaults.attachDefaultSelfCheck(disabled,'main');check(data33.findLesson33(disabled).selfCheck===null,'explicit author exercise removal stays respected');
const other=structuredClone(c);delete data33.findLesson33(other).selfCheck;defaults.attachDefaultSelfCheck(other,'other-course');check(!data33.findLesson33(other).selfCheck,'default attaches only to the main course');
const publicExercise=data33.findLesson33(course.hideAnswerKeys(structuredClone(c))).selfCheck;
check(publicExercise.stages.flatMap(s=>s.questions).every(q=>!('correct'in q)&&!('explanation'in q)),'learner transport excludes keys and explanations');
const Component=compile('app/self-check.tsx',{'./self-check-flow':flow}).default;
const initial=renderToStaticMarkup(React.createElement(Component,{exercise:publicExercise,lessonId:target.id,courseId:'main',signedIn:false,onReading(){}}));
check((initial.match(/type="radio"/g)??[]).length===12&&!initial.includes(questions[5].image.url)&&!initial.includes('В лекции —'),'initial stage has four questions without graph or review timecodes');
function renderAt(stage,result=null){const states=[stage,answers,result,[],false,false,''];let i=0;const hooks={...React,useState(){return [states[i++],()=>{}];},useEffect(){},useRef(){return {current:null};}};const C=compile('app/self-check.tsx',{'react':hooks,'./self-check-flow':flow}).default;return renderToStaticMarkup(React.createElement(C,{exercise:publicExercise,lessonId:target.id,courseId:'main',signedIn:false,onReading(){}}));}
const second=renderAt(1);check((second.match(/type="radio"/g)??[]).length===9&&second.includes(questions[5].image.url)&&second.includes('Увеличить график'),'interpretation stage has three questions and graph enlargement');
for(const n of [0,4,5,6,7]){const input=Object.fromEntries(keys.map((v,i)=>['pcr33-q'+(i+1),i<n?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),review=renderAt(1,{id:'saved',createdAt:'2026-12-03T00:00:00Z',...r});assert.ok(review.includes(r.message)&&questions.every(q=>review.includes(q.explanation)&&review.includes(q.reference)));}
check(true,'worked review shows all explanations and timecodes at every score boundary');
const saved=schema.parse(c);check(await version.contentVersion(data33.findLesson33(saved).selfCheck)===await version.contentVersion(exercise),'author JSON roundtrip retains image, references and version');
console.log(`${checks} lesson 3.3 checks passed.`);
