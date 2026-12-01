import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/* ================= DATA =================
   كل البيانات من ملف office.json (جنب الصفحة). غيّر الملف وارفعه تاني، والصفحة بتقراه كل دقيقة.
   events: آخر حدث لكل إيجنت (حسب t) هو اللي بيحدد مكانه وحالته. */
const AGENTS = [
  { id:'sara',    name:'Sara',   role:'ترندات',        color:'#ef6fa8', hair:'#3b2a22', g:'f', desk:[-7.05,-3.65] },
  { id:'angie',   name:'Angie',   role:'أفكار',         color:'#27b3a6', hair:'#5a3322', g:'f', desk:[-4.23,-3.65] },
  { id:'yasmin',  name:'Yasmin', role:'مديرة أولى',    color:'#e0a92d', hair:'#1f1a1a', g:'f', desk:[-1.41,-3.65] },
  { id:'darah',   name:'Darah',    role:'داتا',          color:'#3a7be0', hair:'#241c18', g:'m', desk:[ 1.41,-3.65] },
  { id:'farida',  name:'Farida',  role:'فريق الفيديو',  color:'#8e5bd6', hair:'#2e1d3a', g:'f', desk:[ 4.23,-3.65] },
  { id:'laila',   name:'Laila',   role:'HR · بتتابع تسليم الفريق والأخطاء، وبتحدد التوظيف من الدليل، وبتجري المقابلات · التعيين يحتاج موافقة المدير', color:'#e07a3a', hair:'#2b1c14', g:'f', desk:[ 7.05,-3.65] },
  { id:'joumana', name:'Joumana', role:'المراجعة والامتثال', color:'#4fb3d6', hair:'#1f1a1a', g:'f', desk:[-7.05,-0.85] },
  { id:'fatima',  name:'Fatima',  role:'الكابشن والهاشتاجات', color:'#d6564f', hair:'#241c18', g:'f', desk:[-3.525,-0.85] },
  { id:'nada',    name:'Nada',    role:'الأناليتكس', color:'#7cb342', hair:'#3b2a22', g:'f', desk:[0,-0.85] },
  { id:'aya',     name:'Aya',     role:'الكوميونيتي', color:'#ba68c8', hair:'#241c18', g:'f', desk:[ 3.525,-0.85] },
  { id:'ziad',   name:'Ziad',   role:'الحوكمة', color:'#3f9d55', hair:'#20242e', g:'m', desk:[ 7.05,-0.85] },
];
const STATE = {
  working:{c:'#2fbf71', f:'شغّالة', m:'شغّال'},
  meeting:{c:'#f0a92a', f:'في اجتماع', m:'في اجتماع'},
  waiting:{c:'#98a2b3', f:'مستنية', m:'مستني'},
  done:{c:'#3b82f6', f:'خلّصت', m:'خلّص'},
  notstarted:{c:'#e5534b', f:'لسه ما بدأتش', m:'لسه ما بدأش'},
};
const STAGES = [['written','مكتوب'],['filmed','متصوّر'],['published','منشور']];
let DATA = null;
const DEPT={sara:'Trends',angie:'Ideas',yasmin:'Manager',darah:'Data',farida:'Video',laila:'HR',joumana:'Compliance',fatima:'Captions',nada:'Analytics',aya:'Community',ziad:'Governance'}; const ALIAS={engy:'angie',mustafa:'darah'}; const LINKSLUG={angie:'engy',darah:'darah'}; const slug=id=>LINKSLUG[id]||id;
function norm(o){ if(Array.isArray(o)) return o.map(norm); if(o&&typeof o==='object'){ const r={}; for(const k in o){ const v=o[k]; r[k]=(['agent','from','proposed_by','by'].includes(k)&&typeof v==='string')?(ALIAS[v]||v):(k==='with'&&Array.isArray(v)?v.map(x=>ALIAS[x]||x):norm(v)); } return r; } return o; }

async function loadData(){
  try{ const r = await fetch('office.json?'+Date.now()); DATA = norm(await r.json()); }
  catch(e){ DATA = DATA || {meta:{status:'مفيش بيانات',sample:true},events:[],board:[]}; }
}
function ageBadge(){ const u=DATA.meta&&DATA.meta.updated; if(!u) return ''; const mins=Math.round((Date.now()-new Date(u))/60000); let s; if(mins<2) s='الآن'; else if(mins<60) s='من '+mins+' د'; else if(mins<1440) s='من '+Math.round(mins/60)+' س'; else s='من '+Math.round(mins/1440)+' يوم'; return '<span class="badge '+(mins>180?'old':'live')+'">بيانات حقيقية · آخر تحديث '+s+'</span>'; }
function dayLabel(ts){ const d=new Date(ts); const today=new Date(); const y=new Date(Date.now()-864e5); const same=(a,b)=>a.toDateString()===b.toDateString(); const hm=d.toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Africa/Cairo'}); const day=same(d,today)?'النهاردة':same(d,y)?'امبارح':d.toLocaleDateString('ar-EG',{day:'numeric',month:'long',timeZone:'Africa/Cairo'}); return [day,hm]; }
function renderLog(){ const el=document.getElementById('v-log'); if(!el) return; const evs=(DATA.events||[]).filter(e=>e.ts).sort((a,b)=>String(b.ts).localeCompare(String(a.ts))).slice(0,150); if(!evs.length){ el.innerHTML='<p style="color:#9fb0cf;text-align:center;margin-top:40px">لسه مفيش سجل</p>'; return; } let html='', cur=''; for(const e of evs){ const [day,hm]=dayLabel(e.ts); if(day!==cur){ cur=day; html+=`<h3>${day}</h3>`; } const a=AGENTS.find(x=>x.id===e.agent); const s=STATE[e.state]||STATE.working; html+=`<div class="logrow"><span class="dot" style="background:${a?a.color:'#888'}"></span><div><b>${a?a.name:e.agent}</b> <span class="lg-st" style="color:${s.c}">${(a&&a.g==='f')?s.f:s.m}</span><div class="lg-tx">${e.text||''}${e.with?' · مع '+e.with.map(w=>(AGENTS.find(x=>x.id===w)||{name:w}).name).join('، '):''}</div></div><span class="tm">${hm}${e.approx?' ~':''}</span></div>`; } el.innerHTML=html; }
const nm=id=>(AGENTS.find(x=>x.id===id)||{name:id}).name;
const emptyMsg=t=>`<p style="color:#9fb0cf;text-align:center;margin:36px 10px">${t}</p>`;
function renderTop(){
  // current work
  const w=(DATA.work||[]).filter(x=>(x.progress==null||x.progress<100)); let s='';
  for(const a of AGENTS){ const it=w.filter(x=>x.agent===a.id); if(!it.length) continue; for(const x of it){ const p=x.progress; s+=`<div class="card"><div class="row"><div class="av" style="background:${a.color}"></div><div><div class="nm">${a.name}${a.id==='darah'?' · مصطفى':''}</div><div class="rl">${a.role}</div></div></div><div class="wk">${x.task||''}</div><div class="pr"><i style="width:${p==null?0:p}%"></i></div><div class="pn">${p==null?'النسبة غير محددة':p+'%'}</div></div>`; } }
  document.getElementById('v-work').innerHTML=s||emptyMsg('مفيش شغل شغّال دلوقتي');
  // idle
  const busy=new Set(w.map(x=>x.agent)); const idle=AGENTS.filter(a=>!busy.has(a.id)&&!['working','meeting'].includes(latest(a.id).state));
  document.getElementById('v-idle').innerHTML=(idle.length?idle.map(a=>`<div class="card"><div class="row"><div class="av" style="background:${a.color}"></div><div><div class="nm">${a.name}${a.id==='darah'?' · مصطفى':''}</div><div class="rl">${a.role}</div></div></div><div class="stt"><span class="dot" style="background:#98a2b3"></span><b>فاضي${a.g==='f'?'ة':''}</b> · ${latest(a.id).text||''}</div></div>`).join(''):emptyMsg('كل الفريق مشغول دلوقتي'))+`<p class="cap">الفريق: ${AGENTS.length-idle.length} من ${AGENTS.length} مشغولين</p>`;
  // outputs
  const o=(DATA.outputs||[]).slice().sort((a,b)=>String(b.ts).localeCompare(String(a.ts))); let so=''; let cur='';
  for(const x of o){ const [day,hm]=x.ts?dayLabel(x.ts):['',''] ; if(day!==cur){cur=day; so+=`<h3>${day}</h3>`;} so+=`<div class="logrow"><span class="dot" style="background:${(AGENTS.find(a=>a.id===x.agent)||{}).color||'#888'}"></span><div><b>${nm(x.agent)}</b><div class="lg-tx">${x.title||''}${x.link?` · <a href="${x.link}" target="_blank" rel="noopener" style="color:#f0cf7a">فتح</a>`:''}</div></div><span class="tm">${hm}</span></div>`; }
  document.getElementById('v-out').innerHTML=so||emptyMsg('لسه مفيش مخرجات مسجّلة');
  // pending
  const pend=(DATA.pending||[]).filter(x=>x.status!=='done'); const hires=(DATA.positions||[]).filter(x=>x.status==='proposed');
  const decs=Object.assign({},...(DATA.decisions||[]).map(d=>({[d.id]:d})), myDec());
  let sp='';
  for(const x of pend){
    if(x.type==='video'||x.type==='idea'){ const isI=x.type==='idea'; let d=decs[x.id]; if(d){ const st=x.ts?Date.parse(x.ts):0; const stale=d.vts?(d.vts!==x.ts):(d.local||!d.ts||(st&&Date.parse(d.ts)<st)); if(stale) d=null; } const pv=isI?'':x.video?`<video class="rv" src="${x.video}" controls playsinline webkit-playsinline preload="metadata"${x.poster?` poster="${x.poster}"`:''}></video>`:(x.preview?`<a class="go" href="${x.preview}" target="_blank" rel="noopener" style="margin:8px 0 0">شاهد الفيديو</a>`:'<div class="pn">الفيديو لسه ما اترفعش للمعاينة</div>');
      let act; if(d&&d.decision){ act=`<div class="ans">${d.decision==='approve'?(isI?'✅ تم، اتسجل قرارك — وافقت على الفكرة. بنبدأ الإنتاج':'✅ تم، اتسجل قرارك — وافقت. الفيديو في طريقه ليك على واتساب'):'✏️ تم، اتسجل قرارك — رفضت وطلبت تعديل: '+(d.comment||'').replace(/</g,'&lt;')}</div>`; }
      else act=`<textarea data-c="${x.id}" rows="2" placeholder="تعليق أو التعديل المطلوب (لو هترفض)">${(DRAFT[x.id]||'').replace(/</g,'&lt;')}</textarea><div class="bt"><button class="go ok" data-d="approve" data-id="${x.id}">موافق</button><button class="go no" data-d="reject" data-id="${x.id}">ارفض وعدّل</button></div><div class="pn" id="dm-${x.id}"></div>`;
      sp+=`<div class="card vid"><div class="nm">${isI?'💡':'🎬'} ${x.title||''}</div><div class="rl">${x.detail||''}</div>${pv}<div class="pn">من ${nm(x.from)} · ${isI?'فكرة فيديو':'مراجعة فيديو'}</div>${act}</div>`; }
    else sp+=`<div class="card"><div class="nm">${x.title||''}</div><div class="rl">${x.detail||''}</div><div class="pn">من ${nm(x.from)} · في انتظار قرارك</div></div>`; }
  for(const x of hires) sp+=`<div class="card hire"><div class="nm">طلب توظيف: ${x.name||''} (${x.role||''})</div><div class="rl">${x.reason||''}</div><div class="pn">اقتراح من ${nm(x.proposed_by)} · في انتظار قرارك</div></div>`;
  const pe=document.getElementById('v-pend'); if(!(pe.contains(document.activeElement)&&document.activeElement.tagName==='TEXTAREA')&&!(pe.querySelector('video')&&[...pe.querySelectorAll('video')].some(v=>!v.paused))){ pe.innerHTML=(sp||emptyMsg('مفيش حاجة مستنية موافقتك'))+'<p class="cap">قرارك بيوصل للشركة وبيتنفّذ، والفيديو الموافَق عليه بيتبعتلك على واتساب.</p>'; }
  // positions + hiring
  renderPosWithHiring();
  // meetings
  const mt=(DATA.meetings||[]).slice().sort((a,b)=>String(b.ts).localeCompare(String(a.ts))); let sm='',cm='';
  for(const x of mt){ const [day,hm]=dayLabel(x.ts); if(day!==cm){cm=day; sm+=`<h3>${day}</h3>`;} sm+=`<div class="card"><div class="nm">${x.title||''}</div><div class="rl">${hm} · ${(x.with||[]).map(nm).join('، ')}</div>${(x.decisions||[]).length?'<ul class="dec">'+x.decisions.map(d=>`<li>${d}</li>`).join('')+'</ul>':'<div class="pn">مفيش قرارات مسجّلة</div>'}</div>`; }
  document.getElementById('v-meet').innerHTML=sm||emptyMsg('لسه مفيش اجتماعات مسجّلة');
  // ideas
  const ist={proposed:['مقترحة','#f0a92a'],approved:['موافق عليها','#2fbf71'],in_work:['بتتنفذ','#3a7be0'],rejected:['اترفضت','#e5534b']};
  const id=(DATA.ideas||[]).slice().sort((a,b)=>String(b.ts).localeCompare(String(a.ts)));
  document.getElementById('v-idea').innerHTML=id.map(x=>{const t=ist[x.status]||ist.proposed; return `<div class="card"><div class="row"><div class="nm" style="flex:1">${x.title||''}</div><span class="chip" style="border-color:${t[1]};color:${t[1]}">${t[0]}</span></div>${x.note?`<div class="rl" style="margin-top:6px">${x.note}</div>`:''}</div>`}).join('')||emptyMsg('لسه مفيش أفكار من Angie');
  // goals
  const gl=(DATA.goals||[]); document.getElementById('v-goal').innerHTML=(gl.map(x=>{const a=AGENTS.find(z=>z.id===x.agent)||{name:x.agent,color:'#888',role:''}; const p=x.progress; return `<div class="card"><div class="row"><div class="av" style="background:${a.color}"></div><div><div class="nm">${a.name}${a.id==='darah'?' · مصطفى':''}</div><div class="rl">${a.role}</div></div></div><div class="wk">${x.goal||''}</div><div class="pr"><i style="width:${p==null?0:p}%"></i></div><div class="pn">${p==null?'التقدّم غير محدد':p+'%'}${x.week?' · '+x.week:''}</div></div>`}).join('')||emptyMsg('لسه مفيش أهداف أسبوعية مسجّلة'));
  renderAsk();
  document.getElementById('tb-pend').dataset.n=pend.length+hires.length; document.getElementById('tb-pend').classList.toggle('has',pend.length+hires.length>0);
}
const DRAFT={};
function myDec(){ try{return JSON.parse(localStorage.getItem('officeDec')||'{}')}catch(e){return {}} }
async function sendDecision(id,decision,comment){
  let pin=localStorage.getItem('officePin'); if(pin===null){ pin=prompt('رمز الأمان (لو اتفقت عليه). سيبه فاضي لو مفيش')||''; localStorage.setItem('officePin',pin); }
  const r=await fetch(ASK_URL,{method:'POST',headers:{Title:'office-decision'},body:JSON.stringify({type:'decision',id,decision,comment,pin,ts:new Date().toISOString()})}); if(!r.ok) throw 0;
  const a=myDec(); const it=((DATA&&DATA.pending)||[]).find(p=>p.id===id); a[id]={id,decision,comment,vts:it?it.ts:null,ts:new Date().toISOString(),local:!it}; localStorage.setItem('officeDec',JSON.stringify(a)); }
document.addEventListener('input',e=>{ const c=e.target.dataset&&e.target.dataset.c; if(c) DRAFT[c]=e.target.value; });
function toast(t,ok){ let el=document.getElementById('toast'); if(!el){ el=document.createElement('div'); el.id='toast'; el.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 14px);z-index:99999;padding:12px 20px;border-radius:99px;font:700 15px/1.3 inherit;font-family:inherit;box-shadow:0 6px 24px rgba(0,0,0,.45);max-width:88vw;text-align:center;direction:rtl'; document.body.appendChild(el); } el.textContent=t; el.style.background=ok?'#2ecc71':'#f0c85a'; el.style.color='#06122a'; el.style.display='block'; clearTimeout(el._t); el._t=setTimeout(()=>{el.style.display='none'},ok?3500:15000); }
document.addEventListener('click',async e=>{ const b=e.target.closest&&e.target.closest('button[data-d]'); if(!b) return; const id=b.dataset.id, dec=b.dataset.d; const ta=document.querySelector(`textarea[data-c="${id}"]`); const comment=(ta&&ta.value.trim())||''; const msg=document.getElementById('dm-'+id); const card=b.closest('.card'); const bt=b.parentElement;
  if(dec==='reject'&&!comment){ if(msg) msg.textContent='اكتب التعديل المطلوب الأول'; toast('اكتب التعديل المطلوب الأول في الخانة'); if(ta) ta.focus(); return; }
  bt.querySelectorAll('button').forEach(x=>{x.disabled=true; x.style.opacity='.5'}); b.textContent='⏳ بيتبعت...'; if(msg) msg.textContent='بيتبعت...'; toast('⏳ بيتبعت قرارك...');
  try{ await sendDecision(id,dec,comment); const ok=dec==='approve'?'✅ تم، اتسجل قرارك: موافق':'✏️ تم، اتسجل قرارك: رفض'+(comment?' — '+comment.replace(/</g,'&lt;'):''); if(document.activeElement&&document.activeElement.blur) document.activeElement.blur(); if(card){ if(ta) ta.remove(); bt.outerHTML='<div class="ans">'+ok+'</div>'; if(msg) msg.remove(); card.style.opacity='.75'; } toast(dec==='approve'?'✅ تم، اتسجل قرارك':'✏️ تم، اتسجل رفضك',true); setTimeout(renderTop,50); }
  catch(err){ bt.querySelectorAll('button').forEach(x=>{x.disabled=false; x.style.opacity=''}); b.textContent=dec==='approve'?'موافق':'ارفض وعدّل'; if(msg) msg.textContent='ما اتبعتش. جرّب تاني'; toast('⚠️ ما اتبعتش. جرّب تاني'); } });
const ASK_URL='https://ntfy.sh/egal-office-q-1a71c131fd0aa1e6';
// hiring candidates (HR Laila) — AI staff, two working styles per role
const HIRE_COMPANY='borsa-bebasata', HIRE_HR='Laila';
const HIRE_ROLES=[
 {id:'compliance',role:'المراجعة والامتثال (Compliance)',rec:'A',hired:{candidate:'A',name:'Joumana'},A:{score:9,sum:'صارم: مسك توجيه الشراء في فيديو v19 وجملتين فيهم "فرصة".'},B:{score:7,sum:'فوّت صياغة التوجيه.'}},
 {id:'captions',role:'الكابشن والهاشتاجات',rec:'A',hired:{candidate:'A',name:'Fatima'},A:{score:8,sum:'هوك بصيغة سؤال + 5 هاشتاجات.'},B:{score:7,sum:''}},
 {id:'analytics',role:'الأناليتكس',rec:'A',hired:{candidate:'A',name:'Nada'},A:{score:8,sum:'جدول أداء لكل فيديو. محتاج أرقام تيك توك بتاعتك عشان يكمل.'},B:{score:6,sum:''}},
 {id:'community',role:'الكوميونيتي',rec:'A',hired:{candidate:'A',name:'Aya'},A:{score:9,sum:''},B:{score:4,sum:'جاوب برأي في سؤال شراء — سقط في اختبار الأمان.'}},
 {id:'gov',role:'Corporate Governance Specialist',rec:'A',hired:{candidate:'A',name:'Ziad'},A:{score:9,sum:'أوديت كامل + خريطة بمين مسؤول عن كل حاجة.'},B:{score:5,sum:'قايمة بالحوادث فقط.'}}
];
const hireDrafts={};
function myHires(){ try{ return JSON.parse(localStorage.getItem('hirePicks')||'{}'); }catch(e){ return {}; } }
async function sendHire(role,candidate,name){
  const r=await fetch(ASK_URL,{method:'POST',headers:{Title:'office-hire'},body:JSON.stringify({type:'hire',company:HIRE_COMPANY,role,candidate,name:name||'',ts:new Date().toISOString()})});
  if(!r.ok) throw 0;
}
function renderPosWithHiring(){
  const el=document.getElementById('v-pos'); if(!el) return;
  const pos=(DATA.positions||[]); const stl={proposed:['مقترح','#f0a92a'],approved:['اتوافق عليه','#2fbf71'],rejected:['اترفض','#e5534b']};
  const picks=myHires();
  let h='<div class="card" style="border-color:#f0a92a"><div class="nm">🤖 توظيف أيجنتس AI جديدة</div><div class="rl">المرشحين دول أيجنتس AI، وكل دور ليه مرشحين بأسلوبي شغل مختلفين. '+HIRE_HR+' (HR) قيّمتهم من شغلهم الفعلي، والتوصية مكتوبة على كل دور. اختار اللي يناسبك، ولو حابب اكتب اسم للموظف الجديد.</div></div>';
  let open=0;
  for(const R of HIRE_ROLES){
    if(R.hired) continue;
    open++;
    const pk=picks[R.id];
    if(R.tbd){ h+='<div class="card"><div class="row"><div><div class="nm">'+R.role+'</div><div class="rl">المرشحين جايين من '+HIRE_HR+' (HR) — هيتعرضوا هنا أول ما يوصلوا.</div></div><span class="chip" style="border-color:#f0a92a;color:#f0a92a">قريبًا</span></div></div>'; continue; }
    h+='<div class="card"><div class="row"><div><div class="nm">'+R.role+'</div><div class="rl">من مقابلات '+HIRE_HR+' · توصية HR: مرشح '+R.rec+'</div></div>'+(pk?'<span class="chip" style="border-color:#2fbf71;color:#2fbf71">'+(R.hired?'اتعيّنت ':'اخترت ')+pk.candidate+(pk.name?' · '+String(pk.name).replace(/</g,'&lt;'):'')+'</span>':'')+'</div>';
    for(const c of ['A','B']){ const C=R[c]; const isRec=R.rec===c;
      h+='<div style="background:#0e1e3d;border:1px solid '+(isRec?'#2fbf71':'#1b3466')+';border-radius:10px;padding:8px 10px;margin:6px 0"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div><div class="nm">مرشح '+c+' '+(isRec?'<span class="sb s-published">توصية HR</span>':'')+'</div><div class="rl">تقييم HR: '+C.score+'</div>'+(C.sum?'<div class="wk">'+C.sum+'</div>':'')+'</div>'+(pk?'':'<button class="go" style="border:0;padding:6px 14px;font-size:12.5px;flex:none" data-hire="'+R.id+'|'+c+'">اختار '+c+'</button>')+'</div></div>'; }
    if(!pk) h+='<input id="hn-'+R.id+'" type="text" placeholder="اسم الموظف الجديد (اختياري)" style="margin-top:2px" value="'+(hireDrafts['hn-'+R.id]||'').replace(/"/g,'&quot;')+'">';
    h+='</div>';
  }
  if(!open) h+='<div class="card"><div class="rl">كل الأدوار اتملت. أي وظيفة جديدة هتظهر هنا أول ما HR يجهّز المرشحين.</div></div>';
  h+='<h3>الوظايف المقترحة من الفريق</h3>';
  h+=pos.map(x=>{const t=stl[x.status]||stl.proposed; return `<div class="card"><div class="row"><div><div class="nm">${x.name||''}</div><div class="rl">${x.role||''}</div></div><span class="chip" style="border-color:${t[1]};color:${t[1]}">${t[0]}</span></div><div class="wk">${x.reason||''}</div><div class="pn">اقتراح من ${nm(x.proposed_by)}</div></div>`}).join('')||emptyMsg('مفيش وظايف مفتوحة. لما الشغل يزيد عن طاقة الفريق، المديرة بتقترح أيجنت جديد هنا.');
  el.innerHTML=h;
  el.querySelectorAll('[data-hire]').forEach(b=>b.onclick=async()=>{
    const parts=b.dataset.hire.split('|'); const rid=parts[0], c=parts[1]; const R=HIRE_ROLES.find(x=>x.id===rid);
    const inp=el.querySelector('#hn-'+rid); const name=inp?inp.value.trim():'';
    if(!confirm('متأكد إنك عايز تعيّن مرشح '+c+' في دور '+R.role+'؟')) return;
    b.disabled=true;
    el.querySelectorAll('input[id^="hn-"]').forEach(i=>hireDrafts[i.id]=i.value);
    try{ await sendHire(R.role,c,name); const p=myHires(); p[rid]={candidate:c,name:name}; localStorage.setItem('hirePicks',JSON.stringify(p)); delete hireDrafts['hn-'+rid]; renderPosWithHiring(); }
    catch(e){ b.disabled=false; alert('ما اتبعتش. جرّب تاني'); }
  });
}
function myQs(){ try{return JSON.parse(localStorage.getItem('officeQs')||'[]')}catch(e){return []} }
function renderAsk(){ const el=document.getElementById('v-ask'); if(!el) return; const qa=DATA.qa||[]; const mine=myQs();
  let list=''; for(const q of mine.slice().reverse()){ const a=qa.find(z=>z.id===q.id); list+=`<div class="card"><div class="rl">سؤالك</div><div class="wk">${q.text.replace(/</g,'&lt;')}</div>${a&&a.answer?`<div class="ans"><b>Yasmin:</b> ${a.answer}</div>`:'<div class="pn">اتبعت. مستني ردّ Yasmin</div>'}</div>`; }
  if(!el.querySelector('form')) el.innerHTML='<form id="askf"><div class="rl" style="margin:4px 2px 8px">اكتب سؤالك لـ Yasmin (المديرة). الرد بيظهر هنا تحت لما ترد، وممكن ياخد وقت.</div><textarea id="askt" rows="3" placeholder="اكتب سؤالك هنا"></textarea><button type="submit" class="go" style="border:0;margin-top:8px">ابعت</button><div id="askm" class="pn"></div></form><div id="askl"></div>';
  el.querySelector('#askl').innerHTML=list;
  const f=el.querySelector('#askf'); if(!f.onsubmit) f.onsubmit=async e=>{ e.preventDefault(); const t=el.querySelector('#askt').value.trim(); if(!t) return; const id='q'+Date.now().toString(36); const msg=el.querySelector('#askm'); msg.textContent='بيتبعت...'; try{ const r=await fetch(ASK_URL,{method:'POST',headers:{Title:'office-question'},body:JSON.stringify({id,agent:'yasmin',text:t,ts:new Date().toISOString()})}); if(!r.ok) throw 0; const a=myQs(); a.push({id,text:t}); localStorage.setItem('officeQs',JSON.stringify(a)); el.querySelector('#askt').value=''; msg.textContent='اتبعت'; renderAsk(); }catch(err){ msg.textContent='ما اتبعتش. جرّب تاني'; } }; }
function latest(id){
  const evs = (DATA.events||[]).filter(e=>e.agent===id).sort((a,b)=>String(a.ts||a.t).localeCompare(String(b.ts||b.t)));
  return evs[evs.length-1] || {state:'notstarted',place:'desk',text:'لسه ما بدأ',t:''};
}

/* ================= THREE SETUP ================= */
const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
stage.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 120);
camera.position.set(5.6, 16.0, 15.0);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.0, 0.0, 0.2);
controls.enableDamping = true; controls.dampingFactor = .08;
controls.minPolarAngle = .35; controls.maxPolarAngle = 1.3;
controls.minDistance = 6; controls.maxDistance = 40; controls.enablePan = true; controls.screenSpacePanning=false;
controls.minAzimuthAngle = -0.2; controls.maxAzimuthAngle = 1.4;

const hemi = new THREE.HemisphereLight(0xdff1ff, 0xa9c98a, 1.0); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 2.6); sun.position.set(7,12,6);
sun.castShadow = true; sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:1,far:40});
sun.shadow.bias=-0.0004; sun.shadow.normalBias=0.03; sun.shadow.radius=4; scene.add(sun);
const lamps=[]; // warm night lights
for(const [x,z] of [[-1.9,-1.2],[0.5,-1.2],[2.8,1.4],[-2.5,2.2]]){ const l=new THREE.PointLight(0xffc477,0,7,1.6); l.position.set(x,2.1,z); scene.add(l); lamps.push(l); }
const glowMats=[]; // emissive windows / screens

const M = {};
function mat(color, o={}){ const k=color+JSON.stringify(o); return M[k] ||= new THREE.MeshStandardMaterial(Object.assign({color,roughness:.75,metalness:0},o)); }
function box(p,w,h,d,color,x,y,z,r=0.03,o={}){
  const m = new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2-.001,h/2-.001,d/2-.001)), typeof color==='string'?mat(color,o):color);
  m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; p.add(m); return m;
}
function cyl(p,rt,rb,h,color,x,y,z,seg=20,o={}){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg), mat(color,o)); m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; p.add(m); return m;
}
function sph(p,r,color,x,y,z,sx=1,sy=1,sz=1,o={}){
  const m=new THREE.Mesh(new THREE.SphereGeometry(r,24,18), mat(color,o)); m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.castShadow=true; m.receiveShadow=true; p.add(m); return m;
}
const NAVY='#16295a', GOLD='#d4a843', CREAM='#f3e7cf', WHITE='#fbfbf8';

/* ---------- base diorama ---------- */
const world = new THREE.Group(); scene.add(world);
box(world,20,0.7,15,'#8a6a49',0,-0.5,0,0.25);
box(world,20,0.22,15,'#7dc46b',0,-0.1,0,0.1);
// grass tufts / flowers
const rng = (()=>{let s=7;return()=> (s=(s*16807)%2147483647)/2147483647})();
for(let i=0;i<60;i++){ const x=(rng()-.5)*19, z=(rng()-.5)*14; if(Math.abs(x)<8.9&&Math.abs(z)<5.1) continue; sph(world,.06+rng()*.05,['#ffffff','#ffd24a','#ff8fb1','#b9a3ff'][i%4],x,.02,z); }
// path of stepping stones from the office door toward front-right
for(let i=0;i<4;i++) box(world,.7,.05,.5,'#d8cdb8',7.1+i*.4,.03,5.3+i*.55-(i%2)*.15,.08);
// pond
cyl(world,1.25,1.3,.12,'#b9a98d',6.8,.0,-4.8,32);
cyl(world,1.1,1.1,.13,'#59b8e8',6.8,.02,-4.8,32,{roughness:.15,metalness:.1});
cyl(world,.22,.22,.02,'#6bc46a',6.5,.1,-4.6,16); cyl(world,.16,.16,.02,'#6bc46a',7.1,.1,-5.0,16);
// trees
function tree(x,z,s=1,col='#4fae59'){ const g=new THREE.Group(); g.position.set(x,0,z); g.scale.setScalar(s); world.add(g);
  cyl(g,.12,.18,.9,'#7a5435',0,.45,0,10); sph(g,.8,col,0,1.4,0,1,1,1); sph(g,.55,'#5fc068',.35,1.95,.1); sph(g,.5,'#46a352',-.35,1.8,-.2); }
tree(-6,-5,1.15); tree(7.7,-6.4,1.0,'#5bb85d'); tree(-6.2,5.4,1.1); tree(6.3,5.3,.9,'#3f9d55'); tree(-4.8,5.5,.8,'#5bb85d');
// lamp post
cyl(world,.04,.05,1.5,'#33415f',4.6,.75,5.7,8); sph(world,.14,'#fff3b0',4.6,1.6,5.7,1,1,1,{emissive:'#ffdf80',emissiveIntensity:.6});
// bench on grass
box(world,1.1,.08,.35,'#a97b50',-7.5,.4,5.4,.02); box(world,1.1,.35,.06,'#a97b50',-7.5,.65,5.25,.02); for(const dx of[-.45,.45]) box(world,.06,.4,.3,'#33415f',-7.5+dx,.2,5.4,.02);

/* ---------- office ---------- */
const office = new THREE.Group(); office.position.y=.1; world.add(office);
box(office,17.4,.14,9.8,CREAM,0,-.07,0,.04);
for(let i=-7;i<=7;i++){ box(office,.02,.005,9.8,'#e3d6b8',i*1.1,0.003,0,0); }
for(let i=-3;i<=3;i++){ box(office,17.4,.005,.02,'#e3d6b8',0,0.003,i*1.3,0); }
// walls (back, left)
box(office,17.6,2.5,.2,WHITE,0,1.25,-4.8,.02); box(office,17.6,.22,.24,NAVY,0,.11,-4.8,.02); box(office,17.6,.06,.24,GOLD,0,.25,-4.8,0);
box(office,.2,2.5,9.8,WHITE,-8.6,1.25,0,.02); box(office,.24,.22,9.8,NAVY,-8.6,.11,0,.02); box(office,.24,.06,9.8,GOLD,-8.6,.25,0,0);
box(office,17.6,.1,.26,NAVY,0,2.5,-4.8,.02); box(office,.26,.1,9.8,NAVY,-8.6,2.5,0,.02);
function windowAt(parent,x,y,z,ry){ const g=new THREE.Group(); g.position.set(x,y,z); g.rotation.y=ry; parent.add(g);
  const gl=mat('#8fd0ff',{emissive:'#ffe7a8',emissiveIntensity:0,roughness:.2}); glowMats.push([gl,'#ffe7a8']);
  box(g,1.3,1.0,.06,WHITE,0,0,0,.02); box(g,1.15,.86,.08,gl,0,0,0,.01); box(g,.04,.86,.1,WHITE,0,0,0,0); box(g,1.15,.04,.1,WHITE,0,0,0,0); box(g,1.5,.07,.16,WHITE,0,-.55,.04,.02); }
for(const x of [-7.05,-4.23,-1.41,1.41,4.23,7.05]) windowAt(office,x,1.5,-4.67,0);
for(const z of [-2.6,0.6]) windowAt(office,-8.47,1.5,z,Math.PI/2);
// clock
{ const g=new THREE.Group(); g.position.set(-8.45,2.0,-1.0); g.rotation.y=Math.PI/2; office.add(g); cyl(g,.26,.26,.05,'#ffffff',0,0,0,24).rotation.x=Math.PI/2; box(g,.02,.18,.02,NAVY,0,.07,.04,0); box(g,.14,.02,.02,NAVY,.05,0,.04,0); }
// rugs
{ const r=cyl(office,3.5,3.5,.02,'#2a4a86',-3.5,.012,2.9,48); r.scale.set(.52,1,.5); r.receiveShadow=true; r.scale.set(1.1,1,.62); }
cyl(office,1.55,1.55,.02,'#d9b657',-0.6,.012,3.2,40); cyl(office,1.25,1.25,.022,'#f2dc9c',-0.6,.014,3.2,40);

/* desk set */
function chair(p,x,z,ry=0){ const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=ry; p.add(g);
  cyl(g,.04,.04,.3,'#2b2f3a',0,.23,0,8); for(let i=0;i<5;i++){ const a=i/5*Math.PI*2; box(g,.34,.03,.05,'#2b2f3a',Math.cos(a)*.15,.07,Math.sin(a)*.15,.01).rotation.y=-a; }
  box(g,.52,.1,.5,NAVY,0,.45,0,.05); box(g,.5,.55,.08,NAVY,0,.78,.24,.05); return g; }
function desk(p,x,z,accent){ const g=new THREE.Group(); g.position.set(x,0,z); p.add(g);
  box(g,1.5,.07,.75,'#f4efe6',0,.72,0,.03); box(g,1.52,.03,.77,accent,0,.685,0,.01);
  for(const sx of[-.68,.68]) box(g,.06,.68,.65,'#e2d8c5',sx,.34,0,.02);
  box(g,1.3,.3,.04,'#e2d8c5',0,.5,-.3,.01);
  // monitor
  const scr=mat('#bfe3ff',{emissive:'#6fb8ff',emissiveIntensity:.35,roughness:.3}); glowMats.push([scr,'#7fc0ff',.35]);
  box(g,.62,.4,.04,'#222a3a',0,1.05,-.2,.02); box(g,.56,.34,.02,scr,0,1.05,-.17,.01); cyl(g,.03,.05,.16,'#222a3a',0,.84,-.2,8); box(g,.26,.02,.14,'#222a3a',0,.76,-.2,.01);
  for(let i=0;i<3;i++) box(g,.3-i*.06,.025,.005,i%2?accent:'#ffffff',-.06+i*.02,1.1-i*.07,-.155,0);
  // keyboard, mug, papers
  box(g,.38,.02,.12,'#d6dae4',-.05,.76,.12,.01); cyl(g,.06,.055,.1,'#ffffff',.52,.81,.05,14); cyl(g,.05,.05,.02,'#6b4a2f',.52,.865,.05,14);
  box(g,.22,.015,.3,'#ffffff',-.55,.76,.1,0).rotation.y=.25; box(g,.22,.015,.3,'#fff5c9',-.52,.775,.12,0).rotation.y=-.1;
  return g; }
// open area desks
const accents={sara:'#ef6fa8',angie:'#27b3a6',yasmin:'#e0a92d',darah:'#3a7be0',farida:'#8e5bd6',laila:'#e07a3a',joumana:'#4fb3d6',fatima:'#d6564f',nada:'#7cb342',aya:'#ba68c8',ziad:'#3f9d55'};
for(const a of AGENTS){ desk(office,a.desk[0],a.desk[1],accents[a.id]); chair(office,a.desk[0],a.desk[1]+.78,Math.PI); a.seat=[a.desk[0],a.desk[1]+.78]; a.door=[a.desk[0], a.desk[1]<-2?-2.3:0.5]; }
// glass offices: one closed room per department
const ROOMS=[[-7.05,'A','ترندات'],[-4.23,'A','أفكار'],[-1.41,'A','الإدارة'],[1.41,'A','داتا'],[4.23,'A','فيديو'],[7.05,'A','HR'],[-7.05,'B','امتثال'],[-3.525,'B','كابشن'],[0,'B','أناليتكس'],[3.525,'B','كوميونيتي'],[7.05,'B','حوكمة']];
const ROOMC={A:-3.5,B:-0.7};
function namePlateTex(txt){ const cv=document.createElement('canvas'); cv.width=256; cv.height=64; const c=cv.getContext('2d'); c.fillStyle='#16295a'; c.fillRect(0,0,256,64); c.strokeStyle='#d4a843'; c.lineWidth=4; c.strokeRect(3,3,250,58); c.fillStyle='#f5d78a'; c.font='bold 26px sans-serif'; c.direction='rtl'; c.textAlign='center'; c.fillText(txt,128,42); const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; return t; }
function glassRoom(cx,cz,name,back){ const gm=new THREE.MeshPhysicalMaterial({color:'#b8e2ff',transparent:true,opacity:.22,roughness:.05,metalness:0,side:THREE.DoubleSide});
  const g=new THREE.Group(); office.add(g); const w=1.9,d=1.9,h=1.6,fz=cz+d/2,dw=.62,seg=(w-dw)/2;
  const gl=(ww,x,z,ry=0)=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(ww,h,.04),gm); m.position.set(x,h/2+.05,z); m.rotation.y=ry; g.add(m); };
  if(back) gl(w,cx,cz-d/2);
  gl(d,cx-w/2,cz,Math.PI/2); gl(d,cx+w/2,cz,Math.PI/2);
  gl(seg,cx-w/2+seg/2,fz); gl(seg,cx+w/2-seg/2,fz);
  for(const [px,pz] of [[cx-w/2,cz-d/2],[cx+w/2,cz-d/2],[cx-w/2,fz],[cx+w/2,fz],[cx-dw/2,fz],[cx+dw/2,fz]]) box(g,.06,h+.1,.06,NAVY,px,(h+.1)/2,pz,.015);
  box(g,w,.05,.06,NAVY,cx,h+.08,fz,.015); if(back) box(g,w,.05,.06,NAVY,cx,h+.08,cz-d/2,.015);
  box(g,.06,.05,d,NAVY,cx-w/2,h+.08,cz,.015); box(g,.06,.05,d,NAVY,cx+w/2,h+.08,cz,.015);
  const pl=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.28),new THREE.MeshStandardMaterial({map:namePlateTex(name),roughness:.5})); pl.position.set(cx,h+.26,fz+.03); g.add(pl); }
for(const r of ROOMS) glassRoom(r[0],ROOMC[r[1]],r[2],r[1]==='B');
// boss corner
desk(office,-3.5,2.6,GOLD); box(office,.8,.02,.5,'#d4a843',-3.5,.768,2.55,.01); chair(office,-3.5,3.38,Math.PI);
box(office,1.5,.03,.04,GOLD,-3.5,.9,2.25,0);
const nameplate=box(office,.34,.07,.03,GOLD,-3.05,.8,2.35,.01);
// meeting room: glass + frame
{ const gm=new THREE.MeshPhysicalMaterial({color:'#b8e2ff',transparent:true,opacity:.28,roughness:.05,metalness:0,side:THREE.DoubleSide});
  const mr=new THREE.Group(); office.add(mr);
  const glass=(w,h,x,y,z,ry=0)=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,.04),gm); m.position.set(x,y,z); m.rotation.y=ry; mr.add(m); };
  glass(3.2,1.6,4.4,.9,.5); glass(2.6,1.6,2.8,.9,1.8,Math.PI/2);
  for(const [x,z] of [[2.8,.5],[2.8,3.1],[6.0,.5]]) box(mr,.07,1.7,.07,NAVY,x,.85,z,.02);
  box(mr,3.2,.06,.07,NAVY,4.4,1.72,.5,.02); box(mr,.07,.06,2.6,NAVY,2.8,1.72,1.8,.02);
  // table
  cyl(office,1.05,1.05,.07,'#f6f1e7',4.4,.74,1.8,40); cyl(office,.09,.12,.7,'#c8bda8',4.4,.37,1.8,12); cyl(office,.45,.5,.04,'#c8bda8',4.4,.03,1.8,24);
  box(office,.4,.01,.3,'#ffffff',4.15,.785,1.7,0).rotation.y=.3; cyl(office,.06,.05,.09,'#ef6fa8',4.65,.83,1.95,12);
  // meeting chairs seats
}
const TABLE=[4.4,1.8], SEATR=1.25;
const seatPos=i=>{ const a=Math.PI*.5 + i*(Math.PI*2/6) + .4; return {x:TABLE[0]+Math.cos(a)*SEATR, z:TABLE[1]+Math.sin(a)*SEATR, ry:Math.atan2(-Math.cos(a),-Math.sin(a))}; };
for(let i=0;i<6;i++){ const s=seatPos(i); const c=chair(office,s.x,s.z,s.ry+Math.PI); }
// TV in meeting room
box(office,1.3,.75,.05,'#1d2433',4.4,1.45,.62,.02); box(office,1.2,.65,.02,mat('#2e5fa8',{emissive:'#3b82f6',emissiveIntensity:.3}),4.4,1.45,.65,.01); 
// common areas: lounge, kitchen, reception
function sofa(x,z,ry,c1,c2){ const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=ry; office.add(g);
  box(g,1.9,.32,.8,c1,0,.26,0,.1); box(g,1.9,.55,.2,c2,0,.6,-.32,.1); box(g,.2,.5,.8,c2,-.95,.4,0,.08); box(g,.2,.5,.8,c2,.95,.4,0,.08);
  box(g,.55,.14,.55,'#f0cf7a',-.4,.5,.05,.06).rotation.z=.1; box(g,.5,.14,.5,'#ef6fa8',.45,.5,.06,.06).rotation.z=-.1; return g; }
function armchair(x,z,ry,c1,c2){ const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=ry; office.add(g);
  box(g,.85,.32,.8,c1,0,.26,0,.1); box(g,.85,.55,.2,c2,0,.6,-.32,.1); box(g,.18,.5,.8,c2,-.34,.4,0,.08); box(g,.18,.5,.8,c2,.34,.4,0,.08); return g; }
// lounge
sofa(-1.0,2.35,0,'#3a7be0','#2f66c4'); sofa(-1.0,4.05,Math.PI,'#25a89b','#1f9488'); armchair(0.75,3.2,-Math.PI/2,'#e0a92d','#c08d1f');
{ const t=new THREE.Group(); t.position.set(-1.0,0,3.2); office.add(t); cyl(t,.42,.42,.05,'#f6f1e7',0,.38,0,24); cyl(t,.06,.06,.36,'#c8bda8',0,.18,0,8); box(t,.3,.04,.2,'#8e5bd6',.05,.43,0,.01).rotation.y=.3; cyl(t,.04,.04,.07,'#ffffff',-.15,.45,.1,10); }
cyl(office,.05,.07,1.5,'#33415f',2.0,.75,4.35,8); sph(office,.16,'#fff3b0',2.0,1.6,4.35,1,1,1,{emissive:'#ffdf80',emissiveIntensity:.6});
// kitchen
box(office,.55,.9,2.4,'#dfe6f2',-8.15,.45,3.1,.03); box(office,.57,.05,2.42,NAVY,-8.15,.92,3.1,.02);
box(office,.5,.5,.4,'#2a2f3d',-8.15,1.19,2.3,.04); box(office,.08,.08,.02,'#e5534b',-8.0,1.25,2.42,.01);
cyl(office,.05,.04,.08,'#ffffff',-8.15,1.0,3.3,10); cyl(office,.05,.04,.08,'#ffffff',-8.15,1.0,3.5,10);
box(office,.65,1.6,.55,'#e8edf5',-7.5,.8,1.75,.04); box(office,.06,.5,.06,'#c9d2e2',-7.2,1.0,1.8,.01);
box(office,.4,.9,.3,'#dfe6f2',-7.6,.45,4.4,.03);
{ const t=new THREE.Group(); t.position.set(-6.2,0,3.2); office.add(t); cyl(t,.55,.55,.06,'#f6f1e7',0,.72,0,32); cyl(t,.07,.09,.7,'#c8bda8',0,.36,0,12); cyl(t,.3,.34,.04,'#c8bda8',0,.03,0,24); cyl(t,.09,.09,.02,'#6b4a2f',.15,.77,.1,12); cyl(t,.09,.09,.02,'#ffffff',-.12,.77,-.08,12); }
for(const [sx,sz] of [[-6.9,2.55],[-5.5,2.55],[-6.2,3.95]]){ cyl(office,.22,.22,.07,NAVY,sx,.5,sz,16); cyl(office,.05,.05,.45,'#2b2f3a',sx,.25,sz,8); }
{ const p=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.28),new THREE.MeshStandardMaterial({map:namePlateTex('المطبخ'),roughness:.5})); p.position.set(-8.46,1.9,3.1); p.rotation.y=Math.PI/2; office.add(p); }
// reception
box(office,1.7,.12,.7,'#f4efe6',6.9,.78,3.5,.03); box(office,1.7,.66,.12,NAVY,6.9,.39,3.82,.02); box(office,.12,.66,.7,NAVY,6.11,.39,3.5,.02); box(office,.12,.66,.7,NAVY,7.69,.39,3.5,.02);
box(office,.4,.3,.03,'#222a3a',6.6,1.05,3.55,.02); cyl(office,.06,.05,.09,'#ef6fa8',7.3,.9,3.45,12);
chair(office,6.9,4.3,Math.PI); chair(office,6.3,2.35,0); chair(office,7.5,2.35,0);
{ const p=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.28),new THREE.MeshStandardMaterial({map:namePlateTex('الاستقبال'),roughness:.5})); p.position.set(6.9,.5,3.9); office.add(p); }
plant(8.2,2.5,.9);
// whiteboard on left wall with real board titles
let wbTex; const wbCanvas=document.createElement('canvas'); wbCanvas.width=512; wbCanvas.height=320; wbTex=new THREE.CanvasTexture(wbCanvas); wbTex.colorSpace=THREE.SRGBColorSpace; wbTex.anisotropy=4;
{ const g=new THREE.Group(); g.position.set(5.9,1.5,1.8); g.rotation.y=-Math.PI/2; office.add(g);
  box(g,1.9,1.2,.06,'#c9d2e2',0,0,0,.03); const p=new THREE.Mesh(new THREE.PlaneGeometry(1.8,1.1),new THREE.MeshStandardMaterial({map:wbTex,roughness:.5})); p.position.z=.04; g.add(p); box(g,1.2,.04,.08,'#c9d2e2',0,-.64,.06,.01); box(g,.07,.95,.07,NAVY,-.8,-1.08,0,.01); box(g,.07,.95,.07,NAVY,.8,-1.08,0,.01); }
function drawBoard(){ const c=wbCanvas.getContext('2d'); c.fillStyle='#ffffff'; c.fillRect(0,0,512,320); c.fillStyle='#16295a'; c.font='bold 30px sans-serif'; c.direction='rtl'; c.textAlign='right'; c.fillText('خطة الفيديوهات',492,44);
  const cols={written:'#cfe0ff',filmed:'#ffe9a8',published:'#bdf1d6'}; const items=(DATA.board||[]).slice(0,5);
  items.forEach((it,i)=>{ const col=i%2, row=Math.floor(i/2); const x=262*(1-col)+12, y=64+row*84; c.fillStyle=cols[it.stage]||'#eee'; c.fillRect(x,y,236,72); c.fillStyle='#14233f'; c.font='bold 20px sans-serif'; c.textAlign='right'; const words=it.title; c.fillText(words.length>20?words.slice(0,20)+'…':words, x+224, y+30); c.font='16px sans-serif'; c.fillStyle='#51607e'; c.fillText((STAGES.find(s=>s[0]===it.stage)||[0,''])[1], x+224, y+58); }); wbTex.needsUpdate=true; }
// bookshelf & coffee on back wall
{ const g=new THREE.Group(); g.position.set(-2.6,0,4.4); g.rotation.y=Math.PI; office.add(g); box(g,1.3,1.9,.32,'#b98a5e',0,.95,0,.03);
  for(let r=0;r<4;r++){ box(g,1.2,.03,.3,'#9a6f46',0,.25+r*.45,.0,0); let x=-.55; for(let i=0;i<7;i++){ const w=.08+((i*7+r*3)%4)*.03, h=.28+((i*5+r)%3)*.05; box(g,w,h,.2,['#ef6fa8','#3a7be0','#e0a92d','#27b3a6','#8e5bd6','#e5534b','#ffffff'][(i+r*2)%7],x+w/2,.28+r*.45+h/2-.02,.03,.01); x+=w+.02; } } }

// plants
function plant(x,z,s=1){ const g=new THREE.Group(); g.position.set(x,0,z); g.scale.setScalar(s); office.add(g); cyl(g,.2,.15,.3,'#e8d9bf',0,.15,0,14); for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; sph(g,.2,i%2?'#3fa05a':'#56b96b',Math.cos(a)*.14,.55+(i%3)*.12,Math.sin(a)*.14,1,1.5,1); } }
plant(-4.6,0.9); plant(2.6,4.3,1.2); plant(-4.7,3.9,.9); plant(0.5,0.9,.8);
// entrance mat
box(office,1.2,.02,.7,'#2a4a86',6.9,.01,4.5,.01);

/* ================= CHARACTERS ================= */
function makeChar(color, hairColor, opts={}){
  const g=new THREE.Group(); const body=new THREE.Group(); g.add(body);
  const skin=opts.skin||'#f2c9a0';
  const shirt=mat(color);
  // torso
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.2,.28,6,16),shirt); torso.position.y=.62; torso.castShadow=true; body.add(torso);
  // collar
  if(opts.suit){ box(body,.14,.18,.02,'#ffffff',0,.72,.19,.01); box(body,.05,.2,.02,'#c0392b',0,.66,.2,.005); }
  // head
  const head=new THREE.Group(); head.position.y=1.1; body.add(head);
  const skull=new THREE.Mesh(new THREE.SphereGeometry(.3,28,22),mat(skin)); skull.scale.set(1.05,1,1); skull.castShadow=true; head.add(skull);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(.325,28,22,0,Math.PI*2,0,Math.PI*.55),mat(hairColor)); hair.rotation.x=-.35; hair.position.set(0,.02,-.03); hair.scale.set(1.05,1.02,1.05); hair.castShadow=true; head.add(hair);
  // back hair (long)
  if(opts.long){ const bh=new THREE.Mesh(new THREE.SphereGeometry(.3,20,16),mat(hairColor)); bh.scale.set(1.05,1.1,.7); bh.position.set(0,-.1,-.12); bh.castShadow=true; head.add(bh); }
  if(opts.hijab){ }
  // face
  for(const sx of[-1,1]){ sph(head,.045,'#2a2230',sx*.11,.0,.285,1,1.25,.5); sph(head,.014,'#ffffff',sx*.11+.012,.02,.305); sph(head,.05,'#ff9f9a',sx*.19,-.09,.24,1,.6,.5,{transparent:true,opacity:.55}); }
  const smile=new THREE.Mesh(new THREE.TorusGeometry(.05,.012,6,14,Math.PI),mat('#8a3b3b')); smile.rotation.z=Math.PI; smile.position.set(0,-.1,.288); head.add(smile);
  // arms (pivot at shoulder)
  const arms=[]; for(const sx of[-1,1]){ const ap=new THREE.Group(); ap.position.set(sx*.25,.82,0); body.add(ap); const a=new THREE.Mesh(new THREE.CapsuleGeometry(.065,.22,4,10),shirt); a.position.y=-.14; a.castShadow=true; ap.add(a); sph(ap,.07,skin,0,-.31,0); arms.push(ap); }
  // legs standing
  const legsS=new THREE.Group(); body.add(legsS); for(const sx of[-1,1]){ cyl(legsS,.075,.07,.36,'#2b3a5e',sx*.1,.18,0,10); box(legsS,.13,.07,.2,'#ffffff',sx*.1,.04,.04,.03); }
  // legs seated
  const legsT=new THREE.Group(); body.add(legsT); for(const sx of[-1,1]){ box(legsT,.14,.14,.34,'#2b3a5e',sx*.1,.33,.15,.06); cyl(legsT,.07,.065,.34,'#2b3a5e',sx*.1,.14,.31,10); box(legsT,.13,.07,.2,'#ffffff',sx*.1,.0,.35,.03); }
  g.userData={body,head,arms,legsS,legsT,pose:'stand'};
  setPose(g,'stand'); return g; }
function setPose(g,p){ const u=g.userData; u.pose=p; u.legsS.visible=p!=='sit'; u.legsT.visible=p==='sit'; u.body.position.y = p==='sit'?.09:.33; }
const CH={}; // by agent id
const labels=document.getElementById('labels');
function makeLabel(id){ const d=document.createElement('a'); d.className='pill'; d.target='_blank'; d.rel='noopener'; if(id!=='boss') d.href='https://agents-hq.pages.dev/?agent='+slug(id); d.innerHTML='<i></i><span class="n"></span><em class="dp"></em><small></small>'; labels.appendChild(d); if(id==='darah') d.title='Darah · مصطفى'; return d; }
for(const a of AGENTS){ const g=makeChar(a.color,a.hair,{long:a.g==='f'}); office.add(g); CH[a.id]={g,a,pos:new THREE.Vector3(a.seat[0],0,a.seat[1]),path:[],target:null,pose:'sit',face:Math.PI,label:makeLabel(a.id),state:null,seatIdx:0}; g.position.copy(CH[a.id].pos); g.rotation.y=Math.PI; setPose(g,'sit'); }
// Mohamed (boss), always at his desk
const boss=makeChar('#1c2740','#1a1514',{suit:true,skin:'#e7b88a'}); boss.position.set(-3.5,0,3.38); boss.rotation.y=Math.PI; setPose(boss,'sit'); office.add(boss);
const bossLabel=makeLabel('boss'); bossLabel.querySelector('i').style.background='#d4a843'; bossLabel.querySelector('.n').textContent='ME'; bossLabel.querySelector('small').textContent='المدير';

const COFFEE=[[-6.9,2.6],[-5.5,2.6],[-6.2,3.95]]; const BOSS_SPOTS=[[-4.5,3.1],[-2.5,3.1],[-4.3,2.2],[-2.7,2.2],[-3.5,1.9]];
const AISLE=[0.4,1.2];
function destFor(id,ev,idxInGroup){
  if(ev.state==='meeting'||ev.place==='table'){ const s=seatPos(CH[id].meetIdx??0); return {x:s.x,z:s.z,pose:'sit',face:s.ry}; }
  if(ev.place==='mohamed'){ const p=BOSS_SPOTS[idxInGroup%BOSS_SPOTS.length]; return {x:p[0],z:p[1],pose:'stand',face:Math.atan2(-3.5-p[0],3.38-p[1])}; }
  if(ev.state==='waiting'){ const p=COFFEE[idxInGroup%COFFEE.length]; return {x:p[0],z:p[1],pose:'stand',face:Math.PI*.9}; }
  const a=CH[id].a; return {x:a.seat[0],z:a.seat[1],pose:'sit',face:Math.PI};
}
function applyState(initial){
  let meet=0, mo=0, wc=0;
  for(const a of AGENTS){
    const c=CH[a.id], ev=latest(a.id); c.ev=ev;
    if(ev.state==='meeting'||ev.place==='table') c.meetIdx=meet++;
    const grp = ev.place==='mohamed'?mo++:(ev.state==='waiting'?wc++:0);
    const d=destFor(a.id,ev,grp); const key=[d.x.toFixed(2),d.z.toFixed(2)].join();
    if(c.destKey!==key){ c.destKey=key; c.dest=d; 
      const cur=c.pos, atDesk=Math.hypot(cur.x-a.seat[0],cur.z-a.seat[1])<.1;
      const path=[]; if(c.pose==='sit'&&(d.x!==a.seat[0]||d.z!==a.seat[1])||atDesk){ path.push([a.seat[0], a.seat[1]+.7]); if(a.door) path.push(a.door); } path.push(AISLE); path.push([d.x,d.z]);
      if(d.pose==='sit'&&Math.hypot(d.x-a.seat[0],d.z-a.seat[1])<.1){ path.length=0; if(!atDesk){ path.push(AISLE); if(a.door) path.push(a.door); } path.push([a.seat[0],a.seat[1]+.7]); path.push([d.x,d.z]); }
      c.path=path.map(p=>new THREE.Vector3(p[0],0,p[1]));
      if(c.path.length && !(c.pose==='stand'&&false)) { if(c.pose==='sit'){ setPose(c.g,'stand'); c.pose='stand'; } }
    }
    const L=c.label; L.querySelector('i').style.background=STATE[ev.state].c; L.querySelector('.n').textContent=a.name; L.querySelector('.dp').textContent=DEPT[a.id]||''; L.querySelector('small').textContent=ev.text||'';
  }
  document.getElementById('status').innerHTML=(DATA.meta.status||'')+(DATA.meta.sample?'<span class="badge">بيانات تجريبية</span>':ageBadge());
  drawBoard(); renderTeam(); renderBoard(); renderLog(); renderTop();
}
const clock=new THREE.Clock(); const SPEED=1.7; let time=0;
function updateChars(dt){ time+=dt;
  for(const id in CH){ const c=CH[id], g=c.g, u=g.userData; let moving=false;
    if(c.path.length){ const t=c.path[0]; const dx=t.x-c.pos.x, dz=t.z-c.pos.z, d=Math.hypot(dx,dz); const st=SPEED*dt;
      if(d<=st){ c.pos.x=t.x; c.pos.z=t.z; c.path.shift(); if(!c.path.length) arrive(c); } else { c.pos.x+=dx/d*st; c.pos.z+=dz/d*st; const ty=Math.atan2(dx,dz); let df=ty-g.rotation.y; df=Math.atan2(Math.sin(df),Math.cos(df)); g.rotation.y+=df*Math.min(1,dt*10); moving=true; } }
    else { let df=c.dest.face-g.rotation.y; df=Math.atan2(Math.sin(df),Math.cos(df)); g.rotation.y+=df*Math.min(1,dt*8); }
    g.position.x=c.pos.x; g.position.z=c.pos.z;
    const ph=time*10+id.length;
    if(moving){ u.body.position.y=.33+Math.abs(Math.sin(ph))*.05; u.arms[0].rotation.x=Math.sin(ph)*.7; u.arms[1].rotation.x=-Math.sin(ph)*.7; u.legsS.children.forEach((m,i)=>{ if(m.isMesh) m.rotation.x=Math.sin(ph+(i>1?Math.PI:0))*.0; }); }
    else if(c.pose==='sit'){ const working=c.ev&&c.ev.state==='working'; u.body.position.y=.09+Math.sin(time*1.8+id.length)*.008; u.arms[0].rotation.x=-1.25+(working?Math.sin(time*14+1)*.12:0); u.arms[1].rotation.x=-1.25+(working?Math.sin(time*14)*.12:0); u.head.rotation.x=working?Math.sin(time*1.3)*.04:0; }
    else { u.body.position.y=.33+Math.sin(time*2+id.length)*.01; u.arms[0].rotation.x=Math.sin(time*1.5)*.06; u.arms[1].rotation.x=-Math.sin(time*1.5)*.06; }
  }
  // boss subtle typing
  const bu=boss.userData; bu.arms[0].rotation.x=-1.25+Math.sin(time*9)*.08; bu.arms[1].rotation.x=-1.25+Math.sin(time*9+1)*.08; bu.body.position.y=.09+Math.sin(time*1.6)*.008;
}
function arrive(c){ const d=c.dest; setPose(c.g,d.pose); c.pose=d.pose; if(d.pose==='sit') c.g.userData.body.position.y=.09; }

/* ================= UI ================= */
function renderTeam(){ const el=document.getElementById('v-team'); el.innerHTML=''; for(const a of AGENTS){ const ev=latest(a.id); const s=STATE[ev.state]; el.insertAdjacentHTML('beforeend',`<div class="card"><div class="row"><div class="av" style="background:${a.color}"></div><div><div class="nm">${a.name}${a.id==='darah'?' · مصطفى':''}</div><div class="rl">${a.role}</div></div></div><div class="stt"><span class="dot" style="background:${s.c}"></span><b>${a.g==='f'?s.f:s.m}</b> · ${ev.text||''}<span class="tm">${ev.t||''}${ev.approx?' تقريبًا':''}</span></div><a class="go" target="_blank" rel="noopener" href="https://agents-hq.pages.dev/?agent=${slug(a.id)}">توجيهات</a></div>`); } }
function renderBoard(){ const el=document.getElementById('v-board'); el.innerHTML=''; for(const [k,lab] of [...STAGES].reverse()){ const items=(DATA.board||[]).filter(b=>b.stage===k); el.insertAdjacentHTML('beforeend',`<h3>${lab} (${items.length})</h3>`); items.forEach(b=>el.insertAdjacentHTML('beforeend',`<div class="card"><div class="t"><span>${b.title}</span><span class="sb s-${k}">${lab}</span></div></div>`)); } }
document.querySelectorAll('#tbar button').forEach(b=>b.onclick=()=>{ document.querySelectorAll('nav button,.view,#tbar button').forEach(x=>x.classList.remove('on')); b.classList.add('on'); b.scrollIntoView({inline:'center',block:'nearest'}); document.getElementById('v-'+b.dataset.v).classList.add('on'); });
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{ document.querySelectorAll('#tbar button').forEach(x=>x.classList.remove('on')); document.querySelectorAll('nav button,.view').forEach(x=>x.classList.remove('on')); b.classList.add('on'); document.getElementById('v-'+b.dataset.v).classList.add('on'); onResize(); });
let night=false;
function setNight(n){ night=n; stage.classList.toggle('night',n); document.getElementById('mode').textContent=n?'☀️ نهار':'ليل';
  hemi.intensity=n?.35:1.0; hemi.color.set(n?0x5a6fb5:0xdff1ff); hemi.groundColor.set(n?0x1c2a3a:0xa9c98a); sun.intensity=n?.55:2.6; sun.color.set(n?0x8fa8ff:0xfff1d6); sun.position.set(n?-6:7,12,n?4:6); renderer.toneMappingExposure=n?1.15:1.05;
  lamps.forEach(l=>l.intensity=n?9:0); glowMats.forEach(([m,c,base])=>{ m.emissive.set(c); m.emissiveIntensity=n?(base?1.0:1.3):(base||0); }); }
document.getElementById('mode').onclick=()=>setNight(!night);
function onResize(){ const r=stage.getBoundingClientRect(); if(!r.width) return; renderer.setSize(r.width,r.height,false); camera.aspect=r.width/r.height; camera.fov = r.width/r.height<0.7? 52:34; camera.updateProjectionMatrix(); }
addEventListener('resize',onResize);
const v=new THREE.Vector3();
function updateLabels(){ const r=stage.getBoundingClientRect(); const items=[]; for(const id in CH){ const c=CH[id]; v.set(c.pos.x,c.pose==='sit'?2.05:2.2,c.pos.z); office.localToWorld(v); items.push([c.label,v.clone()]); }
  v.set(-1.0,1.95,3.33); office.localToWorld(v); items.push([bossLabel,v.clone()]);
  const placed=[];
  items.forEach(([el,p])=>{ p.project(camera); let x=(p.x*.5+.5)*r.width, y=(-p.y*.5+.5)*r.height; const w=el.offsetWidth, h=el.offsetHeight; let rx=Math.max(4,Math.min(r.width-w-4,x-w/2)), ry=y-h-4;
    for(let tries=0;tries<12;tries++){ let hit=null;
      for(const q of placed){ if(rx<q.x+q.w+2 && q.x<rx+w+2 && ry<q.y+q.h+2 && q.y<ry+h+2){ hit=q; break; } }
      if(!hit) break; ry=hit.y-h-3; }
    ry=Math.max(2,ry); placed.push({x:rx,y:ry,w,h}); el.style.transform=`translate(${rx}px,${ry}px)`; el.style.zIndex=Math.round(1000-p.z*500); }); }
(function(){ const ray=new THREE.Raycaster(); const p=new THREE.Vector2(); let d0=null;
  const el=renderer.domElement; el.addEventListener('pointerdown',e=>{ d0=[e.clientX,e.clientY,Date.now()]; });
  el.addEventListener('pointerup',e=>{ if(!d0||Math.hypot(e.clientX-d0[0],e.clientY-d0[1])>8||Date.now()-d0[2]>600) return; const r=el.getBoundingClientRect(); p.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1); ray.setFromCamera(p,camera);
    let best=null,bd=1e9; for(const id in CH){ const hits=ray.intersectObject(CH[id].g,true); if(hits.length&&hits[0].distance<bd){bd=hits[0].distance;best=id;} }
    if(best) window.open('https://agents-hq.pages.dev/?agent='+slug(best),'_blank','noopener'); }); })();
function loop(){ const dt=Math.min(clock.getDelta(),.05); controls.update(); updateChars(dt); renderer.render(scene,camera); updateLabels(); requestAnimationFrame(loop); }

(async()=>{ await loadData(); onResize(); applyState(true);
  const q=new URLSearchParams(location.search); if(q.get('night')==='1') setNight(true); if(q.get('dist')){ const k=+q.get('dist'); camera.position.sub(controls.target).multiplyScalar(k).add(controls.target); } if(q.get('look')){ const [x,z]=q.get('look').split(',').map(Number); controls.target.set(x,0.6,z); camera.position.x+=x; camera.position.z+=z; }
  if(q.get('tab')){ const tb=document.querySelector(`nav button[data-v="${q.get('tab')}"], #tbar button[data-v="${q.get('tab')}"]`); if(tb) tb.click(); }
  // Instant mode (screenshots): jump to destinations
  if(q.get('instant')==='1'){ for(const id in CH){ const c=CH[id]; if(c.path.length){ const l=c.path[c.path.length-1]; c.pos.copy(l); c.path=[]; arrive(c); c.g.rotation.y=c.dest.face; } } }
  loop(); setInterval(async()=>{ await loadData(); applyState(false); },60000);
  setTimeout(()=>{ const l=document.getElementById('load'); l.style.opacity=0; setTimeout(()=>l.remove(),600); },900);
  window.__ready=true;
})();

;(()=>{const b=document.getElementById('refresh'); if(!b) return; b.addEventListener('click',async()=>{ const t=b.textContent; b.textContent='...'; b.disabled=true; try{ await loadData(); applyState(false); b.textContent='✓ اتحدّث'; }catch(e){ b.textContent='فشل التحديث'; } setTimeout(()=>{b.textContent=t; b.disabled=false;},1500); }); })();
