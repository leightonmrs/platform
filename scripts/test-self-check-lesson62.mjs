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
const service=compile('app/self-check-service.ts',{'./self-check-flow':flow,'./content-version':version}),data62=compile('app/self-check-lesson62-data.ts'),exercise=data62.lesson62SelfCheck;
const defaults=compile('app/self-check-data.ts',{'./course':course,'./self-check-lesson33-data':compile('app/self-check-lesson33-data.ts',{'./course':course}),...Object.fromEntries([12,13,14,22,23,24,31,32,34,41,42,43,44,51,52,53,54,61,62,63,64].map(n=>['./self-check-lesson'+n+'-data',compile('app/self-check-lesson'+n+'-data.ts')]))});
const schema=compile('app/validation.ts',{'./course':course}).courseSchema;
const questions=exercise.stages.flatMap(s=>s.questions),keys=[1,2,0,2,1,0,1,0],answers=Object.fromEntries(keys.map((v,i)=>['pcr62-q'+(i+1),v]));
let checks=0;function check(ok,label){assert.ok(ok,label);checks++;console.log('PASS',label);}
check(questions.length===8&&questions.every((q,i)=>q.options.length===3&&q.correct===keys[i]),'eight source questions retain the key Б В А В Б А Б А');
check(exercise.stages.map(s=>s.questions.length).join(',')==='4,4','recipient verification and report context precede the clinician response stage');
const figure1=questions[2].image,figure2=exercise.stages[1].image;
check(createHash('sha256').update(readFileSync('public'+figure1.url)).digest('hex')==='a2995f801d536e6ab06f927299faf57a1d71f0bfab49d3941d9e638d19295345'&&createHash('sha256').update(readFileSync('public'+figure2.url)).digest('hex')==='7aea5a78541c6e4ee6b0d21c8092916ee260c117af68161b1ec68da2cbb51b6d','both original full-report/summary and B-214 report figures are retained byte-for-byte');
check(figure1.alt.includes('Б-092')&&figure1.alt.includes('сводка')&&figure2.alt.includes('Б-214')&&figure2.alt.includes('выпущено'),'accessible source descriptions retain the incomplete summary and the released report');
const ranges=['0:00–1:39','0:00–1:39','1:39–3:52','1:39–3:52','3:52–5:51','3:52–5:51','5:51–7:35','5:51–7:35'];
check(questions.every((q,i)=>q.reference.includes(ranges[i]))&&!exercise.resultMessages&&exercise.durationLabel==='Около 10 минут','four source video ranges remain attached without invented score bands');
for(let mask=0;mask<256;mask++){const input=Object.fromEntries(keys.map((v,i)=>['pcr62-q'+(i+1),(mask&(1<<i))?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),n=keys.filter((_,i)=>mask&(1<<i)).length;assert.equal(r.correct,n);assert.equal(r.total,8);assert.equal(r.score,Math.round(n/8*100));}
check(true,'all 256 answer combinations produce exact scores out of eight');
check(!flow.canOpenSelfCheckStage(exercise,Object.fromEntries(Object.entries(answers).slice(0,3)),1)&&flow.canOpenSelfCheckStage(exercise,Object.fromEntries(Object.entries(answers).slice(0,4)),1),'report previews open after the four recipient verification and report context questions');
for(const invalid of [undefined,3,'1'])assert.throws(()=>service.gradeSelfCheck(exercise,{...answers,'pcr62-q1':invalid}),/INCOMPLETE/);check(true,'identification question requires a valid explicit choice');
const c=structuredClone(course.initialCourse),target={...structuredClone(course.allLessons(c).find(l=>l.id==='l11')),id:data62.lesson62Id};c.modules[5].lessons.splice(1,0,target);target.title=exercise.title;target.body='Авторский конспект';target.videoUrl='https://example.test/report61.mp4';target.videoAutoplay=true;const before=JSON.stringify(c),resources=JSON.stringify(target.resources),order=c.modules.flatMap(m=>m.lessons.map(l=>l.id)).join(',');defaults.attachDefaultSelfCheck(c,'main');
check(target.selfCheck.id===exercise.id&&target.title===exercise.title&&target.body==='Авторский конспект'&&target.videoUrl.endsWith('report61.mp4')&&target.videoAutoplay&&JSON.stringify(target.resources)===resources&&c.modules.flatMap(m=>m.lessons.map(l=>l.id)).join(',')===order,'authored lesson retains its stable ID, title, text, media, autoplay, resources and position');
const disabled=JSON.parse(before);course.allLessons(disabled).find(l=>l.id===target.id).selfCheck=null;defaults.attachDefaultSelfCheck(disabled,'main');check(course.allLessons(disabled).find(l=>l.id===target.id).selfCheck===null,'explicit author exercise removal remains respected');
const edited=structuredClone(c);course.allLessons(edited).find(l=>l.id===target.id).selfCheck.title='Редакция автора';defaults.attachDefaultSelfCheck(edited,'main');check(course.allLessons(edited).find(l=>l.id===target.id).selfCheck.title==='Редакция автора','saved author exercises are not overwritten');
const other=JSON.parse(before);defaults.attachDefaultSelfCheck(other,'another-course');check(!course.allLessons(other).find(l=>l.id===target.id).selfCheck,'default exercise is confined to the main course');
const publicExercise=course.allLessons(course.hideAnswerKeys(structuredClone(c))).find(l=>l.id===target.id).selfCheck;
check(publicExercise.stages.flatMap(s=>s.questions).every(q=>!('correct'in q)&&!('explanation'in q)),'learner payload hides all answer keys and worked explanations');
function renderAt(stage,result=null){const states=[stage,answers,result,[],false,false,''];let i=0;const hooks={...React,useState(){return [states[i++],()=>{}];},useEffect(){},useRef(){return {current:null};}};const C=compile('app/self-check.tsx',{'react':hooks,'./self-check-flow':flow}).default;return renderToStaticMarkup(React.createElement(C,{exercise:publicExercise,lessonId:target.id,courseId:'main',signedIn:false,onReading(){}}));}
const initial=renderAt(0),preview=renderAt(1);
check((initial.match(/type="radio"/g)??[]).length===12&&initial.includes(figure1.url)&&!initial.includes(figure2.url)&&!initial.includes('В видео —'),'first stage shows the source full-report/summary figure without premature report previews or review references');
check((preview.match(/type="radio"/g)??[]).length===12&&preview.includes(figure2.url)&&!preview.includes(figure1.url)&&preview.includes('Для заданий 5–6 используйте учебное заключение Б-214'),'second stage shows the source released report for questions 5–6');
for(const n of [0,4,7,8]){const input=Object.fromEntries(keys.map((v,i)=>['pcr62-q'+(i+1),i<n?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),review=renderAt(1,{id:'saved',createdAt:'2026-12-07T00:00:00Z',...r});assert.ok(review.includes(' / 8')&&questions.every(q=>review.includes(q.explanation)&&review.includes(q.reference))&&review.includes(figure1.url)&&review.includes(figure2.url));}
check(true,'completed review contains both figures, eight explanations and four video ranges at all score boundaries');
const saved=schema.parse(c);check(await version.contentVersion(course.allLessons(saved).find(l=>l.id===target.id).selfCheck)===await version.contentVersion(exercise),'author JSON roundtrip preserves the exercise version');
console.log(`${checks} lesson 6.2 checks passed.`);
