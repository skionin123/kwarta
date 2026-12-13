/* Kwarta app. Everything runs and stays on this device. */
{
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const peso=n=>{const v=Math.round((+n||0)*100)/100;return (v<0?'-₱':'₱')+Math.abs(v).toLocaleString('en-PH',{maximumFractionDigits:2})};
const P=window.KParse;
const dstr=P.dstr;
const today=()=>dstr(new Date());
const ym=s=>String(s||'').slice(0,7);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const CATS=P.CATS, INC=P.INC;
const catType=c=>(CATS.find(x=>x[0]===c)||[0,'want'])[1];
const KIND={expense:'Expense',income:'Income',save:'Savings',pay:'Debt payment',newdebt:'New debt'};
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];

/* ---------- storage ---------- */
const LK='kwarta-v2';
let S={v:2,tx:[],debts:[],settings:{}};
try{const j=JSON.parse(localStorage.getItem(LK)||'null');if(j)S={v:2,tx:j.tx||[],debts:j.debts||[],settings:j.settings||{}}}catch(e){}
function persist(){try{localStorage.setItem(LK,JSON.stringify(S))}catch(e){toast('Could not save. Phone storage may be full.')}}
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
function put(kind,obj){const a=S[kind],i=a.findIndex(x=>x.id===obj.id);if(i>=0)a[i]=obj;else a.push(obj);persist();render()}
function remove(kind,id){S[kind]=S[kind].filter(x=>x.id!==id);persist();render()}
function setSettings(o){S.settings={...S.settings,...o};persist();render()}

let view='chat',month=ym(today()),editTx=null,editDebt=null,akind='expense';
function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,2600)}

/* ---------- numbers ---------- */
const paid=d=>S.tx.filter(t=>t.kind==='pay'&&t.debtId===d.id).reduce((a,t)=>a+(+t.amount||0),0);
const bal=d=>Math.max(0,(+d.amount||0)-paid(d));
function sums(m){
  let inc=0,exp=0,pay=0,sav=0,need=0,want=0;const cat={};
  for(const t of S.tx){if(ym(t.date)!==m)continue;const a=+t.amount||0;
    if(t.kind==='income')inc+=a;
    else if(t.kind==='expense'){exp+=a;cat[t.category]=(cat[t.category]||0)+a;if(catType(t.category)==='need')need+=a;else want+=a}
    else if(t.kind==='pay')pay+=a;else if(t.kind==='save')sav+=a}
  return{inc,exp,pay,sav,need,want,cat,left:inc-exp-pay-sav};
}
function plan(){
  const s=sums(month);const I=+S.settings.income||s.inc;
  const act=S.debts.filter(d=>bal(d)>0);
  const minSum=act.reduce((a,d)=>a+Math.min(+d.min||0,bal(d)),0);
  const p=act.length?{want:.2,save:.1,debt:.2}:{want:.3,save:.2,debt:0};
  let debt=I*p.debt,want=I*p.want;const save=I*p.save;
  if(debt<minSum){want=Math.max(0,want-(minSum-debt));debt=minSum}
  const need=Math.max(0,I-want-debt-save);
  return{I,need,want,save,debt,minSum,act,tight:I>0&&minSum>I*.3,usedRecorded:!+S.settings.income};
}
function orderDebts(act){
  if(act.length>1&&act.every(d=>+d.rate>0))return{how:'Highest interest first, since that debt costs you the most each month.',list:[...act].sort((a,b)=>(+b.rate)-(+a.rate))};
  return{how:'Smallest balance first. You clear one quickly, then move its monthly payment to the next.',list:[...act].sort((a,b)=>bal(a)-bal(b))};
}
function tips(){
  const P0=plan(),s=sums(month),out=[];
  if(!(P0.I>0))return['Add your income (chat "sweldo 25000" or use Add) so the plan can work out your budget.'];
  if(s.sav<P0.save)out.push(`Set aside ${peso(P0.save-s.sav)} more for savings this month. Do it right after payday, before spending.`);
  else out.push(`Savings target reached (${peso(s.sav)}). Nice one!`);
  if(s.want>P0.want)out.push(`Wants spending is ${peso(s.want-P0.want)} over plan. Try to pause Shopping and Fun until next month.`);
  if(s.need>P0.need)out.push(`Needs are ${peso(s.need-P0.need)} over plan. Check Food and Bills for anything you can trim.`);
  const top=Object.entries(s.cat).sort((a,b)=>b[1]-a[1])[0];
  if(top&&s.exp>0&&top[1]/s.exp>.4)out.push(`${top[0]} is ${Math.round(top[1]/s.exp*100)}% of your spending this month.`);
  if(P0.act.length){const o=orderDebts(P0.act).list[0];out.push(`Focus extra payments on ${o.name} (${peso(bal(o))} left) and pay only the minimum on the rest.`);
    if(s.pay<P0.minSum)out.push(`You've paid ${peso(s.pay)} of the ${peso(P0.minSum)} in monthly debt payments so far.`)}
  if(P0.tight)out.push('Debt payments are over 30% of your income. Try not to take new utang until one is cleared.');
  const fund=(s.need||P0.need)*3;out.push(`Emergency fund goal: about ${peso(fund)}, which is 3 months of needs.`);
  return out;
}

/* ---------- render ---------- */
function bar(label,val,max,cls,mark){
  const w=max>0?Math.min(100,val/max*100):0;const m=mark!=null&&max>0?Math.min(100,mark/max*100):null;
  return `<div class="bar"><span>${esc(label)}</span><div class="trk"><i class="${cls||''}" style="width:${w.toFixed(1)}%"></i>${m!=null?`<em style="left:${m.toFixed(1)}%"></em>`:''}</div><span class="num">${peso(val)}</span></div>`;
}
function renderHome(){
  const [y,mo]=month.split('-').map(Number);$('#mname').textContent=MONTHS[mo-1]+' '+y;
  const s=sums(month);$('#left').textContent=peso(s.left);
  $('#kpis').innerHTML=[['Income',s.inc],['Spent',s.exp],['Saved',s.sav],['Debt paid',s.pay]].map(k=>`<div><b>${peso(k[1])}</b><span>${k[0]}</span></div>`).join('');
  const Pl=plan();
  if(Pl.I>0){
    const rows=[['Needs',s.need,Pl.need],['Wants',s.want,Pl.want],['Savings',s.sav,Pl.save]];if(Pl.debt>0)rows.push(['Debts',s.pay,Pl.debt]);
    $('#planbars').innerHTML=rows.map(r=>bar(r[0],r[1],Math.max(r[1],r[2])*1.05||1,r[1]>r[2]&&r[0]!=='Savings'&&r[0]!=='Debts'?'r':'y',r[2])).join('')+`<p class="note">The red line is the plan for the month.</p>`;
  }else $('#planbars').innerHTML=`<div class="empty">Add your income or set it in Plan to see your budget split.</div>`;
  const cats=Object.entries(s.cat).sort((a,b)=>b[1]-a[1]);const mx=cats.length?cats[0][1]:0;
  $('#catbars').innerHTML=cats.length?cats.map(c=>bar(c[0],c[1],mx)).join(''):`<div class="empty">No spending yet this month.</div>`;
  const L=S.tx.filter(t=>ym(t.date)===month).sort((a,b)=>(b.date+(b.ts||'')).localeCompare(a.date+(a.ts||'')));
  const cls={income:'in',expense:'out',pay:'pay',save:'sav'},sg={income:'+',expense:'-',pay:'-',save:'-'};
  $('#sheet').innerHTML=L.length?L.map(t=>{
    const dn=t.kind==='pay'?(S.debts.find(d=>d.id===t.debtId)?.name||'Debt'):'';
    const cat=t.kind==='expense'||t.kind==='income'?t.category:KIND[t.kind];
    return `<tr class="row" data-tx="${esc(t.id)}" tabindex="0"><td>${esc(String(t.date).slice(5))}</td><td>${esc(t.note||dn||KIND[t.kind])}</td><td>${esc(cat)}</td><td class="num ${cls[t.kind]}">${sg[t.kind]}${peso(t.amount)}</td></tr>`}).join('')
    :`<tr><td colspan="4"><div class="empty">No entries yet. Try the Chat: "250 pagkaon".</div></td></tr>`;
}
function renderDebts(){
  const tot=S.debts.reduce((a,d)=>a+bal(d),0);$('#dtotal').textContent=peso(tot);
  $('#dlist').innerHTML=S.debts.length?[...S.debts].sort((a,b)=>bal(b)-bal(a)).map(d=>{
    const b=bal(d),p=+d.amount?Math.min(100,(1-b/(+d.amount))*100):0;
    const meta=[`Paid ${peso(paid(d))} of ${peso(d.amount)}`,+d.min?`${peso(d.min)} a month`:'',+d.rate?`${d.rate}% a month`:'',+d.due?`due every ${d.due}th`:''].filter(Boolean).join(' · ');
    return `<div class="debt"><div class="t"><b>${esc(d.name)}</b><span class="num">${b>0?peso(b)+' left':'Paid off!'}</span></div><div class="meta">${esc(meta)}</div><div class="trk"><i class="y" style="width:${p.toFixed(1)}%"></i></div><div class="btns" style="margin-top:10px">${b>0?`<button class="sm" data-pay="${esc(d.id)}">Pay</button>`:''}<button class="ghost sm" data-editdebt="${esc(d.id)}">Edit</button></div></div>`}).join('')
    :`<div class="empty">No debts listed. Add one below, or chat "nangutang ko 5000 kang Ana".</div>`;
}
function renderPlan(){
  const Pl=plan();const inp=$('#p-inc');if(document.activeElement!==inp)inp.value=S.settings.income||'';
  if(!(Pl.I>0))$('#plan').innerHTML=`<div class="empty" style="margin-top:12px">Put your expected monthly income above, or record your income this month.</div>`;
  else $('#plan').innerHTML=`<p class="note" style="margin:12px 0 8px">Based on ${peso(Pl.I)} a month${Pl.usedRecorded?' (recorded this month)':''}.${Pl.act.length?' Because you have debts, part of the usual savings goes to paying them down faster.':''}</p>
    <div class="planc"><div class="hi"><b>${peso(Pl.save)}</b><span>Savings · Ipon (set aside first)</span></div><div><b>${peso(Pl.debt)}</b><span>Debt payments${Pl.minSum?` (minimum ${peso(Pl.minSum)})`:''}</span></div><div><b>${peso(Pl.need)}</b><span>Needs: food, bills, rent, transport, family</span></div><div><b>${peso(Pl.want)}</b><span>Wants: shopping, fun</span></div></div>`;
  if(!Pl.act.length)$('#order').innerHTML=`<div class="empty">No open debts.</div>`;
  else{const O=orderDebts(Pl.act);const extra=Math.max(0,Pl.debt-Pl.minSum);
    $('#order').innerHTML=`<p class="note">${esc(O.how)}</p><ol class="order">${O.list.map((d,i)=>`<li><b>${esc(d.name)}</b>: ${peso(bal(d))} left${i===0&&extra>0?`. Pay the minimum on the rest and put the extra ${peso(extra)} here.`:+d.min?`. Pay ${peso(d.min)} a month.`:''}</li>`).join('')}</ol>`}
  $('#tips').innerHTML=tips().map(t=>`<li>${esc(t)}</li>`).join('');
  const lb=S.settings.lastBackup;$('#lastbk').textContent=lb?'Last backup: '+new Date(lb).toLocaleDateString('en-PH',{month:'short',day:'numeric',year:'numeric'}):'No backup yet.';
}
function fillAddSelects(){
  const sel=$('#a-cat');if(document.activeElement!==sel){const cur=sel.value;const list=akind==='income'?INC:CATS.map(c=>c[0]);sel.innerHTML=list.map(c=>`<option>${esc(c)}</option>`).join('');if(list.includes(cur))sel.value=cur}
  const ds=$('#a-debt');if(document.activeElement!==ds){const cur=ds.value;const L=S.debts.filter(d=>bal(d)>0||d.id===cur);ds.innerHTML=L.length?L.map(d=>`<option value="${esc(d.id)}">${esc(d.name)} (${peso(bal(d))} left)</option>`).join(''):'<option value="">Add a debt first</option>';if(cur&&L.some(d=>d.id===cur))ds.value=cur}
  $('#a-catl').hidden=akind==='pay'||akind==='save';$('#a-debtl').hidden=akind!=='pay';
  document.querySelectorAll('#kindseg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===akind));
}
function renderBanners(){
  const standalone=window.navigator.standalone||matchMedia('(display-mode: standalone)').matches;
  $('#install').hidden=standalone||!!S.settings.hideInstall||!/iphone|ipad|ipod/i.test(navigator.userAgent);
  const lb=S.settings.lastBackup,n=S.tx.length;
  const due=n>=10&&(!lb||Date.now()-lb>14*864e5);
  const b=$('#backupnag');b.hidden=!due;if(due)b.innerHTML=`It's been a while since your last backup. <button class="link" data-act="backup">Save backup now</button>`;
}
function render(){renderHome();renderDebts();renderPlan();fillAddSelects();renderBanners()}
function go(v){view=v;document.querySelectorAll('.view').forEach(s=>s.hidden=s.id!=='v-'+v);document.querySelectorAll('nav button').forEach(b=>b.dataset.go===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));window.scrollTo(0,v==='chat'?document.body.scrollHeight:0)}

/* ---------- add form ---------- */
function resetAdd(){editTx=null;$('#a-amt').value='';$('#a-note').value='';$('#a-date').value=today();$('#addtitle').textContent='Add entry';$('#a-cancel').hidden=true;$('#a-del').hidden=true;$('#a-del').textContent='Delete';fillAddSelects()}
function editEntry(id){
  const t=S.tx.find(x=>x.id===id);if(!t)return;editTx=t;akind=t.kind;fillAddSelects();
  $('#a-amt').value=t.amount;$('#a-note').value=t.note||'';$('#a-date').value=t.date;
  if(t.kind==='pay')$('#a-debt').value=t.debtId;else if(t.category)$('#a-cat').value=t.category;
  $('#addtitle').textContent='Edit entry';$('#a-cancel').hidden=false;$('#a-del').hidden=false;go('add');
}
$('#aform').addEventListener('submit',e=>{e.preventDefault();
  const amt=+$('#a-amt').value;if(!(amt>0))return toast('Put an amount first.');
  if(akind==='pay'&&!$('#a-debt').value)return toast('Add a debt first in the Utang tab.');
  const t={id:editTx?.id||uid(),ts:editTx?.ts||new Date().toISOString(),kind:akind,amount:Math.round(amt*100)/100,date:$('#a-date').value||today(),note:$('#a-note').value.trim().slice(0,120)};
  if(akind==='pay')t.debtId=$('#a-debt').value;else if(akind!=='save')t.category=$('#a-cat').value;
  put('tx',t);toast(editTx?'Updated':'Saved: '+KIND[akind]+' '+peso(amt));month=ym(t.date);resetAdd();render();go('home');
});

/* ---------- debt form ---------- */
function resetDebt(){editDebt=null;['#d-name','#d-amt','#d-min','#d-rate','#d-due'].forEach(s=>$(s).value='');$('#dftitle').textContent='Add a debt';$('#d-cancel').hidden=true;$('#d-del').hidden=true;$('#d-del').textContent='Delete'}
$('#dform').addEventListener('submit',e=>{e.preventDefault();
  const amt=+$('#d-amt').value;if(!(amt>0))return toast('Put the total owed.');
  const d={id:editDebt?.id||uid(),ts:editDebt?.ts||new Date().toISOString(),name:$('#d-name').value.trim().slice(0,60)||'Debt',amount:amt,min:+$('#d-min').value||0,rate:+$('#d-rate').value||0,due:+$('#d-due').value||0};
  put('debts',d);toast(editDebt?'Debt updated':'Debt saved');resetDebt();
});
$('#p-inc').addEventListener('change',e=>setSettings({income:+e.target.value||0}));

/* ---------- backup ---------- */
function download(name,text,type){
  const blob=new Blob([text],{type});
  const file=typeof File==='function'?new File([blob],name,{type}):null;
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})){navigator.share({files:[file],title:name}).catch(()=>{});return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);
}
function backup(){setSettings({lastBackup:Date.now()});download('kwarta-backup-'+today()+'.json',JSON.stringify({app:'kwarta',...S},null,1),'application/json');toast('Backup ready. Save it to Files or send it to yourself.')}
$('#restore').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
  f.text().then(t=>{const j=JSON.parse(t);if(!j||!Array.isArray(j.tx)||!Array.isArray(j.debts))throw 0;
    let n=0;for(const k of['tx','debts'])for(const x of j[k]){if(x&&x.id&&!S[k].some(y=>y.id===x.id)){S[k].push(x);n++}}
    S.settings={...(j.settings||{}),...S.settings};persist();render();toast(n?`Restored ${n} items.`:'Nothing new in that backup.')})
  .catch(()=>toast('That file is not a Kwarta backup.'))});
function csv(){const L=[...S.tx].sort((x,y)=>x.date.localeCompare(y.date));const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  download('kwarta-sheet-'+today()+'.csv',['Date,Type,Category,Note,Amount',...L.map(t=>[t.date,KIND[t.kind],t.category||(t.kind==='pay'?(S.debts.find(d=>d.id===t.debtId)?.name||''):''),t.note,t.amount].map(q).join(','))].join('\n'),'text/csv')}

/* ---------- chat ---------- */
let chat=[];try{chat=JSON.parse(localStorage.getItem('kwarta-chat')||'[]')}catch(e){}
const saveChat=()=>{try{localStorage.setItem('kwarta-chat',JSON.stringify(chat.slice(-40).map(m=>({...m,img:undefined}))))}catch(e){}};
const CHIPS=['250 pagkaon','grab 180 kagahapon','sweldo 25000','load 100, jollibee 320','nangutang ko 5000 kang Ana, 1000 matag bulan','ipon 2k','pila akong gasto sa pagkaon?'];
$('#chips').innerHTML=CHIPS.map(c=>`<button type="button" data-chip="${esc(c)}">${esc(c)}</button>`).join('');
const opt=(list,v)=>list.map(c=>{const[val,lab]=Array.isArray(c)?c:[c,c];return `<option value="${esc(val)}"${val===v?' selected':''}>${esc(lab)}</option>`}).join('');
function itemRow(m,i,it){
  let extra;
  if(it.kind==='expense')extra=`<select data-f="category" aria-label="Category">${opt(CATS.map(c=>c[0]),it.category)}</select>`;
  else if(it.kind==='income')extra=`<select data-f="category" aria-label="Category">${opt(INC,it.category)}</select>`;
  else if(it.kind==='pay')extra=S.debts.length?`<select data-f="debtId" aria-label="Which debt">${opt(S.debts.map(d=>[d.id,d.name]),it.debtId)}</select>`:`<span class="note">Add the debt in Utang first.</span>`;
  else if(it.kind==='newdebt')extra=`<input data-f="lender" aria-label="Lender" value="${esc(it.lender||'')}" placeholder="Lender">`;
  else extra=`<input data-f="note" aria-label="Note" value="${esc(it.note||'')}" placeholder="Note">`;
  const noteF=it.kind==='save'?'':`<input data-f="${it.kind==='newdebt'?'minPay':'note'}" aria-label="${it.kind==='newdebt'?'Monthly payment':'Note'}" ${it.kind==='newdebt'?`type="number" inputmode="decimal" value="${esc(it.minPay||'')}" placeholder="Monthly payment"`:`value="${esc(it.note||'')}" placeholder="Note"`}>`;
  return `<div class="pi" data-m="${m}" data-i="${i}"><div class="r"><select data-f="kind" aria-label="Type">${opt(Object.entries(KIND),it.kind)}</select><input data-f="amount" type="number" inputmode="decimal" step="0.01" aria-label="Amount" value="${esc(it.amount)}"></div><div class="r">${extra}${noteF||`<input data-f="date" type="date" aria-label="Date" value="${esc(it.date)}">`}</div>${noteF?`<input data-f="date" type="date" aria-label="Date" value="${esc(it.date)}">`:''}</div>`;
}
function readItems(i){const m=chat[i];document.querySelectorAll(`.pi[data-m="${i}"]`).forEach(el=>{const it=m.items[+el.dataset.i];el.querySelectorAll('[data-f]').forEach(f=>{const k=f.dataset.f;it[k]=k==='amount'||k==='minPay'?+f.value:f.value})})}
function renderChat(){
  const hello=`<div class="m bot">Hi Vien! Tell me what you spent, received or paid. Examples: "250 pagkaon", "grab 180", "sweldo 25000". Or tap the yellow camera for a receipt or a GCash screenshot. I'll show you what I got before saving.</div>`;
  $('#msgs').innerHTML=hello+chat.map((m,i)=>{
    if(m.who==='me')return `<div class="m me">${m.img?`<img src="${esc(m.img)}" alt="Your photo">`:''}${esc(m.text)}</div>`;
    let body=esc(m.text);
    if(m.progress!=null)body+=`<progress max="100" value="${m.progress}"></progress>`;
    if(m.items&&m.items.length){
      if(m.status==='saved')body+=`<div class="note" style="margin-top:6px">Saved ${m.items.length===1?'it':m.items.length+' entries'}.</div>`;
      else if(m.status==='skipped')body+=`<div class="note" style="margin-top:6px">Not saved.</div>`;
      else body+=`<div class="prop">${m.items.map((it,j)=>itemRow(i,j,it)).join('')}<div class="btns"><button class="sm" data-psave="${i}">Save</button><button class="ghost sm" data-pskip="${i}">Cancel</button></div></div>`;
    }
    return `<div class="m bot">${body}</div>`;
  }).join('');
  if(view==='chat')window.scrollTo(0,document.body.scrollHeight);
}
function saveProposal(i){
  const m=chat[i];if(!m||!m.items)return;readItems(i);
  let n=0,last=null;
  for(const it of m.items){
    if(!(+it.amount>0))continue;
    if(it.kind==='newdebt'){put('debts',{id:uid(),ts:new Date().toISOString(),name:String(it.lender||it.note||'Debt').slice(0,60),amount:+it.amount,min:+it.minPay||0,rate:0,due:0});n++;continue}
    if(it.kind==='pay'&&!it.debtId){toast('Add the debt in Utang first.');continue}
    const t={id:uid(),ts:new Date().toISOString(),kind:it.kind,amount:Math.round(+it.amount*100)/100,date:/^\d{4}-\d{2}-\d{2}$/.test(it.date)?it.date:today(),note:String(it.note||'').slice(0,120)};
    if(it.kind==='pay')t.debtId=it.debtId;else if(it.kind!=='save')t.category=it.category||(it.kind==='income'?'Others':'Others');
    put('tx',t);n++;last=t;
  }
  m.status='saved';saveChat();if(last)month=ym(last.date);render();renderChat();toast(n?`Saved ${n}. See Home.`:'Nothing to save.');
}
function answerQuestion(q){
  const s=sums(month);const [y,mo]=month.split('-').map(Number);const mn=MONTHS[mo-1];
  if(q.category)return `You've spent ${peso(s.cat[q.category]||0)} on ${q.category} in ${mn}.`;
  if(/utang|debt|loan/i.test(q.text))return `You have ${peso(S.debts.reduce((a,d)=>a+bal(d),0))} left in debts.`;
  if(/ipon|sav/i.test(q.text))return `You've saved ${peso(s.sav)} in ${mn}.`;
  if(/kita|income|sweldo/i.test(q.text))return `Your income in ${mn} is ${peso(s.inc)}.`;
  return `${mn} so far: income ${peso(s.inc)}, spent ${peso(s.exp)}, saved ${peso(s.sav)}, debts paid ${peso(s.pay)}. Left: ${peso(s.left)}.`;
}
function handleText(text){
  chat.push({who:'me',text});
  const r=P.parseText(text,S.debts,new Date());
  if(r.question)chat.push({who:'bot',text:answerQuestion({...r,text})});
  else if(!r.items.length)chat.push({who:'bot',text:'I didn\'t find an amount. Try something like "250 pagkaon" or "grab 180".'});
  else chat.push({who:'bot',text:r.items.length>1?`I got ${r.items.length} entries. Check them, then Save:`:'Here\'s what I got. Check it, then Save:',items:r.items});
  saveChat();renderChat();
}
$('#cform').addEventListener('submit',e=>{e.preventDefault();const t=$('#ctext').value.trim();if(!t)return;$('#ctext').value='';handleText(t)});

/* ---------- receipt OCR (on device) ---------- */
let worker=null,busy=false,curMsg=null;
async function getWorker(){
  if(worker)return worker;
  const base=new URL('vendor/',location.href).href;
  worker=await Tesseract.createWorker('eng',1,{workerPath:base+'worker.min.js',corePath:base+'core/',langPath:base+'lang/',workerBlobURL:false,
    logger:m=>{if(curMsg&&m&&typeof m.progress==='number'){const p=Math.round(m.progress*100);curMsg.progress=/recogniz/.test(m.status)?50+p/2:p/2;renderChatLite()}}});
  return worker;
}
let lite=0;function renderChatLite(){if(lite)return;lite=requestAnimationFrame(()=>{lite=0;renderChat()})}
function loadScript(src){return new Promise((res,rej)=>{if(window.Tesseract)return res();const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
function prep(file){return new Promise(res=>{const u=URL.createObjectURL(file);const im=new Image();im.onload=()=>{
  let w=im.naturalWidth,h=im.naturalHeight;const k=Math.min(2,Math.max(1000/Math.max(w,1),Math.min(1,2200/Math.max(w,h))));w=Math.round(w*k);h=Math.round(h*k);
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.filter='grayscale(1) contrast(1.3)';x.drawImage(im,0,0,w,h);URL.revokeObjectURL(u);res(c)};
  im.onerror=()=>{URL.revokeObjectURL(u);res(null)};im.src=u})}
$('#cam').addEventListener('change',async e=>{
  const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
  if(busy)return toast('Still reading the last photo.');
  busy=true;const hint=$('#ctext').value.trim();$('#ctext').value='';
  chat.push({who:'me',text:hint||'Photo',img:URL.createObjectURL(f)});
  curMsg={who:'bot',text:S.settings.ocrReady?'Reading it...':'Reading it... The first time takes a bit longer while the reader loads.',progress:0};chat.push(curMsg);renderChat();
  try{
    await loadScript('vendor/tesseract.min.js');
    const canvas=await prep(f);if(!canvas)throw new Error('image');
    const w=await getWorker();
    const {data}=await w.recognize(canvas);
    if(!S.settings.ocrReady)setSettings({ocrReady:true});
    const r=P.parseReceipt(data.text||'',S.debts,new Date());
    let items=[];
    if(hint){const t=P.parseText(hint,S.debts,new Date());if(t.items.length)items=t.items}
    if(r.item){if(items.length){const it=items[0];if(!(+it.amount>0))it.amount=r.item.amount;if(!it.note)it.note=r.item.note}else items=[r.item]}
    curMsg.progress=null;
    if(items.length){curMsg.text='Here\'s what I read. Check the amount, then Save:';curMsg.items=items}
    else{curMsg.text='I couldn\'t read an amount on that photo. Try a closer, straight, well-lit shot, or type it instead.';curMsg.items=[{kind:'expense',amount:'',date:today(),note:'',category:'Others'}]}
  }catch(err){curMsg.progress=null;curMsg.text='Couldn\'t read that photo. Check your connection the first time, or type the amount instead.'}
  busy=false;curMsg=null;saveChat();renderChat();
});

/* ---------- clicks ---------- */
document.addEventListener('change',e=>{const f=e.target.closest('.pi [data-f="kind"]');if(!f)return;const el=f.closest('.pi');const i=+el.dataset.m;readItems(i);const it=chat[i].items[+el.dataset.i];
  if(it.kind==='expense'&&!CATS.some(c=>c[0]===it.category))it.category='Others';if(it.kind==='income'&&!INC.includes(it.category))it.category='Others';if(it.kind==='pay'&&!it.debtId)it.debtId=S.debts[0]?.id||'';renderChat()});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-go],[data-act],[data-kind],[data-tx],[data-pay],[data-editdebt],[data-chip],[data-psave],[data-pskip]');if(!b)return;
  if(b.dataset.go)return go(b.dataset.go);
  if(b.dataset.kind){akind=b.dataset.kind;return fillAddSelects()}
  if(b.dataset.tx)return editEntry(b.dataset.tx);
  if(b.dataset.pay){resetAdd();akind='pay';fillAddSelects();$('#a-debt').value=b.dataset.pay;const d=S.debts.find(x=>x.id===b.dataset.pay);if(d&&+d.min)$('#a-amt').value=Math.min(+d.min,bal(d));return go('add')}
  if(b.dataset.editdebt){const d=S.debts.find(x=>x.id===b.dataset.editdebt);if(!d)return;editDebt=d;$('#d-name').value=d.name;$('#d-amt').value=d.amount;$('#d-min').value=d.min||'';$('#d-rate').value=d.rate||'';$('#d-due').value=d.due||'';$('#dftitle').textContent='Edit debt';$('#d-cancel').hidden=false;$('#d-del').hidden=false;$('#dform').scrollIntoView({block:'start'});return}
  if(b.dataset.chip){$('#ctext').value=b.dataset.chip;return $('#ctext').focus()}
  if(b.dataset.psave)return saveProposal(+b.dataset.psave);
  if(b.dataset.pskip){const m=chat[+b.dataset.pskip];if(m){m.status='skipped';saveChat();renderChat()}return}
  const a=b.dataset.act;
  if(a==='prev'||a==='next'){const [y,m]=month.split('-').map(Number);month=dstr(new Date(y,m-1+(a==='next'?1:-1),1)).slice(0,7);return render()}
  if(a==='a-cancel'){resetAdd();return go('home')}
  if(a==='a-del'){if(b.textContent!=='Sure? Tap again'){b.textContent='Sure? Tap again';return}remove('tx',editTx.id);toast('Deleted');resetAdd();return go('home')}
  if(a==='d-cancel')return resetDebt();
  if(a==='d-del'){if(b.textContent!=='Sure? Tap again'){b.textContent='Sure? Tap again';return}
    const id=editDebt.id;S.tx=S.tx.filter(t=>!(t.kind==='pay'&&t.debtId===id));remove('debts',id);toast('Debt deleted');return resetDebt()}
  if(a==='backup')return backup();
  if(a==='csv')return csv();
  if(a==='hide-install')return setSettings({hideInstall:true});
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.tx)editEntry(e.target.dataset.tx)});

/* ---------- start ---------- */
resetAdd();resetDebt();render();renderChat();go('chat');
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
