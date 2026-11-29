// organization-delete: solo owner, nombre exacto, y se rechaza con movimiento financiero.
import assert from 'node:assert/strict';
import {db} from './supabase-stub.mjs';
let handler, env={SUPABASE_URL:'http://x',SUPABASE_ANON_KEY:'a',SUPABASE_SERVICE_ROLE_KEY:'s'};
globalThis.Deno={serve:h=>{handler=h},env:{get:k=>env[k]}};
await import('./organization-delete.ts');
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', C='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
db.pv_organizations=[{id:A,name:'Prueba'},{id:B,name:'Con pagos'},{id:C,name:'Ajena'}];
db.pv_organization_members=[
 {organization_id:A,user_id:'u1',role:'owner',status:'active'},
 {organization_id:B,user_id:'u1',role:'owner',status:'active'},
 {organization_id:C,user_id:'u1',role:'admin',status:'active'}];
db.pv_payment_events=[{id:'p1',organization_id:B}];
db.pv_reconciliation_records=[];db.pv_statement_lines=[];db.payverify_orders=[{id:'o1',organization_id:A,status:'expired'}];
const call=async(b,m='POST')=>{const r=await handler(new Request('http://x',{method:m,headers:{Authorization:'Bearer t'},body:b===undefined?undefined:JSON.stringify(b)}));return {status:r.status,json:await r.json()}};
let r=await call({organizationId:'x',confirmName:'Prueba'}); assert.equal(r.status,400);
r=await call({organizationId:C,confirmName:'Ajena'}); assert.equal(r.status,403,'admin no puede borrar');
r=await call({organizationId:A,confirmName:'otro'}); assert.equal(r.status,400); assert.equal(r.json.error,'confirm_name_mismatch');
assert.equal(db.pv_organizations.length,3,'no borró con nombre incorrecto');
r=await call({organizationId:B,confirmName:'Con pagos'}); assert.equal(r.status,409); assert.equal(r.json.error,'organization_has_activity');
assert.equal(db.pv_organizations.length,3,'no borró con pagos');
// Una orden pagada también bloquea.
db.payverify_orders.push({id:'o2',organization_id:A,status:'paid_probable'});
r=await call({organizationId:A,confirmName:'Prueba'}); assert.equal(r.status,409);
db.payverify_orders=db.payverify_orders.filter(o=>o.id!=='o2');
r=await call({organizationId:A,confirmName:' Prueba '}); assert.equal(r.status,200); assert.equal(r.json.ok,true);
assert.deepEqual(db.pv_organizations.map(o=>o.id).sort(),[B,C].sort());
// El stub no simula el CASCADE de miembros; con la organización ya borrada responde 404.
r=await call({organizationId:A,confirmName:'Prueba'}); assert.equal(r.status,404,'ya no existe');
r=await handler(new Request('http://x',{method:'GET'})); assert.equal(r.status,405);
console.log('OK   organization-delete: owner, nombre exacto y bloqueo por movimiento');
