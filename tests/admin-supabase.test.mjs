import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';

test('Supabase staff/table writes stay restaurant-scoped and old roles cannot authorize requests', async t => {
  const restaurant='fd01f016-eaac-42c4-81fa-fcc082d7bcee';
  const adminId=crypto.randomUUID(), staffId=crypto.randomUUID(), foreignId=crypto.randomUUID();
  const profiles=[
    {id:adminId,restaurant_id:restaurant,full_name:'Admin',role:'admin',active:true},
    {id:staffId,restaurant_id:restaurant,full_name:'Staff',role:'waiter',active:true},
    {id:foreignId,restaurant_id:crypto.randomUUID(),full_name:'Other restaurant',role:'waiter',active:true}
  ];
  const tables=[];
  let failLookup=false;
  const mock=http.createServer(async (req,res)=>{
    const url=new URL(req.url,'http://localhost');
    let raw=''; for await(const chunk of req) raw+=chunk;
    const body=raw?JSON.parse(raw):null;
    const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data));};
    if(url.pathname==='/rest/v1/audit_logs') return reply(201,null);
    const collection=url.pathname==='/rest/v1/staff_profiles'?profiles:
      url.pathname==='/rest/v1/restaurant_tables'?tables:null;
    if(!collection) return reply(404,{message:'Unexpected test request'});
    if(failLookup) return reply(400,{message:'Database unavailable'});
    // The test requires both staff reads/updates and table reads to be scoped.
    if(req.method!=='POST') assert.equal(url.searchParams.get('restaurant_id'),'eq.'+restaurant);
    let rows=collection.filter(row=>['id','restaurant_id','active','table_number'].every(key=>{
      const expected=url.searchParams.get(key); return !expected || expected==='eq.'+String(row[key]);
    }));
    if(req.method==='PATCH') for(const row of rows) Object.assign(row,body);
    if(req.method==='POST'){
      assert.equal(body.restaurant_id,restaurant);
      if(tables.some(row=>row.table_number===body.table_number)) return reply(409,{code:'23505',message:'Duplicate table'});
      const row={id:crypto.randomUUID(),...body}; collection.push(row); rows=[row];
    }
    return reply(req.method==='POST'?201:200,req.headers.accept?.includes('vnd.pgrst.object')?rows[0]:rows);
  });
  await new Promise(resolve=>mock.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>{mock.closeAllConnections();mock.close(resolve);}));
  Object.assign(process.env,{
    VERCEL:'1',NODE_ENV:'test',AUTH_MODE:'supabase',DATA_MODE:'supabase',
    SESSION_SECRET:'isolated-test-session-key-1234567890',
    SUPABASE_URL:'http://127.0.0.1:'+mock.address().port,
    SUPABASE_SERVICE_ROLE_KEY:'test-only',SUPABASE_ANON_KEY:'test-only',
    DEMO_ADMIN_EMAIL:'',DEMO_WAITER_EMAIL:'',DEMO_CASHIER_EMAIL:'',DEMO_KITCHEN_EMAIL:'',DEMO_MANAGER_EMAIL:''
  });
  const {requestHandler}=await import('../server/index.mjs');
  const server=http.createServer(requestHandler);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>{server.closeAllConnections();server.close(resolve);}));
  const base='http://127.0.0.1:'+server.address().port;
  function credentials(id,role){
    const csrf='test-csrf', iv=crypto.randomBytes(12);
    const key=crypto.createHash('sha256').update(process.env.SESSION_SECRET).digest();
    const cipher=crypto.createCipheriv('aes-256-gcm',key,iv);
    const payload={user:{id,role,restaurantId:restaurant},csrf,expiresAt:Date.now()+60000};
    const encrypted=Buffer.concat([cipher.update(JSON.stringify(payload),'utf8'),cipher.final()]);
    const token=Buffer.concat([iv,cipher.getAuthTag(),encrypted]).toString('base64url');
    return {Cookie:'lumiere_sid='+token+'; lumiere_csrf='+csrf,'x-csrf-token':csrf};
  }
  async function call(path,method='GET',body,headers=credentials(adminId,'admin')){
    const response=await fetch(base+path,{method,redirect:'manual',headers:{...headers,'Content-Type':'application/json'},
      ...(body===undefined?{}:{body:JSON.stringify(body)})});
    const raw=await response.text();
    return {status:response.status,data:raw.startsWith('{')?JSON.parse(raw):raw};
  }
  const staffCookie=credentials(staffId,'waiter');
  assert.equal((await call('/api/auth/me','GET',undefined,staffCookie)).status,200);
  const edited=await call('/api/admin/staff/'+staffId,'PUT',{fullName:'New Name',role:'cashier',active:true});
  assert.equal(edited.status,200);
  assert.equal(edited.data.user.fullName,'New Name');
  assert.equal(profiles[1].role,'cashier');
  assert.equal((await call('/api/auth/me','GET',undefined,staffCookie)).status,401);
  assert.equal((await call('/staff/dashboard','GET',undefined,staffCookie)).status,302);
  assert.equal((await call('/api/admin/staff/'+foreignId,'PUT',{fullName:'No',role:'admin',active:true})).status,404);
  assert.equal(profiles[2].role,'waiter');
  const list=await call('/api/admin/staff');
  assert.equal(list.data.staff.length,2);
  assert.equal((await call('/api/admin/staff/'+adminId,'PUT',{fullName:'Admin',role:'waiter',active:true})).status,403);
  const table=await call('/api/admin/tables','POST',{tableNumber:101,zone:'Terrace'});
  assert.equal(table.status,201);
  assert.equal(tables[0].table_number,'T-101');
  assert.equal((await call('/api/admin/tables','POST',{tableNumber:101})).status,409);
  const read=await call('/api/admin/tables');
  assert.equal(read.data.tables[0].qr_secret,table.data.table.qr_secret);
  profiles[0].active=false;
  assert.equal((await call('/api/admin/tables')).status,401);
  profiles[0].active=true;
  failLookup=true;
  assert.equal((await call('/api/admin/tables')).status,503);
});
