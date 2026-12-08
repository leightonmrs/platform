import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from 'typescript';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';
const nativeRequire=createRequire(import.meta.url);
function compile(path,overrides={}){const out=ts.transpileModule(readFileSync(path,'utf8'),{fileName:path,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,m={exports:{}};new Function('require','module','exports',out)(name=>overrides[name]??nativeRequire(name),m,m.exports);return m.exports;}
const course=compile('app/course.ts'),flow=compile('app/self-check-flow.ts'),version=compile('app/content-version.ts');
const service=compile('app/self-check-service.ts',{'./self-check-flow':flow,'./content-version':version}),data53=compile('app/self-check-lesson53-data.ts'),exercise=data53.lesson53SelfCheck;
const defaults=compile('app/self-check-data.ts',{'./course':course,'./self-check-lesson33-data':compile('app/self-check-lesson33-data.ts',{'./course':course}),...Object.fromEntries([12,13,14,22,23,24,31,32,34,41,42,43,44,51,52,53,54,61,62,63,64].map(n=>['./self-check-lesson'+n+'-data',compile('app/self-check-lesson'+n+'-data.ts')]))});
const schema=compile('app/validation.ts',{'./course':course}).courseSchema;
const questions=exercise.stages.flatMap(s=>s.questions),keys=[1,0,2,1,0,2,1,0],answers=Object.fromEntries(keys.map((v,i)=>['pcr53-q'+(i+1),v]));
const updates=compile('app/course-content.ts',{'./course-layout':compile('app/course-layout.ts'),'./practicum-lesson21-data':compile('app/practicum-lesson21-data.ts',{'./course':course}),'./self-check-lesson33-data':compile('app/self-check-lesson33-data.ts',{'./course':course}),'./self-check-lesson53-data':data53});
let checks=0;function check(ok,label){assert.ok(ok,label);checks++;console.log('PASS',label);}
check(questions.length===8&&questions.every((q,i)=>q.options.length===3&&q.correct===keys[i]),'eight source questions retain the key Б А В Б А В Б А');
check(exercise.stages.map(s=>s.questions.length).join(',')==='4,4','source sequence keeps four introductory questions before the repeat table');
const {createHash}=await import('node:crypto');
check(questions[1].image.url==='/self-check/pcr-late-signal-lesson-5-3.png'&&createHash('sha256').update(readFileSync('public'+questions[1].image.url)).digest('hex')==='6d573e83f114ba4c2cc1145567368358715f8a352c66c4bdc40fa1d5aacb91da','both source graph panels are retained byte-for-byte');
check(JSON.stringify(exercise.stages[1].table)===JSON.stringify({headers:['Запись','Сигнал мишени','ВК'],rows:[['Повтор 1','Порог не пересечён','Соответствует критерию'],['Повтор 2','Позднее пересечение порога','Соответствует критерию']]}),'repeat order, target signals and both internal-control statuses match the source');
check(!exercise.resultMessages&&questions.every(q=>!q.reference)&&exercise.durationLabel==='Около 10 минут','duration is retained without invented score bands or timecodes');
for(let mask=0;mask<256;mask++){const input=Object.fromEntries(keys.map((v,i)=>['pcr53-q'+(i+1),(mask&(1<<i))?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),n=keys.filter((_,i)=>mask&(1<<i)).length;assert.equal(r.correct,n);assert.equal(r.total,8);assert.equal(r.score,Math.round(n/8*100));}
check(true,'all 256 answer combinations produce exact scores out of eight');
const first=Object.fromEntries(Object.entries(answers).slice(0,4));
check(!flow.canOpenSelfCheckStage(exercise,Object.fromEntries(Object.entries(answers).slice(0,3)),1)&&flow.canOpenSelfCheckStage(exercise,first,1),'repeat data open only after the four preceding questions are answered');
for(const invalid of [undefined,3,'0'])assert.throws(()=>service.gradeSelfCheck(exercise,{...answers,'pcr53-q2':invalid}),/INCOMPLETE/);check(true,'graph comparison requires a valid explicit choice');
const c=structuredClone(course.initialCourse);c.layoutVersion=3;const previous=course.allLessons(c).find(l=>l.id==='l10');previous.body='Авторский конспект';previous.videoUrl='https://example.test/validity-existing.mp4';const resources=JSON.stringify(previous.resources);updates.applyMainCourseContent(c);defaults.attachDefaultSelfCheck(c,'main');const target=data53.findLesson53(c),module=c.modules.find(m=>m.lessons.some(l=>l.id==='l10'));
check(c.layoutVersion===4&&module.lessons[module.lessons.findIndex(l=>l.id==='l10')+1]===target&&target.selfCheck.id===exercise.id,'one-time update places lesson 5.3 directly after l10 in its module');
check(previous.body==='Авторский конспект'&&previous.videoUrl.endsWith('validity-existing.mp4')&&JSON.stringify(previous.resources)===resources,'curriculum update preserves existing lesson content and media');
const count=course.allLessons(c).length;check(!updates.applyMainCourseContent(c)&&course.allLessons(c).length===count,'repeated course reads do not duplicate the new lesson');
const existing=structuredClone(course.initialCourse);existing.layoutVersion=3;existing.modules[0].lessons.push({...structuredClone(existing.modules[0].lessons[0]),id:'author-repeats',title:data53.lesson53Title,body:'Авторский урок',videoUrl:'https://example.test/repeats53.mp4'});updates.applyMainCourseContent(existing);defaults.attachDefaultSelfCheck(existing,'main');const authored=data53.findLesson53(existing);
check(authored.id==='author-repeats'&&authored.body==='Авторский урок'&&authored.videoUrl.endsWith('repeats53.mp4')&&existing.modules[0].lessons.includes(authored)&&course.allLessons(existing).filter(l=>l.title===data53.lesson53Title).length===1,'an existing named lesson retains its ID, materials and location');
const removed=structuredClone(c);removed.modules.forEach(m=>m.lessons=m.lessons.filter(l=>l.id!==target.id));updates.applyMainCourseContent(removed);check(!data53.findLesson53(removed),'later explicit author deletion remains respected');
const disabled=structuredClone(c);data53.findLesson53(disabled).selfCheck=null;defaults.attachDefaultSelfCheck(disabled,'main');check(data53.findLesson53(disabled).selfCheck===null,'explicit self-check removal is respected');
const edited=structuredClone(c);data53.findLesson53(edited).selfCheck.title='Редакция автора';defaults.attachDefaultSelfCheck(edited,'main');check(data53.findLesson53(edited).selfCheck.title==='Редакция автора','saved author exercises are not overwritten');
const other=structuredClone(c);delete data53.findLesson53(other).selfCheck;defaults.attachDefaultSelfCheck(other,'another-course');check(!data53.findLesson53(other).selfCheck,'default exercise is confined to the main course');
const publicExercise=data53.findLesson53(course.hideAnswerKeys(structuredClone(c))).selfCheck;
check(publicExercise.stages.flatMap(s=>s.questions).every(q=>!('correct'in q)&&!('explanation'in q)),'initial learner payload hides all answer keys and worked explanations');
function renderAt(stage,result=null){const states=[stage,answers,result,[],false,false,''];let i=0;const hooks={...React,useState(){return [states[i++],()=>{}];},useEffect(){},useRef(){return {current:null};}};const C=compile('app/self-check.tsx',{'react':hooks,'./self-check-flow':flow}).default;return renderToStaticMarkup(React.createElement(C,{exercise:publicExercise,lessonId:target.id,courseId:'main',signedIn:false,onReading(){}}));}
const initial=renderAt(0),repeat=renderAt(1);
check((initial.match(/type="radio"/g)??[]).length===12&&initial.includes(questions[1].image.url)&&initial.includes('Увеличить график')&&!initial.includes('<table'),'first stage shows four questions and source graph enlargement without the repeat table');
check((repeat.match(/type="radio"/g)??[]).length===12&&repeat.includes('S-061 · два повтора У-82')&&repeat.includes('В задании 8 используйте указанное в нём условие новой пробы')&&!repeat.includes(questions[1].image.url),'second stage keeps repeat context and the separate new-sample condition');
for(const n of [0,4,7,8]){const input=Object.fromEntries(keys.map((v,i)=>['pcr53-q'+(i+1),i<n?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),review=renderAt(1,{id:'saved',createdAt:'2026-12-06T00:00:00Z',...r});assert.ok(review.includes(' / 8')&&questions.every(q=>review.includes(q.explanation))&&review.includes(questions[1].image.url)&&review.includes('S-061 · два повтора У-82'));}
check(true,'completed review contains both graph panels, the table and all eight explanations');
const saved=schema.parse(c);check(await version.contentVersion(data53.findLesson53(saved).selfCheck)===await version.contentVersion(exercise),'author JSON roundtrip preserves the exercise version');
console.log(`${checks} lesson 5.3 checks passed.`);
