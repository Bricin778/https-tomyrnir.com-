import { env } from 'cloudflare:workers';
import { isAdmin,unseal } from '../../../lib/admin';
export async function GET(req:Request){
 const admin=await isAdmin();const headers={'Cache-Control':'no-store'};
 if(!admin)return Response.json({admin:false},{headers});
 const roomId=new URL(req.url).searchParams.get('room');if(roomId){const r=await env.DB.prepare('SELECT id,state,admin_links FROM rooms WHERE id=? AND deleted_at IS NULL').bind(roomId).first<{id:string,state:string,admin_links:string|null}>();if(!r)return Response.json({error:'Комната не найдена.'},{status:404,headers});return Response.json({room:{id:r.id,state:JSON.parse(r.state),tokens:r.admin_links?await unseal(r.admin_links):null}},{headers});}
 if(!new URL(req.url).searchParams.has('rooms'))return Response.json({admin:true},{headers});
 const trash=new URL(req.url).searchParams.has('trash');
 const list=await env.DB.prepare('SELECT id,state,admin_links,created_at FROM rooms WHERE deleted_at IS '+(trash?'NOT NULL':'NULL')+' ORDER BY created_at DESC LIMIT 100').all<{id:string,state:string,admin_links:string|null,created_at:string}>();
 const rooms=await Promise.all(list.results.map(async r=>({id:r.id,state:JSON.parse(r.state),createdAt:r.created_at,tokens:r.admin_links?await unseal(r.admin_links):null})));
 return Response.json({admin:true,rooms},{headers});
}
export async function POST(req:Request){
 if(req.headers.get('origin')!==new URL(req.url).origin||!await isAdmin())return Response.json({error:'Доступ только администратору.'},{status:403});
 const body=await req.json() as {action:string,id:string};
 if(body.action==='purge'){await env.DB.prepare('DELETE FROM rooms WHERE deleted_at IS NOT NULL').run();return Response.json({ok:true});}
 if(!['delete','restore'].includes(body.action))return Response.json({error:'Неизвестное действие.'},{status:400});
 const deleted=body.action==='delete'?new Date().toISOString():null;
 const result=await env.DB.prepare('UPDATE rooms SET deleted_at=? WHERE id=?').bind(deleted,body.id).run();
 return Response.json({ok:!!result.meta.changes});
}
