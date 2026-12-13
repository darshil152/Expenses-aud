import { firebaseConfig } from './config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, setDoc, deleteDoc, onSnapshot, writeBatch } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const OUT=[["Groceries","🛒"],["Rent","🏠"],["Electricity","💡"],["Gas","🔥"],["Water","🚰"],["Internet","🌐"],["Phone","📱"],["Fuel","⛽"],["Public transport","🚌"],["Uber / Taxi","🚕"],["Car rego & insurance","🚗"],["Car service","🔧"],["Parking & tolls","🅿️"],["Dining out","🍽️"],["Takeaway","🥡"],["Coffee","☕"],["Alcohol","🍺"],["Shopping","🛍️"],["Clothing","👕"],["Electronics","💻"],["Household","🧺"],["Furniture","🛋️"],["Health","🩺"],["Pharmacy","💊"],["Dental","🦷"],["Gym & fitness","🏋️"],["Personal care","💈"],["Education","🎓"],["Books","📚"],["Uni fees","🏫"],["Subscriptions","🔁"],["Entertainment","🎬"],["Travel","✈️"],["Accommodation","🏨"],["Gifts","🎁"],["Donations","🙏"],["Insurance","🛡️"],["Bills","🧾"],["Bank fees","🏦"],["Money sent home","💸"],["Visa & govt fees","🛂"],["Pets","🐾"],["Kids","🧸"],["Other","📦"]];
const IN=[["Salary","💼"],["Wages (shifts)","🕒"],["Freelance","🧑‍💻"],["Bonus","⭐"],["Refund","↩️"],["Tax return","🧾"],["Gift received","🎁"],["Interest","🏦"],["Sold item","🏷️"],["Other income","💰"]];
const EMO=Object.fromEntries([...OUT,...IN]);
const $=s=>document.querySelector(s);
const fmt=n=>new Intl.NumberFormat('en-AU',{style:'currency',currency:'AUD'}).format(n);
let db={recs:[],budget:0}, cur=new Date(), view='list', range='m', editId=null, kind='out', cat='Groceries';
cur.setDate(1);

// ---------- Firebase ----------
const app=initializeApp(firebaseConfig);
const fs=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})});
const recCol=()=>collection(fs,'expenses');
const userDoc=()=>doc(fs,'settings','main');
const err=e=>{console.error(e);toast('Sync error: '+(e.code||e.message))};
// Writes are queued offline and synced later, so we don't wait for the server.
function putRec(r){setDoc(doc(recCol(),String(r.id)),r).catch(err)}
function delRec(id){deleteDoc(doc(recCol(),String(id))).catch(err)}
async function bulk(list,op){for(let i=0;i<list.length;i+=400){const b=writeBatch(fs);
  list.slice(i,i+400).forEach(x=>op==='del'?b.delete(doc(recCol(),String(x.id))):b.set(doc(recCol(),String(x.id)),x));
  b.commit().catch(err)}}
onSnapshot(recCol(),{includeMetadataChanges:true},s=>{
  db.recs=s.docs.map(d=>d.data());
  $('#sync').textContent=s.metadata.hasPendingWrites||s.metadata.fromCache?'⏳ Waiting to sync (offline)':'✅ Synced to cloud';
  render();migrateLocal();
},err);
onSnapshot(userDoc(),s=>{db.budget=(s.data()||{}).budget||0;render()},err);
let migrated=false;
function migrateLocal(){
  if(migrated)return;migrated=true;
  try{const old=JSON.parse(localStorage.getItem('exp_aud')||'null');
    if(old&&old.recs&&old.recs.length){bulk(old.recs,'set');if(old.budget)setDoc(userDoc(),{budget:old.budget},{merge:true}).catch(err);
      localStorage.setItem('exp_aud_migrated',localStorage.getItem('exp_aud'));localStorage.removeItem('exp_aud');toast(`Moved ${old.recs.length} old records to cloud`)}}catch(e){}
}

// ---------- UI ----------
function ym(d){return d.slice(0,7)}
function curYM(){return cur.getFullYear()+'-'+String(cur.getMonth()+1).padStart(2,'0')}
function today(){const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2000)}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}

function render(){
  $('#mlabel').textContent=cur.toLocaleDateString('en-AU',{month:'short',year:'numeric'});
  const m=db.recs.filter(r=>ym(r.date)===curYM());
  const out=m.filter(r=>r.kind==='out').reduce((a,r)=>a+r.amt,0), inc=m.filter(r=>r.kind==='in').reduce((a,r)=>a+r.amt,0);
  $('#sOut').textContent=fmt(out);$('#sIn').textContent=fmt(inc);
  $('#sBal').textContent=fmt(inc-out);$('#sBal').className=inc-out<0?'neg':'pos';
  const q=$('#q').value.toLowerCase(), fc=$('#fc').value;
  const rows=m.filter(r=>(!fc||r.cat===fc)&&(!q||(r.cat+' '+r.note+' '+r.pay).toLowerCase().includes(q)))
    .sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
  let h='';
  if(db.budget>0){const p=Math.min(100,out/db.budget*100);h+=`<div class="card"><small>Budget ${fmt(out)} of ${fmt(db.budget)} · ${fmt(Math.max(0,db.budget-out))} left</small><div class="bar"><i style="width:${p}%;${p>=100?'background:var(--rd)':''}"></i></div></div>`}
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
  $('#count').textContent=`${db.recs.length} records.`;
}
function renderStats(){
  const y=String(cur.getFullYear());
  const rs=db.recs.filter(r=>range==='a'||(range==='y'?r.date.startsWith(y):ym(r.date)===curYM()));
  const out=rs.filter(r=>r.kind==='out'), tot=out.reduce((a,r)=>a+r.amt,0), inc=rs.filter(r=>r.kind==='in').reduce((a,r)=>a+r.amt,0);
  const by={};out.forEach(r=>by[r.cat]=(by[r.cat]||0)+r.amt);
  const ar=Object.entries(by).sort((a,b)=>b[1]-a[1]);
  $('#statTot').innerHTML=`<div class="sum"><div><small>Spent</small><b class="neg">${fmt(tot)}</b></div><div><small>Income</small><b class="pos">${fmt(inc)}</b></div><div><small>Saved</small><b>${fmt(inc-tot)}</b></div></div><br>`;
  $('#statCats').innerHTML=ar.length?ar.map(([c,v])=>`<div style="margin:10px 0"><div style="display:flex;justify-content:space-between"><span>${EMO[c]||''} ${esc(c)}</span><b>${fmt(v)} <small style="color:var(--mu)">${(v/tot*100).toFixed(0)}%</small></b></div><div class="bar"><i style="width:${v/ar[0][1]*100}%"></i></div></div>`).join(''):'<div class="empty">No spending yet.</div>';
}
function fillFilter(){$('#fc').innerHTML='<option value="">All categories</option>'+[...OUT,...IN].map(([c])=>`<option>${c}</option>`).join('')}
function fillCats(){
  const list=kind==='out'?OUT:IN;
  if(!list.some(c=>c[0]===cat))cat=list[0][0];
  $('#fCats').innerHTML=list.map(([c,e])=>`<button data-c="${c}" class="${c===cat?'on':''}"><span>${e}</span>${c}</button>`).join('');
  document.querySelectorAll('#kind button').forEach(b=>b.classList.toggle('on',b.dataset.k===kind));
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
  const w=window.open('','_blank');
  if(!w){toast('Allow pop-ups to print');return}
  w.document.write(`<html><head><meta name="viewport" content="width=device-width"><title>Expenses ${curYM()}</title><style>body{font-family:-apple-system,sans-serif;padding:16px}table{width:100%;border-collapse:collapse;font-size:13px}td,th{border-bottom:1px solid #ddd;padding:6px;text-align:left}td.r{text-align:right}</style></head><body><h2>Expenses – ${$('#mlabel').textContent}</h2><p>Spent ${fmt(out)} · Income ${fmt(inc)} · Balance ${fmt(inc-out)}</p><table><tr><th>Date</th><th>Category</th><th>Note</th><th>Paid</th><th>AUD</th></tr>${m.map(r=>`<tr><td>${r.date}</td><td>${esc(r.cat)}</td><td>${esc(r.note)}</td><td>${esc(r.pay)}</td><td class="r">${r.kind==='out'?'−':'+'}${fmt(r.amt)}</td></tr>`).join('')}</table><script>setTimeout(()=>print(),300)<\/script></body></html>`);
  w.document.close();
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
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{
  view=b.dataset.v;document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('on',x===b));
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('on',v.id==='v-'+view));
  $('#add').style.display=view==='more'?'none':'';
  $('#title').textContent={list:'Expenses',stats:'Summary',more:'Share & more'}[view];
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
      if(confirm(`Add/overwrite ${d.recs.length} records from backup?`)){bulk(d.recs,'set');if(d.budget)setDoc(userDoc(),{budget:d.budget},{merge:true}).catch(err);toast('Restored')}}
    else{const rs=parseCSV(t);if(confirm(`Add ${rs.length} records from CSV?`)){bulk(rs,'set');toast('Imported')}}
  }catch(er){alert('Could not read that file.')}
  e.target.value='';
};
$('#budget').onchange=e=>{setDoc(userDoc(),{budget:parseFloat(e.target.value)||0},{merge:true}).catch(err)};
$('#wipe').onclick=()=>{if(confirm('Delete ALL records from the cloud? Make a backup first.')&&confirm('Are you sure? This cannot be undone.')){bulk(db.recs,'del');toast('All deleted')}};

fillFilter();render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
