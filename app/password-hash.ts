import { scrypt,timingSafeEqual,randomBytes } from 'node:crypto';
const options={N:16384,r:8,p:5,maxmem:32*1024*1024};
const derive=(password:string,salt:Uint8Array)=>new Promise<Buffer>((resolve,reject)=>scrypt(password,salt,32,options,(error,key)=>error?reject(error):resolve(key)));
export async function hashPassword(password:string){const salt=randomBytes(16),key=await derive(password,salt);return `scrypt$16384$8$5$${salt.toString('hex')}$${key.toString('hex')}`;}
export async function verifyPassword(password:string,record:string){
 const match=/^scrypt\$16384\$8\$5\$([a-f0-9]{32})\$([a-f0-9]{64})$/.exec(record);if(!match)return false;
 const actual=await derive(password,Buffer.from(match[1],'hex'));return timingSafeEqual(actual,Buffer.from(match[2],'hex'));
}
export const DUMMY_PASSWORD_RECORD='scrypt$16384$8$5$00000000000000000000000000000000$'+'00'.repeat(32);
