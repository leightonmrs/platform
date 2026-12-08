import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from 'typescript';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';
const nativeRequire=createRequire(import.meta.url);
function compile(path,overrides={}){const out=ts.transpileModule(readFileSync(path,'utf8'),{fileName:path,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,m={exports:{}};new Function('require','module','exports',out)(name=>overrides[name]??nativeRequire(name),m,m.exports);return m.exports;}
const course=compile('app/course.ts'),flow=compile('app/self-check-flow.ts'),version=compile('app/content-version.ts');
const service=compile('app/self-check-service.ts',{'./self-check-flow':flow,'./content-version':version}),data31=compile('app/self-check-lesson31-data.ts'),exercise=data31.lesson31SelfCheck;
const defaults=compile('app/self-check-data.ts',{'./course':course,'./self-check-lesson33-data':compile('app/self-check-lesson33-data.ts',{'./course':course}),...Object.fromEntries([12,13,14,22,23,24,31,32,34,41,42,43,44,51,52,53,54,61,62,63,64].map(n=>['./self-check-lesson'+n+'-data',compile('app/self-check-lesson'+n+'-data.ts')]))});
const schema=compile('app/validation.ts',{'./course':course}).courseSchema;
const keys=[0,2,1,0,1,2,0],questions=exercise.stages.flatMap(s=>s.questions),answers=Object.fromEntries(keys.map((v,i)=>['pcr31-q'+(i+1),v]));
let checks=0;function check(ok,label){assert.ok(ok,label);checks++;console.log('PASS',label);}
check(questions.length===7&&questions.every((q,i)=>q.options.length===3&&q.correct===keys[i]),'seven source questions retain the answer key А В Б А Б В А');
for(let mask=0;mask<128;mask++){
 const response=Object.fromEntries(keys.map((v,i)=>['pcr31-q'+(i+1),(mask&(1<<i))?v:(v+1)%3])),r=service.gradeSelfCheck(exercise,response),expected=keys.filter((_,i)=>mask&(1<<i)).length;
 assert.equal(r.correct,expected);assert.equal(r.total,7);assert.equal(r.score,Math.round(expected/7*100));
 assert.equal(r.message,exercise.resultMessages.find(m=>expected>=m.minCorrect).text);
}
check(true,'all 128 correct/incorrect combinations give exact points and the appropriate source recommendation');
for(const invalid of [undefined,null,'2',-1,3,1.5,true,[],{}])assert.throws(()=>service.gradeSelfCheck(exercise,{...answers,'pcr31-q1':invalid}),/INCOMPLETE/);
check(true,'missing or malformed choices cannot complete the exercise');
const c=structuredClone(course.initialCourse),target={...structuredClone(c.modules[0].lessons[0]),id:data31.lesson31Id,title:'От первичной пробирки до элюата',body:'Авторский конспект',videoUrl:'https://example.test/material.mp4'};
c.modules.forEach(m=>m.lessons=m.lessons.map(l=>l.id===data31.lesson31Id?target:l));defaults.attachDefaultSelfCheck(c,'main');
check(target.selfCheck.id===exercise.id&&target.body==='Авторский конспект'&&target.videoUrl.endsWith('material.mp4'),'existing lesson keeps text and video when the self-check is attached');
const disabled=structuredClone(c);course.allLessons(disabled).find(l=>l.id===data31.lesson31Id).selfCheck=null;defaults.attachDefaultSelfCheck(disabled,'main');
check(course.allLessons(disabled).find(l=>l.id===data31.lesson31Id).selfCheck===null,'explicit author removal remains respected');
const custom=structuredClone(c);course.allLessons(custom).find(l=>l.id===data31.lesson31Id).selfCheck.title='Авторская версия';defaults.attachDefaultSelfCheck(custom,'main');
check(course.allLessons(custom).find(l=>l.id===data31.lesson31Id).selfCheck.title==='Авторская версия','saved author exercise remains unchanged');
const other=structuredClone(c);delete course.allLessons(other).find(l=>l.id===data31.lesson31Id).selfCheck;defaults.attachDefaultSelfCheck(other,'other-course');
check(!course.allLessons(other).find(l=>l.id===data31.lesson31Id).selfCheck,'matching lesson IDs in other courses do not receive the default');
const publicCourse=course.hideAnswerKeys(structuredClone(c)),publicExercise=course.allLessons(publicCourse).find(l=>l.id===data31.lesson31Id).selfCheck;
check(publicExercise.stages[0].questions.every(q=>!('correct'in q)&&!('explanation'in q)),'initial learner data excludes answer keys and explanations');
const Component=compile('app/self-check.tsx',{'./self-check-flow':flow}).default;
const html=renderToStaticMarkup(React.createElement(Component,{exercise:publicExercise,lessonId:data31.lesson31Id,courseId:'main',signedIn:false,onReading(){}}));
check((html.match(/type="radio"/g)??[]).length===21&&questions.every(q=>html.includes(q.prompt)),'all seven questions render with three single-choice options each');
check(questions.every(q=>!html.includes(q.explanation)),'source explanations are absent before submission');
for(const score of [0,4,5,6,7]){
 const response=Object.fromEntries(keys.map((v,i)=>['pcr31-q'+(i+1),i<score?v:(v+1)%3])),result=service.gradeSelfCheck(exercise,response);
 const states=[0,response,{id:'saved',createdAt:'2026-12-03T00:00:00Z',...result},[],false,false,''];let stateIndex=0;
 const hooks={...React,useState(){return [states[stateIndex++],()=>{}];},useEffect(){},useRef(){return {current:null};}};
 const Completed=compile('app/self-check.tsx',{'react':hooks,'./self-check-flow':flow}).default;
 const reviewed=renderToStaticMarkup(React.createElement(Completed,{exercise:publicExercise,lessonId:data31.lesson31Id,courseId:'main',signedIn:true,onReading(){}}));
 assert.ok(reviewed.includes(result.message)&&questions.every(q=>reviewed.includes(q.explanation))&&reviewed.includes('Пройти ещё раз'));
}
check(true,'completion shows the source recommendation and all explanations at every score boundary');
const saved=schema.parse(c);
check(await version.contentVersion(course.allLessons(saved).find(l=>l.id===data31.lesson31Id).selfCheck)===await version.contentVersion(exercise),'author JSON roundtrip preserves questions, result bands and version');
for(const messages of [[{minCorrect:8,text:'Invalid'}],[{minCorrect:1,text:'No zero band'}],[{minCorrect:0,text:'a'},{minCorrect:0,text:'b'}]]){
 const invalid=structuredClone(c);course.allLessons(invalid).find(l=>l.id===data31.lesson31Id).selfCheck.resultMessages=messages;assert.ok(!schema.safeParse(invalid).success);
}
check(true,'invalid result thresholds are rejected on author save');
const legacy=compile('app/self-check-lesson13-data.ts').lesson13SelfCheck;
check(!('message'in service.gradeSelfCheck(legacy,{'pcr13-q1':[3,2,0,1],'pcr13-q2':1,'pcr13-q3':0,'pcr13-q4':2,'pcr13-q5':'Качественная ОТ-ПЦР с конечной регистрацией.'})),'older exercises retain their existing response format');
console.log(`${checks} lesson 3.1 checks passed.`);
