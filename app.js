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
const KIND={expense:'Expense',income:'Income',save:'Savings',pay:'Debt payment',newdebt:'New debt',recur:'Repeating'};
const EVERY={semi:'Twice a month (15th and end of month)',days15:'Every 15 days',month:'Every month',week:'Every week',year:'Every year'};
const PERMO={semi:2,days15:365/15/12,month:1,week:52/12,year:1/12};
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];

/* ---------- storage ---------- */
const LK='kwarta-v2';
let S={v:2,tx:[],debts:[],recur:[],settings:{}};
try{const j=JSON.parse(localStorage.getItem(LK)||'null');if(j)S={v:2,tx:j.tx||[],debts:j.debts||[],recur:j.recur||[],settings:j.settings||{}}}catch(e){}
function persist(){try{localStorage.setItem(LK,JSON.stringify(S))}catch(e){toast('Could not save. Phone storage may be full.')}}
let protectedStore=null;
async function askPersist(){try{if(!navigator.storage||!navigator.storage.persisted)return;protectedStore=await navigator.storage.persisted();if(!protectedStore&&navigator.storage.persist)protectedStore=await navigator.storage.persist();renderPlan()}catch(e){}}
askPersist();
function put(kind,obj){const a=S[kind],i=a.findIndex(x=>x.id===obj.id);if(i>=0)a[i]=obj;else a.push(obj);persist();render()}
function remove(kind,id){S[kind]=S[kind].filter(x=>x.id!==id);persist();render()}
function setSettings(o){S.settings={...S.settings,...o};persist();render()}

let view='chat',month=ym(today()),editTx=null,editDebt=null,editRec=null,akind='expense';
function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,2600)}

/* ---------- repeating entries (subscriptions, bills, sweldo) ---------- */
function addEvery(s,every,day){
  const [y,m,d]=s.split('-').map(Number);
  if(every==='week')return dstr(new Date(y,m-1,d+7));
  if(every==='days15')return dstr(new Date(y,m-1,d+15));
  if(every==='semi'){const last=new Date(y,m,0).getDate();if(d<15)return dstr(new Date(y,m-1,15));if(d<last)return dstr(new Date(y,m-1,last));return dstr(new Date(y,m,15))}
  if(every==='year'){const last=new Date(y+1,m,0).getDate();return dstr(new Date(y+1,m-1,Math.min(day||d,last)))}
  const last=new Date(y,m+1,0).getDate();return dstr(new Date(y,m,Math.min(day||d,last)));
}
function runRecurring(){
  const t=today();let n=0;
  for(const r of S.recur){
    if(r.paused||!/^\d{4}-\d{2}-\d{2}$/.test(r.next||''))continue;
    let guard=0;
    while(r.next<=t&&guard++<120){
      const id=r.id+'@'+r.next;
      if(!S.tx.some(x=>x.id===id)){const tx={id,ts:new Date().toISOString(),kind:r.rk==='income'?'income':'expense',amount:+r.amount||0,date:r.next,note:r.name,category:r.category||'Others',recurId:r.id};S.tx.push(tx);n++}
      r.next=addEvery(r.next,r.every,r.day);
    }
  }
  if(n)persist();
  return n;
}
const perMonth=r=>(+r.amount||0)*(PERMO[r.every]||1);
function recurTotals(){let out=0,inc=0,need=0,want=0;for(const r of S.recur){if(r.paused)continue;const v=perMonth(r);if(r.rk==='income')inc+=v;else{out+=v;if(catType(r.category)==='need')need+=v;else want+=v}}return{out,inc,need,want}}
function upcoming(days){const t=today(),end=dstr(new Date(Date.now()+days*864e5));return S.recur.filter(r=>!r.paused&&r.next>t&&r.next<=end).sort((a,b)=>a.next.localeCompare(b.next))}
const nice=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('en-PH',{month:'short',day:'numeric'})};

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
function incomeInfo(){
  const s=sums(month),RT=recurTotals();
  const I=+S.settings.income||RT.inc||s.inc;const src=+S.settings.income?'set':RT.inc?'recur':'recorded';
  const inc=S.recur.filter(r=>!r.paused&&r.rk==='income').sort((a,b)=>perMonth(b)-perMonth(a));
  const main=inc[0]||null;const every=main?main.every:'month';const ppm=PERMO[every]||1;
  return{I,src,RT,main,every,ppm};
}
function payDates(n){
  const {main,every}=incomeInfo();const out=[];
  let d=main&&main.next>today()?main.next:addEvery(today(),every,main?main.day:+today().slice(8,10));
  for(let i=0;i<n;i++){out.push(d);d=addEvery(d,every,main?main.day:+d.slice(8,10))}
  return out;
}
function histLiving(){ // average monthly spending that isn't a repeating bill, from the last 2 months that have data
  const [y,m]=ym(today()).split('-').map(Number);const tot=[];
  for(let k=1;k<=2;k++){const key=dstr(new Date(y,m-1-k,1)).slice(0,7);const L=S.tx.filter(t=>t.kind==='expense'&&!t.recurId&&ym(t.date)===key);if(L.length)tot.push(L.reduce((a,t)=>a+(+t.amount||0),0))}
  return tot.length?tot.reduce((a,b)=>a+b,0)/tot.length:null;
}
function debtOrder(act){
  const meth=S.settings.payMethod||'auto';
  if(meth==='avalanche')return{how:'Highest interest first. It saves you the most on interest.',list:[...act].sort((a,b)=>(+b.rate||0)-(+a.rate||0)||bal(a)-bal(b))};
  if(meth==='snowball')return{how:'Smallest balance first. You clear one quickly, then roll its payment into the next.',list:[...act].sort((a,b)=>bal(a)-bal(b))};
  return orderDebts(act);
}
function payday(){
  const II=incomeInfo();const {I,ppm,RT}=II;
  const act=S.debts.filter(d=>bal(d)>0);
  const inc=I/ppm, fixed=RT.out/ppm;
  const h=histLiving();
  const living=+S.settings.living>0?+S.settings.living:h!=null?h/ppm:I*.35/ppm;
  const livingSrc=+S.settings.living>0?'set':h!=null?'history':'default';
  const mins=act.map(d=>Math.min((+d.min||0)/ppm,bal(d)));const minSum=mins.reduce((a,b)=>a+b,0);
  const avail=inc-fixed-living;let save=0,pool=0,short=0;
  if(!act.length)save=Math.max(0,avail);
  else if(avail>=minSum+inc*.1){save=inc*.1;pool=avail-save}
  else if(avail>=minSum){pool=minSum;save=avail-minSum}
  else{pool=Math.max(0,avail);short=minSum-pool}
  const O=debtOrder(act);
  // this payday's split
  const pay=new Map();let left=pool;
  act.forEach((d,i)=>{const p=Math.min(mins[i],left);pay.set(d.id,p);left-=p});
  for(const d of O.list){if(left<=0)break;const room=bal(d)-pay.get(d.id);const p=Math.min(room,left);pay.set(d.id,pay.get(d.id)+p);left-=p}
  if(left>0){save+=left;pool-=left}
  // payoff simulation, paying the same total each payday
  const dates=payDates(600);const B=new Map(act.map(d=>[d.id,bal(d)]));const done=new Map();let k=0;
  if(pool>0)for(;k<600&&done.size<act.length;k++){
    for(const d of act)if(B.get(d.id)>0)B.set(d.id,B.get(d.id)*(1+(+d.rate||0)/100/ppm));
    let L=pool;
    act.forEach((d,i)=>{const b=B.get(d.id);if(b<=0)return;const p=Math.min(+d.min/ppm||0,b,L);B.set(d.id,b-p);L-=p});
    for(const d of O.list){const b=B.get(d.id);if(b<=0||L<=0)continue;const p=Math.min(b,L);B.set(d.id,b-p);L-=p}
    for(const d of act)if(!done.has(d.id)&&B.get(d.id)<=.005)done.set(d.id,{date:dates[k],n:k+1});
  }
  return{...II,act,inc,fixed,living,livingSrc,save,pool,short,minSum,pay,order:O,done,dates};
}
function plan(){
  const p=payday();const {I,ppm,RT,act}=p;
  const save=p.save*ppm,debt=p.pool*ppm,want=RT.want+p.living*ppm*.3;
  const need=Math.max(0,I-save-debt-want);
  return{I,need,want,save,debt,minSum:p.minSum*ppm,act,RT,src:p.src,tight:I>0&&p.minSum*ppm>I*.3,pd:p};
}
function orderDebts(act){
  if(act.length>1&&act.every(d=>+d.rate>0))return{how:'Highest interest first, since that debt costs you the most each month.',list:[...act].sort((a,b)=>(+b.rate)-(+a.rate))};
  return{how:'Smallest balance first. You clear one quickly, then move its monthly payment to the next.',list:[...act].sort((a,b)=>bal(a)-bal(b))};
}
function tips(){
  const P0=plan(),s=sums(month),out=[];
  if(!(P0.I>0))return['Add your income so the plan can work out your budget. Chat "sweldo 12500 kada kinsenas", or add it in the Bills tab as repeating income.'];
  if(s.sav<P0.save)out.push(`Set aside ${peso(P0.save-s.sav)} more for savings this month. Do it right after payday, before spending.`);
  else out.push(`Savings target reached (${peso(s.sav)}). Nice one!`);
  if(s.want>P0.want)out.push(`Wants spending is ${peso(s.want-P0.want)} over plan. Try to pause Shopping and Fun until next month.`);
  if(s.need>P0.need)out.push(`Needs are ${peso(s.need-P0.need)} over plan. Check Food and Bills for anything you can trim.`);
  const top=Object.entries(s.cat).sort((a,b)=>b[1]-a[1])[0];
  if(top&&s.exp>0&&top[1]/s.exp>.4)out.push(`${top[0]} is ${Math.round(top[1]/s.exp*100)}% of your spending this month.`);
  if(P0.act.length){const o=debtOrder(P0.act).list[0];out.push(`Focus extra payments on ${o.name} (${peso(bal(o))} left) and pay only the minimum on the rest.`);
    if(s.pay<P0.minSum)out.push(`You've paid ${peso(s.pay)} of the ${peso(P0.minSum)} in monthly debt payments so far.`)}
  if(P0.tight)out.push('Debt payments are over 30% of your income. Try not to take new utang until one is cleared.');
  if(P0.RT.out>0)out.push(`Your subscriptions and repeating bills come to ${peso(P0.RT.out)} a month, ${Math.round(P0.RT.out/P0.I*100)}% of your income.`);
  if(P0.RT.want>P0.I*.1)out.push(`Subscriptions you can live without cost ${peso(P0.RT.want)} a month. Check if you still use all of them, and pause the ones you don't.`);
  else if(P0.RT.want>0&&P0.RT.want>P0.want*.5)out.push(`Subscriptions take up over half of your Wants budget. Pause one or two if money is tight this month.`);
  const up=upcoming(7).filter(r=>r.rk!=='income');if(up.length)out.push(`Coming up this week: ${up.map(r=>`${r.name} ${peso(r.amount)} on ${nice(r.next)}`).join(', ')}. Keep that money aside.`);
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
  const up=upcoming(14);$('#soon').innerHTML=up.length?up.map(r=>`<div class="bar"><span>${esc(r.name)}</span><span class="note">${esc(nice(r.next))}</span><span class="num">${r.rk==='income'?'+':''}${peso(r.amount)}</span></div>`).join(''):`<div class="empty">Nothing due in the next 2 weeks. Add your sweldo and subscriptions in the Bills tab.</div>`;
  const cats=Object.entries(s.cat).sort((a,b)=>b[1]-a[1]);const mx=cats.length?cats[0][1]:0;
  $('#catbars').innerHTML=cats.length?cats.map(c=>bar(c[0],c[1],mx)).join(''):`<div class="empty">No spending yet this month.</div>`;
  const L=S.tx.filter(t=>ym(t.date)===month).sort((a,b)=>(b.date+(b.ts||'')).localeCompare(a.date+(a.ts||'')));
  const cls={income:'in',expense:'out',pay:'pay',save:'sav'},sg={income:'+',expense:'-',pay:'-',save:'-'};
  $('#sheet').innerHTML=L.length?L.map(t=>{
    const dn=t.kind==='pay'?(S.debts.find(d=>d.id===t.debtId)?.name||'Debt'):'';
    const cat=t.kind==='expense'||t.kind==='income'?t.category:KIND[t.kind];
    return `<tr class="row" data-tx="${esc(t.id)}" tabindex="0"><td>${esc(String(t.date).slice(5))}</td><td>${esc(t.note||dn||KIND[t.kind])}${t.recurId?' <span class="tag">repeats</span>':''}</td><td>${esc(cat)}</td><td class="num ${cls[t.kind]}">${sg[t.kind]}${peso(t.amount)}</td></tr>`}).join('')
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
function renderRecur(){
  const RT=recurTotals();
  $('#rtotal').textContent=peso(RT.out);
  $('#rlist').innerHTML=S.recur.length?[...S.recur].sort((a,b)=>(a.paused-b.paused)||String(a.next).localeCompare(String(b.next))).map(r=>{
    const meta=[(EVERY[r.every]||'Every month').replace(' (15th and end of month)',', 15th and end'),r.rk==='income'?'Income':(r.category||'Others'),r.paused?'Paused':'Next: '+nice(r.next)].join(' · ');
    return `<div class="debt${r.paused?' off':''}"><div class="t"><b>${esc(r.name)}</b><span class="num">${r.rk==='income'?'+':''}${peso(r.amount)}</span></div><div class="meta">${esc(meta)}</div><div class="btns" style="margin-top:10px"><button class="ghost sm" data-editrec="${esc(r.id)}">Edit</button><button class="ghost sm" data-pauserec="${esc(r.id)}">${r.paused?'Resume':'Pause'}</button></div></div>`}).join('')
    :`<div class="empty">Nothing yet. Add Netflix, Spotify, rent, Wi-Fi or your sweldo below, or chat "netflix 549 monthly".</div>`;
}
function fillRecCat(){const sel=$('#r-cat');const inc=$('#r-kind').value==='income';const cur=sel.value;const list=inc?INC:CATS.map(c=>c[0]);sel.innerHTML=list.map(c=>`<option>${esc(c)}</option>`).join('');sel.value=list.includes(cur)?cur:(inc?'Salary':'Subscriptions')}
function renderPlan(){
  const Pl=plan();const inp=$('#p-inc');if(document.activeElement!==inp)inp.value=S.settings.income||'';
  const lv=$('#p-living');if(document.activeElement!==lv)lv.value=S.settings.living||'';$('#p-method').value=S.settings.payMethod||'auto';
  if(!(Pl.I>0)){$('#plan').innerHTML=`<div class="empty" style="margin-top:12px">Add your sweldo in the Bills tab as repeating income (for example every kinsenas), or put your monthly income above.</div>`;$('#order').innerHTML='';}
  else{
    const p=Pl.pd;const per={semi:'payday (twice a month)',days15:'payday (every 15 days)',week:'payday (weekly)',month:'payday (monthly)',year:'payday'}[p.every]||'payday';
    const row=(l,v,cls,sub)=>`<tr><td>${l}${sub?`<div class="note">${sub}</div>`:''}</td><td class="num ${cls||''}">${v}</td></tr>`;
    const debtRows=p.act.map(d=>{const v=p.pay.get(d.id)||0;const m=Math.min((+d.min||0)/p.ppm,bal(d));return row('Utang: '+esc(d.name),'-'+peso(v),'pay',v>m+0.5?`${m?peso(m)+' minimum + ':''}${peso(v-m)} extra`:m?'minimum':'')}).join('');
    $('#plan').innerHTML=`<p class="note" style="margin:12px 0 8px">Every ${esc(per)}, based on ${peso(Pl.I)} a month${Pl.src==='recur'?' from your repeating sweldo':Pl.src==='recorded'?' recorded this month':''}.</p>
    <div class="scroll"><table class="pd"><tbody>
      ${row('Sweldo · Income','+'+peso(p.inc),'in')}
      ${p.fixed>0?row('Bills &amp; subscriptions','-'+peso(p.fixed),'out','From your Bills tab'):''}
      ${debtRows}
      ${row('Savings · Ipon','-'+peso(p.save),'sav',p.act.length?'10% first, the rest goes to utang':'Everything left after spending money')}
      ${row('Spending money','<b>'+peso(p.living)+'</b>','',p.livingSrc==='set'?'Food, transport, wants. You set this.':p.livingSrc==='history'?'Food, transport, wants. Based on your last months.':'Food, transport, wants. A starting guess, change it below.')}
    </tbody></table></div>
    ${p.short>0?`<p class="banner">You're short ${peso(p.short)} each payday for the minimum utang payments. Lower your spending money, pause a subscription, or ask the lender for a smaller monthly payment.</p>`:''}`;
    if(!p.act.length)$('#order').innerHTML=`<div class="empty">No open debts. Everything after spending money goes to savings.</div>`;
    else{
      const last=[...p.done.values()].sort((a,b)=>b.n-a.n)[0];
      $('#order').innerHTML=`<p class="note">${esc(p.order.how)} Extra goes to the top one until it's cleared.</p><ol class="order">${p.order.list.map(d=>{const x=p.done.get(d.id);return `<li><b>${esc(d.name)}</b>: ${peso(bal(d))} left. ${x?`Paid off by <b>${esc(nice(x.date))}${x.date.slice(0,4)!==today().slice(0,4)?' '+x.date.slice(0,4):''}</b> (${x.n} ${x.n===1?'payday':'paydays'}).`:'Not paid off at this rate. The payments only cover the interest, so pay more if you can.'}</li>`}).join('')}</ol>${last&&p.done.size===p.act.length?`<p class="note">All utang cleared by ${esc(nice(last.date))} ${last.date.slice(0,4)} if you follow this plan.</p>`:''}`;
    }
  }
  $('#tips').innerHTML=tips().map(t=>`<li>${esc(t)}</li>`).join('');
  const lb=S.settings.lastBackup;$('#lastbk').textContent=lb?'Last backup: '+new Date(lb).toLocaleDateString('en-PH',{month:'short',day:'numeric',year:'numeric'}):'No backup yet.';
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent),standalone=isStandalone();
  const lines=[`Saved on this phone: ${S.tx.length} entries, ${S.debts.length} debts, ${S.recur.length} repeating.`];
  if(protectedStore===true)lines.push('Protected storage is on, so the phone won\'t clear it to free up space.');
  else if(ios&&!standalone)lines.push('You\'re using Kwarta in Safari. Add it to your Home Screen and use it from there, because iPhone can clear website data that isn\'t used for a while.');
  else if(protectedStore===false)lines.push('The phone may clear this if storage runs very low, so keep a backup.');
  $('#storeinfo').textContent=lines.join(' ');
}
function fillAddSelects(){
  const sel=$('#a-cat');if(document.activeElement!==sel){const cur=sel.value;const list=akind==='income'?INC:CATS.map(c=>c[0]);sel.innerHTML=list.map(c=>`<option>${esc(c)}</option>`).join('');if(list.includes(cur))sel.value=cur}
  const ds=$('#a-debt');if(document.activeElement!==ds){const cur=ds.value;const L=S.debts.filter(d=>bal(d)>0||d.id===cur);ds.innerHTML=L.length?L.map(d=>`<option value="${esc(d.id)}">${esc(d.name)} (${peso(bal(d))} left)</option>`).join(''):'<option value="">Add a debt first</option>';if(cur&&L.some(d=>d.id===cur))ds.value=cur}
  $('#a-catl').hidden=akind==='pay'||akind==='save';$('#a-debtl').hidden=akind!=='pay';
  document.querySelectorAll('#kindseg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===akind));
}
function isStandalone(){return !!(window.navigator.standalone||matchMedia('(display-mode: standalone)').matches)}
function renderBanners(){
  const standalone=isStandalone();
  $('#install').hidden=standalone||!!S.settings.hideInstall||!/iphone|ipad|ipod/i.test(navigator.userAgent);
  const lb=S.settings.lastBackup,n=S.tx.length+S.debts.length+S.recur.length;
  const due=n>=5&&(!lb||Date.now()-lb>7*864e5)&&!(S.settings.snoozeBk>Date.now());
  const b=$('#backupnag');b.hidden=!due;if(due)b.innerHTML=`${lb?'It\'s been over a week since your last backup.':'You haven\'t saved a backup yet.'} Save one to iCloud Drive so your records are safe even if you lose this phone. <button class="link" data-act="backup">Save backup now</button> <button class="link" data-act="snooze-bk">Later</button>`;
}
function render(){renderHome();renderDebts();renderRecur();renderPlan();fillAddSelects();renderBanners();if(!aiBusy&&!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#ai')))renderAI()}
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
$('#p-living').addEventListener('change',e=>setSettings({living:+e.target.value||0}));
$('#p-method').addEventListener('change',e=>setSettings({payMethod:e.target.value}));

/* ---------- repeating form ---------- */
function resetRec(){editRec=null;$('#r-name').value='';$('#r-amt').value='';$('#r-every').value='month';$('#r-kind').value='expense';$('#r-next').value=today();fillRecCat();$('#rftitle').textContent='Add a subscription or repeating bill';$('#r-cancel').hidden=true;$('#r-del').hidden=true;$('#r-del').textContent='Delete'}
$('#r-kind').addEventListener('change',fillRecCat);
function saveRec(o){
  const day=+String(o.next).slice(8,10);
  const r={id:o.id||uid(),ts:o.ts||new Date().toISOString(),name:String(o.name||'Subscription').slice(0,60),amount:Math.round((+o.amount||0)*100)/100,rk:o.rk==='income'?'income':'expense',category:o.category||(o.rk==='income'?'Others':'Subscriptions'),every:EVERY[o.every]?o.every:'month',next:/^\d{4}-\d{2}-\d{2}$/.test(o.next)?o.next:today(),day,paused:!!o.paused};
  const i=S.recur.findIndex(x=>x.id===r.id);if(i>=0)S.recur[i]=r;else S.recur.push(r);
  const n=runRecurring();persist();render();return n;
}
$('#rform').addEventListener('submit',e=>{e.preventDefault();
  const amt=+$('#r-amt').value;if(!(amt>0))return toast('Put an amount first.');
  const n=saveRec({id:editRec?.id,ts:editRec?.ts,paused:editRec?.paused,name:$('#r-name').value.trim(),amount:amt,rk:$('#r-kind').value,category:$('#r-cat').value,every:$('#r-every').value,next:$('#r-next').value});
  toast((editRec?'Updated':'Saved')+(n?`. Logged ${n} due now.`:'. It logs itself on the due date.'));resetRec();
});

/* ---------- backup ---------- */
function download(name,text,type){
  const blob=new Blob([text],{type});
  const file=typeof File==='function'?new File([blob],name,{type}):null;
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})){navigator.share({files:[file],title:name}).catch(()=>{});return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);
}
function backup(){setSettings({lastBackup:Date.now()});download('kwarta-backup-'+today()+'.json',JSON.stringify({app:'kwarta',savedAt:new Date().toISOString(),...S},null,1),'application/json');toast('Backup ready. Pick Save to Files, then iCloud Drive.')}
$('#restore').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
  f.text().then(t=>{const j=JSON.parse(t);if(!j||!Array.isArray(j.tx)||!Array.isArray(j.debts))throw 0;
    j.recur=Array.isArray(j.recur)?j.recur:[];let n=0;for(const k of['tx','debts','recur'])for(const x of j[k]){if(x&&x.id&&!S[k].some(y=>y.id===x.id)){S[k].push(x);n++}}
    S.settings={...(j.settings||{}),...S.settings};runRecurring();persist();render();toast(n?`Restored ${n} items.`:'Nothing new in that backup.')})
  .catch(()=>toast('That file is not a Kwarta backup.'))});
function csv(){const L=[...S.tx].sort((x,y)=>x.date.localeCompare(y.date));const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  download('kwarta-sheet-'+today()+'.csv',['Date,Type,Category,Note,Amount',...L.map(t=>[t.date,KIND[t.kind],t.category||(t.kind==='pay'?(S.debts.find(d=>d.id===t.debtId)?.name||''):''),t.note,t.amount].map(q).join(','))].join('\n'),'text/csv')}

/* ---------- chat ---------- */
let chat=[];try{chat=JSON.parse(localStorage.getItem('kwarta-chat')||'[]')}catch(e){}
const saveChat=()=>{try{localStorage.setItem('kwarta-chat',JSON.stringify(chat.slice(-40).map(m=>({...m,img:undefined}))))}catch(e){}};
const CHIPS=['250 pagkaon','grab 180 kagahapon','sweldo 12500 kada kinsenas','netflix 549 monthly','load 100, jollibee 320','nangutang ko 5000 kang Ana, 1000 matag bulan','ipon 2k','pila akong gasto sa pagkaon?'];
$('#chips').innerHTML=CHIPS.map(c=>`<button type="button" data-chip="${esc(c)}">${esc(c)}</button>`).join('');
const opt=(list,v)=>list.map(c=>{const[val,lab]=Array.isArray(c)?c:[c,c];return `<option value="${esc(val)}"${val===v?' selected':''}>${esc(lab)}</option>`}).join('');
function itemRow(m,i,it){
  let extra;
  if(it.kind==='recur'){const inc=it.rk==='income';return `<div class="pi" data-m="${m}" data-i="${i}"><div class="r"><select data-f="kind" aria-label="Type">${opt(Object.entries(KIND),it.kind)}</select><input data-f="amount" type="number" inputmode="decimal" step="0.01" aria-label="Amount" value="${esc(it.amount)}"></div><div class="r"><input data-f="note" aria-label="Name" value="${esc(it.note||'')}" placeholder="Name, e.g. Netflix"><select data-f="every" aria-label="How often">${opt(Object.entries(EVERY),it.every||'month')}</select></div><div class="r"><select data-f="rk" aria-label="Money out or in">${opt([['expense','Money out'],['income','Money in']],it.rk||'expense')}</select><select data-f="category" aria-label="Category">${opt(inc?INC:CATS.map(c=>c[0]),it.category)}</select></div><label class="note">First due date<input data-f="date" type="date" aria-label="First due date" value="${esc(it.date)}"></label></div>`}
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
    if(it.kind==='recur'){saveRec({name:it.note||it.category,amount:+it.amount,rk:it.rk,category:it.category,every:it.every,next:it.date});n++;continue}
    if(it.kind==='newdebt'){put('debts',{id:uid(),ts:new Date().toISOString(),name:String(it.lender||it.note||'Debt').slice(0,60),amount:+it.amount,min:+it.minPay||0,rate:0,due:0});n++;continue}
    if(it.kind==='pay'&&!it.debtId){toast('Add the debt in Utang first.');continue}
    const t={id:uid(),ts:new Date().toISOString(),kind:it.kind,amount:Math.round(+it.amount*100)/100,date:/^\d{4}-\d{2}-\d{2}$/.test(it.date)?it.date:today(),note:String(it.note||'').slice(0,120)};
    if(it.kind==='pay')t.debtId=it.debtId;else if(it.kind!=='save')t.category=it.category||(it.kind==='income'?'Others':'Others');
    put('tx',t);n++;last=t;
  }
  m.status='saved';saveChat();if(last)month=ym(last.date);render();renderChat();toast(n?`Saved ${n}.${m.items.some(x=>x.kind==='recur')?' Repeating ones are in the Bills tab.':' See Home.'}`:'Nothing to save.');
}
function answerQuestion(q){
  const s=sums(month);const [y,mo]=month.split('-').map(Number);const mn=MONTHS[mo-1];
  if(q.category==='Subscriptions'||/subscri|repeat|balik|bayronon|bills/i.test(q.text)){const RT=recurTotals();const L=S.recur.filter(r=>!r.paused&&r.rk!=='income');return L.length?`Your subscriptions and repeating bills come to ${peso(RT.out)} a month: ${L.map(r=>r.name+' '+peso(r.amount)+(r.every==='year'?' a year':r.every==='week'?' a week':'')).join(', ')}.`:'No subscriptions saved yet. Try "netflix 549 monthly".'}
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

/* ---------- optional AI advice (your own OpenAI key, sent straight from this phone) ---------- */
const AIK='kwarta-ai-key';
const aiKey=()=>{try{return localStorage.getItem(AIK)||''}catch(e){return ''}};
let aiBusy=false,aiText='';
function renderAI(){
  const k=aiKey();
  if(!k){$('#ai').innerHTML=`<p class="note">Optional. If you have an OpenAI API key, paste it here and Kwarta can ask ChatGPT for advice on your budget. The key stays only on this phone. Each question uses a small amount of your OpenAI credit. Everything else in Kwarta works without it.</p>
    <div class="r2"><input id="ai-key" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="sk-..." aria-label="OpenAI API key"><button class="sm" data-act="ai-save">Save key</button></div>`;return}
  $('#ai').innerHTML=`<p class="note">Your key ends in ${esc(k.slice(-4))} and is saved only on this phone. Each question uses a small amount of your OpenAI credit. Kwarta sends your totals, debts and bills, not your sheet entries.</p>
    <label class="chk"><input type="checkbox" id="ai-names"${S.settings.aiNames?' checked':''}> Include names of debts and bills (e.g. Ana, Netflix)</label>
    <label class="f">Question (optional)<input id="ai-q" placeholder="e.g. How can I clear my utang faster?"></label>
    <div class="btns"><button data-act="ai-ask"${aiBusy?' disabled':''}>${aiBusy?'Asking...':'Ask AI'}</button><button class="ghost" data-act="ai-del">Remove key</button></div>
    <details class="note"><summary>Model</summary><input id="ai-model" value="${esc(S.settings.aiModel||'gpt-6-luna')}" aria-label="OpenAI model" autocapitalize="off" spellcheck="false"></details>
    <div id="ai-out" class="aiout"${aiText?'':' hidden'}>${esc(aiText).replace(/\n/g,'<br>')}</div>`;
}
function aiSummary(names){
  const p=payday(),s=sums(month);const nm=(x,i,pre)=>names?x.name:pre+' '+(i+1);
  return{
    currency:'PHP',country:'Philippines',month,
    income:{monthly:Math.round(p.I),payFrequency:p.every,perPayday:Math.round(p.inc)},
    repeatingBills:S.recur.filter(r=>!r.paused&&r.rk!=='income').map((r,i)=>({name:nm(r,i,'Bill'),category:r.category,amount:r.amount,every:r.every})),
    debts:p.act.map((d,i)=>({name:nm(d,i,'Debt'),balanceLeft:Math.round(bal(d)),monthlyMinimum:+d.min||0,interestPctPerMonth:+d.rate||0})),
    thisMonth:{income:Math.round(s.inc),spent:Math.round(s.exp),saved:Math.round(s.sav),debtPaid:Math.round(s.pay),spendingByCategory:s.cat},
    appPlanPerPayday:{bills:Math.round(p.fixed),debtPayments:Math.round(p.pool),savings:Math.round(p.save),spendingMoney:Math.round(p.living),payoff:p.order.list.map((d,i)=>({debt:names?d.name:'Debt '+(p.act.indexOf(d)+1),paidOffBy:p.done.get(d.id)?.date||'not at this rate'}))}
  };
}
async function askAI(){
  const k=aiKey();if(!k||aiBusy)return;
  const q=($('#ai-q')?.value||'').trim().slice(0,300);
  const model=($('#ai-model')?.value||'').trim()||'gpt-6-luna';
  setSettings({aiModel:model,aiNames:!!$('#ai-names')?.checked});
  aiBusy=true;aiText='';renderAI();
  const body={model,reasoning_effort:'low',max_completion_tokens:1200,messages:[
    {role:'system',content:'You help one person in the Philippines budget their money in pesos. Give practical, general budgeting advice only: how to split each payday between bills, debt payments, savings and spending, which debt to pay first, and where to cut back. Do not recommend investments, financial products, loans, apps or companies. Be kind and direct. Answer in plain English, with a little Bisaya if natural. Under 180 words. Use short lines, no markdown tables.'},
    {role:'user',content:(q?'My question: '+q+'\n\n':'Give me advice for my next payday.\n\n')+'My numbers (from my budget app):\n'+JSON.stringify(aiSummary(!!S.settings.aiNames))}]};
  const call=b=>fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+k},body:JSON.stringify(b)});
  try{
    let r=await call(body);
    if(r.status===400){const j=await r.clone().json().catch(()=>({}));if(/reasoning|max_completion/i.test(j?.error?.message||'')){delete body.reasoning_effort;body.max_tokens=body.max_completion_tokens;delete body.max_completion_tokens;r=await call(body)}}
    const j=await r.json().catch(()=>({}));
    if(!r.ok){const m=j?.error?.message||'';aiText=r.status===401?'OpenAI says the key is not valid. Remove it and paste it again.':r.status===429?'OpenAI says this key is out of credit or hit its limit. Check your OpenAI billing.':/model/i.test(m)?'OpenAI did not accept the model name. Open Model and try another one.':'OpenAI returned an error: '+m.slice(0,160)}
    else aiText=String(j?.choices?.[0]?.message?.content||'No answer came back. Try again.').replace(/\*\*/g,'').replace(/^#+\s*/gm,'');
  }catch(e){aiText='Could not reach OpenAI. Check your internet connection.'}
  aiBusy=false;renderAI();
}

/* ---------- clicks ---------- */
document.addEventListener('change',e=>{const f=e.target.closest('.pi [data-f="kind"]');if(!f)return;const el=f.closest('.pi');const i=+el.dataset.m;readItems(i);const it=chat[i].items[+el.dataset.i];
  if(it.kind==='expense'&&!CATS.some(c=>c[0]===it.category))it.category='Others';if(it.kind==='income'&&!INC.includes(it.category))it.category='Others';if(it.kind==='pay'&&!it.debtId)it.debtId=S.debts[0]?.id||'';if(it.kind==='recur'){if(!it.every)it.every='month';if(!it.rk)it.rk='expense'}renderChat()});
document.addEventListener('change',e=>{const f=e.target.closest('.pi [data-f="rk"]');if(!f)return;const el=f.closest('.pi');const i=+el.dataset.m;readItems(i);const it=chat[i].items[+el.dataset.i];
  if(it.rk==='income'&&!INC.includes(it.category))it.category='Salary';if(it.rk!=='income'&&!CATS.some(c=>c[0]===it.category))it.category='Subscriptions';renderChat()});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-go],[data-act],[data-kind],[data-tx],[data-pay],[data-editdebt],[data-editrec],[data-pauserec],[data-chip],[data-psave],[data-pskip]');if(!b)return;
  if(b.dataset.go)return go(b.dataset.go);
  if(b.dataset.kind){akind=b.dataset.kind;return fillAddSelects()}
  if(b.dataset.tx)return editEntry(b.dataset.tx);
  if(b.dataset.pay){resetAdd();akind='pay';fillAddSelects();$('#a-debt').value=b.dataset.pay;const d=S.debts.find(x=>x.id===b.dataset.pay);if(d&&+d.min)$('#a-amt').value=Math.min(+d.min,bal(d));return go('add')}
  if(b.dataset.editdebt){const d=S.debts.find(x=>x.id===b.dataset.editdebt);if(!d)return;editDebt=d;$('#d-name').value=d.name;$('#d-amt').value=d.amount;$('#d-min').value=d.min||'';$('#d-rate').value=d.rate||'';$('#d-due').value=d.due||'';$('#dftitle').textContent='Edit debt';$('#d-cancel').hidden=false;$('#d-del').hidden=false;$('#dform').scrollIntoView({block:'start'});return}
  if(b.dataset.editrec){const r=S.recur.find(x=>x.id===b.dataset.editrec);if(!r)return;editRec=r;$('#r-name').value=r.name;$('#r-amt').value=r.amount;$('#r-every').value=r.every;$('#r-kind').value=r.rk;fillRecCat();$('#r-cat').value=r.category;$('#r-next').value=r.next;$('#rftitle').textContent='Edit '+r.name;$('#r-cancel').hidden=false;$('#r-del').hidden=false;$('#rform').scrollIntoView({block:'start'});return}
  if(b.dataset.pauserec){const r=S.recur.find(x=>x.id===b.dataset.pauserec);if(!r)return;r.paused=!r.paused;if(!r.paused){const t=today();while(r.next<t)r.next=addEvery(r.next,r.every,r.day)}persist();render();return toast(r.paused?r.name+' paused. It won\'t log until you resume it.':r.name+' resumed.')}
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
  if(a==='r-cancel')return resetRec();
  if(a==='r-del'){if(b.textContent!=='Sure? Tap again'){b.textContent='Sure? Tap again';return}S.recur=S.recur.filter(x=>x.id!==editRec.id);persist();render();toast('Removed. Past entries stay in your sheet.');return resetRec()}
  if(a==='ai-save'){const v=($('#ai-key').value||'').trim();if(!/^sk-[\w-]{10,}$/.test(v))return toast('That doesn\'t look like an OpenAI key. It starts with sk-.');try{localStorage.setItem(AIK,v)}catch(e){}renderAI();return toast('Key saved on this phone only.')}
  if(a==='ai-del'){if(b.textContent!=='Sure? Tap again'){b.textContent='Sure? Tap again';return}try{localStorage.removeItem(AIK)}catch(e){}aiText='';renderAI();return toast('Key removed from this phone.')}
  if(a==='ai-ask')return askAI();
  if(a==='snooze-bk')return setSettings({snoozeBk:Date.now()+3*864e5});
  if(a==='backup')return backup();
  if(a==='csv')return csv();
  if(a==='hide-install')return setSettings({hideInstall:true});
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.tx)editEntry(e.target.dataset.tx)});

/* ---------- start ---------- */
resetAdd();resetDebt();resetRec();{const n=runRecurring();render();renderChat();go('chat');if(n)toast(`Logged ${n} repeating ${n===1?'entry':'entries'} that came due.`)}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){const n=runRecurring();if(n){render();toast(`Logged ${n} repeating ${n===1?'entry':'entries'} that came due.`)}}});
if('serviceWorker' in navigator){const had=!!navigator.serviceWorker.controller;let rl=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!rl&&!$('#ctext').value&&!$('#a-amt').value){rl=true;location.reload()}});
  window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))}
}
