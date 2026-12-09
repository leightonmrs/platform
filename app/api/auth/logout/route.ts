import { authBody,authError,logout } from '../../../auth-service';
export async function POST(req:Request){try{await authBody(req);return await logout(req);}catch(e){return authError(e);}}
