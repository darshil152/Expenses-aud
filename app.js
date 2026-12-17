const OUT=[["Groceries","🛒"],["Rent","🏠"],["Electricity","💡"],["Gas","🔥"],["Water","🚰"],["Internet","🌐"],["Phone","📱"],["Fuel","⛽"],["Public transport","🚌"],["Uber / Taxi","🚕"],["Car rego & insurance","🚗"],["Car service","🔧"],["Parking & tolls","🅿️"],["Dining out","🍽️"],["Takeaway","🥡"],["Coffee","☕"],["Alcohol","🍺"],["Shopping","🛍️"],["Clothing","👕"],["Electronics","💻"],["Household","🧺"],["Furniture","🛋️"],["Health","🩺"],["Pharmacy","💊"],["Dental","🦷"],["Gym & fitness","🏋️"],["Personal care","💈"],["Education","🎓"],["Books","📚"],["Uni fees","🏫"],["Subscriptions","🔁"],["Entertainment","🎬"],["Travel","✈️"],["Accommodation","🏨"],["Gifts","🎁"],["Donations","🙏"],["Insurance","🛡️"],["Bills","🧾"],["Bank fees","🏦"],["Money sent home","💸"],["Visa & govt fees","🛂"],["Pets","🐾"],["Kids","🧸"],["Other","📦"]];
const IN=[["Salary","💼"],["Wages (shifts)","🕒"],["Freelance","🧑‍💻"],["Bonus","⭐"],["Refund","↩️"],["Tax return","🧾"],["Gift received","🎁"],["Interest","🏦"],["Sold item","🏷️"],["Other income","💰"]];
const EMO=Object.fromEntries([...OUT,...IN]);
const $=s=>document.querySelector(s);
const fmt=n=>new Intl.NumberFormat('en-AU',{style:'currency',currency:'AUD'}).format(n);
let ctype='pie',showAll=false;
const fk=n=>Math.abs(n)>=1000?new Intl.NumberFormat('en-AU',{style:'currency',currency:'AUD',maximumFractionDigits:0}).format(n):fmt(n);
const dl=s=>new Date(s+'T00:00').toLocaleDateString('en-AU',{day:'numeric',month:'short'});
let db={recs:[],name:''}, cur=new Date(), view='list', range='m', editId=null, kind='out', cat='Groceries';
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
async function boot(){
  try{let d=await idbGet('db');
    if(!d){const old=JSON.parse(localStorage.getItem('exp_aud')||'null');if(old&&old.recs){d=old;await idbSet('db',d);localStorage.setItem('exp_aud_moved','1')}}
    if(d)db=Object.assign({recs:[],name:''},d);
  }catch(e){alert('Storage error: '+e.message)}
  applyTheme();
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
  if(view==='list'){$('#title').textContent=db.name||'there'}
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
  let h='';
  if(!rows.length)h+='<div class="empty">No records this month.<br>Tap + to add one.</div>';
  let last='';
  rows.forEach(r=>{
    if(r.date!==last){if(last)h+='</div>';last=r.date;
      const dt=rows.filter(x=>x.date===r.date&&x.kind==='out').reduce((a,x)=>a+x.amt,0);
      h+=`<div class="day"><span>${new Date(r.date+'T00:00').toLocaleDateString('en-AU',{weekday:'short',day:'numeric',month:'short'})}</span><span>${dt?fmt(dt):''}</span></div><div class="grp">`}
    h+=`<div class="row" data-id="${r.id}"><div class="em">${EMO[r.cat]||'📦'}</div><div class="mid"><div>${esc(r.note||r.cat)}</div><small>${esc(r.cat)} · ${esc(r.pay)}${(r.imgs||r.img)?' · 📎'+((r.imgs||[]).length>1?r.imgs.length:''):''}</small></div><div class="amt ${r.kind==='out'?'neg':'pos'}">${r.kind==='out'?'−':'+'}${fmt(r.amt)}</div></div>`});
  if(last)h+='</div>';
  $('#list').innerHTML=h;
  renderStats();
  $('#count').textContent=`${db.recs.length} records saved on this phone.`;
  renderExtras();
}
const PAL=['#f07c2b','#8b5cf6','#10b981','#3b82f6','#f43f5e'];
function drawDonut(outs,tot){
  const by={};outs.forEach(r=>by[r.cat]=(by[r.cat]||0)+r.amt);
  let ar=Object.entries(by).sort((a,b)=>b[1]-a[1]);
  if(ar.length>5){const rest=ar.slice(4).reduce((a,x)=>a+x[1],0);ar=[...ar.slice(0,4),['Other',rest]]}
  let off=0,segs='';
  ar.forEach(([c,v],i)=>{const p=v/tot*100;const col=c==='Other'&&i===4?'#c9b8a8':PAL[i];
    segs+=`<circle cx="21" cy="21" r="15.915" fill="none" stroke="${col}" stroke-width="5" stroke-dasharray="${Math.max(p-.6,.1)} ${100-Math.max(p-.6,.1)}" stroke-dashoffset="${-off}" stroke-linecap="butt"/>`;off+=p});
  $('#donut').innerHTML=`<svg viewBox="0 0 42 42" width="210" height="210"><circle cx="21" cy="21" r="15.915" fill="none" style="stroke:var(--soft)" stroke-width="5"/>${segs}</svg><div class="ctr"><div><small>Spent</small><br><b style="font-size:${({7:30,8:26,9:23})[fmt(tot).length]||(fmt(tot).length<7?30:20)}px">${fmt(tot)}</b><br><small>${cur.toLocaleDateString('en-AU',{month:'long'})}</small></div></div>`;
  $('#leg').innerHTML=ar.map(([c,v],i)=>`<span style="--c:${c==='Other'&&i===4?'#c9b8a8':PAL[i]}">${esc(c)} ${(v/tot*100).toFixed(0)}%</span>`).join('');
}
function renderStats(){
  const y=String(cur.getFullYear());
  const sp=range==='w'?span():null;
  const rs=db.recs.filter(r=>range==='a'||(sp?r.date>=sp[0]&&r.date<=sp[1]:range==='y'?r.date.startsWith(y):ym(r.date)===curYM()));
  const out=rs.filter(r=>r.kind==='out'), tot=out.reduce((a,r)=>a+r.amt,0), inc=rs.filter(r=>r.kind==='in').reduce((a,r)=>a+r.amt,0);
  const by={};out.forEach(r=>by[r.cat]=(by[r.cat]||0)+r.amt);
  const ar=Object.entries(by).sort((a,b)=>b[1]-a[1]);
  $('#statTot').innerHTML=`<div class="sum"><div><small>Spent</small><b class="neg">${fk(tot)}</b></div><div><small>Income</small><b class="pos">${fk(inc)}</b></div><div><small>Saved</small><b class="${inc-tot<0?'neg':''}">${fk(inc-tot)}</b></div></div>${sp?`<p class="note" style="text-align:center;margin:0 0 6px">${dl(sp[0])} – ${dl(sp[1])}</p>`:''}`;
  const shown=showAll?ar:ar.slice(0,6),pc=p=>p<1?'<1%':p.toFixed(0)+'%';
  $('#statCats').innerHTML=ar.length?shown.map(([c,v],i)=>`<div class="sr"><span class="se">${EMO[c]||'📦'}</span><div class="sm"><div class="st"><span>${esc(c)}</span><b>${fmt(v)}</b></div><div class="bar"><i style="width:${v/ar[0][1]*100}%;background:${PAL[i%5]}"></i></div></div><small class="sp">${pc(v/tot*100)}</small></div>`).join('')+(ar.length>6?`<button class="more" data-act="allCats">${showAll?'Show less':'Show all '+ar.length+' categories'}</button>`:''):'<div class="empty">No spending yet.</div>';
  renderChart(rs);
}
function renderChart(rs){
  const C=[...PAL,'#eab308'],W=320,H=200,el=$('#chart');
  const by={};rs.filter(r=>r.kind==='out').forEach(r=>by[r.cat]=(by[r.cat]||0)+r.amt);
  const ar=Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,6),tot=ar.reduce((a,x)=>a+x[1],0);
  const none='<div class="empty">No spending to chart.</div>';
  if(ctype==='pie'){
    if(!tot){el.innerHTML=none;return}
    let a0=-Math.PI/2,s='';
    ar.forEach(([c,v],i)=>{const a1=a0+v/tot*2*Math.PI,P=a=>`${(100+90*Math.cos(a)).toFixed(2)} ${(100+90*Math.sin(a)).toFixed(2)}`;
      s+=ar.length===1?`<circle cx="100" cy="100" r="90" fill="${C[i]}"/>`:`<path d="M100 100L${P(a0)}A90 90 0 ${a1-a0>Math.PI?1:0} 1 ${P(a1)}Z" fill="${C[i]}" stroke="#fff" stroke-width="1.5"/>`;a0=a1});
    el.innerHTML=`<svg viewBox="0 0 200 200" style="max-width:220px;margin:10px auto">${s}</svg><div class="leg">${ar.map(([c,v],i)=>`<span style="--c:${C[i]}">${esc(c)} ${(v/tot*100).toFixed(0)}%</span>`).join('')}</div><p class="note" style="text-align:center">Top ${ar.length} categories</p>`;
  }else if(ctype==='bar'){
    if(!tot){el.innerHTML=none;return}
    const mx=ar[0][1],bw=W/ar.length;
    el.innerHTML=`<svg viewBox="0 0 ${W} ${H+30}">${ar.map(([c,v],i)=>{const h=v/mx*(H-30),x=i*bw+bw*.18;
      return `<rect x="${x}" y="${H-h}" width="${bw*.64}" height="${h}" rx="6" fill="${C[i]}"/><text x="${x+bw*.32}" y="${H-h-5}" text-anchor="middle">$${Math.round(v)}</text><text x="${x+bw*.32}" y="${H+20}" text-anchor="middle" style="font-size:18px">${EMO[c]||'📦'}</text>`}).join('')}</svg>`;
  }else if(ctype==='line'){
    const n=new Date(cur.getFullYear(),cur.getMonth()+1,0).getDate(),d=Array(n).fill(0);
    db.recs.filter(r=>r.kind==='out'&&ym(r.date)===curYM()).forEach(r=>d[+r.date.slice(8)-1]+=r.amt);
    const mx=Math.max(...d);if(!mx){el.innerHTML=none;return}
    const X=i=>10+i*(W-20)/(n-1),Y=v=>H-10-v/mx*(H-40),pts=d.map((v,i)=>`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
    el.innerHTML=`<svg viewBox="0 0 ${W} ${H+20}"><polygon points="${X(0)},${H-10} ${pts} ${X(n-1)},${H-10}" fill="#f07c2b" opacity=".15"/><polyline points="${pts}" fill="none" stroke="#f07c2b" stroke-width="2.5" stroke-linejoin="round"/>
      <text x="10" y="18">Highest day ${fmt(mx)}</text>${[1,8,15,22,n].map(k=>`<text x="${X(k-1)}" y="${H+10}" text-anchor="middle">${k}</text>`).join('')}</svg><p class="note" style="text-align:center">Daily spending · ${$('#mlabel').textContent}</p>`;
  }else{
    const ms=[...Array(6)].map((_,i)=>new Date(cur.getFullYear(),cur.getMonth()-5+i,1));
    const k=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
    const v=ms.map(m=>{const r=db.recs.filter(x=>ym(x.date)===k(m));return[r.filter(x=>x.kind==='in').reduce((a,x)=>a+x.amt,0),r.filter(x=>x.kind==='out').reduce((a,x)=>a+x.amt,0)]});
    const mx=Math.max(...v.flat());if(!mx){el.innerHTML=none;return}
    const bw=W/6;
    el.innerHTML=`<svg viewBox="0 0 ${W} ${H+20}">${v.map(([i,o],j)=>{const x=j*bw+bw*.15,w=bw*.33,hi=i/mx*(H-20),ho=o/mx*(H-20);
      return `<rect x="${x}" y="${H-hi}" width="${w}" height="${hi}" rx="3" fill="#16a34a"/><rect x="${x+w+2}" y="${H-ho}" width="${w}" height="${ho}" rx="3" fill="#e5484d"/><text x="${j*bw+bw/2}" y="${H+14}" text-anchor="middle">${ms[j].toLocaleDateString('en-AU',{month:'short'})}</text>`}).join('')}</svg><div class="leg"><span style="--c:#16a34a">Income</span><span style="--c:#e5484d">Spent</span></div>`;
  }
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
  $('#del').hidden=$('#dup').hidden=!r;imgs=r?(r.imgs||(r.img?[r.img]:[])).slice():[];showImg();
  fillCats();$('#sheet').classList.add('show');
  if(!r)setTimeout(()=>$('#fAmt').focus(),250);
}
function closeForm(){$('#sheet').classList.remove('show')}
function saveForm(asNew){
  const amt=Math.round(parseFloat($('#fAmt').value)*100)/100;
  if(!(amt>0)){toast('Enter an amount');return}
  const rec={id:(!asNew&&editId)||Date.now(),kind,cat,amt,date:$('#fDate').value||today(),pay:$('#fPay').value,note:$('#fNote').value.trim()};
  if(imgs.length)rec.imgs=imgs.slice();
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
async function makePDF(){
  try{if(!window.jspdf)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='jspdf.umd.min.js';s.onload=ok;s.onerror=no;document.head.append(s)})}catch(e){return toast('Could not load the PDF maker')}
  const m=db.recs.filter(r=>ym(r.date)===curYM()).sort((a,b)=>a.date.localeCompare(b.date));
  const out=m.filter(r=>r.kind==='out').reduce((a,r)=>a+r.amt,0),inc=m.filter(r=>r.kind==='in').reduce((a,r)=>a+r.amt,0);
  const by={};m.filter(r=>r.kind==='out').forEach(r=>by[r.cat]=(by[r.cat]||0)+r.amt);const cats=Object.entries(by).sort((a,b)=>b[1]-a[1]);
  const d=new window.jspdf.jsPDF({unit:'pt',format:'a4'}),W=595,L=40,t=v=>String(v).replace(/[^\x20-\x7E]/g,'').trim();let y=50;
  const line=(cols,bold)=>{if(y>800){d.addPage();y=50}d.setFont('helvetica',bold?'bold':'normal');cols.forEach(([x,s,r])=>d.text(t(s),x,y,r?{align:'right'}:{}));y+=16};
  d.setFont('helvetica','bold');d.setFontSize(18);d.text('Expenses - '+t($('#mlabel').textContent),L,y);y+=24;d.setFontSize(11);
  if(db.name)line([[L,db.name]]);
  line([[L,`Spent ${fmt(out)}    Income ${fmt(inc)}    Balance ${fmt(inc-out)}`]],1);y+=10;
  if(cats.length){line([[L,'By category']],1);cats.forEach(([c,v])=>line([[L,c],[W-L,fmt(v),1]]));y+=10}
  line([[L,'Date'],[L+48,'Category'],[L+168,'Note'],[L+360,'Paid'],[W-L,'AUD',1]],1);
  m.forEach(r=>line([[L,r.date.slice(8)+'/'+r.date.slice(5,7)],[L+48,r.cat.slice(0,21)],[L+168,(r.note||'').slice(0,34)],[L+360,r.pay],[W-L,(r.kind==='out'?'-':'+')+fmt(r.amt),1]]));
  if(!m.length)line([[L,'No records this month.']]);
  await shareFile(`expenses-${curYM()}.pdf`,d.output('blob'),'application/pdf');
}
function printMonth(){
  const m=db.recs.filter(r=>ym(r.date)===curYM()).sort((a,b)=>a.date.localeCompare(b.date));
  const out=m.filter(r=>r.kind==='out').reduce((a,r)=>a+r.amt,0),inc=m.filter(r=>r.kind==='in').reduce((a,r)=>a+r.amt,0);
  const by={};m.filter(r=>r.kind==='out').forEach(r=>by[r.cat]=(by[r.cat]||0)+r.amt);
  const cats=Object.entries(by).sort((a,b)=>b[1]-a[1]);
  $('#report').innerHTML=`<div class="rbar noprint"><button class="btn alt" id="rClose">✕ Close</button><button class="btn" id="rPrint">📄 Save PDF</button></div>
  <div class="rdoc"><h2>Expenses – ${esc($('#mlabel').textContent)}</h2>${db.name?`<p>${esc(db.name)}</p>`:''}
  <p><b>Spent</b> ${fmt(out)} · <b>Income</b> ${fmt(inc)} · <b>Balance</b> ${fmt(inc-out)}</p>
  ${cats.length?`<h3>By category</h3><table>${cats.map(([c,v])=>`<tr><td>${EMO[c]||''} ${esc(c)}</td><td class="r">${fmt(v)}</td></tr>`).join('')}</table>`:''}
  <h3>All records</h3>${m.length?`<table><tr><th>Date</th><th>Category</th><th>Note</th><th>Paid</th><th class="r">AUD</th></tr>${m.map(r=>`<tr><td>${r.date.slice(8)}/${r.date.slice(5,7)}</td><td>${esc(r.cat)}</td><td>${esc(r.note)}</td><td>${esc(r.pay)}</td><td class="r">${r.kind==='out'?'−':'+'}${fmt(r.amt)}</td></tr>`).join('')}</table>`:'<p>No records this month.</p>'}</div>`;
  $('#report').classList.add('show');
  $('#rClose').onclick=()=>$('#report').classList.remove('show');
  $('#rPrint').onclick=makePDF;
}

// ---------- Extra features ----------
const DAY=864e5;let imgs=[],QA=[];
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const addDays=(s,n)=>{const d=new Date(s+'T00:00');d.setDate(d.getDate()+n);return iso(d)};
const sum=o=>Object.values(o).reduce((a,v)=>a+v,0);
const bar=(p,col)=>`<div class="bar"><i style="width:${Math.min(100,p)}%;background:${col||(p>=100?'var(--rd)':p>=80?'#f59e0b':'var(--ac)')}"></i></div>`;

function applyTheme(){const t=db.theme||'auto',d=t==='dark'||(t==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.mode=d?'dark':'light';$('meta[name=theme-color]').content=d?'#17110c':'#fff8f0'}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',applyTheme);
function doBackup(){db.lastBackup=Date.now();persist();render();shareFile(`expenses-backup-${today()}.json`,JSON.stringify(db),'application/json')}
function span(){const t=today();
  const d=new Date(t+'T00:00'),s=addDays(t,-((d.getDay()+6)%7));return[s,addDays(s,6)]}
function showImg(){$('#fImgs').innerHTML=imgs.map((u,i)=>`<div class="th"><img src="${u}" data-v="${i}" alt="Bill photo ${i+1}"><button type="button" data-x="${i}" aria-label="Remove photo">✕</button></div>`).join('');$('#imgLbl').textContent=imgs.length?`📷 Add more (${imgs.length})`:'📷 Add photos';$('#imgNote').hidden=!imgs.length}

const avHTML=()=>`<span class="av3">${esc((db.name||'?')[0].toUpperCase())}</span>`;
function renderExtras(){
  $('.av').innerHTML=avHTML();
  const t=today();
  // Alerts: backup reminder
  let a='';
  if(db.recs.length&&(!db.lastBackup||Date.now()-db.lastBackup>7*DAY))a+=`<div class="alert"><span>💾 No backup in the last 7 days</span><button data-act="backup">Backup</button></div>`;
  $('#alerts').innerHTML=a;
  // Quick add: entries you repeat most
  const cnt={},amt={};db.recs.slice(-200).filter(r=>r.kind==='out').sort((x,y)=>x.date.localeCompare(y.date)).forEach(r=>{const k=JSON.stringify([r.cat,r.note||'',0,r.pay]);cnt[k]=(cnt[k]||0)+1;amt[k]=r.amt});
  QA=Object.entries(cnt).filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1]).slice(0,6).map(x=>{const q=JSON.parse(x[0]);q[2]=amt[x[0]];return q});
  $('#quick').innerHTML=QA.length?'<small class="qt">Quick add (today)</small>'+QA.map(([c,n,am],i)=>`<button data-act="quick:${i}">${EMO[c]||'📦'} ${esc(n||c)} · ${fmt(am)}</button>`).join(''):'';
  // Insights
  const pd=new Date(cur.getFullYear(),cur.getMonth()-1,1),pm=iso(pd).slice(0,7),by=k=>{const o={};db.recs.filter(r=>r.kind==='out'&&ym(r.date)===k).forEach(r=>o[r.cat]=(o[r.cat]||0)+r.amt);return o};
  const A=by(curYM()),B=by(pm),tA=sum(A),tB=sum(B),ins=[];
  if(tB)ins.push(`${tA>tB?'📈':'📉'} Spending is <b>${Math.abs((tA-tB)/tB*100).toFixed(0)}% ${tA>tB?'higher':'lower'}</b> than last month (${fmt(tB)}).`);
  if(curYM()===t.slice(0,7)&&tA){const d=+t.slice(8),n=new Date(cur.getFullYear(),cur.getMonth()+1,0).getDate();ins.push(`🔮 At this pace you'll spend about <b>${fmt(tA/d*n)}</b> this month.`)}
  Object.entries(A).filter(([c,v])=>B[c]>0&&v>B[c]*1.2&&v-B[c]>20).sort((x,y)=>(y[1]-B[y[0]])-(x[1]-B[x[0]])).slice(0,3)
    .forEach(([c,v])=>ins.push(`${EMO[c]||''} ${esc(c)} up <b>${((v-B[c])/B[c]*100).toFixed(0)}%</b> (${fmt(B[c])} → ${fmt(v)})`));
  const top=Object.entries(A).sort((x,y)=>y[1]-x[1])[0];if(top)ins.push(`🏆 Biggest category: <b>${esc(top[0])}</b> (${fmt(top[1])})`);
  $('#insights').innerHTML=ins.length?ins.map(x=>`<p style="margin:8px 0">${x}</p>`).join(''):'<p class="note">Add a couple of months of records to see insights.</p>';
  // Accounts (one per payment method)
  const P=[...$('#fPay').options].map(o=>o.value),op=db.open||{};
  $('#accts').innerHTML=P.map(p=>{const b=(op[p]||0)+db.recs.filter(r=>r.pay===p).reduce((a,r)=>a+(r.kind==='in'?r.amt:-r.amt),0);
    return `<div class="li"><span>${esc(p)}</span><b class="${b<0?'neg':'pos'}">${fmt(b)}</b></div>`}).join('');
  // Settings (Share tab)
  const ae=document.activeElement;
  if(ae!==$('#theme'))$('#theme').value=db.theme||'auto';
}

const ACT={
  backup:doBackup,
  allCats:()=>{showAll=!showAll;renderStats()},
  quick:i=>{const[c,n,am,p]=QA[i];putRec({id:Date.now(),kind:'out',cat:c,amt:am,date:today(),pay:p,note:n});toast(`Added ${n||c}`)},
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const[a,x]=b.dataset.act.split(/:(.*)/);ACT[a]?.(x,b)});
$('#theme').onchange=e=>{db.theme=e.target.value;persist();applyTheme()};
$('#fImg').onchange=e=>{[...e.target.files].forEach(f=>{const u=URL.createObjectURL(f),im=new Image();
  im.onload=()=>{const k=Math.min(1,900/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);imgs.push(c.toDataURL('image/jpeg',.6));URL.revokeObjectURL(u);showImg()};
  im.src=u});e.target.value=''};
$('#fImgs').onclick=e=>{const d=e.target.dataset;if(d.x!=null){imgs.splice(+d.x,1);showImg()}else if(d.v!=null){$('#viewer img').src=imgs[+d.v];$('#viewer').hidden=false}};
$('#viewer').onclick=()=>$('#viewer').hidden=true;

$('.av').onclick=$('.hi').onclick=()=>{$('nav button[data-v=more]').click();setTimeout(()=>{const n=$('#name');n.scrollIntoView({block:'center'});n.focus()},50)};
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
$('#ctype').onclick=e=>{const b=e.target.closest('button');if(!b)return;ctype=b.dataset.c;document.querySelectorAll('#ctype button').forEach(x=>x.classList.toggle('on',x===b));renderStats()};
$('#csvMonth').onclick=()=>shareFile(`expenses-${curYM()}.csv`,csv(db.recs.filter(r=>ym(r.date)===curYM())),'text/csv');
$('#csvAll').onclick=()=>shareFile(`expenses-all-${today()}.csv`,csv(db.recs),'text/csv');
$('#backup').onclick=doBackup;
$('#pdf').onclick=printMonth;
$('#restoreBtn').onclick=()=>$('#restore').click();
$('#restore').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;const t=await f.text();
  try{
    if(f.name.endsWith('.json')){const d=JSON.parse(t);if(!Array.isArray(d.recs))throw 0;
      if(confirm(`Add/overwrite ${d.recs.length} records from backup?`)){bulk(d.recs,'set');['open','theme','lastBackup'].forEach(k=>{if(d[k]!=null)db[k]=d[k]});persist();applyTheme();render();toast('Restored')}}
    else{const rs=parseCSV(t);if(confirm(`Add ${rs.length} records from CSV?`)){bulk(rs,'set');toast('Imported')}}
  }catch(er){alert('Could not read that file.')}
  e.target.value='';
};
$('#name').onchange=e=>{db.name=e.target.value.trim();persist();render()};
$('#cloudImport').onclick=importCloud;
$('#wipe').onclick=()=>{if(confirm('Delete ALL records from this phone? Make a backup first.')&&confirm('Are you sure? This cannot be undone.')){bulk(db.recs,'del');toast('All deleted')}};

fillFilter();render();boot();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
