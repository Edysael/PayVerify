import {createClient} from "https://esm.sh/@supabase/supabase-js@2.49.1";
const h={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json"};
const out=(s:number,b:unknown)=>new Response(JSON.stringify(b),{status:s,headers:h});
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Elimina una organización creada por error o de prueba.
 * - Solo el propietario (owner) activo de esa organización.
 * - Hay que escribir el nombre exacto de la organización (confirmName).
 * - Se rechaza si la organización ya tiene movimiento financiero real (pagos detectados,
 *   conciliaciones, líneas de extracto u órdenes pagadas/por revisar): esos datos son un registro
 *   contable y no se borran desde aquí.
 * - Las tablas hijas (llaves, dispositivos, cuentas, remitentes, órdenes sin pago) caen por ON DELETE CASCADE.
 */
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:h});
 if(req.method!=="POST")return out(405,{error:"method_not_allowed"});
 const auth=req.headers.get("Authorization");if(!auth?.startsWith("Bearer "))return out(401,{error:"unauthorized"});
 const url=Deno.env.get("SUPABASE_URL"),anon=Deno.env.get("SUPABASE_ANON_KEY"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!anon||!service)return out(503,{error:"server_not_configured"});
 const userClient=createClient(url,anon,{global:{headers:{Authorization:auth}}}),admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await userClient.auth.getUser();if(error||!user)return out(401,{error:"invalid_session"});
 let b:any;try{b=await req.json()}catch{return out(400,{error:"invalid_json"})}
 if(!b||typeof b!=="object"||typeof b.organizationId!=="string"||!UUID.test(b.organizationId)||typeof b.confirmName!=="string")return out(400,{error:"invalid_request"});
 const orgId:string=b.organizationId;

 // Solo el propietario activo de esa organización.
 const {data:mem}=await admin.from("pv_organization_members").select("role,status")
  .eq("organization_id",orgId).eq("user_id",user.id).eq("status","active").maybeSingle();
 if(!mem||mem.role!=="owner")return out(403,{error:"forbidden"});

 const {data:org}=await admin.from("pv_organizations").select("id,name").eq("id",orgId).maybeSingle();
 if(!org)return out(404,{error:"organization_not_found"});
 if(b.confirmName.trim()!==String(org.name).trim())return out(400,{error:"confirm_name_mismatch"});

 // Movimiento real: no se borra.
 const busy:string[]=[];
 for(const t of ["pv_payment_events","pv_reconciliation_records","pv_statement_lines"]){
  const {data,error:e}=await admin.from(t).select("id").eq("organization_id",orgId).limit(1);
  if(e)return out(500,{error:"organization_delete_failed"});
  if((data?.length??0)>0)busy.push(t);
 }
 const {data:paid,error:pe}=await admin.from("payverify_orders").select("id").eq("organization_id",orgId)
  .in("status",["paid_probable","paid_confirmed","needs_review"]).limit(1);
 if(pe)return out(500,{error:"organization_delete_failed"});
 if((paid?.length??0)>0)busy.push("payverify_orders");
 if(busy.length>0)return out(409,{error:"organization_has_activity"});

 // El registro de auditoría de la propia organización cae con ella (ON DELETE CASCADE).
 const {error:delErr}=await admin.from("pv_organizations").delete().eq("id",orgId);
 if(delErr)return out(500,{error:"organization_delete_failed"});
 return out(200,{ok:true,deleted:{id:org.id,name:org.name}});
});
