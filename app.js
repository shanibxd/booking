const menu = [
  { id:'m1', category:'Starters', name:'Heirloom Tomato', desc:'Stracciatella, basil oil, aged balsamic, toasted sourdough.', price:420, tags:['Vegetarian','Gluten-aware'], image:'https://images.unsplash.com/photo-1541014741259-de529411b96a?auto=format&fit=crop&w=900&q=85' },
  { id:'m2', category:'Starters', name:'Cured Salmon', desc:'Citrus crème fraîche, fennel pollen, rye tuile, dill.', price:680, tags:['Chef’s pick','Pescatarian'], image:'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=900&q=85' },
  { id:'m3', category:'Starters', name:'Wild Mushroom', desc:'Forest mushrooms, smoked potato, truffle jus, chive.', price:560, tags:['Vegetarian','Vegan option'], image:'https://images.unsplash.com/photo-1505253716362-afaea1d3d1af?auto=format&fit=crop&w=900&q=85' },
  { id:'m4', category:'Main Course', name:'Charred Sea Bass', desc:'Saffron beurre blanc, baby leeks, preserved lemon, herbs.', price:1240, tags:['Pescatarian','Signature'], image:'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=900&q=85' },
  { id:'m5', category:'Main Course', name:'Black Garlic Chicken', desc:'Jus gras, confit potato, baby carrots, tarragon.', price:1080, tags:['Gluten-aware','House favourite'], image:'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=900&q=85' },
  { id:'m6', category:'Main Course', name:'Truffle Tagliolini', desc:'Hand-cut pasta, parmesan fondue, black truffle, parsley.', price:980, tags:['Vegetarian','Contains dairy'], image:'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=900&q=85' },
  { id:'m7', category:'Desserts', name:'Pear & Tonka', desc:'Poached pear, tonka sabayon, almond crumble, vanilla gelato.', price:520, tags:['Vegetarian','Sweet'], image:'https://images.unsplash.com/photo-1519915028121-7d3463d20b13?auto=format&fit=crop&w=900&q=85' },
  { id:'m8', category:'Desserts', name:'Dark Chocolate', desc:'70% cacao crémeux, salted caramel, cocoa nib tuile.', price:540, tags:['Vegetarian','Signature'], image:'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=900&q=85' },
  { id:'m9', category:'Beverages', name:'Citrus Spritz', desc:'Blood orange, elderflower, tonic, rosemary, zero proof.', price:340, tags:['Zero proof','Refreshing'], image:'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=900&q=85' },
];

const fallbackMenuImages = [
  'https://images.unsplash.com/photo-1541014741259-de529411b96a?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1505253716362-afaea1d3d1af?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1519915028121-7d3463d20b13?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=900&q=85',
  'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=900&q=85'
];

const stableMenuFallback = (item,index) => {
  if(Number.isInteger(index)) return fallbackMenuImages[index%fallbackMenuImages.length];

  const key=String(item?.id||item?.name||'menu-item');
  let hash=0;
  for(const character of key) hash=(hash*31+character.charCodeAt(0))>>>0;
  return fallbackMenuImages[hash%fallbackMenuImages.length];
};

const menuImageFor = (item,index) =>
  item?.image || menu.find(existing => existing.id === item?.id)?.image || stableMenuFallback(item,index);

const diningTables = ['T-01','T-02','T-03','T-04','T-05','T-06','T-07','T-08'];
const adminUi = { staff: [], staffLoaded: false, staffError: '', tables: [],
  staffId: null, staffDraft: {}, tableOpen: false, tableDraft: {}, tableError: '', tableLoading: false };
const staffRoles = { waiter: 'Waiter', kitchen: 'Kitchen Staff', cashier: 'Cashier', manager: 'Manager', admin: 'Admin' };
const tableFromUrl = new URLSearchParams(location.search).get('table');
const qrSecretFromUrl = new URLSearchParams(location.search).get('qr');

const initialState = {
  mode:'customer', table:'T-07', tableToken:null, tableQrSecrets:{}, category:'All dishes', query:'', cart:[], requests:[], orders:[
    { id:'LH-2048', table:'T-07', items:[{name:'Cured Salmon', qty:1},{name:'Charred Sea Bass',qty:1}], total:1920, status:'Preparing', time:'7 min ago', note:'Sea bass sauce on the side.' }
  ], orderStatus:3, waiterOpen:false, cartOpen:false, itemModal:null, paymentModal:false, paymentMethod:'UPI', billOpen:false, cashierTable:null, selectedTable:'T-07', tableBills:[], qrTable:null, confirmation:false, adminTab:'Menu', toast:null, loginOpen:false, loginEmail:'', loginPassword:'', login2fa:'', loginError:'', loginLoading:false, waiterOrderOpen:false, waiterOrderTable:'T-07', waiterOrderCart:[], waiterOrderNote:'', waiterOrderError:'', waiterOrderLoading:false, staffInviteOpen:false, staffInviteError:'', staffInviteLoading:false, menuEditorOpen:false, menuEditorId:null, menuEditorError:'', menuEditorLoading:false, menuImageData:null, authUser:null,
};

let state = {...initialState, ...(JSON.parse(localStorage.getItem('lumiere-state') || 'null') || {})};

if(/^T-\d{2,4}$/.test(tableFromUrl||'')) state.table=tableFromUrl;
state.selectedTable=state.table;
state.waiterOrderTable=state.table;
state.authUser = null;
state.paymentModal = false;
state.billOpen = false;

if(['staff','kitchen','manager','admin'].includes(state.mode)) state.mode='customer';

const save = () => {
  const {authUser, tableToken, tableQrSecrets, loginOpen, loginEmail, loginPassword, login2fa, loginError, loginLoading, waiterOrderOpen, waiterOrderTable, waiterOrderCart, waiterOrderNote, waiterOrderError, waiterOrderLoading, staffInviteOpen, staffInviteError, staffInviteLoading, menuEditorOpen, menuEditorId, menuEditorError, menuEditorLoading, menuImageData, billOpen, cashierTable, selectedTable, tableBills, qrTable, ...persisted} = state;
  localStorage.setItem('lumiere-state', JSON.stringify(persisted));
};

const money = n => `₹${Number(n).toLocaleString('en-IN')}`;
const esc = s => String(s).replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));

const tableMenuUrl = table => {
  const secret=state.tableQrSecrets?.[table];
  return `${location.protocol==='file:'?'http://localhost:4180':location.origin}/menu?table=${encodeURIComponent(table)}${secret?`&qr=${encodeURIComponent(secret)}`:''}`;
};

const customerToken = () => state.tableToken || `demo-table-${state.table}`;

// Updated dynamic QR code generator
function qrSvg(table) {
  if (typeof qrcode !== 'function') {
    throw new Error('QR code library not loaded. Check the script tag in index.html.');
  }

  const menuUrl = tableMenuUrl(table);
  const qr = qrcode(0, 'M');

  qr.addData(menuUrl, 'Byte');
  qr.make();

  return qr.createSvgTag(5, 4);
}

const qrDataUrl = table =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg(table))}`;

const icon = name => ({ search:'⌕', cart:'♧', bell:'◌', close:'×', arrow:'→', plus:'+', minus:'−', check:'✓', spoon:'✦', wifi:'⌁', gift:'♢', clock:'◷', menu:'≡', table:'⌂' }[name] || name);

function toast(message, tone='normal') {
  state.toast = {message, tone};
  render();

  clearTimeout(window.__toast);
  window.__toast = setTimeout(() => {
    state.toast=null;
    render();
  }, 3200);
}

function addToCart(id, options={}) {
  const item = menu.find(x=>x.id===id);
  const existing = state.cart.find(x=>x.id===id && x.note===options.note);

  if(existing) existing.qty += 1;
  else state.cart.push({
    id,
    name:item.name,
    price:item.price,
    image:item.image,
    qty:1,
    note:options.note || '',
    choice:options.choice || ''
  });

  state.itemModal=null;
  state.cartOpen=true;
  save();
  toast(`${item.name} added to your table order.`);
}

function cartCount(){
  return state.cart.reduce((a,x)=>a+x.qty,0);
}

function cartTotals(){
  const subtotal=state.cart.reduce((a,x)=>a+x.price*x.qty,0);
  const discount=subtotal>=1800?Math.round(subtotal*.1):0;
  const tax=Math.round((subtotal-discount)*.05);
  return {subtotal,discount,tax,total:subtotal-discount+tax};
}

function tableBillFor(table){
  const active=state.orders.filter(o=>o.table===table&&o.paymentStatus!=='paid');
  const lines=[];

  active.forEach(order=>order.items.forEach(item=>{
    const menuItem=menu.find(x=>x.name===item.name);
    const unitPrice=Number(item.unitPrice||item.price||menuItem?.price||0);
    const quantity=Number(item.qty||item.quantity||0);

    lines.push({
      name:item.name,
      quantity,
      unitPrice,
      subtotal:unitPrice*quantity,
      orderId:order.id
    });
  }));

  const subtotal=lines.reduce((sum,line)=>sum+line.subtotal,0);
  const discount=subtotal>=1800?Math.round(subtotal*.1):0;
  const tax=Math.round((subtotal-discount)*.05);

  return {
    table,
    lines,
    subtotal,
    discount,
    tax,
    total:subtotal-discount+tax,
    status:lines.length?'Occupied':'Available'
  };
}

function tableBill(){
  return tableBillFor(state.table);
}

function openCheckout(){
  if(!tableBill().lines.length) return toast('There is no open bill for this table yet.');
  state.cashierTable=null;
  state.billOpen=true;
  state.paymentMethod='UPI';
  render();
}

function updateQty(index, delta){
  state.cart[index].qty += delta;
  if(state.cart[index].qty<=0) state.cart.splice(index,1);
  save();
  render();
}

function openItem(id){
  state.itemModal=id;
  render();
}

function closeOverlay(){
  state.itemModal=null;
  state.cartOpen=false;
  state.waiterOpen=false;
  state.paymentModal=false;
  render();
}

async function placeOrder(){
  if(!state.cart.length) return toast('Your order is empty.');

  const t=cartTotals();
  let serverOrder=null;

  if(location.protocol!=='file:'){
    try{
      const response=await fetch('/api/customer/orders',{
        method:'POST',
        credentials:'same-origin',
        headers:{
          'Content-Type':'application/json',
          'x-table-token':`demo-table-${state.table}`,
          'x-table-number':state.table
        },
        body:JSON.stringify({
          items:state.cart.map(x=>({menuItemId:x.id,quantity:x.qty})),
          specialInstructions:state.cart.map(x=>x.note).filter(Boolean).join(' · ')
        })
      });

      const data=await response.json();
      if(!response.ok) throw new Error(data.error||'order_failed');
      serverOrder=data.order;
    }catch(error){
      toast('The kitchen could not receive this order. Please try again.');
      return;
    }
  }

  const order=serverOrder?{
    ...serverOrder,
    status:'Received',
    time:'Just now',
    paymentMethod:null,
    paymentStatus:'unpaid',
    items:serverOrder.items.map(x=>({
      ...x,
      unitPrice:x.unitPrice||menu.find(m=>m.name===x.name)?.price||0
    }))
  }:{
    id:`LH-${Math.floor(1000+Math.random()*8999)}`,
    table:state.table,
    items:state.cart.map(x=>({name:x.name,qty:x.qty,unitPrice:x.price})),
    total:t.total,
    status:'Received',
    time:'Just now',
    paymentMethod:null,
    paymentStatus:'unpaid'
  };

  state.orders.unshift(order);
  state.orderStatus=1;
  state.cart=[];
  state.cartOpen=false;
  state.paymentModal=false;
  state.confirmation=true;
  save();
  render();
}

async function payBill(tableOverride=state.table){
  const table=tableOverride||state.table;
  const bill=tableBillFor(table);
  const staffCheckout=Boolean(state.cashierTable);

  if(!bill.lines.length) return toast('There is no open bill for this table yet.');

  if(location.protocol!=='file:'){
    try{
      const customerCheckout=!staffCheckout;

      const response=await fetch(
        customerCheckout?'/api/customer/billing/checkout':`/api/manager/tables/${encodeURIComponent(table)}/checkout`,
        {
          method:'POST',
          credentials:'same-origin',
          headers:{
            'Content-Type':'application/json',
            ...(customerCheckout?{
              'x-table-token':`demo-table-${state.table}`,
              'x-table-number':state.table
            }:{
              'x-csrf-token':csrfToken()
            })
          },
          body:JSON.stringify({paymentMethod:state.paymentMethod})
        }
      );

      const data=await response.json();

      if(response.status===202) return toast('Payment is awaiting secure gateway verification.');
      if(!response.ok) throw new Error(data.error||'checkout_failed');
    }catch(error){
      return toast('Checkout could not be completed. Please try again.');
    }
  }

  if(state.paymentMethod!=='Cash') return toast('Digital payment will be marked paid after gateway verification.');

  state.orders.filter(o=>o.table===table&&o.paymentStatus!=='paid').forEach(o=>{
    o.paymentMethod=state.paymentMethod;
    o.paymentStatus='paid';
    o.status='Served';
  });

  if(staffCheckout) state.tableBills=state.tableBills.filter(b=>b.table!==table);

  state.billOpen=false;
  state.cashierTable=null;
  save();
  toast(`Cash payment recorded for Table ${table}. The bill is now Paid.`);
  render();
}

async function placeOrderV2(){
  if(!state.cart.length) return toast('Your order is empty.');
  if(location.protocol!=='file:' && !state.tableToken) return toast('Please open the menu from your table QR code.');

  const t=cartTotals();
  let serverOrder=null;

  if(location.protocol!=='file:'){
    try{
      const response=await fetch('/api/customer/orders',{
        method:'POST',
        credentials:'same-origin',
        headers:{
          'Content-Type':'application/json',
          'x-table-token':customerToken(),
          'x-table-number':state.table,
          'x-idempotency-key':crypto.randomUUID()
        },
        body:JSON.stringify({
          items:state.cart.map(x=>({menuItemId:x.id,quantity:x.qty})),
          specialInstructions:state.cart.map(x=>x.note).filter(Boolean).join(' · ')
        })
      });

      const data=await response.json();
      if(!response.ok) throw new Error(data.error||'order_failed');
      serverOrder=data.order;
    }catch(error){
      toast('The kitchen could not receive this order. Please try again.');
      return;
    }
  }

  const order=serverOrder?{
    ...serverOrder,
    status:'Received',
    time:'Just now',
    paymentMethod:null,
    paymentStatus:'unpaid',
    items:serverOrder.items.map(x=>({
      ...x,
      unitPrice:x.unitPrice||menu.find(m=>m.name===x.name)?.price||0
    }))
  }:{
    id:`LH-${Math.floor(1000+Math.random()*8999)}`,
    table:state.table,
    items:state.cart.map(x=>({name:x.name,qty:x.qty,unitPrice:x.price})),
    total:t.total,
    status:'Received',
    time:'Just now',
    paymentMethod:null,
    paymentStatus:'unpaid'
  };

  state.orders.unshift(order);
  state.orderStatus=1;
  state.cart=[];
  state.cartOpen=false;
  state.paymentModal=false;
  state.confirmation=true;
  save();
  render();
}

async function payBillV2(tableOverride=state.table){
  const table=tableOverride||state.table;
  const bill=tableBillFor(table);
  const staffCheckout=Boolean(state.cashierTable);

  if(!bill.lines.length) return toast('There is no open bill for this table yet.');

  if(location.protocol!=='file:'){
    try{
      const customerCheckout=!staffCheckout;

      const response=await fetch(
        customerCheckout?'/api/customer/billing/checkout':`/api/manager/tables/${encodeURIComponent(table)}/checkout`,
        {
          method:'POST',
          credentials:'same-origin',
          headers:{
            'Content-Type':'application/json',
            ...(customerCheckout?{
              'x-table-token':customerToken(),
              'x-table-number':state.table
            }:{
              'x-csrf-token':csrfToken()
            })
          },
          body:JSON.stringify({paymentMethod:state.paymentMethod})
        }
      );

      const data=await response.json();

      if(response.status===202){
        state.billOpen=false;
        render();
        return toast(data.status==='cash_pending_cashier'?'Please pay at the cashier. The bill remains open until staff confirms payment.':'Payment is awaiting secure gateway verification.');
      }

      if(!response.ok) throw new Error(data.error||'checkout_failed');
    }catch(error){
      return toast('Checkout could not be completed. Please try again.');
    }
  }

  if(state.paymentMethod!=='Cash') return toast('Digital payment will be marked paid after gateway verification.');

  state.orders.filter(o=>o.table===table&&o.paymentStatus!=='paid').forEach(o=>{
    o.paymentMethod=state.paymentMethod;
    o.paymentStatus='paid';
    o.status='Served';
  });

  if(staffCheckout) state.tableBills=state.tableBills.filter(b=>b.table!==table);

  state.billOpen=false;
  state.cashierTable=null;
  save();
  toast(`Cash payment recorded for Table ${table}. The bill is now Paid.`);
  render();
}
async function requestWaiterV2(type){
  if(location.protocol!=='file:' && !state.tableToken) return toast('Please open the menu from your table QR code.');

  const existing=state.requests.find(r=>r.type===type && r.status==='Open');
  if(existing) return toast('That request is already with the team.');

  if(location.protocol!=='file:'){
    try{
      const response=await fetch('/api/customer/waiter-requests',{
        method:'POST',
        credentials:'same-origin',
        headers:{
          'Content-Type':'application/json',
          'x-table-token':customerToken()
        },
        body:JSON.stringify({type})
      });

      const data=await response.json();
      if(!response.ok) throw new Error(data.error||'request_failed');
    }catch(error){
      return toast(error.message==='request_already_open'?'That request is already with the team.':'The floor team could not be reached. Please try again.');
    }
  }

  state.requests.unshift({
    type,
    table:state.table,
    time:'Just now',
    status:'Open'
  });

  state.waiterOpen=false;
  save();
  toast('The floor team has been notified.');
}

window.placeOrder=placeOrderV2;
window.payBill=payBillV2;
window.requestWaiter=requestWaiterV2;

function openWaiterOrder(){
  if(!['waiter','manager','admin'].includes(state.authUser?.role)) return openLogin();

  state.waiterOrderOpen=true;
  state.waiterOrderTable=state.selectedTable||'T-07';
  state.waiterOrderCart=[];
  state.waiterOrderNote='';
  state.waiterOrderError='';
  render();
}

function addWaiterOrderItem(id){
  const item=state.waiterOrderCart.find(x=>x.id===id);
  const menuItem=menu.find(x=>x.id===id);
  if(menuItem?.available===false) return toast(`${menuItem.name} is currently unavailable.`);

  if(item) item.qty+=1;
  else state.waiterOrderCart.push({id,qty:1});

  render();
}

function updateWaiterOrderQty(id,delta){
  const item=state.waiterOrderCart.find(x=>x.id===id);
  if(!item) return;

  item.qty+=delta;

  if(item.qty<=0){
    state.waiterOrderCart=state.waiterOrderCart.filter(x=>x.id!==id);
  }

  render();
}

function waiterOrderTotal(){
  return state.waiterOrderCart.reduce((sum,line)=>{
    const item=menu.find(x=>x.id===line.id);
    return sum+(item?.price||0)*line.qty;
  },0);
}

async function submitWaiterOrder(){
  if(!state.waiterOrderCart.length){
    state.waiterOrderError='Add at least one dish to the order.';
    render();
    return;
  }

  state.waiterOrderLoading=true;
  state.waiterOrderError='';
  render();

  try{
    const response=await fetch('/api/staff/orders',{
      method:'POST',
      credentials:'same-origin',
      headers:{
        'Content-Type':'application/json',
        'x-csrf-token':csrfToken()
      },
      body:JSON.stringify({
        table:state.waiterOrderTable,
        items:state.waiterOrderCart,
        specialInstructions:state.waiterOrderNote
      })
    });

    const data=await response.json();
    if(!response.ok) throw new Error(data.error||'staff_order_failed');

    const order={
      ...data.order,
      status:'Received',
      time:'Just now',
      paymentMethod:null,
      paymentStatus:'unpaid',
      items:data.order.items.map(x=>({
        ...x,
        unitPrice:x.unitPrice||menu.find(m=>m.name===x.name)?.price||0
      }))
    };

    state.orders.unshift(order);
    state.waiterOrderOpen=false;
    state.waiterOrderLoading=false;
    state.waiterOrderCart=[];
    state.waiterOrderNote='';

    toast(`Order ${order.id} sent for Table ${state.waiterOrderTable}.`);
    render();

  }catch(error){
    state.waiterOrderLoading=false;
    state.waiterOrderError=error.message==='invalid_staff_order'?'Choose a valid table and available dishes.':'Unable to send the order. Check the staff session and try again.';
    render();
  }
}

function statusClass(status){
  return `status-label status-${status.toLowerCase().replaceAll(' ','-')}`;
}

function openLogin(){
  state.loginOpen=true;
  state.loginError='';
  render();
}

async function staffLogin(){
  const email=(document.getElementById('login-email')?.value||state.loginEmail).trim();
  const password=document.getElementById('login-password')?.value||state.loginPassword;
  const twoFactorCode=(document.getElementById('login-2fa')?.value||state.login2fa).trim();

  state.loginEmail=email;
  state.loginPassword=password;
  state.login2fa=twoFactorCode;
  state.loginLoading=true;
  state.loginError='';
  render();

  try{
    const response=await fetch('/api/auth/login',{
      method:'POST',
      credentials:'same-origin',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({email,password,twoFactorCode})
    });

    const data=await response.json();
    if(!response.ok) throw new Error(data.error || 'login_failed');

    state.authUser=data.user;
    state.loginOpen=false;
    state.loginLoading=false;
    state.loginEmail='';
    state.loginPassword='';
    state.login2fa='';

    setMode({
      waiter:'staff',
      kitchen:'kitchen',
      cashier:'cashier',
      manager:'manager',
      admin:'admin'
    }[data.user.role] || 'customer');

    startStaffSync();

  }catch(error){
    state.loginLoading=false;
    state.loginError=location.protocol==='file:'
      ?'Staff access requires the secure server. Run npm start, then open http://localhost:4174/staff/login.'
      :(error.message==='admin_two_factor_required'
        ?'Admin login requires the 2FA code.'
        :'Unable to sign in with those credentials.');

    render();
  }
}
async function hydrateSession(){
  if(location.pathname==='/staff/login'){
    state.loginOpen=true;
    render();
  }

  if(location.protocol==='file:') return;

  try{
    const response=await fetch('/api/auth/me',{credentials:'same-origin'});

    if(response.ok){
      const data=await response.json();
      state.authUser=data.user;

      const routeMode={
        "/staff/dashboard":'staff',
        "/kitchen":'kitchen',
        "/cashier":'cashier',
        "/manager":'manager',
        "/admin":'admin'
      }[location.pathname];

      if(routeMode) state.mode=routeMode;
      if (
  !state.loginOpen &&
  !state.menuEditorOpen &&
  !state.staffInviteOpen &&
  !state.waiterOrderOpen &&
  !state.billOpen &&
  !state.qrTable
) {
  render();
}

      startStaffSync();
    }
  }catch(_) {}
}

async function bootstrapCustomerSession(){
  if(location.protocol==='file:' || !/^T-\d{2,4}$/.test(state.table)) return;

  try{
    if(qrSecretFromUrl || ['localhost','127.0.0.1'].includes(location.hostname)){
      const response=await fetch('/api/customer/session',{
        method:'POST',
        credentials:'same-origin',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          table:state.table,
          qrSecret:qrSecretFromUrl
        })
      });

      const data=await response.json();

      if(response.ok) state.tableToken=data.session.token;
    }

    if(state.tableToken){
      const orderResponse=await fetch('/api/customer/orders',{
        headers:{'x-table-token':customerToken()},
        credentials:'same-origin'
      });

      if(orderResponse.ok){
        const orderData=await orderResponse.json();

        state.orders=(orderData.orders||[]).map(order=>({
          ...order,
          status:String(order.status||'received').replace(/^./,x=>x.toUpperCase()),
          time:order.createdAt
            ?new Date(order.createdAt).toLocaleTimeString([],{
              hour:'2-digit',
              minute:'2-digit'
            })
            :'Just now'
        }));
      }
    }

    const menuResponse=await fetch('/api/menu',{credentials:'same-origin'});

    if(menuResponse.ok){
      const data=await menuResponse.json();

      if(Array.isArray(data.items) && data.items.length){
        menu.splice(0,menu.length,...data.items.map((item,index)=>({
          ...item,
          desc:item.description||item.desc||'',
          price:Number(item.price||0),
          tags:item.tags||[],
          image:menuImageFor(item,index)
        })));
      }
    }

    render();

  }catch(_){
    // Keep the cached menu visible while the server is unavailable.
  }
}

function loginModal(){
  return `<div class="modal-wrap open" onclick="if(event.target===this){state.loginOpen=false;render()}">
    <div class="modal">
      <div class="modal-head">
        <div>
          <span class="eyebrow">Protected operations</span>
          <h2>Staff sign in</h2>
        </div>
        <button class="icon-btn" onclick="state.loginOpen=false;render()">×</button>
      </div>
      <div class="modal-content">
        <p class="muted" style="font-size:13px;line-height:1.6">
          Your role determines exactly which restaurant surfaces and data you can access.
          Sessions are server-issued and admin access requires two-factor authentication.
        </p>

        <label class="field-label" for="login-email">Work email</label>
        <input id="login-email" class="field" type="email" autocomplete="username"
          value="${esc(state.loginEmail)}"
          oninput="state.loginEmail=this.value"
          placeholder="name@lumiere.house"/>

        <label class="field-label" for="login-password">Password</label>
        <input id="login-password" class="field" type="password" autocomplete="current-password"
          value="${esc(state.loginPassword)}"
          oninput="state.loginPassword=this.value"
          placeholder="Your password"/>

        <label class="field-label" for="login-2fa">
          Admin 2FA code <span class="muted">(admin only)</span>
        </label>
        <input id="login-2fa" class="field" inputmode="numeric" autocomplete="one-time-code"
          value="${esc(state.login2fa)}"
          oninput="state.login2fa=this.value"
          placeholder="6-digit code"/>

        <p class="tiny muted">
          Customer sessions never receive staff permissions, even if a protected URL is entered manually.
        </p>

        ${state.loginError?`<p style="color:var(--red);font-size:12px">${esc(state.loginError)}</p>`:''}

        <div class="modal-actions">
          <button class="ghost-btn" onclick="state.loginOpen=false;render()">Cancel</button>
          <button class="primary-btn" onclick="staffLogin()">
            ${state.loginLoading?'Signing in…':'Sign in securely'}
          </button>
        </div>
      </div>
    </div>
  </div>`;
}

function customerHeader(){
  return `<header class="topbar">
    <a class="brand" href="#" onclick="setMode('customer');return false">
      <span class="brand-mark">L</span>
      <span>
        <span class="brand-name">Lumière House</span>
        <span class="brand-sub">Contemporary dining · Mumbai</span>
      </span>
    </a>

    <div class="top-actions">
      <button class="text-btn tiny" onclick="openLogin()">Staff access</button>
      <button class="text-btn tiny" onclick="openCheckout()">Checkout / Pay now</button>
      <span class="table-pill">
        <span class="status-dot"></span> Table ${esc(state.table)}
      </span>
      <button class="icon-btn" onclick="state.cartOpen=true;render()" aria-label="Open cart">
        ${icon('cart')}<span class="cart-count">${cartCount()}</span>
      </button>
      <button class="icon-btn" onclick="state.waiterOpen=true;render()" aria-label="Call waiter">
        ${icon('bell')}
      </button>
    </div>
  </header>`;
}
function renderMenu(){
  const filtered=menu.filter(x=>
    (state.category==='All dishes'||x.category===state.category) &&
    `${x.name} ${x.desc} ${x.tags.join(' ')}`.toLowerCase().includes(state.query.toLowerCase())
  );

  return `<section id="menu" class="customer-wrap">
    <div class="section-head">
      <div>
        <span class="eyebrow">The menu</span>
        <h2>Made for lingering.</h2>
      </div>
      <p>Seasonal produce, thoughtful technique, a little theatre.</p>
    </div>

    <div class="category-row">
      ${['All dishes','Starters','Main Course','Desserts','Beverages','Special Offers'].map(c=>
        `<button class="category-chip ${state.category===c?'active':''}" onclick="state.category='${c}';render()">${c}</button>`
      ).join('')}
    </div>

    <div class="menu-tools">
      <div class="search-box">
        <span>${icon('search')}</span>
        <input value="${esc(state.query)}" oninput="state.query=this.value;render()"
          placeholder="Search dishes, ingredients..." aria-label="Search menu"/>
      </div>
      <button class="filter-btn" onclick="toast('Dietary filters are ready for your next visit.')">☷ Filter</button>
    </div>

    <div class="menu-grid">
      ${filtered.length
        ?filtered.map(foodCard).join('')
        :`<div class="empty-state" style="grid-column:1/-1">
          <div class="empty-icon">⌁</div>
          <p>No dishes match that search.</p>
          <button class="text-btn" onclick="state.query='';render()">Clear search</button>
        </div>`
      }
    </div>
  </section>`;
}

function foodCard(item){
  const unavailable=item.available===false;

  return `<article class="food-card ${unavailable?'is-unavailable':''}">
    <div class="food-image">
      <img src="${item.image}" alt="${esc(item.name)}" loading="lazy"/>
      <span class="diet-badge">${unavailable?'Unavailable':(item.tags[0]||'')}</span>
    </div>

    <div class="food-body">
      <div class="food-title">
        <h3>${esc(item.name)}</h3>
        <span class="price">${money(item.price)}</span>
      </div>

      <p>${esc(item.desc)}</p>

      <div class="food-footer">
        <div class="tags">
          ${item.tags.slice(0,2).map(t=>`<span class="tag">${esc(t)}</span>`).join('')}
        </div>
        <button class="add-btn" ${unavailable?'disabled aria-disabled="true"':''} onclick="${unavailable?`toast('${esc(item.name)} is currently unavailable.')`:`openItem('${item.id}')`}"
          aria-label="${unavailable?'Unavailable':'Add '+esc(item.name)}">${unavailable?'—':'+'}</button>
      </div>
    </div>
  </article>`;
}

function customerView(){
  return `${customerHeader()}
    <main>
      <div class="customer-wrap">
        <section class="hero">
          <div>
            <span class="eyebrow">Welcome, Table ${esc(state.table)}</span>
            <h1>A table set for <em>beautiful</em> moments.</h1>
            <p>Take your time. Explore our seasonal menu, order whenever you’re ready, and let us take care of the rest.</p>

            <div class="hero-actions">
              <button class="primary-btn" onclick="document.getElementById('menu').scrollIntoView()">
                Explore the menu ${icon('arrow')}
              </button>
              <button class="ghost-btn" onclick="state.waiterOpen=true;render()">Call the floor team</button>
            </div>
          </div>

          <div class="hero-visual">
            <img src="https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?auto=format&fit=crop&w=1400&q=88"
              alt="Lumière House dining room"/>
            <div class="hero-caption">
              <div>
                <strong>Tonight at Lumière</strong>
                <p>A considered menu of fire, citrus, and smoke.<br/>Our chef’s table is served until 11 pm.</p>
              </div>
              <div class="hero-badge">est.<br/>2018</div>
            </div>
          </div>
        </section>
      </div>

      ${renderMenu()}

      <section class="customer-wrap">
        <div class="info-grid">
          <div class="info-card">
            <div class="icon">${icon('wifi')}</div>
            <h3>Stay connected</h3>
            <p>Free Wi-Fi for the table. Network: <strong>LumiereGuest</strong> · Password available from your host.</p>
          </div>

          <div class="info-card">
            <div class="icon">${icon('gift')}</div>
            <h3>House rewards</h3>
            <p>You have <strong>1,240 points</strong>. Unlock a complimentary dessert at 1,500.</p>
          </div>

          <div class="info-card">
            <div class="icon">${icon('clock')}</div>
            <h3>Need anything?</h3>
            <p>Tap the bell anytime for water, cutlery, menu guidance, or a little more time.</p>
          </div>
        </div>
      </section>
    </main>

    <button class="waiter-fab" onclick="state.waiterOpen=true;render()">
      <span class="fab-dot"></span> Call waiter
    </button>

    ${state.cartOpen?cartDrawer():''}
    ${state.waiterOpen?waiterModal():''}
    ${state.itemModal?itemModal():''}
    ${state.confirmation?confirmationModal():''}
    ${state.paymentModal?paymentModal():''}
    ${state.billOpen?checkoutModal():''}
    ${state.loginOpen?loginModal():''}`;
}

function cartDrawer(){
  const t=cartTotals();

  return `<div class="backdrop open" onclick="state.cartOpen=false;render()"></div>
    <aside class="drawer open">
      <div class="drawer-head">
        <div>
          <span class="eyebrow">Table ${esc(state.table)}</span>
          <h2>Your order</h2>
        </div>
        <button class="icon-btn" onclick="state.cartOpen=false;render()">×</button>
      </div>

      <div class="drawer-content">
        ${state.cart.length
          ?state.cart.map((x,i)=>`<div class="cart-item">
            <img src="${x.image}" alt=""/>
            <div>
              <h4>${esc(x.name)}</h4>
              <p>${money(x.price)} ${x.note?`· ${esc(x.note)}`:''}</p>
              <div class="qty-control">
                <button onclick="updateQty(${i},-1)">−</button>
                <span>${x.qty}</span>
                <button onclick="updateQty(${i},1)">+</button>
              </div>
            </div>
            <strong>${money(x.price*x.qty)}</strong>
          </div>`).join('')
          :`<div class="empty-state">
            <div class="empty-icon">${icon('cart')}</div>
            <p>Your table order is waiting to be started.</p>
            <button class="text-btn" onclick="state.cartOpen=false;document.getElementById('menu').scrollIntoView();render()">Browse the menu ${icon('arrow')}</button>
          </div>`
        }

        ${state.cart.length?`<div class="summary">
          <div class="summary-line"><span>Subtotal</span><span>${money(t.subtotal)}</span></div>
          <div class="summary-line"><span>House offer</span><span>${t.discount?`−${money(t.discount)}`:'—'}</span></div>
          <div class="summary-line"><span>GST</span><span>${money(t.tax)}</span></div>
          <div class="summary-line total"><span>Total</span><span>${money(t.total)}</span></div>
        </div>`:''}
      </div>

      ${state.cart.length?`<div class="drawer-foot">
        <button class="primary-btn wide" onclick="placeOrder()">Place order · ${money(t.total)}</button>
        <p class="tiny muted" style="text-align:center;margin:10px 0 0">
          Payment stays open until you choose Checkout / Pay now.
        </p>
      </div>`:''}
    </aside>`;
}

function waiterModal(){
  return `<div class="modal-wrap open" onclick="if(event.target===this)closeOverlay()">
    <div class="modal">
      <div class="modal-head">
        <div>
          <span class="eyebrow">At your service</span>
          <h2>How can we help?</h2>
        </div>
        <button class="icon-btn" onclick="closeOverlay()">×</button>
      </div>

      <div class="modal-content">
        <p class="muted" style="font-size:13px;line-height:1.6">
          Send a discreet note to the floor team at Table ${esc(state.table)}. We’ll be with you shortly.
        </p>

        <div class="option-row" style="margin-top:19px">
          ${['Waiter assistance','Water','Additional cutlery','Napkins','Menu assistance','Something else'].map(x=>
            `<button type="button" class="option-pill" onclick="window.requestWaiter('${x}')">${x}</button>`
          ).join('')}
        </div>

        <div class="modal-actions">
          <button class="ghost-btn" onclick="closeOverlay()">Not now</button>
        </div>
      </div>
    </div>
  </div>`;
}

function waiterOrderModal(){
  const items=menu;
  const total=waiterOrderTotal();

  return `<div class="modal-wrap open" onclick="if(event.target===this){state.waiterOrderOpen=false;render()}">
    <div class="modal">
      <div class="modal-head">
        <div>
          <span class="eyebrow">Floor team</span>
          <h2>Take an order</h2>
        </div>
        <button class="icon-btn" onclick="state.waiterOrderOpen=false;render()">×</button>
      </div>

      <div class="modal-content">
        <p class="muted" style="font-size:13px;line-height:1.6">
          Place an order on behalf of guests who would prefer assistance. Payment is handled later at checkout.
        </p>

        <label class="field-label" for="waiter-order-table">Customer table</label>
        <select id="waiter-order-table" class="field" onchange="state.waiterOrderTable=this.value;render()">
          ${diningTables.map(table=>
            `<option value="${table}" ${state.waiterOrderTable===table?'selected':''}>${table}</option>`
          ).join('')}
        </select>

        <label class="field-label" style="margin-top:16px">Choose dishes</label>
        <div class="option-row" style="margin-top:8px">
          ${items.map(item=>{
            const unavailable=item.available===false;
            return `<button class="option-pill" ${unavailable?'disabled aria-disabled="true"':''} onclick="${unavailable?`toast('${esc(item.name)} is currently unavailable.')`:`addWaiterOrderItem('${item.id}')`}">${esc(item.name)} · ${money(item.price)}${unavailable?' · Unavailable':''}</button>`;
          }).join('')}
        </div>

        ${state.waiterOrderCart.length?`<div class="summary" style="padding:12px 0 0;margin-top:12px;border-top:1px solid var(--line)">
          ${state.waiterOrderCart.map(line=>{
            const item=menu.find(x=>x.id===line.id);

            return `<div class="summary-line">
              <span>${esc(item.name)}</span>
              <span class="qty-control" style="display:inline-flex;vertical-align:middle;margin-left:8px">
                <button onclick="updateWaiterOrderQty('${item.id}',-1)">−</button>
                <span>${line.qty}</span>
                <button onclick="updateWaiterOrderQty('${item.id}',1)">+</button>
              </span>
              <strong>${money(item.price*line.qty)}</strong>
            </div>`;
          }).join('')}
          <div class="summary-line total"><span>Order total</span><span>${money(total)}</span></div>
        </div>`:''}

        <label class="field-label" for="waiter-order-note" style="margin-top:16px">Special instructions</label>
        <textarea id="waiter-order-note" class="field" rows="2"
          oninput="state.waiterOrderNote=this.value"
          placeholder="Allergies, preferences, or serving notes...">${esc(state.waiterOrderNote)}</textarea>

        ${state.waiterOrderError?`<p style="color:var(--red);font-size:12px">${esc(state.waiterOrderError)}</p>`:''}

        <div class="modal-actions">
          <button class="ghost-btn" onclick="state.waiterOrderOpen=false;render()">Cancel</button>
          <button class="primary-btn" onclick="submitWaiterOrder()">
            ${state.waiterOrderLoading?'Sending…':`Send order · ${money(total)}`}
          </button>
        </div>
      </div>
    </div>
  </div>`;
}

function itemModal(){
  const item=menu.find(x=>x.id===state.itemModal);

  return `<div class="modal-wrap open" onclick="if(event.target===this)closeOverlay()">
    <div class="modal">
      <div class="modal-head">
        <div>
          <span class="eyebrow">Customize your dish</span>
          <h2>${esc(item.name)}</h2>
        </div>
        <button class="icon-btn" onclick="closeOverlay()">×</button>
      </div>

      <div class="modal-content">
        <img src="${item.image}" alt="${esc(item.name)}"
          style="height:185px;width:100%;object-fit:cover;border-radius:15px;margin-bottom:18px"/>

        <p class="muted" style="font-size:13px;line-height:1.6">${esc(item.desc)}</p>

        <div class="option-group">
          <label class="group-label">Preparation</label>
          <div class="option-row">
            <button class="option-pill selected" onclick="this.parentElement.querySelectorAll('button').forEach(b=>b.classList.remove('selected'));this.classList.add('selected')">Classic</button>
            <button class="option-pill" onclick="this.parentElement.querySelectorAll('button').forEach(b=>b.classList.remove('selected'));this.classList.add('selected')">A little lighter</button>
          </div>
        </div>

        <label class="field-label">Special instructions</label>
        <textarea id="item-note" rows="3" placeholder="Allergies, preferences, or notes for the kitchen..."></textarea>

        <div class="modal-actions">
          <button class="ghost-btn" onclick="closeOverlay()">Cancel</button>
          <button class="primary-btn" onclick="addToCart('${item.id}',{note:document.getElementById('item-note').value})">
            Add to order · ${money(item.price)}
          </button>
        </div>
      </div>
    </div>
  </div>`;
}

function confirmationModal(){
  const order=state.orders[0];

  return `<div class="modal-wrap open">
    <div class="modal">
      <div class="modal-content success-panel">
        <div class="success-check">✓</div>
        <span class="eyebrow">Order received</span>
        <h2>We’re on it.</h2>
        <p class="muted" style="font-size:13px;line-height:1.6">
          Your order has reached the kitchen. We’ll bring it to Table ${esc(state.table)} as soon as it’s ready.
        </p>
        <span class="order-code">${order.id}</span>
        <p class="tiny muted">Payment remains open until Checkout / Pay now.</p>

        <div class="timeline">
          ${['Received','Confirmed','Preparing','Ready','Served'].map((x,i)=>
            `<div class="step ${i<state.orderStatus?'active':''}">
              <div class="step-dot">${i<state.orderStatus?'✓':i+1}</div>${x}
            </div>`
          ).join('')}
        </div>

        <div class="loading-bar"><span></span></div>
        <p class="tiny muted">Estimated wait · 18–24 minutes</p>

        <div class="modal-actions" style="justify-content:center">
          <button class="ghost-btn" onclick="state.confirmation=false;render()">Back to menu</button>
          <button class="primary-btn" onclick="state.confirmation=false;render()">Track order ${icon('arrow')}</button>
        </div>
      </div>
    </div>
  </div>`;
}

function paymentModal(){
  const t=cartTotals();
  const methods=['UPI','Card','Wallet','Cash'];

  return `<div class="modal-wrap open" onclick="if(event.target===this)closeOverlay()">
    <div class="modal">
      <div class="modal-head">
        <div>
          <span class="eyebrow">Secure checkout</span>
          <h2>Confirm your table order</h2>
        </div>
        <button class="icon-btn" onclick="closeOverlay()">×</button>
      </div>

      <div class="modal-content">
        <div class="summary" style="padding:0">
          <div class="summary-line"><span>Table ${esc(state.table)} · ${cartCount()} items</span><span>${money(t.subtotal)}</span></div>
          <div class="summary-line"><span>House offer</span><span>−${money(t.discount)}</span></div>
          <div class="summary-line"><span>GST</span><span>${money(t.tax)}</span></div>
          <div class="summary-line total"><span>Payable</span><span>${money(t.total)}</span></div>
        </div>

        <div class="option-group">
          <label class="group-label">Payment method</label>
          <div class="option-row">
            ${methods.map(method=>
              `<button class="option-pill ${state.paymentMethod===method?'selected':''}" onclick="state.paymentMethod='${method}';render()">${method}</button>`
            ).join('')}
          </div>
        </div>

        <p class="tiny muted">
          ${state.paymentMethod==='Cash'
            ?'Cash will be collected by the floor team at your table. No card data is stored by Lumière House.'
            :'Payment is securely verified by your payment gateway. No card data is stored by Lumière House.'}
        </p>

        <div class="modal-actions">
          <button class="ghost-btn" onclick="closeOverlay()">Keep browsing</button>
          <button class="primary-btn" onclick="placeOrder()">
            ${state.paymentMethod==='Cash'?'Place order':'Authorize payment'} · ${money(t.total)}
          </button>
        </div>
      </div>
    </div>
  </div>`;
}

function checkoutModal(){
  const table=state.cashierTable||state.table;
  const bill=tableBillFor(table);
  const cashierOnly=state.authUser?.role==='cashier';
  const methods=cashierOnly?['Cash']:['UPI','Card','Cash','Wallet'];
  const close=`state.billOpen=false;state.cashierTable=null;render()`;

  return `<div class="modal-wrap open" onclick="if(event.target===this){${close}}">
    <div class="modal">
      <div class="modal-head">
        <div>
          <span class="eyebrow">${cashierOnly?'Cash desk':'After dining'}</span>
          <h2>${cashierOnly?'Collect cash':'Checkout / Pay now'}</h2>
        </div>
        <button class="icon-btn" onclick="${close}">×</button>
      </div>

      <div class="modal-content">
        <p class="muted" style="font-size:13px;line-height:1.6">
          Running bill for Table ${esc(table)}. ${cashierOnly
            ?'Collect the physical payment, then confirm it below.'
            :'New dishes ordered during this session will continue to appear here until checkout.'}
        </p>

        <div class="summary" style="padding:0;margin-top:15px">
          ${bill.lines.map(line=>
            `<div class="summary-line">
              <span>${line.quantity}× ${esc(line.name)} <small class="muted">· ${money(line.unitPrice)}</small></span>
              <span>${money(line.subtotal)}</span>
            </div>`
          ).join('')}

          <div class="summary-line"><span>Subtotal</span><span>${money(bill.subtotal)}</span></div>
          <div class="summary-line"><span>House offer</span><span>${bill.discount?`−${money(bill.discount)}`:'—'}</span></div>
          <div class="summary-line"><span>GST</span><span>${money(bill.tax)}</span></div>
          <div class="summary-line total"><span>Grand total</span><span>${money(bill.total)}</span></div>
        </div>

        <div class="option-group">
          <label class="group-label">${cashierOnly?'Payment method':'Choose payment method at checkout'}</label>
          <div class="option-row">
            ${methods.map(method=>
              `<button class="option-pill ${state.paymentMethod===method?'selected':''}" onclick="state.paymentMethod='${method}';render()">${method}</button>`
            ).join('')}
          </div>
        </div>

        <p class="tiny muted">
          ${cashierOnly
            ?'Only cash collection is available for the cashier role.'
            :'Digital payments remain pending until the payment gateway verifies them.'}
        </p>

        <div class="modal-actions">
          <button class="ghost-btn" onclick="${close}">Keep dining</button>
          <button class="primary-btn" onclick="payBill('${esc(table)}')">
            ${cashierOnly?'Mark as paid':state.paymentMethod==='Cash'?'Confirm cash payment':'Continue to secure payment'} · ${money(bill.total)}
          </button>
        </div>
      </div>
    </div>
  </div>`;
}
function toastMarkup(){
  return `<div class="toast ${state.toast.tone}">${icon('check')} ${esc(state.toast.message)}</div>`;
}

function opsHeader(title,sub){
  return `<header class="ops-top">
    <div>
      <h1>${title}</h1>
      <p>${sub}</p>
    </div>
    <div class="ops-top-actions">
      <span class="live-pill"><span class="status-dot"></span> Live sync</span>
      <button class="icon-btn" onclick="setMode('customer')">${icon('menu')}</button>
    </div>
  </header>`;
}

function opsSide(active){
  const role=state.authUser?.role;
  const canStaff=['waiter','manager','admin'].includes(role);
  const canKitchen=['kitchen','manager','admin'].includes(role);
  const canCashier=role==='cashier';
  const canManager=['manager','admin'].includes(role);
  const canAdmin=role==='admin';

  return `<aside class="ops-side">
    <a class="brand" href="#" onclick="setMode('customer');return false">
      <span class="brand-mark">L</span>
      <span>
        <span class="brand-name">Lumière House</span>
        <span class="brand-sub">Operations</span>
      </span>
    </a>

    <nav class="ops-nav">
      ${canStaff?`<button class="${active==='Staff'?'active':''}" onclick="setMode('staff')">◈ <span>Live orders</span></button>`:''}
      ${canKitchen?`<button class="${active==='Kitchen'?'active':''}" onclick="setMode('kitchen')">▦ <span>Kitchen display</span></button>`:''}
      ${canCashier?`<button class="${active==='Cashier'?'active':''}" onclick="setMode('cashier')">▤ <span>Cash desk</span></button>`:''}
      ${canManager?`<button class="${active==='Manager'?'active':''}" onclick="setMode('manager')">◌ <span>Manager ops</span></button>`:''}
      ${canAdmin?`<button class="${active==='Admin'?'active':''}" onclick="setMode('admin')">⌘ <span>Admin studio</span></button>`:''}
      <button onclick="setMode('customer')">↗ <span>Guest view</span></button>
    </nav>

    <div class="ops-user">
      <div class="avatar">
        ${role==='admin'?'AD':role==='kitchen'?'KS':role==='manager'?'MG':role==='cashier'?'CA':'WT'}
      </div>
      <div>
        <strong>${state.authUser?.email || 'Authenticated staff'}</strong>
        <span>${role || 'staff'}</span>
      </div>
    </div>
  </aside>`;
}

function staffView(){
  const orders=state.orders;

  return `<div class="ops-shell">
    ${opsSide('Staff')}

    <div class="ops-main">
      ${opsHeader('Good evening, Arjun.','Monday · 23 November 2026 · Service is live')}

      <div class="ops-content">
        <div class="stats-row">
          <div class="stat-card">
            <span class="stat-icon">♧</span>
            <p>Open orders</p>
            <strong>${orders.filter(o=>o.status!=='Served').length}</strong>
            <span class="trend">↑ 12% today</span>
          </div>

          <div class="stat-card">
            <span class="stat-icon">₹</span>
            <p>Today’s revenue</p>
            <strong>₹84.6k</strong>
            <span class="trend">↑ 8.4%</span>
          </div>

          <div class="stat-card">
            <span class="stat-icon">◷</span>
            <p>Avg. prep time</p>
            <strong>18m</strong>
            <span class="trend">↓ 2m</span>
          </div>

          <div class="stat-card">
            <span class="stat-icon">⌂</span>
            <p>Tables active</p>
            <strong>14/24</strong>
            <span class="trend">58% utilization</span>
          </div>
        </div>

        <div class="ops-grid">
          <section class="ops-panel">
            <div class="panel-head">
              <h2>Live orders</h2>
              <div style="display:flex;align-items:center;gap:12px">
                <span>${orders.length} active tickets · updates automatically</span>
                ${state.authUser?.role==='waiter'
                  ?`<button class="primary-btn" style="padding:8px 11px;font-size:10px" onclick="openWaiterOrder()">Take an order</button>`
                  :''}
              </div>
            </div>

            <div class="order-list">
              ${orders.map((o,i)=>`<div class="order-row">
                <div class="order-id">
                  ${o.id}
                  <span>${o.time}</span>
                </div>

                <div class="order-summary">
                  <strong>Table ${o.table}</strong>
                  <p>${o.items.map(x=>`${x.qty}× ${x.name}`).join(' · ')}</p>
                  ${o.note?`<p style="color:#a77b3c">Note · ${esc(o.note)}</p>`:''}
                </div>

                <div class="order-total">
                  ${money(o.total)}
                  <span>${o.items.length} dishes</span>
                </div>

                <div>${orderAction(o,i)}</div>
              </div>`).join('')}
            </div>
          </section>

          <section class="ops-panel">
            <div class="panel-head">
              <h2>Floor requests</h2>
              <span>${state.requests.filter(r=>r.status==='Open').length} open</span>
            </div>

            ${state.requests.length
              ?state.requests.map((r,i)=>`<div class="request-row">
                <div>
                  <strong>Table ${r.table}</strong>
                  <p>${r.time} · ${r.status}</p>
                </div>

                <div style="text-align:right">
                  <span class="request-tag">${esc(r.type)}</span>
                  ${r.status==='Open'
                    ?`<button class="text-btn tiny" style="display:block;margin-top:8px" onclick="state.requests[${i}].status='Complete';save();render()">Mark done</button>`
                    :''}
                </div>
              </div>`).join('')
              :`<div class="empty-state">
                <div class="empty-icon">✓</div>
                <p>All clear on the floor.</p>
              </div>`}
          </section>
        </div>

        ${['manager','admin'].includes(state.authUser?.role)?tableBillingPanel():''}

        <div class="analytics-card">
          <div class="panel-head" style="padding:0 0 16px;border:0">
            <h2>Tonight’s service pulse</h2>
            <span>Orders by hour</span>
          </div>

          <div class="chart-wrap">
            <div class="chart-grid">
              <span></span><span></span><span></span><span></span><span></span>
            </div>

            <svg class="chart-svg" viewBox="0 0 800 180" preserveAspectRatio="none">
              <defs>
                <linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stop-color="#b68a4a" stop-opacity=".25"/>
                  <stop offset="1" stop-color="#b68a4a" stop-opacity="0"/>
                </linearGradient>
              </defs>

              <path d="M0,150 C80,145 95,124 160,132 S235,86 300,111 S360,65 425,94 S510,32 580,71 S675,48 800,15 L800,180 L0,180 Z"
                fill="url(#area)"/>

              <path d="M0,150 C80,145 95,124 160,132 S235,86 300,111 S360,65 425,94 S510,32 580,71 S675,48 800,15"
                fill="none" stroke="#b68a4a" stroke-width="3" vector-effect="non-scaling-stroke"/>
            </svg>
          </div>

          <div class="chart-labels">
            <span>6 pm</span><span>7 pm</span><span>8 pm</span>
            <span>9 pm</span><span>10 pm</span><span>11 pm</span>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

function orderAction(o,i){
  const next={
    Received:'Accept',
    Confirmed:'Start prep',
    Preparing:'Mark ready',
    Ready:'Mark served',
    Served:'Complete'
  }[o.status];

  return o.status==='Served'
    ?`<span class="${statusClass(o.status)}">Served</span>`
    :`<button class="ghost-btn" style="padding:8px 10px;font-size:10px" onclick="advanceOrder(${i})">${next}</button>`;
}

function billingSnapshot(){
  return state.tableBills.length?state.tableBills:diningTables.map(tableBillFor);
}

function tableBillingPanel(){
  const bills=billingSnapshot();
  const selected=bills.find(b=>b.table===state.selectedTable)||bills[0];

  if(!selected) return '';

  const cashier=state.authUser?.role==='cashier';

  return `<section class="ops-panel" style="margin-top:20px">
    <div class="panel-head">
      <h2>Table-wise running bills</h2>
      <span>Live · updates automatically</span>
    </div>

    <div style="display:flex;gap:8px;overflow:auto;padding:15px 18px 5px">
      ${bills.map(b=>
        `<button class="option-pill ${b.table===selected.table?'selected':''}" onclick="state.selectedTable='${b.table}';render()">
          ${b.table} · ${b.status==='Occupied'?money(b.total):'Available'}
        </button>`
      ).join('')}
    </div>

    <div style="padding:10px 20px 20px">
      <div class="panel-head" style="padding:10px 0 14px;border:0">
        <div>
          <h2>Table ${selected.table}</h2>
          <span>${selected.status==='Occupied'?'Running bill':'No open items'}</span>
        </div>

        <div style="display:flex;gap:8px">
          <button class="ghost-btn" style="padding:8px 10px;font-size:10px" onclick="printBill('${selected.table}')">Print</button>
          <button class="ghost-btn" style="padding:8px 10px;font-size:10px" onclick="downloadBill('${selected.table}')">Download</button>
          ${selected.status==='Occupied'
            ?`<button class="primary-btn" style="padding:8px 10px;font-size:10px" onclick="cashierCheckout('${selected.table}')">${cashier?'Mark as paid':'Checkout'}</button>`
            :''}
        </div>
      </div>

      ${selected.lines.length
        ?`<div class="order-list">
          ${selected.lines.map(line=>`<div class="order-row" style="grid-template-columns:1fr 70px 95px 95px;padding:12px 0">
            <div class="order-summary">
              <strong>${esc(line.name)}</strong>
              <p>${line.orderId}</p>
            </div>
            <div class="order-total">${line.quantity}×</div>
            <div class="order-total">${money(line.unitPrice)}</div>
            <div class="order-total">${money(line.subtotal)}</div>
          </div>`).join('')}
        </div>

        <div class="summary" style="max-width:340px;margin-left:auto">
          <div class="summary-line"><span>Subtotal</span><span>${money(selected.subtotal)}</span></div>
          <div class="summary-line"><span>Discount</span><span>${selected.discount?`−${money(selected.discount)}`:'—'}</span></div>
          <div class="summary-line"><span>Taxes & charges</span><span>${money(selected.tax)}</span></div>
          <div class="summary-line total"><span>Grand total</span><span>${money(selected.total)}</span></div>
        </div>`
        :`<div class="empty-state" style="padding:25px 15px">
          <div class="empty-icon">✓</div>
          <p>Table ${selected.table} is available.</p>
        </div>`}
    </div>
  </section>`;
}

function printBill(table){
  state.selectedTable=table;
  window.print();
}

function downloadBill(table){
  const bill=billingSnapshot().find(x=>x.table===table)||tableBillFor(table);

  const lines=[
    `Lumière House — Table ${table}`,
    `Generated ${new Date().toLocaleString()}`,
    '',
    ...bill.lines.map(x=>`${x.quantity}x ${x.name} @ ${money(x.unitPrice)} = ${money(x.subtotal)}`),
    '',
    `Subtotal: ${money(bill.subtotal)}`,
    `Discount: ${money(bill.discount)}`,
    `Taxes: ${money(bill.tax)}`,
    `Grand total: ${money(bill.total)}`
  ];

  const blob=new Blob([lines.join('\n')],{type:'text/plain'});
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download=`lumiere-${table}-bill.txt`;
  link.click();
  URL.revokeObjectURL(link.href);
}

function openQr(table){
  state.qrTable=table;
  render();
}

function copyTableLink(table){
  const link=tableMenuUrl(table);

  if(navigator.clipboard?.writeText){
    navigator.clipboard.writeText(link)
      .then(()=>toast(`Table ${table} menu link copied.`))
      .catch(()=>toast(link));
  }else{
    toast(link);
  }
}

function qrModal(){
  const table=state.qrTable;

  return `<div class="modal-wrap open" onclick="if(event.target===this){state.qrTable=null;render()}">
    <div class="modal qr-modal">
      <div class="modal-head">
        <div>
          <span class="eyebrow">Table QR</span>
          <h2>${esc(table)}</h2>
        </div>
        <button class="icon-btn" onclick="state.qrTable=null;render()">×</button>
      </div>

      <div class="modal-content" style="text-align:center">
        <img class="qr-image" src="${qrDataUrl(table)}" alt="QR code for ${esc(table)}"/>
        <p class="qr-link">${esc(tableMenuUrl(table))}</p>
        <p class="tiny muted">Scanning this code opens the customer menu directly for ${esc(table)}.</p>

        <div class="modal-actions">
          <button class="ghost-btn" onclick="copyTableLink('${esc(table)}')">Copy menu link</button>
          <a class="primary-btn" href="${qrDataUrl(table)}" target="_blank" rel="noopener" download="lumiere-${esc(table)}-qr.svg">Download QR</a>
        </div>
      </div>
    </div>
  </div>`;
}

function cashierCheckout(table){
  state.selectedTable=table;
  state.billOpen=true;
  state.paymentMethod='Cash';
  state.cashierTable=table;
  render();
}

async function syncAdminMenu(){
  if(state.authUser?.role!=='admin' || location.protocol==='file:') return;

  try{
    const response=await fetch('/api/admin/menu',{credentials:'same-origin'});

    if(response.ok){
      const data=await response.json();

      if(Array.isArray(data.items)&&data.items.length){
        menu.splice(0,menu.length,...data.items.map((item,index)=>({
          ...item,
          desc:item.description||'',
          image:menuImageFor(item,index),
          tags:item.tags||[]
        })));
      }
    }
  }catch(_){}
}

async function syncStaffData(){
  const role=state.authUser?.role;

  if(!role || !['manager','admin','waiter','kitchen','cashier'].includes(role) || location.protocol==='file:') return;

  try{
    const access = await fetch('/api/auth/me',{credentials:'same-origin'});
    if(access.status===401){
      state.authUser=null;
      state.mode='customer';
      state.staffInviteOpen=false;
      state.menuEditorOpen=false;
      state.waiterOrderOpen=false;
      state.billOpen=false;
      state.qrTable=null;
      state.tableQrSecrets={};
      adminUi.tableOpen=false;
      adminUi.staff=[];
      adminUi.staffDraft={};
      state.loginOpen=true;
      state.loginError='Your access has changed or your session expired. Please sign in again.';
      render();
      return;
    }
    if(!access.ok) return;
    state.authUser=(await access.json()).user;

    if(role!=='kitchen'){
      const tables=await fetch(role==='admin'?'/api/admin/tables':'/api/staff/tables',{credentials:'same-origin'});
      if(tables.ok) applyDiningTables((await tables.json()).tables||[]);
    }
    if(role!=='cashier'){
      const response=await fetch('/api/staff/orders',{credentials:'same-origin'});

      if(response.ok){
        const data=await response.json();

        state.orders=data.orders.map(o=>({
          ...o,
          status:o.status.charAt(0).toUpperCase()+o.status.slice(1),
          time:o.createdAt
            ?new Date(o.createdAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})
            :'Just now'
        }));
      }
    }

    if(['manager','admin','cashier'].includes(role)){
      const billsResponse=await fetch('/api/manager/tables',{credentials:'same-origin'});

      if(billsResponse.ok){
        state.tableBills=(await billsResponse.json()).tables;
      }
    }

    if(role==='admin'){
      await syncAdminTeam();
      await syncAdminMenu();
    }

    // Do not rebuild the page while a form/modal is open. The live staff
    // refresh runs periodically, and re-rendering here would reset values
    // that the admin is currently typing into the menu form.
    if(
      !state.loginOpen &&
      !state.menuEditorOpen &&
      !state.staffInviteOpen &&
      !adminUi.tableOpen &&
      !state.waiterOrderOpen &&
      !state.billOpen &&
      !state.qrTable
    ) render();

  }catch(_){}
}

function startStaffSync(){
  if(window.__lumiereSync) return;

  syncStaffData();
  window.__lumiereSync=window.setInterval(syncStaffData,5000);
}

async function advanceOrder(i){
  const sequence=['Received','Confirmed','Preparing','Ready','Served'];
  const order=state.orders[i];

  if(!order||order.status==='Served') return;

  const next=sequence[Math.min(sequence.indexOf(order.status)+1,4)];
  const serverStatus=next.toLowerCase();

  if(location.protocol!=='file:'){
    try{
      const kitchen=state.mode==='kitchen';

      const response=await fetch(
        `${kitchen?'/api/kitchen/orders/':'/api/staff/orders/'}${encodeURIComponent(order.id)}/status`,
        {
          method:'POST',
          credentials:'same-origin',
          headers:{
            'Content-Type':'application/json',
            'x-csrf-token':csrfToken()
          },
          body:JSON.stringify({status:serverStatus})
        }
      );

      const data=await response.json();
      if(!response.ok) throw new Error(data.error||'status_update_failed');

      order.status=(data.order?.status||serverStatus).replace(/^./,x=>x.toUpperCase());

      save();
      toast(`${order.id} moved to ${order.status}.`);
      render();

    }catch(error){
      toast('The order status could not be updated. Please try again.','error');
    }

    return;
  }

  order.status=next;
  save();
  toast(`${order.id} moved to ${order.status}.`);
  render();
}
function cashierView(){
  return `<div class="ops-shell">
    ${opsSide('Cashier')}

    <div class="ops-main">
      ${opsHeader('Cash desk','Collect physical payments and close table bills')}

      <div class="ops-content">
        <div class="stats-row">
          <div class="stat-card">
            <span class="stat-icon">▤</span>
            <p>Active tables</p>
            <strong>${billingSnapshot().filter(b=>b.status==='Occupied').length}</strong>
            <span class="trend">Live table bills</span>
          </div>

          <div class="stat-card">
            <span class="stat-icon">₹</span>
            <p>Open bill value</p>
            <strong>${money(billingSnapshot().reduce((sum,b)=>sum+b.total,0))}</strong>
            <span class="trend">Awaiting payment</span>
          </div>
        </div>

        ${tableBillingPanel()}
      </div>
    </div>
  </div>`;
}

function kitchenView(){
  const active=state.orders.filter(o=>o.status!=='Served');

  return `<div class="ops-shell kds">
    ${opsSide('Kitchen')}

    <div class="ops-main">
      ${opsHeader('Kitchen display','Pass 01 · Orders are synced from the floor in real time')}

      <div class="ops-content">
        <div class="stats-row">
          <div class="stat-card">
            <p>On the pass</p>
            <strong>${active.length}</strong>
          </div>

          <div class="stat-card">
            <p>Avg. ticket time</p>
            <strong>16m</strong>
          </div>

          <div class="stat-card">
            <p>Delayed</p>
            <strong style="color:#c96f5e">1</strong>
          </div>

          <div class="stat-card">
            <p>Next pickup</p>
            <strong>4m</strong>
          </div>
        </div>

        <div class="kds-grid" style="margin-top:20px">
          ${active.map((o,i)=>`<article class="ticket ${i===0?'delayed':''}">
            <div class="ticket-head">
              <div>
                <strong>Table ${o.table}</strong>
                <span>${o.id} · ${o.time}</span>
              </div>
              <span class="timer">${i===0?'22:14':'12:08'}</span>
            </div>

            <div class="ticket-body">
              ${o.items.map(x=>`<div class="ticket-item">
                <b>${x.qty}×</b>
                <em>${esc(x.name)}</em>
                <span>—</span>
              </div>`).join('')}

              ${o.note?`<div class="ticket-note">✦ ${esc(o.note)}</div>`:''}
            </div>

            <div class="ticket-foot">
              <button onclick="advanceOrder(${state.orders.indexOf(o)})">
                ${o.status==='Received'?'Accept ticket':'Update status'}
              </button>
              <button onclick="toast('Ticket ${o.id} snoozed for 2 minutes.')">Snooze</button>
            </div>
          </article>`).join('')}
        </div>
      </div>
    </div>
  </div>`;
}

function csrfToken(){
  return decodeURIComponent(
    (document.cookie.match(/(?:^|; )lumiere_csrf=([^;]+)/)||[])[1]||''
  );
}

function openStaffEditor(id=null){
  const member=adminUi.staff.find(x=>x.id===id);
  adminUi.staffId=id;
  adminUi.staffDraft=member?{...member}:{fullName:'',email:'',password:'',role:'waiter',active:true};
  state.staffInviteOpen=true;
  state.staffInviteError='';
  render();
}

async function syncAdminTeam(){
  try{
    const response=await fetch('/api/admin/staff',{credentials:'same-origin'});
    if(!response.ok) throw new Error('staff_lookup_failed');
    adminUi.staff=(await response.json()).staff;
    adminUi.staffLoaded=true;
    adminUi.staffError='';
  }catch(_){adminUi.staffError='Unable to load team members. Retrying automatically.';}
}

function applyDiningTables(tables){
  adminUi.tables=tables;
  diningTables.splice(0,diningTables.length,...tables.filter(t=>t.active).map(t=>t.table_number));
  if(state.authUser?.role==='admin'){
    state.tableQrSecrets=Object.fromEntries(tables.filter(t=>t.qr_secret).map(t=>[t.table_number,t.qr_secret]));
  }
}

function openTableEditor(){
  adminUi.tableDraft={tableNumber:String(Math.max(0,...diningTables.map(t=>Number(t.slice(2))))+1),zone:'Main room'};
  adminUi.tableError='';
  adminUi.tableOpen=true;
  render();
}

async function createDiningTable(){
  if(adminUi.tableLoading) return;
  adminUi.tableLoading=true;
  adminUi.tableError='';
  render();
  try{
    const response=await fetch('/api/admin/tables',{
      method:'POST',credentials:'same-origin',
      headers:{'Content-Type':'application/json','x-csrf-token':csrfToken()},
      body:JSON.stringify(adminUi.tableDraft)
    });
    const data=await response.json();
    if(!response.ok) throw new Error(data.error);
    applyDiningTables([...adminUi.tables.filter(t=>t.id!==data.table.id),data.table]);
    adminUi.tableOpen=false;
    state.qrTable=data.table.table_number;
    toast(`Table ${data.table.table_number} created. Its QR code is ready.`);
  }catch(error){
    adminUi.tableError=error.message==='table_exists'?'That table number already exists.':
      error.message==='invalid_table'?'Enter a table number from 1 to 9999 and a zone of at most 80 characters.':
      'Unable to create the table. Please try again.';
  }finally{adminUi.tableLoading=false;render();}
}

function tableEditorModal(){
  const draft=adminUi.tableDraft;
  return `<div class="modal-wrap open" onclick="if(event.target===this){adminUi.tableOpen=false;render()}">
    <div class="modal"><div class="modal-head"><div><span class="eyebrow">Admin only</span><h2>Add table</h2></div>
      <button class="icon-btn" onclick="adminUi.tableOpen=false;render()" aria-label="Close">×</button></div>
      <div class="modal-content">
        <label class="field-label" for="table-number">Table number</label>
        <input id="table-number" class="field" type="number" min="1" max="9999" step="1" value="${esc(draft.tableNumber)}" oninput="adminUi.tableDraft.tableNumber=this.value"/>
        <label class="field-label" for="table-zone">Zone</label>
        <input id="table-zone" class="field" maxlength="80" value="${esc(draft.zone)}" oninput="adminUi.tableDraft.zone=this.value"/>
        <p class="tiny muted">A unique QR code is created automatically for this table.</p>
        ${adminUi.tableError?`<p role="alert" style="color:var(--red)">${esc(adminUi.tableError)}</p>`:''}
        <div class="modal-actions"><button class="ghost-btn" onclick="adminUi.tableOpen=false;render()">Cancel</button>
          <button class="primary-btn" onclick="createDiningTable()" ${adminUi.tableLoading?'disabled':''}>${adminUi.tableLoading?'Creating…':'Create table & QR'}</button></div>
      </div></div></div>`;
}

async function createStaffUser(){
  if(state.staffInviteLoading) return;
  const {fullName,email,password,role,active}=adminUi.staffDraft;
  const editing=Boolean(adminUi.staffId);

  state.staffInviteLoading=true;
  state.staffInviteError='';
  render();

  try{
    const response=await fetch(editing?`/api/admin/staff/${encodeURIComponent(adminUi.staffId)}`:'/api/admin/staff',{
      method:editing?'PUT':'POST',
      credentials:'same-origin',
      headers:{
        'Content-Type':'application/json',
        'x-csrf-token':csrfToken()
      },
      body:JSON.stringify(editing?{fullName,role,active}:{fullName,email,password,role})
    });

    const data=await response.json();
    if(!response.ok) throw new Error(data.error||'create_failed');

    state.staffInviteOpen=false;
    state.staffInviteLoading=false;

    adminUi.staffDraft={};
    await syncAdminTeam();
    toast(editing?'Staff details and access updated.':`${fullName} was added as ${staffRoles[role]}.`);

  }catch(error){
    state.staffInviteLoading=false;

    state.staffInviteError=
      error.message==='cannot_change_own_access'
        ?'You cannot change your own role or disable your own access.'
        :error.message==='staff_account_exists'
        ?'That email already has an account.'
        :error.message==='invalid_staff_account'
          ?'Use a valid email, role, and password of at least 12 characters.'
          :'Unable to create the staff account. Confirm the secure server is running.';

    render();
  }
}

function staffInviteModal(){
  const editing=Boolean(adminUi.staffId);
  const draft=adminUi.staffDraft;
  const own=editing && adminUi.staffId===state.authUser?.id;
  return `<div class="modal-wrap open" onclick="if(event.target===this){state.staffInviteOpen=false;render()}">
    <div class="modal">
      <div class="modal-head">
        <div>
          <span class="eyebrow">Admin only</span>
          <h2>${editing?'Edit team member':'Add staff account'}</h2>
        </div>
        <button class="icon-btn" onclick="state.staffInviteOpen=false;render()">×</button>
      </div>

      <div class="modal-content">
        <p class="muted" style="font-size:13px;line-height:1.6">
          ${editing?'Changes to access take effect immediately. Staff sign in again after a role change.':'Choose the team member’s role and sign-in details.'}
        </p>

        <label class="field-label" for="staff-name">Full name</label>
        <input id="staff-name" class="field" maxlength="120" value="${esc(draft.fullName||'')}" oninput="adminUi.staffDraft.fullName=this.value"/>

        ${!editing?`
        <label class="field-label" for="staff-email">Work email</label>
        <input id="staff-email" class="field" type="email" value="${esc(draft.email||'')}" oninput="adminUi.staffDraft.email=this.value" placeholder="new.person@lumiere.house"/>

        <label class="field-label" for="staff-password">Temporary password</label>
        <input id="staff-password" class="field" type="password" value="${esc(draft.password||'')}" oninput="adminUi.staffDraft.password=this.value" placeholder="At least 12 characters"/>`:''}

        <label class="field-label" for="staff-role">Role</label>
        <select id="staff-role" class="field" ${own?'disabled':''} onchange="adminUi.staffDraft.role=this.value">
          ${Object.entries(staffRoles).map(([role,label])=>`<option value="${role}" ${draft.role===role?'selected':''}>${label}</option>`).join('')}
        </select>
        ${editing?`<label class="field-label"><input type="checkbox" ${draft.active?'checked':''} ${own?'disabled':''} onchange="adminUi.staffDraft.active=this.checked"/> Account active</label>`:''}
        ${own?'<p class="tiny muted">Your own role and access cannot be changed here.</p>':''}

        ${state.staffInviteError
          ?`<p style="color:var(--red);font-size:12px">${esc(state.staffInviteError)}</p>`
          :''}

        <div class="modal-actions">
          <button class="ghost-btn" onclick="state.staffInviteOpen=false;render()">Cancel</button>
          <button class="primary-btn" onclick="createStaffUser()" ${state.staffInviteLoading?'disabled':''}>
            ${state.staffInviteLoading?'Saving…':editing?'Save changes':'Create account'}
          </button>
        </div>
      </div>
    </div>
  </div>`;
}

function openMenuEditor(id=null){
  state.menuEditorId=id;
  state.menuEditorError='';
  state.menuImageData=null;
  state.menuEditorOpen=true;
  render();
}

function readMenuImage(file){
  if(!file) return;
  if(!file.type.startsWith('image/')){
    state.menuEditorError='Please choose an image file.';
    render();
    return;
  }

  const reader=new FileReader();
  reader.onload=()=>{
    const image=new Image();
    image.onload=()=>{
      const maxSide=720;
      const scale=Math.min(1,maxSide/Math.max(image.naturalWidth,image.naturalHeight));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
      let compressed=canvas.toDataURL('image/jpeg',.72);
      if(compressed.length>210000) compressed=canvas.toDataURL('image/jpeg',.5);
      if(compressed.length>235000){
        state.menuEditorError='This image is too large. Choose a smaller photo.';
        state.menuImageData=null;
      }else{
        state.menuImageData=compressed;
        state.menuEditorError='';
      }
      render();
    };
    image.onerror=()=>{ state.menuEditorError='The selected image could not be read.'; render(); };
    image.src=reader.result;
  };
  reader.readAsDataURL(file);
}

async function saveMenuItem(){
  const name=document.getElementById('menu-name')?.value.trim();
  const category=document.getElementById('menu-category')?.value;
  const price=Number(document.getElementById('menu-price')?.value);
  const description=document.getElementById('menu-description')?.value.trim();
  const imageUrl=document.getElementById('menu-image')?.value.trim();
  const selectedImage=state.menuImageData||imageUrl;
  const available=document.getElementById('menu-available')?.checked !== false;

  state.menuEditorLoading=true;
  state.menuEditorError='';
  render();

  try{
    const editing=Boolean(state.menuEditorId);

    const response=await fetch(
      editing
        ?`/api/admin/menu/${encodeURIComponent(state.menuEditorId)}`
        :'/api/admin/menu',
      {
        method:editing?'PUT':'POST',
        credentials:'same-origin',
        headers:{
          'Content-Type':'application/json',
          'x-csrf-token':csrfToken()
        },
        body:JSON.stringify({name,category,price,description,imageUrl:selectedImage,available})
      }
    );

    const data=await response.json();
    if(!response.ok) throw new Error(data.error||'menu_save_failed');

    const item={
      ...data.item,
      desc:data.item.description||'',
      tags:editing
        ?(menu.find(x=>x.id===data.item.id)?.tags||['Updated'])
        :['New dish'],
      image:menuImageFor(data.item)
    };

    const index=menu.findIndex(x=>x.id===item.id);

    if(index>=0) menu[index]={...menu[index],...item};
    else menu.unshift(item);

    state.menuEditorOpen=false;
    state.menuEditorLoading=false;

    toast(editing?`${item.name} updated.`:`${item.name} added to the menu.`);

  }catch(error){
    state.menuEditorLoading=false;

    state.menuEditorError=
      error.message==='invalid_menu_item'
        ?'Enter a name, category, valid price, and description.'
        :'Unable to save the menu item. Confirm you are signed in as admin.';

    render();
  }
}

function menuEditorModal(){
  const item=state.menuEditorId?menu.find(x=>x.id===state.menuEditorId):null;

  return `<div class="modal-wrap open" onclick="if(event.target===this){state.menuEditorOpen=false;render()}">
    <div class="modal">
      <div class="modal-head">
        <div>
          <span class="eyebrow">Admin only</span>
          <h2>${item?'Edit dish':'Add dish'}</h2>
        </div>
        <button class="icon-btn" onclick="state.menuEditorOpen=false;render()">×</button>
      </div>

      <div class="modal-content">
        <label class="field-label" for="menu-name">Dish name</label>
        <input id="menu-name" class="field" value="${esc(item?.name||'')}" placeholder="e.g. Roasted pumpkin"/>

        <label class="field-label" for="menu-category">Category</label>
        <select id="menu-category" class="field">
          <option ${item?.category==='Starters'?'selected':''}>Starters</option>
          <option ${item?.category==='Main Course'?'selected':''}>Main Course</option>
          <option ${item?.category==='Desserts'?'selected':''}>Desserts</option>
          <option ${item?.category==='Beverages'?'selected':''}>Beverages</option>
          <option ${item?.category==='Special Offers'?'selected':''}>Special Offers</option>
        </select>

        <label class="field-label" for="menu-price">Price (INR)</label>
        <input id="menu-price" class="field" type="number" min="0" step="1"
          value="${item?.price||''}" placeholder="850"/>

        <label class="field-label" for="menu-description">Description</label>
        <textarea id="menu-description" class="field" rows="3"
          placeholder="Ingredients, allergens, and the story of the dish...">${esc(item?.description||item?.desc||'')}</textarea>

        <label class="menu-availability" style="display:flex;align-items:center;gap:8px;font-size:12px;margin-top:14px">
          <input id="menu-available" type="checkbox" ${item?.available!==false?'checked':''}/>
          Available to guests
        </label>

        <label class="field-label" for="menu-image">Dish image (optional)</label>
        <input id="menu-image" class="field" type="url" value="${esc(item?.image||'')}"
          placeholder="https://example.com/dish-image.jpg"/>
        <label class="camera-upload" for="menu-image-camera">
          <span>📷 Open camera / choose photo</span>
          <input id="menu-image-camera" type="file" accept="image/*" capture="environment"
            onchange="readMenuImage(this.files[0])"/>
        </label>
        ${state.menuImageData
          ?`<img class="menu-image-preview" src="${state.menuImageData}" alt="Selected dish preview"/>`
          :''}
        <p class="tiny muted">Paste a public image URL or take a photo. Leave both blank to use the default image.</p>

        ${state.menuEditorError
          ?`<p style="color:var(--red);font-size:12px">${esc(state.menuEditorError)}</p>`
          :''}

        <div class="modal-actions">
          <button class="ghost-btn" onclick="state.menuEditorOpen=false;render()">Cancel</button>
          <button class="primary-btn" onclick="saveMenuItem()">
            ${state.menuEditorLoading?'Saving…':item?'Save changes':'Add to menu'}
          </button>
        </div>
      </div>
    </div>
  </div>`;
}

function adminView(){
  return `<div class="admin-wrap">
    <header class="topbar">
      <a class="brand" href="#" onclick="setMode('customer');return false">
        <span class="brand-mark">L</span>
        <span>
          <span class="brand-name">Lumière House</span>
          <span class="brand-sub">Admin studio</span>
        </span>
      </a>

      <div class="top-actions">
        <button class="ghost-btn" onclick="setMode('staff')">Open operations</button>
        <button class="icon-btn" onclick="setMode('customer')">×</button>
      </div>
    </header>

    <main class="admin-content">
      <div class="section-head">
        <div>
          <span class="eyebrow">Control room</span>
          <h2>Everything in its place.</h2>
        </div>
        <p>Manage the experience behind tonight’s service.</p>
      </div>

      <div class="admin-tabs">
        ${['Menu','Tables','Team','Analytics'].map(x=>
          `<button class="${state.adminTab===x?'active':''}" onclick="state.adminTab='${x}';render()">${x}</button>`
        ).join('')}
      </div>

      ${adminTabContent()}
    </main>

    ${state.staffInviteOpen?staffInviteModal():''}
    ${adminUi.tableOpen?tableEditorModal():''}
    ${state.menuEditorOpen?menuEditorModal():''}
    ${state.qrTable?qrModal():''}
  </div>`;
}

function adminTabContent(){
  if(state.adminTab==='Menu'){
    return `<div class="admin-grid">
      <section class="ops-panel">
        <div class="panel-head">
          <h2>Menu catalogue</h2>
          <button class="primary-btn" style="padding:9px 12px;font-size:11px" onclick="openMenuEditor()">+ Add dish</button>
        </div>

        <table class="admin-table">
          <thead>
            <tr><th>Dish</th><th>Category</th><th>Price</th><th>Availability</th><th></th></tr>
          </thead>
          <tbody>
            ${menu.slice(0,6).map((x,i)=>`<tr>
              <td>
                <div class="menu-cell">
                  <img src="${x.image}" alt=""/>
                  <strong>${x.name}</strong>
                </div>
              </td>
              <td>${x.category}</td>
              <td>${money(x.price)}</td>
              <td><span class="available ${x.available===false?'unavailable':''}"><span class="status-dot"></span> ${x.available===false?'Unavailable':'Available'}</span></td>
              <td><button class="text-btn" onclick="openMenuEditor('${x.id}')">Edit</button></td>
            </tr>`).join('')}
          </tbody>
        </table>
      </section>

      <section class="ops-panel qr-card">
        <span class="eyebrow">Table QR</span>
        <h2 class="serif" style="font-size:25px;font-weight:500;margin:8px 0">Table ${esc(state.table)}</h2>
        <img class="qr-image" src="${qrDataUrl(state.table)}" alt="QR code for ${esc(state.table)}"/>
        <p class="qr-link">${esc(tableMenuUrl(state.table))}</p>
        <button class="ghost-btn" onclick="openQr('${esc(state.table)}')">View / download QR</button>
      </section>
    </div>`;
  }

  if(state.adminTab==='Tables'){
    return `<div class="ops-panel">
      <div class="panel-head">
        <h2>Dining room tables</h2>
        <button class="primary-btn" style="padding:9px 12px;font-size:11px"
          onclick="openTableEditor()">+ Add table</button>
      </div>

      <table class="admin-table">
        <thead>
          <tr><th>Table</th><th>Zone</th><th>Status</th><th>Active order</th><th>QR</th></tr>
        </thead>
        <tbody>
          ${adminUi.tables.map(row=>{
            const t=row.table_number;
            const activeOrders=state.orders.filter(o=>o.table===t && o.paymentStatus!=='paid' && o.status!=='Cancelled');
            const bill=state.tableBills.find(b=>b.table===t);
            return `<tr>
            <td><strong>${esc(t)}</strong></td>
            <td>${esc(row.zone||'—')}</td>
            <td><span class="available"><span class="status-dot"></span>${!row.active?'Inactive':bill?.status|| (activeOrders.length?'Occupied':'Available')}</span></td>
            <td>${activeOrders.map(o=>esc(o.id)).join(', ')||'—'}</td>
            <td>
              <button class="text-btn" onclick="openQr('${t}')">View QR</button>
              <button class="text-btn" onclick="copyTableLink('${t}')">Copy link</button>
            </td>
          </tr>`;}).join('')}
        </tbody>
      </table>
    </div>`;
  }

  if(state.adminTab==='Team'){
    return `<div class="ops-grid" style="margin-top:0">
      <section class="ops-panel">
        <div class="panel-head">
          <h2>Team access</h2>
          <button class="primary-btn" style="padding:9px 12px;font-size:11px"
            onclick="openStaffEditor()">+ Invite teammate</button>
        </div>

        ${adminUi.staffError?`<p role="alert" class="muted">${esc(adminUi.staffError)}</p>`:''}
        ${!adminUi.staffLoaded&&!adminUi.staffError?'<p class="muted">Loading team members…</p>':''}
        ${adminUi.staffLoaded&&!adminUi.staff.length?'<p class="muted">No team members found.</p>':''}
        ${adminUi.staff.map(x=>
          `<div class="request-row" style="align-items:center">
            <div style="display:flex;align-items:center;gap:11px">
              <div class="avatar" style="width:29px;height:29px;font-size:10px">${esc(x.fullName.split(/\s+/).map(n=>n[0]||'').join('').slice(0,2))}</div>
              <div>
                <strong>${esc(x.fullName)}</strong>
                <p>${esc(staffRoles[x.role]||x.role)}</p>
              </div>
            </div>
            <span class="status-label ${x.active?'status-preparing':'status-served'}">${x.active?'Active':'Disabled'}</span>
            <button class="text-btn" onclick="openStaffEditor('${esc(x.id)}')">Edit</button>
          </div>`
        ).join('')}
      </section>

      <section class="ops-panel" style="padding:20px">
        <span class="eyebrow">Permission model</span>
        <h2 class="serif" style="font-size:26px;font-weight:500">Simple by design.</h2>
        <p class="muted" style="font-size:12px;line-height:1.6">
          Roles are scoped to the work that happens on the floor. Admins manage the menu,
          floor managers manage service, and the kitchen sees only what it needs.
        </p>
        <button class="ghost-btn" onclick="toast('Role permissions are up to date.')">Review permissions</button>
      </section>
    </div>`;
  }

  return `<div class="stats-row">
    <div class="stat-card"><p>Total revenue</p><strong>₹18.42L</strong><span class="trend">↑ 14.8% month</span></div>
    <div class="stat-card"><p>Total orders</p><strong>1,842</strong><span class="trend">↑ 9.2%</span></div>
    <div class="stat-card"><p>Avg. order value</p><strong>₹1,128</strong><span class="trend">↑ 4.3%</span></div>
    <div class="stat-card"><p>Guest sentiment</p><strong>4.8/5</strong><span class="trend">↑ 0.2 pts</span></div>

    <div class="analytics-card" style="grid-column:1/-1">
      <div class="panel-head" style="padding:0 0 16px;border:0">
        <h2>Revenue · last 7 days</h2>
        <span>Nov 17–23, 2026</span>
      </div>

      <div class="chart-wrap">
        <div class="chart-grid"><span></span><span></span><span></span><span></span><span></span></div>

        <svg class="chart-svg" viewBox="0 0 800 180" preserveAspectRatio="none">
          <path d="M0,143 C75,132 97,111 165,125 S240,89 315,102 S390,58 455,81 S520,97 590,60 S690,38 800,18"
            fill="none" stroke="#718271" stroke-width="3" vector-effect="non-scaling-stroke"/>
          <circle cx="800" cy="18" r="5" fill="#b68a4a"/>
        </svg>
      </div>

      <div class="chart-labels">
        <span>17 Nov</span><span>18 Nov</span><span>19 Nov</span>
        <span>20 Nov</span><span>21 Nov</span><span>22 Nov</span><span>23 Nov</span>
      </div>
    </div>
  </div>`;
}

function setMode(mode){
  const allowed={
    staff:['waiter','manager','admin'],
    kitchen:['kitchen','manager','admin'],
    cashier:['cashier'],
    manager:['manager','admin'],
    admin:['admin']
  };

  if(allowed[mode] && !allowed[mode].includes(state.authUser?.role)){
    openLogin();
    return;
  }

  state.mode=mode;
  state.cartOpen=false;
  state.waiterOpen=false;
  state.itemModal=null;
  state.confirmation=false;

  if(location.protocol!=='file:'){
    const paths={
      customer:'/menu',
      staff:'/staff/dashboard',
      kitchen:'/kitchen',
      cashier:'/cashier',
      manager:'/manager',
      admin:'/admin'
    };

    history.replaceState({},'',paths[mode]||'/menu');
  }

  save();
  render();
  window.scrollTo({top:0,behavior:'smooth'});
}

function render(){
  const root=document.getElementById('app');

  root.innerHTML=(
    state.mode==='customer'
      ?customerView()
      :(state.mode==='staff'||state.mode==='manager')
        ?staffView()
        :state.mode==='cashier'
          ?cashierView()
          :state.mode==='kitchen'
            ?kitchenView()
            :adminView()
  )+(state.waiterOrderOpen?waiterOrderModal():'');

  const tr=document.getElementById('toast-region');
  tr.innerHTML=state.toast?toastMarkup():'';
}

Object.assign(window,{
  adminUi,
  openStaffEditor,
  openTableEditor,
  createDiningTable,
  state,
  save,
  setMode,
  render,
  openItem,
  closeOverlay,
  addToCart,
  updateQty,
  advanceOrder,
  requestWaiter:requestWaiterV2,
  toast,
  staffLogin,
  createStaffUser,
  openMenuEditor,
  readMenuImage,
  saveMenuItem,
  openCheckout,
  payBill:payBillV2,
  printBill,
  downloadBill,
  cashierCheckout,
  openWaiterOrder,
  addWaiterOrderItem,
  updateWaiterOrderQty,
  submitWaiterOrder,
  openQr,
  copyTableLink
});

render();
bootstrapCustomerSession();
hydrateSession();
