export const SESSION_COOKIE='__Host-kamlab_session';
export const AUTH_MODE_COOKIE='__Host-kamlab_auth_mode';
export const SESSION_SECONDS=30*24*60*60;
export function safeAuthReturn(value:unknown){
 if(typeof value!=='string'||!value.startsWith('/')||value.startsWith('//')||/[\\\u0000-\u001f]/.test(value))return '/#catalog';
 try{const u=new URL(value,'https://app.local');return u.origin==='https://app.local'&&u.pathname==='/'?u.pathname+u.search+u.hash:'/#catalog';}catch{return '/#catalog';}
}
export function authPath(returnTo:string){return '/auth?return_to='+encodeURIComponent(safeAuthReturn(returnTo));}
export function normalizeEmail(value:unknown){
 if(typeof value!=='string')throw new Error('AUTH_EMAIL');const email=value.trim().toLowerCase();
 if(email.length>254||! /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email))throw new Error('AUTH_EMAIL');return email;
}
export function validatePassword(value:unknown):asserts value is string{
 if(typeof value!=='string'||[...value].length<15||[...value].length>128||new TextEncoder().encode(value).length>1024||!value.trim())throw new Error('AUTH_PASSWORD');
}
