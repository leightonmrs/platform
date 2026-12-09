import { authBody,authError,register,linkPassword,publicUser } from '../../../auth-service';
import { getAuthenticatedUser,authDatabase } from '../../../session-auth';
export const dynamic='force-dynamic';
export async function GET(){try{
 const user=await getAuthenticatedUser();if(!user)return Response.json({user:null,isOwner:false,hasPassword:false},{headers:{'Cache-Control':'no-store'}});
 const owner=await authDatabase().prepare('SELECT owner_id FROM courses WHERE id=?').bind('main').first<{owner_id:string}>(),password=await authDatabase().prepare('SELECT user_id FROM auth_users WHERE user_id=?').bind(user.userId).first();
 return Response.json({user:publicUser(user),isOwner:owner?.owner_id===user.userId,hasPassword:!!password},{headers:{'Cache-Control':'no-store'}});
 }catch(e){return authError(e);}}
export async function POST(req:Request){try{const body=await authBody(req);return body.action==='link'?await linkPassword(req,body):await register(req,body);}catch(e){return authError(e);}}
