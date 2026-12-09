import { headers as requestHeaders } from 'next/headers';
import { authDatabase,tokenHash,createEmailSession,revokeEmailSession,getAuthenticatedUser,type AppUser } from './session-auth';
import { normalizeEmail,validatePassword } from './auth-utils';
import { hashPassword,verifyPassword,DUMMY_PASSWORD_RECORD } from './password-hash';
import { getChatGPTUser } from './chatgpt-auth';
type Account={user_id:string;email:string;name:string;password_hash:string};
export class AuthError extends Error{constructor(message:string,public status=400){super(message);}}
export async function authBody(req:Request){
 const origin=req.headers.get('origin');if((origin&&origin!==new URL(req.url).origin)||req.headers.get('sec-fetch-site')==='cross-site')throw new AuthError('Недостаточно прав для этого действия.',403);
 if(!req.headers.get('content-type')?.startsWith('application/json'))throw new AuthError('Ожидается запрос JSON.',415);
 if(Number(req.headers.get('content-length'))>10000)throw new AuthError('Слишком большой запрос.',413);
 const text=await req.text();if(text.length>10000)throw new AuthError('Слишком большой запрос.',413);
 try{const body=JSON.parse(text);if(!body||typeof body!=='object'||Array.isArray(body))throw Error();return body as Record<string,unknown>;}catch{throw new AuthError('Проверьте данные формы.');}
}
export function authError(error:unknown){
 const msg=error instanceof Error?error.message:'';
 const known=error instanceof AuthError?error:msg==='AUTH_EMAIL'?new AuthError('Укажите корректный адрес email.'):msg==='AUTH_PASSWORD'?new AuthError('Пароль должен содержать от 15 до 128 символов.'):msg==='AUTH_SESSION_CHANGED'?new AuthError('Пароль изменён. Войдите заново.',401):null;
 if(known)return Response.json({error:known.message},{status:known.status,headers:{'Cache-Control':'no-store',...(known.status===429?{'Retry-After':'900'}:{})}});
 console.error('Authentication request failed.');return Response.json({error:'Не удалось выполнить действие. Попробуйте ещё раз.'},{status:500,headers:{'Cache-Control':'no-store'}});
}
export async function rateLimit(req:Request,action:string,email?:string){
 const now=Date.now(),window=15*60*1000,start=Math.floor(now/window)*window;
 const keys=[{key:action+':ip:'+await tokenHash(req.headers.get('cf-connecting-ip')??'unknown'),limit:120}];
 if(email)keys.push({key:action+':email:'+await tokenHash(email),limit:10});
 await authDatabase().prepare('DELETE FROM auth_rate_limits WHERE expires_at<=?').bind(now).run();
 for(const {key,limit} of keys){const count=await authDatabase().prepare('INSERT INTO auth_rate_limits (key,window_start,count,expires_at) VALUES (?,?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN window_start=excluded.window_start THEN count+1 ELSE 1 END,window_start=excluded.window_start,expires_at=excluded.expires_at RETURNING count').bind(key,start,start+window).first<{count:number}>();if(!count||count.count>limit)throw new AuthError('Слишком много попыток. Повторите через 15 минут.',429);}
}
function nameValue(value:unknown){if(typeof value!=='string'||value.trim().length<2||value.trim().length>100||/[\u0000-\u001f]/.test(value))throw new AuthError('Укажите имя и фамилию — от 2 до 100 символов.');return value.trim();}
export async function accountByEmail(email:string){return authDatabase().prepare('SELECT user_id,email,name,password_hash FROM auth_users WHERE email=?').bind(email).first<Account>();}
export const publicUser=(user:AppUser)=>({name:user.displayName,email:user.email,method:user.method});
export async function register(req:Request,body:Record<string,unknown>){
 const email=normalizeEmail(body.email),name=nameValue(body.name);validatePassword(body.password);await rateLimit(req,'register',email);
 if(!await authDatabase().prepare('SELECT id FROM courses WHERE id=?').bind('main').first())throw new AuthError('Регистрация временно недоступна. Обратитесь к администратору.',503);
 if(await accountByEmail(email))throw new AuthError('Не удалось зарегистрировать этот адрес. Попробуйте войти или обратитесь к администратору.',409);
 const userId='email_'+crypto.randomUUID(),now=Date.now(),passwordHash=await hashPassword(body.password);
 const added=await authDatabase().prepare('INSERT OR IGNORE INTO auth_users (user_id,email,name,password_hash,created_at,password_changed_at) VALUES (?,?,?,?,?,?)').bind(userId,email,name,passwordHash,now,now).run();
 if(!added.meta.changes)throw new AuthError('Не удалось зарегистрировать этот адрес. Попробуйте войти или обратитесь к администратору.',409);
 const headers=await createEmailSession(userId,(await requestHeaders()).get('cookie'),passwordHash);return Response.json({user:{name,email,method:'email'}},{status:201,headers});
}
export async function login(req:Request,body:Record<string,unknown>){
 const email=normalizeEmail(body.email);if(typeof body.password!=='string'||body.password.length>1024)throw new AuthError('Неверный email или пароль.',401);
 await rateLimit(req,'login',email);const account=await accountByEmail(email),valid=await verifyPassword(body.password,account?.password_hash??DUMMY_PASSWORD_RECORD);
 if(!account||!valid)throw new AuthError('Неверный email или пароль.',401);
 return Response.json({user:{name:account.name,email:account.email,method:'email'}},{headers:await createEmailSession(account.user_id,(await requestHeaders()).get('cookie'),account.password_hash)});
}
export async function linkPassword(req:Request,body:Record<string,unknown>){
 const user=await getAuthenticatedUser(),trusted=await getChatGPTUser();
 if(!user||user.method!=='chatgpt'||trusted?.userId!==user.userId)throw new AuthError('Войдите через прежний аккаунт, чтобы сохранить его прогресс.',401);
 validatePassword(body.password);const email=normalizeEmail(trusted.email);await rateLimit(req,'link',email);
 const existing=await accountByEmail(email);if(existing||await authDatabase().prepare('SELECT user_id FROM auth_users WHERE user_id=?').bind(user.userId).first())throw new AuthError('Вход по паролю уже настроен. Используйте его или обратитесь к администратору.',409);
 const now=Date.now(),passwordHash=await hashPassword(body.password),added=await authDatabase().prepare('INSERT OR IGNORE INTO auth_users (user_id,email,name,password_hash,created_at,password_changed_at) VALUES (?,?,?,?,?,?)').bind(user.userId,email,user.displayName,passwordHash,now,now).run();
 if(!added.meta.changes)throw new AuthError('Не удалось настроить вход по паролю. Обновите страницу.',409);
 return Response.json({user:{name:user.displayName,email,method:'email'}},{headers:await createEmailSession(user.userId,(await requestHeaders()).get('cookie'),passwordHash)});
}
export async function changePassword(req:Request,body:Record<string,unknown>){
 const user=await getAuthenticatedUser();if(!user||user.method!=='email')throw new AuthError('Войдите по email и паролю.',401);
 validatePassword(body.newPassword);await rateLimit(req,'password',user.email);const account=await accountByEmail(normalizeEmail(user.email));
 if(!account||typeof body.currentPassword!=='string'||body.currentPassword.length>1024||!await verifyPassword(body.currentPassword,account.password_hash))throw new AuthError('Текущий пароль указан неверно.',401);
 const passwordHash=await hashPassword(body.newPassword),changed=await authDatabase().prepare('UPDATE auth_users SET password_hash=?,password_changed_at=? WHERE user_id=? AND password_hash=?').bind(passwordHash,Date.now(),user.userId,account.password_hash).run();
 if(!changed.meta.changes)throw new AuthError('Пароль уже изменён. Войдите заново.',409);
 await authDatabase().prepare('DELETE FROM auth_sessions WHERE user_id=?').bind(user.userId).run();
 return Response.json({changed:true},{headers:await createEmailSession(user.userId,(await requestHeaders()).get('cookie'),passwordHash)});
}
export async function logout(req:Request){const user=await getAuthenticatedUser();return Response.json({returnTo:user?.method==='chatgpt'?'/signout-with-chatgpt?return_to=%2F%23catalog':'/#catalog'},{headers:await revokeEmailSession((await requestHeaders()).get('cookie'))});}
