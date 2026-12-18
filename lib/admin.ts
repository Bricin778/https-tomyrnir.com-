import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../app/chatgpt-auth';
import {localSession} from './local-auth';
export async function isAdmin(){
 const user=await getChatGPTUser();
 return (!!user&&!!env.ADMIN_EMAIL&&user.email.toLowerCase()===env.ADMIN_EMAIL.toLowerCase())||await localSession();
}
async function key(){return crypto.subtle.importKey('raw',Uint8Array.from(atob(env.ROOM_LINK_KEY),c=>c.charCodeAt(0)),{name:'AES-GCM'},false,['encrypt','decrypt']);}
export async function seal(value:unknown){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const result=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(),new TextEncoder().encode(JSON.stringify(value)));
 return JSON.stringify({iv:btoa(String.fromCharCode(...iv)),data:btoa(String.fromCharCode(...new Uint8Array(result)))});
}
export async function unseal(value:string){
 const {iv,data}=JSON.parse(value);
 const result=await crypto.subtle.decrypt({name:'AES-GCM',iv:Uint8Array.from(atob(iv),c=>c.charCodeAt(0))},await key(),Uint8Array.from(atob(data),c=>c.charCodeAt(0)));
 return JSON.parse(new TextDecoder().decode(result));
}
