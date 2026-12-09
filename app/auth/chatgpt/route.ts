import { headers as requestHeaders } from 'next/headers';
import { safeAuthReturn } from '../../auth-utils';
import { revokeEmailSession } from '../../session-auth';
export const dynamic='force-dynamic';
export async function GET(req:Request){
 if(req.headers.get('sec-fetch-site')==='cross-site')return new Response('Откройте вход с платформы КАМЛАБ.',{status:403});
 const returnTo=safeAuthReturn(new URL(req.url).searchParams.get('return_to'));
 const headers=await revokeEmailSession((await requestHeaders()).get('cookie'),'chatgpt');
 headers.set('Location','/signin-with-chatgpt?return_to='+encodeURIComponent(returnTo));
 return new Response(null,{status:302,headers});
}
