const OUT=[["Groceries","🛒"],["Rent","🏠"],["Electricity","💡"],["Gas","🔥"],["Water","🚰"],["Internet","🌐"],["Phone","📱"],["Fuel","⛽"],["Public transport","🚌"],["Uber / Taxi","🚕"],["Car rego & insurance","🚗"],["Car service","🔧"],["Parking & tolls","🅿️"],["Dining out","🍽️"],["Takeaway","🥡"],["Coffee","☕"],["Alcohol","🍺"],["Shopping","🛍️"],["Clothing","👕"],["Electronics","💻"],["Household","🧺"],["Furniture","🛋️"],["Health","🩺"],["Pharmacy","💊"],["Dental","🦷"],["Gym & fitness","🏋️"],["Personal care","💈"],["Education","🎓"],["Books","📚"],["Uni fees","🏫"],["Subscriptions","🔁"],["Entertainment","🎬"],["Travel","✈️"],["Accommodation","🏨"],["Gifts","🎁"],["Donations","🙏"],["Insurance","🛡️"],["Bills","🧾"],["Bank fees","🏦"],["Money sent home","💸"],["Visa & govt fees","🛂"],["Pets","🐾"],["Kids","🧸"],["Other","📦"]];
const IN=[["Salary","💼"],["Wages (shifts)","🕒"],["Freelance","🧑‍💻"],["Bonus","⭐"],["Refund","↩️"],["Tax return","🧾"],["Gift received","🎁"],["Interest","🏦"],["Sold item","🏷️"],["Other income","💰"]];
const EMO=Object.fromEntries([...OUT,...IN]);
const $=s=>document.querySelector(s);
const fmt=n=>new Intl.NumberFormat('en-AU',{style:'currency',currency:'AUD'}).format(n);
let db={recs:[],budget:0,name:''}, cur=new Date(), view='list', range='m', editId=null, kind='out', cat='Groceries';
cur.setDate(1);

// ---------- On-phone storage (IndexedDB) ----------
const IDB=new Promise((res,rej)=>{const r=indexedDB.open('expenses-aud',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function idbGet(k){const d=await IDB;return new Promise((res,rej)=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}
async function idbSet(k,v){const d=await IDB;return new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=res;t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})}
function persist(){idbSet('db',db).catch(e=>{console.error(e);alert('⚠️ Could not save on this phone: '+(e&&e.message||e)+'\nPlease make a Backup now.')})}
function putRec(r){const i=db.recs.findIndex(x=>x.id===r.id);if(i>=0)db.recs[i]=r;else db.recs.push(r);persist();render()}
function delRec(id){db.recs=db.recs.filter(r=>r.id!==id);persist();render()}
function bulk(list,op){if(op==='del'){const ids=new Set(list.map(x=>x.id));db.recs=db.recs.filter(r=>!ids.has(r.id))}
  else{const m=new Map(db.recs.map(r=>[r.id,r]));list.forEach(r=>m.set(r.id,r));db.recs=[...m.values()]}persist();render()}
function setBudget(v){db.budget=v;persist();render()}
async function boot(){
  try{let d=await idbGet('db');
    if(!d){const old=JSON.parse(localStorage.getItem('exp_aud')||'null');if(old&&old.recs){d=old;await idbSet('db',d);localStorage.setItem('exp_aud_moved','1')}}
    if(d)db={recs:d.recs||[],budget:d.budget||0,name:d.name||''};
  }catch(e){alert('Storage error: '+e.message)}
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
  render();
}
// One-time import of records from the old Firebase version (read only)
async function importCloud(){
  const P='expense-aud',K='AIzaSyC5Uc4GyY1saCEITWEi4kEasHTKFw5-3hs';
  const val=f=>f.stringValue??(f.integerValue!=null?Number(f.integerValue):f.doubleValue);
  let out=[],tok='';
  try{do{const r=await fetch(`https://firestore.googleapis.com/v1/projects/${P}/databases/(default)/documents/expenses?pageSize=300&key=${K}${tok?'&pageToken='+tok:''}`);
      if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();
      (j.documents||[]).forEach(d=>{const o={};for(const k in d.fields)o[k]=val(d.fields[k]);out.push(o)});tok=j.nextPageToken||''}while(tok);
  }catch(e){alert('Could not reach the old cloud data (are you online?)');return}
  if(!out.length){alert('No cloud records found.');return}
  if(confirm(`Add ${out.length} records from the old cloud version to this phone?`)){bulk(out,'set');toast(`Imported ${out.length} records`)}
}

// ---------- UI ----------
function ym(d){return d.slice(0,7)}
function curYM(){return cur.getFullYear()+'-'+String(cur.getMonth()+1).padStart(2,'0')}
function today(){const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2000)}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}

function render(){
  if(view==='list'){$('#title').textContent=db.name||'there';$('.av').textContent=db.name?db.name[0].toUpperCase():'👋'}
  if(document.activeElement!==$('#name'))$('#name').value=db.name||'';
  $('#mlabel').textContent=cur.toLocaleDateString('en-AU',{month:'short',year:'numeric'});
  const m=db.recs.filter(r=>ym(r.date)===curYM());
  const out=m.filter(r=>r.kind==='out').reduce((a,r)=>a+r.amt,0), inc=m.filter(r=>r.kind==='in').reduce((a,r)=>a+r.amt,0);
  $('#sOut').textContent=fmt(out);$('#sIn').textContent=fmt(inc);
  $('#sBal').textContent=fmt(inc-out);$('#sBal').className=inc-out<0?'neg':'pos';
  const q=$('#q').value.toLowerCase(), fc=$('#fc').value;
  const rows=m.filter(r=>(!fc||r.cat===fc)&&(!q||(r.cat+' '+r.note+' '+r.pay).toLowerCase().includes(q)))
    .sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
  drawDonut(m.filter(r=>r.kind==='out'),out);
  $('#budgetBox').innerHTML=db.budget>0?`<div style="padding:8px 30px 0;font-size:12px;color:var(--mu);text-align:center">${fmt(Math.max(0,db.budget-out))} left of ${fmt(db.budget)} budget<div class="bar"><i style="width:${Math.min(100,out/db.budget*100)}%;${out>=db.budget?'background:var(--rd)':''}"></i></div></div>`:'';
  let h='';
  if(!rows.length)h+='<div class="empty">No records this month.<br>Tap + to add one.</div>';
  let last='';
  rows.forEach(r=>{
    if(r.date!==last){if(last)h+='</div>';last=r.date;
      const dt=rows.filter(x=>x.date===r.date&&x.kind==='out').reduce((a,x)=>a+x.amt,0);
      h+=`<div class="day"><span>${new Date(r.date+'T00:00').toLocaleDateString('en-AU',{weekday:'short',day:'numeric',month:'short'})}</span><span>${dt?fmt(dt):''}</span></div><div class="grp">`}
    h+=`<div class="row" data-id="${r.id}"><div class="em">${EMO[r.cat]||'📦'}</div><div class="mid"><div>${esc(r.note||r.cat)}</div><small>${esc(r.cat)} · ${esc(r.pay)}</small></div><div class="amt ${r.kind==='out'?'neg':'pos'}">${r.kind==='out'?'−':'+'}${fmt(r.amt)}</div></div>`});
  if(last)h+='</div>';
  $('#list').innerHTML=h;
  renderStats();
  if(document.activeElement!==$('#budget'))$('#budget').value=db.budget||'';
  $('#count').textContent=`${db.recs.length} records saved on this phone.`;
}
const PAL=['#f07c2b','#8b5cf6','#10b981','#3b82f6','#f43f5e'];
function drawDonut(outs,tot){
  const by={};outs.forEach(r=>by[r.cat]=(by[r.cat]||0)+r.amt);
  let ar=Object.entries(by).sort((a,b)=>b[1]-a[1]);
  if(ar.length>5){const rest=ar.slice(4).reduce((a,x)=>a+x[1],0);ar=[...ar.slice(0,4),['Other',rest]]}
  let off=0,segs='';
  ar.forEach(([c,v],i)=>{const p=v/tot*100;const col=c==='Other'&&i===4?'#c9b8a8':PAL[i];
    segs+=`<circle cx="21" cy="21" r="15.915" fill="none" stroke="${col}" stroke-width="5" stroke-dasharray="${Math.max(p-.6,.1)} ${100-Math.max(p-.6,.1)}" stroke-dashoffset="${-off}" stroke-linecap="butt"/>`;off+=p});
  $('#donut').innerHTML=`<svg viewBox="0 0 42 42" width="210" height="210"><circle cx="21" cy="21" r="15.915" fill="none" stroke="#f3e5d6" stroke-width="5"/>${segs}</svg><div class="ctr"><div><small>Spent</small><br><b>${fmt(tot)}</b><br><small>${db.budget>0?'of '+fmt(db.budget):cur.toLocaleDateString('en-AU',{month:'long'})}</small></div></div>`;
  $('#leg').innerHTML=ar.map(([c,v],i)=>`<span style="--c:${c==='Other'&&i===4?'#c9b8a8':PAL[i]}">${esc(c)} ${(v/tot*100).toFixed(0)}%</span>`).join('');
}
function renderStats(){
  const y=String(cur.getFullYear());
  const rs=db.recs.filter(r=>range==='a'||(range==='y'?r.date.startsWith(y):ym(r.date)===curYM()));
  const out=rs.filter(r=>r.kind==='out'), tot=out.reduce((a,r)=>a+r.amt,0), inc=rs.filter(r=>r.kind==='in').reduce((a,r)=>a+r.amt,0);
  const by={};out.forEach(r=>by[r.cat]=(by[r.cat]||0)+r.amt);
  const ar=Object.entries(by).sort((a,b)=>b[1]-a[1]);
  $('#statTot').innerHTML=`<div class="sum"><div><small>Spent</small><b class="neg">${fmt(tot)}</b></div><div><small>Income</small><b class="pos">${fmt(inc)}</b></div><div><small>Saved</small><b>${fmt(inc-tot)}</b></div></div><br>`;
  $('#statCats').innerHTML=ar.length?ar.map(([c,v],i)=>`<div style="margin:10px 0"><div style="display:flex;justify-content:space-between"><span>${EMO[c]||''} ${esc(c)}</span><b>${fmt(v)} <small style="color:var(--mu)">${(v/tot*100).toFixed(0)}%</small></b></div><div class="bar"><i style="width:${v/ar[0][1]*100}%;background:${PAL[i%5]}"></i></div></div>`).join(''):'<div class="empty">No spending yet.</div>';
}
function fillFilter(){$('#fc').innerHTML='<option value="">All categories</option>'+[...OUT,...IN].map(([c])=>`<option>${c}</option>`).join('')}
function fillCats(){
  const list=kind==='out'?OUT:IN;
  if(!list.some(c=>c[0]===cat))cat=list[0][0];
  $('#fCats').innerHTML=list.map(([c,e])=>`<button data-c="${c}" class="${c===cat?'on':''}"><span>${e}</span>${c}</button>`).join('');
  document.querySelectorAll('#kind button').forEach(b=>b.classList.toggle('on',b.dataset.k===kind));
  $('#payLbl').textContent=kind==='in'?'Received by':'Paid with';
}
function openForm(r){
  editId=r?r.id:null;kind=r?r.kind:'out';cat=r?r.cat:'Groceries';
  $('#fTitle').textContent=r?'Edit record':'Add record';
  $('#fAmt').value=r?r.amt:'';$('#fDate').value=r?r.date:(curYM()===today().slice(0,7)?today():curYM()+'-01');
  $('#fPay').value=r?r.pay:'Card';$('#fNote').value=r?r.note:'';
  $('#del').hidden=$('#dup').hidden=!r;
  fillCats();$('#sheet').classList.add('show');
  if(!r)setTimeout(()=>$('#fAmt').focus(),250);
}
function closeForm(){$('#sheet').classList.remove('show')}
function saveForm(asNew){
  const amt=Math.round(parseFloat($('#fAmt').value)*100)/100;
  if(!(amt>0)){toast('Enter an amount');return}
  const rec={id:(!asNew&&editId)||Date.now(),kind,cat,amt,date:$('#fDate').value||today(),pay:$('#fPay').value,note:$('#fNote').value.trim()};
  putRec(rec);closeForm();
  const d=new Date(rec.date+'T00:00');cur=new Date(d.getFullYear(),d.getMonth(),1);
  render();toast(asNew?'Duplicated':'Saved');
}
function csv(rs){
  const c=v=>'"'+String(v).replace(/"/g,'""')+'"';
  return 'Date,Type,Category,Amount (AUD),Paid with,Note\n'+rs.slice().sort((a,b)=>a.date.localeCompare(b.date))
    .map(r=>[r.date,r.kind==='out'?'Expense':'Income',c(r.cat),(r.kind==='out'?-r.amt:r.amt).toFixed(2),c(r.pay),c(r.note)].join(',')).join('\n');
}
async function shareFile(name,text,type){
  const file=new File([text],name,{type});
  if(navigator.canShare&&navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file],title:name});return}catch(e){if(e.name==='AbortError')return}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;document.body.appendChild(a);a.click();a.remove();
}
function parseCSV(t){
  const rows=[];let row=[],f='',q=false;
  for(let i=0;i<t.length;i++){const ch=t[i];
    if(q){if(ch=='"'){if(t[i+1]=='"'){f+='"';i++}else q=false}else f+=ch}
    else if(ch=='"')q=true;else if(ch==','){row.push(f);f=''}
    else if(ch=='\n'||ch=='\r'){if(ch=='\r'&&t[i+1]=='\n')i++;row.push(f);rows.push(row);row=[];f=''}else f+=ch}
  if(f||row.length){row.push(f);rows.push(row)}
  return rows.slice(1).filter(r=>r[0]&&r[3]).map((r,i)=>{const a=parseFloat(r[3]);
    return{id:Date.now()+i,date:r[0],kind:(r[1]==='Income'||a>0&&r[1]!=='Expense')?'in':'out',cat:r[2]||'Other',amt:Math.abs(a),pay:r[4]||'Other',note:r[5]||''}});
}
function printMonth(){
  const m=db.recs.filter(r=>ym(r.date)===curYM()).sort((a,b)=>a.date.localeCompare(b.date));
  const out=m.filter(r=>r.kind==='out').reduce((a,r)=>a+r.amt,0),inc=m.filter(r=>r.kind==='in').reduce((a,r)=>a+r.amt,0);
  const by={};m.filter(r=>r.kind==='out').forEach(r=>by[r.cat]=(by[r.cat]||0)+r.amt);
  const cats=Object.entries(by).sort((a,b)=>b[1]-a[1]);
  $('#report').innerHTML=`<div class="rbar noprint"><button class="btn alt" id="rClose">✕ Close</button><button class="btn" id="rPrint">🖨️ Print / Save PDF</button></div>
  <div class="rdoc"><h2>Expenses – ${esc($('#mlabel').textContent)}</h2>${db.name?`<p>${esc(db.name)}</p>`:''}
  <p><b>Spent</b> ${fmt(out)} · <b>Income</b> ${fmt(inc)} · <b>Balance</b> ${fmt(inc-out)}</p>
  ${cats.length?`<h3>By category</h3><table>${cats.map(([c,v])=>`<tr><td>${EMO[c]||''} ${esc(c)}</td><td class="r">${fmt(v)}</td></tr>`).join('')}</table>`:''}
  <h3>All records</h3>${m.length?`<table><tr><th>Date</th><th>Category</th><th>Note</th><th>Paid</th><th class="r">AUD</th></tr>${m.map(r=>`<tr><td>${r.date.slice(8)}/${r.date.slice(5,7)}</td><td>${esc(r.cat)}</td><td>${esc(r.note)}</td><td>${esc(r.pay)}</td><td class="r">${r.kind==='out'?'−':'+'}${fmt(r.amt)}</td></tr>`).join('')}</table>`:'<p>No records this month.</p>'}</div>`;
  $('#report').classList.add('show');
  $('#rClose').onclick=()=>$('#report').classList.remove('show');
  $('#rPrint').onclick=()=>window.print();
}

$('#prev').onclick=()=>{cur.setMonth(cur.getMonth()-1);render()};
$('#next').onclick=()=>{cur.setMonth(cur.getMonth()+1);render()};
$('#q').oninput=render;$('#fc').onchange=render;
$('#add').onclick=()=>openForm();
$('#close').onclick=closeForm;
$('#sheet').onclick=e=>{if(e.target.id==='sheet')closeForm()};
$('#kind').onclick=e=>{const b=e.target.closest('button');if(b){kind=b.dataset.k;fillCats()}};
$('#fCats').onclick=e=>{const b=e.target.closest('button');if(b){cat=b.dataset.c;fillCats()}};
$('#save').onclick=()=>saveForm(false);
$('#dup').onclick=()=>saveForm(true);
$('#del').onclick=()=>{if(confirm('Delete this record?')){delRec(editId);closeForm();toast('Deleted')}};
$('#list').onclick=e=>{const r=e.target.closest('.row');if(r)openForm(db.recs.find(x=>x.id==r.dataset.id))};
document.querySelectorAll('nav button[data-v]').forEach(b=>b.onclick=()=>{
  view=b.dataset.v;document.querySelectorAll('nav button[data-v]').forEach(x=>x.classList.toggle('on',x===b));
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('on',v.id==='v-'+view));
  $('#greet').textContent=view==='list'?"G'day":'Expenses';
  $('#title').textContent={list:db.name||'there',stats:'Summary',more:'Share & more'}[view];window.scrollTo(0,0);
});
$('#range').onclick=e=>{const b=e.target.closest('button');if(!b)return;range=b.dataset.r;document.querySelectorAll('#range button').forEach(x=>x.classList.toggle('on',x===b));renderStats()};
$('#csvMonth').onclick=()=>shareFile(`expenses-${curYM()}.csv`,csv(db.recs.filter(r=>ym(r.date)===curYM())),'text/csv');
$('#csvAll').onclick=()=>shareFile(`expenses-all-${today()}.csv`,csv(db.recs),'text/csv');
$('#backup').onclick=()=>shareFile(`expenses-backup-${today()}.json`,JSON.stringify(db),'application/json');
$('#pdf').onclick=printMonth;
$('#restoreBtn').onclick=()=>$('#restore').click();
$('#restore').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;const t=await f.text();
  try{
    if(f.name.endsWith('.json')){const d=JSON.parse(t);if(!Array.isArray(d.recs))throw 0;
      if(confirm(`Add/overwrite ${d.recs.length} records from backup?`)){bulk(d.recs,'set');if(d.budget)setBudget(d.budget);toast('Restored')}}
    else{const rs=parseCSV(t);if(confirm(`Add ${rs.length} records from CSV?`)){bulk(rs,'set');toast('Imported')}}
  }catch(er){alert('Could not read that file.')}
  e.target.value='';
};
$('#budget').onchange=e=>setBudget(parseFloat(e.target.value)||0);
$('#name').onchange=e=>{db.name=e.target.value.trim();persist();render()};
$('#cloudImport').onclick=importCloud;
$('#wipe').onclick=()=>{if(confirm('Delete ALL records from the cloud? Make a backup first.')&&confirm('Are you sure? This cannot be undone.')){bulk(db.recs,'del');toast('All deleted')}};

fillFilter();render();boot();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
