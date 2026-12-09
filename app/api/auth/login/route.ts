import { authBody,authError,login } from '../../../auth-service';
export async function POST(req:Request){try{return await login(req,await authBody(req));}catch(e){return authError(e);}}
