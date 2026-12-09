import { authBody,authError,changePassword } from '../../../auth-service';
export async function POST(req:Request){try{return await changePassword(req,await authBody(req));}catch(e){return authError(e);}}
