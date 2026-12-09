import { authBody,authError,AuthError,rateLimit,accountByEmail } from '../../../auth-service';
import { authDatabase,randomToken,tokenHash,getAuthenticatedUser } from '../../../session-auth';
import { normalizeEmail,validatePassword } from '../../../auth-utils';
import { hashPassword } from '../../../password-hash';
export async function POST(req:Request){try{
 const body=await authBody(req),now=Date.now();
 if(body.action==='issue'){
  const user=await getAuthenticatedUser(),course=await authDatabase().prepare('SELECT owner_id FROM courses WHERE id=?').bind('main').first<{owner_id:string}>();
  if(!user)throw new AuthError('Войдите в аккаунт администратора.',401);
  if(course?.owner_id!==user.userId)throw new AuthError('Недостаточно прав для этого действия.',403);
  const email=normalizeEmail(body.email);await rateLimit(req,'reset-issue',email);const account=await accountByEmail(email);if(!account)throw new AuthError('Аккаунт с входом по паролю не найден.',404);
  const token=randomToken(),hash=await tokenHash(token),expiresAt=now+30*60*1000;
  await authDatabase().batch([
   authDatabase().prepare('UPDATE auth_password_resets SET used_at=? WHERE user_id=? AND used_at IS NULL').bind(now,account.user_id),
   authDatabase().prepare('INSERT INTO auth_password_resets (token_hash,user_id,issued_by,created_at,expires_at) VALUES (?,?,?,?,?)').bind(hash,account.user_id,user.userId,now,expiresAt),
  ]);
  return Response.json({url:new URL('/auth#reset='+token,new URL(req.url).origin).href,expiresAt,email:account.email},{headers:{'Cache-Control':'no-store'}});
 }
 if(body.action!=='complete'||typeof body.token!=='string'||! /^[a-f0-9]{64}$/.test(body.token))throw new AuthError('Ссылка восстановления недействительна.',400);
 validatePassword(body.newPassword);await rateLimit(req,'reset-complete');const hash=await tokenHash(body.token);
 const reset=await authDatabase().prepare('SELECT user_id FROM auth_password_resets WHERE token_hash=? AND used_at IS NULL AND expires_at>?').bind(hash,now).first<{user_id:string}>();if(!reset)throw new AuthError('Ссылка истекла или уже использована. Запросите новую.',400);
 const passwordHash=await hashPassword(body.newPassword),finishedAt=Date.now(),valid='SELECT user_id FROM auth_password_resets WHERE token_hash=? AND used_at IS NULL AND expires_at>?';
 const results=await authDatabase().batch([
  authDatabase().prepare('UPDATE auth_users SET password_hash=?,password_changed_at=? WHERE user_id=('+valid+')').bind(passwordHash,finishedAt,hash,finishedAt),
  authDatabase().prepare('DELETE FROM auth_sessions WHERE user_id=('+valid+')').bind(hash,finishedAt),
  authDatabase().prepare('UPDATE auth_password_resets SET used_at=? WHERE token_hash=? AND used_at IS NULL AND expires_at>?').bind(finishedAt,hash,finishedAt),
 ]);
 if(!results[0].meta.changes)throw new AuthError('Ссылка истекла или уже использована. Запросите новую.',400);
 return Response.json({changed:true},{headers:{'Cache-Control':'no-store'}});
 }catch(e){return authError(e);}}
