import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from 'typescript';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';
const nativeRequire=createRequire(import.meta.url);
function compile(path,overrides={}){const out=ts.transpileModule(readFileSync(path,'utf8'),{fileName:path,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,m={exports:{}};new Function('require','module','exports',out)(name=>overrides[name]??nativeRequire(name),m,m.exports);return m.exports;}
const course=compile('app/course.ts'),flow=compile('app/self-check-flow.ts'),version=compile('app/content-version.ts');
const service=compile('app/self-check-service.ts',{'./self-check-flow':flow,'./content-version':version}),data51=compile('app/self-check-lesson51-data.ts'),exercise=data51.lesson51SelfCheck;
const defaults=compile('app/self-check-data.ts',{'./course':course,'./self-check-lesson33-data':compile('app/self-check-lesson33-data.ts',{'./course':course}),...Object.fromEntries([12,13,14,22,23,24,31,32,34,41,42,43,44,51,52,53,54,61,62,63,64].map(n=>['./self-check-lesson'+n+'-data',compile('app/self-check-lesson'+n+'-data.ts')]))});
const schema=compile('app/validation.ts',{'./course':course}).courseSchema;
const questions=exercise.stages.flatMap(s=>s.questions),keys=[1,0,2,1,2,0,1,0],answers=Object.fromEntries(keys.map((v,i)=>['pcr51-q'+(i+1),v]));
let checks=0;function check(ok,label){assert.ok(ok,label);checks++;console.log('PASS',label);}
check(questions.length===8&&questions.every((q,i)=>q.options.length===3&&q.correct===keys[i]),'eight source questions retain the key Б А В Б В А Б А');
check(exercise.stages.map(s=>s.questions.length).join(',')==='3,1,4','source order separates basics, the U-11 graph and the comparison graph');
const {createHash}=await import('node:crypto');
const expectedHashes=["6689516e1bc4ad1528ba4d455ae73431e0973de6b1c8e9beccc0c40aaff94677", "19aedf7b2d5d861f0eaa0d4c010d009ee213a3a07fd7009860a2b1abb6ccf30c"];
check(exercise.stages.slice(1).every((s,i)=>createHash('sha256').update(readFileSync('public'+s.image.url)).digest('hex')===expectedHashes[i]),'both displayed graphs are byte-identical to the source document');
check(!exercise.resultMessages&&exercise.durationLabel==='Около 10 минут','source duration is preserved without inventing score bands');
const times=['0:50–1:38','1:38–2:42','2:42–3:33','3:33–4:36','4:36–5:33','4:36–5:33','5:33–6:20','3:33–4:36'];
check(questions.every((q,i)=>q.reference==='В видео '+times[i]&&!q.explanation.includes('В видео')),'all eight video references stay attached to the correct question');
for(let mask=0;mask<256;mask++){const input=Object.fromEntries(keys.map((v,i)=>['pcr51-q'+(i+1),(mask&(1<<i))?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),n=keys.filter((_,i)=>mask&(1<<i)).length;assert.equal(r.correct,n);assert.equal(r.total,8);assert.equal(r.score,Math.round(n/8*100));assert.ok(!('message'in r));}
check(true,'all 256 answer combinations produce an exact score out of eight');
const first=Object.fromEntries(Object.entries(answers).slice(0,3));
check(!flow.canOpenSelfCheckStage(exercise,{},1)&&flow.canOpenSelfCheckStage(exercise,first,1)&&!flow.canOpenSelfCheckStage(exercise,first,2)&&flow.canOpenSelfCheckStage(exercise,{...first,'pcr51-q4':1},2),'comparison graph opens after answering the U-11 question');
for(const invalid of [undefined,3,'0'])assert.throws(()=>service.gradeSelfCheck(exercise,{...answers,'pcr51-q8':invalid}),/INCOMPLETE/);check(true,'the fractional-cycle question is required and validates its choice');
const c=structuredClone(course.initialCourse),target=course.allLessons(c).find(l=>l.id===data51.lesson51Id);target.title='Результат анализа и клинический вывод';target.body='Авторский конспект';target.videoUrl='https://example.test/result51.mp4';target.videoAutoplay=true;const resources=JSON.stringify(target.resources);defaults.attachDefaultSelfCheck(c,'main');
check(target.title==='Результат анализа и клинический вывод'&&target.selfCheck.id===exercise.id&&target.body==='Авторский конспект'&&target.videoUrl.endsWith('result51.mp4')&&target.videoAutoplay===true&&JSON.stringify(target.resources)===resources,'existing lesson title, text, video, autoplay and resources remain intact');
const disabled=structuredClone(c);course.allLessons(disabled).find(l=>l.id===target.id).selfCheck=null;defaults.attachDefaultSelfCheck(disabled,'main');check(course.allLessons(disabled).find(l=>l.id===target.id).selfCheck===null,'author removal stays respected');
const edited=structuredClone(c),authored=course.allLessons(edited).find(l=>l.id===target.id).selfCheck;authored.title='Редакция автора';defaults.attachDefaultSelfCheck(edited,'main');check(authored.title==='Редакция автора','saved author exercises are not overwritten');
const other=structuredClone(c);delete course.allLessons(other).find(l=>l.id===target.id).selfCheck;defaults.attachDefaultSelfCheck(other,'another-course');check(!course.allLessons(other).find(l=>l.id===target.id).selfCheck,'default attaches only to the main course');
const publicExercise=course.allLessons(course.hideAnswerKeys(structuredClone(c))).find(l=>l.id===target.id).selfCheck;
check(publicExercise.stages.flatMap(s=>s.questions).every(q=>!('correct'in q)&&!('explanation'in q)),'initial learner payload excludes answer keys and worked explanations');
function renderAt(stage,result=null){const states=[stage,answers,result,[],false,false,''];let i=0;const hooks={...React,useState(){return [states[i++],()=>{}];},useEffect(){},useRef(){return {current:null};}};const C=compile('app/self-check.tsx',{'react':hooks,'./self-check-flow':flow}).default;return renderToStaticMarkup(React.createElement(C,{exercise:publicExercise,lessonId:target.id,courseId:'main',signedIn:false,onReading(){}}));}
const initial=renderAt(0),single=renderAt(1),comparison=renderAt(2);
check((initial.match(/type="radio"/g)??[]).length===9&&!initial.includes('<img')&&!initial.includes('Ответы и разбор'),'first screen has three questions without premature graphs or feedback');
check((single.match(/type="radio"/g)??[]).length===3&&single.includes(exercise.stages[1].image.url)&&single.includes('Увеличить график')&&!single.includes(exercise.stages[2].image.url),'U-11 stage shows only its original graph and enlargement');
check((comparison.match(/type="radio"/g)??[]).length===12&&comparison.includes(exercise.stages[2].image.url)&&comparison.includes('Увеличить график')&&!comparison.includes(exercise.stages[1].image.url),'comparison stage has four questions and its shared original graph');
for(const n of [0,4,7,8]){const input=Object.fromEntries(keys.map((v,i)=>['pcr51-q'+(i+1),i<n?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,input),review=renderAt(2,{id:'saved',createdAt:'2026-12-04T00:00:00Z',...r});assert.ok(review.includes(' / 8')&&questions.every(q=>review.includes(q.explanation)&&review.includes(q.reference))&&exercise.stages.slice(1).every(s=>review.includes(s.image.url)));}
check(true,'completed review contains both graphs, all eight explanations and video references');
const saved=schema.parse(c);check(await version.contentVersion(course.allLessons(saved).find(l=>l.id===target.id).selfCheck)===await version.contentVersion(exercise),'author JSON roundtrip retains the eight-question exercise version');
console.log(`${checks} lesson 5.1 checks passed.`);
