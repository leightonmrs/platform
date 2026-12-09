import { env } from 'cloudflare:workers';
import { headers } from 'next/headers';
import { getChatGPTUser,type ChatGPTUser } from './chatgpt-auth';
import { SESSION_COOKIE,AUTH_MODE_COOKIE,SESSION_SECONDS } from './auth-utils';
export type AppUser=ChatGPTUser&{method:'email'|'chatgpt'};
export function authDatabase(){if(!env.DB)throw new Error('Хранилище временно недоступно');return env.DB;}
export async function tokenHash(value:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).map(x=>x.toString(16).padStart(2,'0')).join('');}
export function randomToken(){return Array.from(crypto.getRandomValues(new Uint8Array(32))).map(x=>x.toString(16).padStart(2,'0')).join('');}
export function readCookie(raw:string|null,name:string){return raw?.split(';').map(p=>p.trim()).find(p=>p.startsWith(name+'='))?.slice(name.length+1)??'';}
export async function getAuthenticatedUser():Promise<AppUser|null>{
 const h=await headers(),mode=readCookie(h.get('cookie'),AUTH_MODE_COOKIE),token=readCookie(h.get('cookie'),SESSION_COOKIE);
 if(mode!=='chatgpt'&&/^[a-f0-9]{64}$/.test(token)){
  const row=await authDatabase().prepare('SELECT u.user_id,u.email,u.name FROM auth_sessions s JOIN auth_users u ON u.user_id=s.user_id WHERE s.token_hash=? AND s.expires_at>?').bind(await tokenHash(token),Date.now()).first<{user_id:string;email:string;name:string}>();
  if(row)return {userId:row.user_id,email:row.email,displayName:row.name,fullName:row.name,method:'email'};
 }
 if(mode==='email')return null;
 const user=await getChatGPTUser();return user?{...user,method:'chatgpt'}:null;
}
export function setAuthCookie(headers:Headers,name:string,value:string,maxAge=SESSION_SECONDS){headers.append('Set-Cookie',`${name}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`);}
export async function createEmailSession(userId:string,oldCookie:string|null,expectedPasswordHash:string){
 const token=randomToken(),now=Date.now(),previous=readCookie(oldCookie,SESSION_COOKIE);
 const statements=[authDatabase().prepare('DELETE FROM auth_sessions WHERE expires_at<=?').bind(now)];
 if(/^[a-f0-9]{64}$/.test(previous))statements.push(authDatabase().prepare('DELETE FROM auth_sessions WHERE token_hash=?').bind(await tokenHash(previous)));
 statements.push(authDatabase().prepare('INSERT INTO auth_sessions (token_hash,user_id,created_at,expires_at) SELECT ?,user_id,?,? FROM auth_users WHERE user_id=? AND password_hash=?').bind(await tokenHash(token),now,now+SESSION_SECONDS*1000,userId,expectedPasswordHash));
 const saved=await authDatabase().batch(statements);if(!saved.at(-1)?.meta.changes)throw new Error('AUTH_SESSION_CHANGED');
 const headers=new Headers({'Cache-Control':'no-store'});setAuthCookie(headers,SESSION_COOKIE,token);setAuthCookie(headers,AUTH_MODE_COOKIE,'email');return headers;
}
export async function revokeEmailSession(rawCookie:string|null,mode:'email'|'chatgpt'='email'){const token=readCookie(rawCookie,SESSION_COOKIE);if(/^[a-f0-9]{64}$/.test(token))await authDatabase().prepare('DELETE FROM auth_sessions WHERE token_hash=?').bind(await tokenHash(token)).run();const headers=new Headers({'Cache-Control':'no-store'});setAuthCookie(headers,SESSION_COOKIE,'',0);setAuthCookie(headers,AUTH_MODE_COOKIE,mode);return headers;}
