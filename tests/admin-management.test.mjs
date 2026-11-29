import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import vm from 'node:vm';

// Isolated in-memory server; never use the restaurant's configured credentials.
Object.assign(process.env, {
  VERCEL: '1', NODE_ENV: 'test', AUTH_MODE: 'demo', DATA_MODE: 'demo',
  SUPABASE_URL: 'http://127.0.0.1:1', SUPABASE_SERVICE_ROLE_KEY: 'test-only', SUPABASE_ANON_KEY: 'test-only',
  DEMO_ADMIN_EMAIL: 'admin@test.invalid', DEMO_ADMIN_PASSWORD: 'test-admin-password', DEMO_ADMIN_2FA: '123456',
  DEMO_WAITER_EMAIL: 'waiter@test.invalid', DEMO_WAITER_PASSWORD: 'test-waiter-password',
  DEMO_KITCHEN_EMAIL: '', DEMO_KITCHEN_PASSWORD: '', DEMO_CASHIER_EMAIL: '', DEMO_CASHIER_PASSWORD: '',
  DEMO_MANAGER_EMAIL: '', DEMO_MANAGER_PASSWORD: ''
});
const { requestHandler } = await import('../server/index.mjs');

test('admin staff and table workflows enforce access and keep new tables synchronized', async t => {
  const server = http.createServer(requestHandler);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }));
  const base = 'http://127.0.0.1:' + server.address().port;
  async function call(path, method='GET', body, session, extra={}) {
    const response = await fetch(base+path, { method, redirect:'manual', headers:{
      ...(body===undefined?{}:{'Content-Type':'application/json'}),
      ...(session?{Cookie:session.cookie, 'x-csrf-token':session.csrf}:{}), ...extra
    }, ...(body===undefined?{}:{body:JSON.stringify(body)}) });
    const content = await response.text();
    return { status: response.status, data: content.startsWith('{')?JSON.parse(content):content, response };
  }
  async function login(email,password,twoFactorCode) {
    const result=await call('/api/auth/login','POST',{email,password,twoFactorCode});
    assert.equal(result.status,200);
    return { cookie:result.response.headers.getSetCookie().map(c=>c.split(';')[0]).join('; '),
      csrf:result.data.csrfToken, user:result.data.user };
  }
  const admin=await login('admin@test.invalid','test-admin-password','123456');
  const waiter=await login('waiter@test.invalid','test-waiter-password');
  const create={fullName:'Test Staff One',email:'one@test.invalid',password:'staff-test-password',role:'waiter'};
  const one=await call('/api/admin/staff','POST',create,admin);
  const two=await call('/api/admin/staff','POST',{...create,email:'two@test.invalid'},admin);
  assert.equal(one.status,201);
  assert.equal(two.status,201);
  assert.notEqual(one.data.user.id,two.data.user.id);
  const id=one.data.user.id;
  const staffSession=await login(create.email,create.password);
  let list=await call('/api/admin/staff','GET',undefined,admin);
  assert.equal(list.data.staff.find(s=>s.id===id).fullName,create.fullName);
  assert.equal(JSON.stringify(list.data).includes('password'),false);
  assert.equal((await call('/api/admin/staff')).status,401);
  assert.equal((await call('/api/admin/staff','GET',undefined,waiter)).status,403);
  const edit={fullName:'Updated Staff',role:'cashier',active:true};
  assert.equal((await call('/api/admin/staff/'+id,'PUT',edit,waiter)).status,403);
  assert.equal((await call('/api/admin/staff/'+id,'PUT',edit,admin,{'x-csrf-token':'wrong'})).status,403);
  assert.equal((await call('/api/admin/staff/'+id,'PUT',edit,admin)).status,200);
  assert.equal((await call('/api/staff/orders','GET',undefined,staffSession)).status,401);
  assert.equal((await call('/staff/dashboard','GET',undefined,staffSession)).status,302);
  const changed=await login(create.email,create.password);
  assert.equal(changed.user.role,'cashier');
  assert.equal((await call('/api/staff/orders','GET',undefined,changed)).status,403);
  assert.equal((await call('/api/manager/tables','GET',undefined,changed)).status,200);
  assert.equal((await call('/api/admin/staff/'+id,'PUT',{...edit,active:false},admin)).status,200);
  assert.equal((await call('/api/auth/me','GET',undefined,changed)).status,401);
  assert.equal((await call('/api/auth/login','POST',{email:create.email,password:create.password})).status,401);
  assert.equal((await call('/api/admin/staff/'+admin.user.id,'PUT',{...edit,role:'waiter'},admin)).status,403);
  assert.equal((await call('/api/admin/staff/'+id,'PUT',{...edit,role:'owner'},admin)).status,422);
  assert.equal((await call('/api/admin/staff/'+id,'PUT',null,admin)).status,422);

  assert.equal((await call('/api/admin/tables','POST',{tableNumber:9},waiter)).status,403);
  assert.equal((await call('/api/admin/tables','POST',{tableNumber:9},admin,{'x-csrf-token':'wrong'})).status,403);
  for(const tableNumber of [0,-1,1.5,10000,'<script>']){
    assert.equal((await call('/api/admin/tables','POST',{tableNumber},admin)).status,422);
  }
  const created=await call('/api/admin/tables','POST',{tableNumber:9,zone:'Garden'},admin);
  assert.equal(created.status,201);
  assert.equal(created.data.table.table_number,'T-09');
  assert.match(created.data.table.qr_secret,/^[a-f0-9]{48}$/);
  assert.equal((await call('/api/admin/tables','POST',{tableNumber:'T-09'},admin)).status,409);
  const hundred=await call('/api/admin/tables','POST',{tableNumber:100},admin);
  assert.equal(hundred.status,201);
  assert.notEqual(created.data.table.qr_secret,hundred.data.table.qr_secret);
  const tables=await call('/api/staff/tables','GET',undefined,waiter);
  assert(tables.data.tables.some(x=>x.table_number==='T-09'));
  assert(!JSON.stringify(tables.data).includes('qr_secret'));
  assert.equal((await call('/api/staff/tables')).status,401);
  const scanned=await call('/api/customer/session','POST',{table:'T-09',qrSecret:created.data.table.qr_secret});
  assert.equal(scanned.status,201);
  assert.equal(scanned.data.session.table,'T-09');
  assert.equal((await call('/api/customer/session','POST',{table:'T-100',qrSecret:created.data.table.qr_secret})).status,403);
  assert.equal((await call('/api/customer/session','POST',{table:'T-100',qrSecret:hundred.data.table.qr_secret})).status,201);
  const guest={'x-table-token':scanned.data.session.token};
  const order=await call('/api/customer/orders','POST',{items:[{menuItemId:'m1',quantity:2}]},undefined,guest);
  assert.equal(order.status,201);
  assert.equal(order.data.order.table,'T-09');
  assert.equal((await call('/api/staff/orders','POST',{table:'T-09',items:[{id:'m2',qty:1}]},waiter)).status,201);
  const bills=await call('/api/manager/tables','GET',undefined,admin);
  assert.equal(bills.data.tables.find(x=>x.table==='T-09').subtotal,1520);
  assert.equal(bills.data.tables.find(x=>x.table==='T-100').subtotal,0);
  const other={'x-table-token':hundred.data.table.qr_secret};
  assert.deepEqual((await call('/api/customer/orders','GET',undefined,undefined,other)).data.orders,[]);
  const audit=await call('/api/admin/audit','GET',undefined,admin);
  assert(audit.data.events.some(e=>e.action==='admin.staff.updated'));
  assert(audit.data.events.some(e=>e.action==='admin.table.created'));
});

test('frontend preserves edit drafts and builds table-specific QR links beyond the original eight', () => {
  const source=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
  const qr=fs.readFileSync(new URL('../vendor/qrcode-generator.js',import.meta.url),'utf8');
  const elements={app:{innerHTML:''},'toast-region':{innerHTML:''}};
  const context=vm.createContext({
    URLSearchParams, console, setTimeout:()=>0, clearTimeout:()=>{},
    localStorage:{getItem:()=>null,setItem:()=>{}},
    location:{protocol:'file:',hostname:'localhost',origin:'http://localhost:4174',pathname:'/menu',search:'?table=T-100'},
    document:{getElementById:id=>elements[id]||null,cookie:''},
    window:{scrollTo:()=>{}}, navigator:{}
  });
  vm.runInContext(qr,context);
  vm.runInContext(source,context);
  vm.runInContext(`
    if(state.table!=='T-100') throw new Error('QR table was discarded');
    state.authUser={id:'admin-id',role:'admin'};
    state.mode='admin';
    applyDiningTables([{id:'table-id',table_number:'T-100',zone:'Garden',active:true,qr_secret:'abc123'}]);
    openTableEditor();
    adminUi.tableDraft.tableNumber='101';
    adminUi.tableDraft.zone='Terrace';
    render();
    if(!document.getElementById('app').innerHTML.includes('value="101"')) throw new Error('Table draft reset');
    adminUi.tableOpen=false;
    adminUi.staff=[{id:'staff-id',fullName:'Name <b>',role:'waiter',active:true}];
    openStaffEditor('staff-id');
    adminUi.staffDraft.fullName='Updated <name>';
    render();
    if(!document.getElementById('app').innerHTML.includes('Updated &lt;name&gt;')) throw new Error('Staff draft reset/unescaped');
    state.staffInviteOpen=false;
    if(!waiterOrderModal().includes('T-100')) throw new Error('Waiter lacks new table');
    const link=new URLSearchParams(tableMenuUrl('T-100').split('?')[1]);
    if(link.get('table')!=='T-100'||link.get('qr')!=='abc123') throw new Error('Incorrect QR link');
    if(!qrSvg('T-100').includes('<svg')) throw new Error('QR generation failed');
  `,context);
});
