import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import ts from 'typescript';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const nativeRequire=createRequire(import.meta.url);
function compile(path,overrides={}){const out=ts.transpileModule(readFileSync(path,'utf8'),{fileName:path,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,m={exports:{}};new Function('require','module','exports',out)(name=>overrides[name]??nativeRequire(name),m,m.exports);return m.exports;}
const course=compile('app/course.ts'),data=compile('app/final-exam-data.ts'),logic=compile('app/timed-quiz.ts'),version=compile('app/content-version.ts'),schema=compile('app/validation.ts',{'./course':course}).courseSchema;
const exam=data.finalExamLesson,keys=[1,3,0,2,1,3,2,0,3,1,0,2,1,3,2,0,3,2,0,1],answers=Object.fromEntries(exam.questions.map((q,i)=>[q.id,keys[i]]));
let checks=0;function check(ok,label){assert.ok(ok,label);checks++;console.log('PASS',label);}
check(exam.questions.length===20&&exam.questions.every((q,i)=>q.options.length===4&&q.correct===keys[i]),'twenty four-option source questions retain the complete answer key');
check(new Set(exam.questions.map(q=>q.section)).size===6&&exam.assessment.timeLimitSeconds===1800&&exam.assessment.passCount===16,'all six source modules use thirty minutes and sixteen points to pass');
check(createHash('sha256').update(readFileSync('public'+exam.questions[12].image.url)).digest('hex')==='57a849b3cfc893fbff16958fe78f1a867ae6f9d15d8a1af120db7fc0f5a11380','question thirteen retains the exact original two-curve graph');
for(let correct=0;correct<=20;correct++){const input=Object.fromEntries(exam.questions.map((q,i)=>[q.id,i<correct?keys[i]:(keys[i]+1)%4])),r=logic.gradeTimedQuiz(exam,input);assert.equal(r.correct,correct);assert.equal(r.total,20);assert.equal(r.score,correct*5);assert.equal(r.passed,correct>=16);}
check(true,'all twenty-one score boundaries use an exact sixteen-point pass threshold');
check(logic.gradeTimedQuiz(exam,{}).correct===0&&logic.gradeTimedQuiz(exam,{'pcr-final-q1':1,extra:1}).correct===1&&!('extra'in logic.gradeTimedQuiz(exam,{'pcr-final-q1':1,extra:1}).answers),'omissions earn zero and unknown input cannot add points');
for(const bad of [null,[],{'pcr-final-q1':'1'},{'pcr-final-q1':-1},{'pcr-final-q1':4},{'pcr-final-q1':[1]}])assert.throws(()=>logic.gradeTimedQuiz(exam,bad),/INVALID_QUIZ_ANSWERS/);
check(true,'malformed, multiple and out-of-range answer indices are rejected');
check(logic.quizTimeLabel(logic.quizSecondsLeft(1800000,0))==='30:00'&&logic.quizTimeLabel(logic.quizSecondsLeft(1800000,1799500))==='00:01'&&logic.quizTimeLabel(logic.quizSecondsLeft(1800000,1800001))==='00:00','countdown rounds fractional seconds up and never becomes negative');
const c=structuredClone(course.initialCourse),oldLesson=structuredClone(c.modules[0].lessons[0]);oldLesson.videoUrl='https://example.test/source.mp4';c.modules[0].lessons[0]=oldLesson;
data.applyFinalExamContent(c);const placement=c.modules.find(m=>m.id==='pcr-final-attestation');
check(c.finalExamVersion===1&&placement.title==='Итоговая аттестация'&&placement.lessons[0].id===data.finalExamId&&!course.allLessons(c).some(l=>l.id==='l12')&&JSON.stringify(c.modules[0].lessons[0])===JSON.stringify(oldLesson),'bounded content update adds a dedicated final section and preserves authored media');
const once=JSON.stringify(c);check(!data.applyFinalExamContent(c)&&JSON.stringify(c)===once,'repeated course reads do not duplicate or reset the final assessment');
placement.lessons[0].body='Редакция автора';check(!data.applyFinalExamContent(c)&&placement.lessons[0].body==='Редакция автора','later author changes remain respected');
c.modules=c.modules.filter(m=>m.id!=='pcr-final-attestation');check(!data.applyFinalExamContent(c)&&!course.allLessons(c).some(l=>l.id===data.finalExamId),'later explicit author deletion is not reversed');
const live=structuredClone(course.initialCourse);live.modules[5].lessons=live.modules[5].lessons.filter(l=>l.id!=='l12');const authoredBefore=JSON.stringify(live.modules);data.applyFinalExamContent(live);check(JSON.stringify(live.modules.slice(0,6))===authoredBefore,'existing live curriculum without the retired quiz remains byte-for-byte unchanged');
const validated=schema.parse(live);check(await version.contentVersion(validated.modules.at(-1).lessons[0])===await version.contentVersion(exam),'author save roundtrip preserves the graph, sections, timing and passing count');
const invalid=structuredClone(live);invalid.modules.at(-1).lessons[0].assessment.passCount=21;check(!schema.safeParse(invalid).success,'pass count cannot exceed the number of questions');
const publicExam=course.allLessons(course.hideAnswerKeys(structuredClone(live))).find(l=>l.id===data.finalExamId);
check(publicExam.questions.every(q=>!('correct'in q)&&!('explanation'in q))&&publicExam.questions[12].image.url===exam.questions[12].image.url,'learner payload includes the required graph while hiding all keys');
function render(state=null,remaining=1800,signedIn=true){let i=0;const states=[state,state?.session?.answers??{},false,false,'',remaining,'Ответы сохранены'];const hooks={...React,useState(){return [states[i++],()=>{}];},useEffect(){},useRef(v){return {current:v};}};const UI=compile('app/timed-quiz-ui.tsx',{'react':hooks,'./timed-quiz':logic}).default;return renderToStaticMarkup(React.createElement(UI,{lesson:publicExam,courseId:'main',signedIn,onResult(){}}));}
const intro=render();check(intro.includes('Начать тест')&&intro.includes('30 минут')&&intro.includes('16 из 20')&&!intro.includes('type="radio"'),'intro explains timing and threshold before any questions become interactive');
check(render(null,1800,false).includes('Войти и начать тест'),'anonymous visitors must sign in before starting a persistent timed run');
const active={serverNow:0,session:{id:'test-run',startedAt:0,deadlineAt:1800000,answers:{'pcr-final-q1':1},result:null},history:[]};const running=render(active,299);
check((running.match(/type="radio"/g)??[]).length===80&&running.includes('04:59')&&running.includes('is-urgent')&&running.includes(exam.questions[12].image.url)&&!running.includes('Правильный ответ:'),'active run renders eighty choices, the source graph and an urgent accessible countdown without review');
const expired=render(active,0);check(expired.includes('00:00')&&expired.includes('Сохранить итог')&&(expired.match(/<fieldset[^>]*disabled/g)??[]).length===20,'all question controls disable when the visible deadline expires');
for(const n of [15,16,20]){const input=Object.fromEntries(Object.entries(answers).slice(0,n)),r={id:'saved',createdAt:'2026-12-08T00:00:00Z',timedOut:n===15,...logic.gradeTimedQuiz(exam,input)},finished=render({...active,session:{...active.session,answers:input,result:r},history:[{id:'saved',score:r.score,passed:r.passed?1:0,created_at:r.createdAt}]});assert.ok(finished.includes(`${n} из 20 баллов`)&&finished.includes(n>=16?'Тест пройден':'Тест не пройден')&&finished.includes('Мои попытки')&&finished.includes(exam.questions[12].image.url));}
check(true,'saved result views retain the graph, review, attempt history and exact 15/16/20 outcomes');
console.log(`${checks} final assessment checks passed.`);
