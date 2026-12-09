import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from 'typescript';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const nativeRequire=createRequire(import.meta.url);
function compile(path,overrides={}){const out=ts.transpileModule(readFileSync(path,'utf8'),{fileName:path,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,m={exports:{}};new Function('require','module','exports',out)(name=>overrides[name]??nativeRequire(name),m,m.exports);return m.exports;}
const utils=compile('app/auth-utils.ts');let checks=0;function check(ok,label){assert.ok(ok,label);checks++;console.log('PASS',label);}
for(const v of ['https://evil.test','//evil.test','/\\evil.test','/api/auth/login','/auth','/auth?return_to=/','javascript:alert(1)',null])assert.equal(utils.safeAuthReturn(v),'/#catalog');
check(utils.safeAuthReturn('/?course=main#lesson/l1')==='/?course=main#lesson/l1','safe lesson return links survive while external, API and auth redirects are rejected');
check(utils.normalizeEmail(' Learner@Example.test ')==='learner@example.test','email normalization is stable across login and registration');
for(const p of ['short',' '.repeat(20),'x'.repeat(129),null])assert.throws(()=>utils.validatePassword(p),/AUTH_PASSWORD/);utils.validatePassword('Длинная фраза для КАМЛАБ');check(true,'long Unicode passphrases are accepted while blank, short and oversized passwords are rejected');
function render(mode='login',account=null){let i=0;const values=[account,mode,false,false,'','',false,'','','','','','/#catalog','','',''];const hooks={...React,useState(){return [values[i++],()=>{}]},useEffect(){}};const Page=compile('app/auth/page.tsx',{'react':hooks,'../auth-utils':utils}).default;return renderToStaticMarkup(React.createElement(Page));}
const login=render();check(login.includes('Войти в КАМЛАБ')&&login.includes('type="email"')&&/autocomplete="current-password"/i.test(login)&&login.includes('Войти в прежний аккаунт'),'default entry is email and password while the legacy sign-in remains explicit');
const register=render('register');check(register.includes('Имя и фамилия')&&register.includes('Зарегистрироваться')&&register.includes('Повторите пароль')&&/autocomplete="new-password"/i.test(register),'registration exposes name, email and confirmed password with password-manager support');
const old={user:{name:'Автор',email:'owner@example.test',method:'chatgpt'},isOwner:true,hasPassword:false},profile=render('login',old);
check(profile.includes('Создать пароль')&&profile.includes('права доступа сохранятся')&&profile.includes('Восстановить доступ слушателя'),'the owner can add password sign-in and issue learner recovery links');
const learner={user:{name:'Слушатель',email:'learner@example.test',method:'email'},isOwner:false,hasPassword:true},learnerProfile=render('login',learner);
check(learnerProfile.includes('Сменить пароль')&&learnerProfile.includes('Выйти из аккаунта')&&!learnerProfile.includes('Восстановить доступ слушателя'),'learner profile offers password and logout controls without owner recovery tools');
const reset=render('reset');check(reset.includes('Новый пароль')&&reset.includes('Повторите пароль')&&!reset.includes('type="email"'),'recovery uses the one-time link and a confirmed new password without a ChatGPT account');
check(['self-check.tsx','case-study.tsx','timed-quiz-ui.tsx','catalog-ui.tsx','ui.tsx'].every(p=>readFileSync('app/'+p,'utf8').includes('/auth?return_to=')&&!readFileSync('app/'+p,'utf8').includes('/signin-with-chatgpt')),'all learner sign-in links lead to ordinary email registration');
console.log(`${checks} authentication UI checks passed.`);
