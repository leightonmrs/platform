import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readFile,readdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {Miniflare} from 'miniflare';
import ts from 'typescript';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const nativeRequire=createRequire(import.meta.url);
function compile(path,overrides={}){const out=ts.transpileModule(readFileSync(path,'utf8'),{fileName:path,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,m={exports:{}};new Function('require','module','exports',out)(n=>overrides[n]??nativeRequire(n),m,m.exports);return m.exports;}
let checks=0;function check(ok,label){assert.ok(ok,label);checks++;console.log('PASS',label);}
const model=compile('app/course.ts'),shell=compile('app/platform-shell.ts',{'./course':model});
check(shell.platformShell.modules.length===0&&!JSON.stringify(shell.platformShell).includes('questions')&&!JSON.stringify(shell.platformShell).includes('selfCheck'),'public bootstrap contains no lessons, questions or exercises');
const Stub=({initial})=>React.createElement('pre',null,JSON.stringify(initial));const Home=compile('app/page.tsx',{'./ui':Stub,'./platform-shell':shell}).default;
const bootstrap=renderToStaticMarkup(React.createElement(Home));check(bootstrap.includes('Каталог курсов КАМЛАБ')&&!bootstrap.includes('ПЦР: идея')&&!bootstrap.includes('questions'),'server page passes only the public shell to the browser');
const marker='PRIVATE-LESSON-AND-RESOURCE-MARKER',privateCourse=structuredClone(model.initialCourse);privateCourse.modules[0].lessons[0].body=marker;
function renderView(view,user=null){let i=0;const data=user?{course:privateCourse,user,isOwner:false,completed:[],notes:{},attempts:[],learners:[],revision:1}:null;const values=[data,'',false,view,'l1',false,null,'',[],null,false,{},false,{},null,'lesson','/?course=main#lesson/l1'];const hooks={...React,useState(){return [values[i++],()=>{}]},useEffect(){},useRef(v){return {current:v}}};const EmptyComponent=()=>null;const UI=compile('app/ui.tsx',{'react':hooks,'./catalog-ui':EmptyComponent,'./video-player':EmptyComponent,'./self-check':EmptyComponent,'./case-study':EmptyComponent,'./timed-quiz-ui':EmptyComponent,'./course':model}).default;return renderToStaticMarkup(React.createElement(UI,{initial:privateCourse}));}
for(const view of ['home','program','lesson','materials','progress','editor']){const html=renderView(view);assert.ok(!html.includes(marker)&&html.includes('Войти или зарегистрироваться')&&!html.includes('Завершить урок'));}check(true,'every protected view hides lessons and offers sign-in even on a direct guest navigation');
check(renderView('lesson',{name:'Слушатель',email:'learner@example.test',method:'email'}).includes(marker),'authenticated learners still see the complete lesson');
const root=resolve('dist/server'),paths=['index.js',...(await readdir(root,{recursive:true})).filter(p=>/\.m?js$/.test(p)&&p!=='index.js')];
const mf=new Miniflare({modules:paths.map(p=>({type:'ESModule',path:resolve(root,p)})),modulesRoot:root,compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],d1Databases:['DB'],r2Buckets:['BUCKET'],cf:false});
const db=await mf.getD1Database('DB');for(const f of (await readdir('drizzle')).filter(f=>f.endsWith('.sql')).sort())for(const sql of (await readFile('drizzle/'+f,'utf8')).split('--> statement-breakpoint'))if(sql.trim())await db.prepare(sql.trim()).run();
const base='https://academy.test',owner={'oai-authenticated-user-id':'gate-owner','oai-authenticated-user-email':'owner@example.test'},student={'oai-authenticated-user-id':'gate-student','oai-authenticated-user-email':'learner@example.test'};
async function request(path,method='GET',body,user={}){const r=await mf.dispatchFetch(base+'/api/'+path,{method,headers:{...user,...(body?{'Content-Type':'application/json',Origin:base}:{})},body:body?JSON.stringify(body):undefined});const text=await r.text();let data;try{data=JSON.parse(text);}catch{data=text;}return {status:r.status,data};}
try{
const before=await request('state');check(before.status===401&&!('course'in before.data),'anonymous course access is rejected before platform initialization');
check(!(await db.prepare('SELECT id FROM courses').first()),'guest course requests cannot initialize or own a course');
const state=(await request('state','GET',undefined,owner)).data;state.course.modules[0].lessons[0].body=marker;state.course.modules[0].lessons[0].videoUrl='https://private.example.test/video.mp4';
check((await request('course','PUT',{course:state.course,revision:state.revision},owner)).status===200,'author can retain private course text and media');
const catalog=await request('catalog');check(catalog.status===200&&catalog.data.items.length===1&&catalog.data.items[0].access===false&&catalog.data.items[0].title===state.course.title,'guests can browse the catalogue but no course is marked accessible');
check(!JSON.stringify(catalog.data).includes(marker)&&!JSON.stringify(catalog.data).includes('private.example.test')&&!JSON.stringify(catalog.data).includes('pcr-final-q'),'catalogue summaries do not serialize lesson bodies, videos or test questions');
for(const path of ['state','state?courseId=main','self-check?lessonId=l1','case-study?lessonId=l1','quiz?lessonId=pcr-final-test','files/qa-file','certificate']){const r=await request(path);assert.equal(r.status,401,path);assert.ok(!JSON.stringify(r.data).includes(marker));}check(true,'course data, exercise histories, exam sessions, files and certificate reject guest reads');
for(const [path,body] of [['progress',{lessonId:'l1',completed:true}],['notes',{lessonId:'l1',body:'spoofed'}],['quiz',{lessonId:'pcr-final-test',action:'start'}],['self-check',{lessonId:'l1',answers:{}}],['case-study',{lessonId:'l1',answers:{}}],['enroll',{courseId:'main'}]])assert.equal((await request(path,path==='notes'?'PUT':'POST',body)).status,401,path);
check(true,'guests cannot start tests, submit answers, enroll or save progress through direct API calls');
check((await request('auth/account')).status===200&&(await request('auth/account')).data.user===null,'registration and account entry remain publicly reachable');
const learner=(await request('state','GET',undefined,student)).data;check(learner.course.modules[0].lessons[0].body===marker&&learner.course.modules[0].lessons[0].videoUrl==='https://private.example.test/video.mp4'&&!learner.isOwner,'signed-in students can open the free course and preserve private media links');
check((await request('catalog','GET',undefined,student)).data.items[0].access===true,'signed-in students retain free course access');
await request('progress','POST',{lessonId:'l1',completed:true},student);check((await request('state','GET',undefined,student)).data.completed.includes('l1'),'authenticated progress is still saved normally');
const r=await mf.dispatchFetch(base+'/');const html=await r.text();check(r.status===200&&!html.includes(marker)&&!html.includes('Праймеры задают границы копируемого участка')&&!html.includes('pcr-final-q1'),'public HTML and RSC do not contain default teaching text or final-test questions');
console.log(`${checks} guest access checks passed.`);
}finally{await mf.dispose();}
