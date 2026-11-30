"use strict";
/* ERMS core: data store, UI helpers, auth. Data lives in localStorage (no backend). */
const DEPTS=["IT","HR","Finance","Operations","Marketing"];
const STATUSES=["Active","On Leave","Inactive"];
const LEAVE_TYPES=["Vacation Leave","Sick Leave","Emergency Leave","Personal Leave","Other"];
const KEY="erms.data.v1",SKEY="erms.session";

/* ---------- data ---------- */
const mk=(id,first,last,gender,birth,contact,email,dept,position,hired,status,salary,leave=15,x={})=>
  ({id,first,last,gender,birth,contact,email,dept,position,hired,status,salary,increase:0,leave,archived:false,archivedOn:null,...x});
const rq=(id,empId,type,start,end,days,reason,submitted,status,remarks="")=>({id,empId,type,start,end,days,reason,submitted,status,remarks});
const uname=e=>(e.first+"."+e.last).toLowerCase().replace(/[^a-z.]/g,"");

function seed(){
  const employees=[
    mk("EMP-001","Juan","Dela Cruz","Male","2000-05-14","0917-123-4567","juan.delacruz@example.com","IT","IT Officer","2023-06-01","Active",32000,8.5),
    mk("EMP-002","Maria","Santos","Female","1998-02-09","0918-234-5678","maria.santos@example.com","HR","HR Assistant","2022-03-15","Active",28000),
    mk("EMP-003","Mark","Reyes","Male","1995-11-23","0919-345-6789","mark.reyes@example.com","Finance","Accountant","2021-08-02","Active",36000),
    mk("EMP-004","Angela","Garcia","Female","1992-07-30","0920-456-7890","angela.garcia@example.com","Operations","Supervisor","2020-01-20","Active",42000),
    mk("EMP-005","Carlo","Mendoza","Male","1999-09-12","0921-567-8901","carlo.mendoza@example.com","Marketing","Marketing Staff","2024-02-05","Inactive",25000),
    mk("EMP-006","Paolo","Rivera","Male","1997-04-04","0922-678-9012","paolo.rivera@example.com","IT","Support Staff","2022-10-10","Inactive",24000,15,{archived:true,archivedOn:"2026-10-18"}),
    mk("EMP-007","Liza","Ramos","Female","1996-01-19","0923-789-0123","liza.ramos@example.com","IT","Web Developer","2023-09-11","Active",38000),
    mk("EMP-008","Ramon","Cruz","Male","1990-12-02","0924-890-1234","ramon.cruz@example.com","Finance","Auditor","2019-05-06","On Leave",40000),
    mk("EMP-009","Nina","Flores","Female","2001-03-27","0925-901-2345","nina.flores@example.com","Operations","Coordinator","2025-01-13","Active",26000)
  ];
  const users=[{empId:"ADM-001",username:"admin",password:"admin123",role:"admin",status:"Active",name:"HR Administrator",email:"hr.admin@example.com",dept:"Human Resources"},
    ...employees.map(e=>({empId:e.id,username:uname(e),password:"employee123",role:"employee",status:e.archived?"Archived":"Active"}))];
  const requests=[
    rq("REQ-001","EMP-001","Vacation Leave","2026-12-07","2026-12-08",2,"Family trip to the province.","2026-11-20","Pending"),
    rq("REQ-002","EMP-001","Sick Leave","2026-10-12","2026-10-12",1,"Fever and cough.","2026-10-09","Approved","Get well soon."),
    rq("REQ-003","EMP-001","Personal Leave","2026-09-02","2026-09-02",1,"Personal errand.","2026-08-28","Rejected","Not enough staff on that date."),
    rq("REQ-004","EMP-002","Vacation Leave","2026-12-14","2026-12-16",3,"Rest before the holidays.","2026-11-20","Pending"),
    rq("REQ-005","EMP-003","Sick Leave","2026-12-01","2026-12-01",1,"Dental procedure.","2026-11-27","Pending"),
    rq("REQ-006","EMP-004","Emergency Leave","2026-11-24","2026-11-24",1,"Family emergency.","2026-11-22","Approved")];
  return{employees,users,requests};
}
let data=(()=>{try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.employees)return d}catch(e){}const d=seed();localStorage.setItem(KEY,JSON.stringify(d));return d})();
const commit=()=>localStorage.setItem(KEY,JSON.stringify(data));
const full=e=>e.first+" "+e.last;
const getEmp=id=>data.employees.find(e=>e.id===id);
const active=()=>data.employees.filter(e=>!e.archived);
const userOf=id=>data.users.find(u=>u.empId===id);
const nextId=()=>"EMP-"+String(Math.max(0,...data.employees.map(e=>+e.id.slice(4)))+1).padStart(3,"0");
const nextReq=()=>"REQ-"+String(Math.max(0,...data.requests.map(r=>+r.id.slice(4)))+1).padStart(3,"0");
const session=()=>JSON.parse(sessionStorage.getItem(SKEY)||"null");

/* ---------- formatting ---------- */
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const fmt=d=>d?new Date(d+"T00:00").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}):"—";
const range=(a,b)=>a===b?fmt(a):fmt(a)+" – "+fmt(b);
const php=n=>"₱"+(+n||0).toLocaleString("en-PH",{minimumFractionDigits:2,maximumFractionDigits:2});
function bizDays(a,b){let n=0;const end=new Date(b+"T00:00");for(const d=new Date(a+"T00:00");d<=end;d.setDate(d.getDate()+1)){const w=d.getDay();if(w&&w<6)n++}return n}

/* ---------- DOM helpers ---------- */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const IC={
 grid:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
 user:'<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
 users:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
 archive:'<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/>',
 search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
 file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
 lock:'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
 inbox:'<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
 logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
 eye:'<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
 trash:'<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
 restore:'<path d="M1 4v6h6"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
 printer:'<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
 send:'<path d="m22 2-11 11M22 2l-7 20-4-9-9-4z"/>',
 check:'<path d="m20 6-11 11-5-5"/>',
 x:'<path d="M18 6 6 18M6 6l12 12"/>',
 clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
 building:'<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
 menu:'<path d="M3 12h18M3 6h18M3 18h18"/>',
 download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
 bars:'<path d="M18 20V10M12 20V4M6 20v-6"/>',
 activity:'<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
 key:'<circle cx="7.5" cy="15.5" r="4.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
 alert:'<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
 help:'<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>',
 eyeoff:'<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><path d="m1 1 22 22"/>',
 chev:'<path d="m6 9 6 6 6-6"/>',
 leaf:'<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>'
};
const icon=(n,s=18)=>`<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
/* show / hide password (works for every .pw field) */
document.addEventListener("click",e=>{const b=e.target.closest(".peek");if(!b)return;const i=b.previousElementSibling,show=i.type==="password";
  i.type=show?"text":"password";b.innerHTML=icon(show?"eye":"eyeoff",18);b.setAttribute("aria-label",show?"Hide password":"Show password")});
const initials=n=>n.split(/\s+/).map(w=>w[0]).slice(0,2).join("").toUpperCase();
const avatar=(n,c="")=>`<span class="av ${c}">${esc(initials(n))}</span>`;
const pill=s=>`<span class="pill ${String(s).toLowerCase().replace(/\s+/g,"-")}">${esc(s)}</span>`;
const ib=(i,a,id,tip,c="")=>`<button type="button" class="ib ${c}" data-act="${a}" data-id="${esc(id)}" title="${tip}" aria-label="${tip}">${icon(i,15)}</button>`;
const delegate=(root,fn)=>root.addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(b&&root.contains(b))fn(b.dataset.act,b.dataset.id,b)});
const table=(heads,rows,empty="No records found.")=>`<div class="tw"><table><thead><tr>${heads.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join("")}</tr>`).join(""):`<tr><td class="empty" colspan="${heads.length}">${empty}</td></tr>`}</tbody></table></div>`;
const panel=(t,b,r="",c="")=>`<section class="panel ${c}"><h2><span>${t}</span>${r}</h2><div class="pb">${b}</div></section>`;
const hero=(ic,t,sub)=>`<div class="hero noprint"><span class="hi">${icon(ic,36)}</span><div><small class="eye">ERMS / Management Portal</small><h1>${t}</h1><p>${sub}</p></div></div>`;
const stat=(ic,n,l,href,link,c)=>`<div class="stat ${c}"><span class="si">${icon(ic,24)}</span><div><b>${n}</b><span>${l}</span><a href="${href}">${link}</a></div></div>`;
const dg=p=>`<div class="dg">${p.map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join("")}</div>`;

function toast(msg,type="ok"){
  let box=$(".toasts");if(!box){box=document.createElement("div");box.className="toasts";document.body.append(box)}
  const t=document.createElement("div");t.className="toast "+type;t.innerHTML=icon(type==="ok"?"check":"alert",16)+`<span>${esc(msg)}</span>`;
  box.append(t);setTimeout(()=>t.remove(),3400);
}
function modal({title,body,actions=[],wide,center,ic,tone=""}){
  const el=document.createElement("div");el.className="modal";
  el.innerHTML=`<div class="mbox${wide?" wide":""}${center?" c":""}" role="dialog" aria-modal="true"><button type="button" class="x" aria-label="Close">${icon("x",16)}</button>${ic?`<div class="msym ${tone}">${icon(ic,26)}</div>`:""}${title?`<h2>${title}</h2>`:""}<div class="mb">${body}</div><div class="mact"></div></div>`;
  const close=()=>{el.remove();document.removeEventListener("keydown",onKey)};
  const onKey=e=>e.key==="Escape"&&close();
  document.addEventListener("keydown",onKey);
  el.addEventListener("mousedown",e=>{if(e.target===el)close()});
  $(".x",el).onclick=close;
  actions.forEach(a=>{const b=document.createElement("button");b.type="button";b.className="btn "+(a.cls||"");b.textContent=a.label;
    b.onclick=()=>{if(!a.onClick||a.onClick(el,close)!==false)close()};$(".mact",el).append(b)});
  document.body.append(el);const f=$("input:not([readonly]),select:not([disabled]),textarea",el);f&&f.focus();
  return{el,close};
}
const ask=({title,text,ok="Confirm",cls="",onOk})=>modal({title,body:`<p>${text}</p>`,center:true,ic:cls==="danger"?"alert":"help",tone:cls,
  actions:[{label:"Cancel",cls:"light"},{label:ok,cls,onClick:()=>onOk()}]});
const done=(title,text,actions)=>modal({title,body:`<p>${text}</p>`,center:true,ic:"check",tone:"ok",actions:actions||[{label:"OK"}]});

/* ---------- forms ---------- */
function fld(label,name,o={}){
  const{type="text",value="",ph="",opts,wide,ro,req=true,min,max,step}=o,id="f_"+name;
  const at=(k,v)=>v!=null&&v!==""?` ${k}="${esc(v)}"`:"";
  let c;
  if(opts)c=`<select id="${id}" name="${name}"${ro?" disabled":""}>${ph?`<option value="">${esc(ph)}</option>`:""}${opts.map(x=>`<option${x===value?" selected":""}>${esc(x)}</option>`).join("")}</select>`;
  else if(type==="textarea")c=`<textarea id="${id}" name="${name}" placeholder="${esc(ph)}">${esc(value)}</textarea>`;
  else if(type==="password")c=`<div class="pw"><input id="${id}" name="${name}" type="password" autocomplete="off"${at("placeholder",ph)}><button type="button" class="peek" aria-label="Show password">${icon("eyeoff",18)}</button></div>`;
  else c=`<input id="${id}" name="${name}" type="${type}" value="${esc(value)}"${at("placeholder",ph)}${at("min",min)}${at("max",max)}${at("step",step)}${ro?" readonly":""} autocomplete="off">`;
  return`<div class="f${wide?" wide":""}"><label for="${id}">${label}${req?"":" <em>(optional)</em>"}</label>${c}<small class="err"></small></div>`;
}
const clean=(f,trim=true)=>Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,trim?String(v).trim():v]));
function setErrors(f,errs){
  $$(".f",f).forEach(w=>{const c=$("[name]",w);if(!c)return;const m=errs[c.name];$(".err",w).textContent=m||"";w.classList.toggle("bad",!!m)});
  const first=$(".bad input,.bad select,.bad textarea",f);first&&first.focus();
  return!Object.keys(errs).length;
}

/* ---------- auth & shell ---------- */
const NAV={
 admin:[["dashboard","grid","Dashboard"],["profile","user","Admin Profile"],["view-employee","users","View Employee"],["add-employee","plus","Add Employee"],["update-employee","edit","Update Employee"],["archive-employee","archive","Archive Employee"],["search-employee","search","Search Employee"],["generate-reports","file","Generate Reports"],["manage-users","lock","Manage User Accounts"],["process-request","inbox","Process Request"],["logout","logout","Logout"]],
 employee:[["dashboard","grid","Dashboard"],["profile","user","My Profile"],["view-record","file","View Own Record"],["print-record","printer","Print Record"],["submit-leave","send","Submit Leave"],["view-request","inbox","View Request"],["logout","logout","Logout"]]};

function initLogin(){
  const f=$("#lf"),err=m=>{const p=$("#lerr");p.textContent=m;p.hidden=false};
  const s0=session();if(s0)location.replace((s0.role==="admin"?"admin/":"employee/")+"dashboard.html");
  f.onsubmit=ev=>{ev.preventDefault();const v=clean(f,false);
    if(!v.username.trim()||!v.password)return err("Enter your username and password.");
    const u=data.users.find(x=>x.username.toLowerCase()===v.username.trim().toLowerCase()&&x.password===v.password);
    if(!u)return err("Incorrect username or password.");
    if(u.status!=="Active")return err("This account is archived. Please contact the HR administrator.");
    sessionStorage.setItem(SKEY,JSON.stringify({username:u.username,empId:u.empId,role:u.role,name:u.name||""}));
    location.href=(u.role==="admin"?"admin/":"employee/")+"dashboard.html"};  /* role is detected from the account */
  $("#reset").onclick=e=>{e.preventDefault();ask({title:"Reset demo data?",text:"All saved employees, accounts and requests will be replaced with the original sample data.",ok:"Reset",cls:"danger",onOk:()=>{localStorage.removeItem(KEY);location.reload()}})};
}
function boot(role,pages){
  const s=session();
  if(!s||s.role!==role){location.replace("../index.html");return}
  const page=document.body.dataset.page,label=NAV[role].find(n=>n[0]===page)[2];
  const emp=role==="employee"?getEmp(s.empId):null,name=emp?full(emp):s.name,sub=emp?emp.position:"Human Resources";
  document.title=label+" | ERMS";
  $("#root").innerHTML=`<aside class="sidebar"><div class="brand"><span class="logo">${icon("users",26)}</span><div><b>ERMS</b><small>EMPLOYEE<br>MANAGEMENT</small></div></div><p class="nl">MAIN MENU</p><nav>${NAV[role].map(([f,i,l])=>`<a href="${f}.html"${f===page?' class="active"':""}>${icon(i,18)}${l}</a>`).join("")}</nav><div class="sf">© 2026 ERMS<br>Management Portal</div></aside>
  <div class="main"><header class="top noprint"><div class="tl"><button class="burger" aria-label="Toggle menu">${icon("menu",20)}</button><span class="tt">${label}</span></div>
  <details class="um"><summary>${avatar(name)}<span><b>${esc(name)}</b><small>${esc(sub)}</small></span>${icon("chev",14)}</summary><div class="dd"><a href="profile.html">${role==="admin"?"Admin profile":"My profile"}</a><a href="logout.html">Logout</a></div></details></header>
  <main class="content" id="view"></main><footer class="noprint">Employee Record Management System</footer></div>`;
  $(".burger").onclick=()=>document.body.classList.toggle("toggle");
  pages[page]();
}
function logoutPage(){
  $("#view").innerHTML=`<div class="lo"><section class="panel"><div class="pb c"><div class="msym danger">${icon("logout",26)}</div><h2>Ready to log out?</h2><p class="muted">Your session will end on this device.</p><div class="mact"><a class="btn light" href="dashboard.html">Cancel</a><button class="btn danger" id="out">Logout</button></div></div></section></div>`;
  $("#out").onclick=()=>{sessionStorage.removeItem(SKEY);location.href="../index.html"};
}
function changePwd(){
  const u=data.users.find(x=>x.username===session().username);
  modal({title:"Change password",body:`<form id="pf" novalidate><div class="fg one">${fld("Current password","cur",{type:"password"})}${fld("New password","nw",{type:"password"})}${fld("Confirm new password","cf",{type:"password"})}</div><p class="hint">Use at least 6 characters.</p></form>`,
    actions:[{label:"Cancel",cls:"light"},{label:"Update password",onClick:el=>{
      const f=$("#pf",el),v=clean(f,false),e={};
      if(v.cur!==u.password)e.cur="Current password is incorrect";
      if(v.nw.length<6)e.nw="Use at least 6 characters";else if(v.nw===v.cur)e.nw="New password must be different";
      if(v.cf!==v.nw)e.cf="Passwords do not match";
      if(!setErrors(f,e))return false;
      u.password=v.nw;commit();done("Password updated","Your password was changed. Use it the next time you sign in.")}}]});
  $("#pf").onsubmit=e=>e.preventDefault();
}
