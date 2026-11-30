"use strict";
const pages={};
const EH=["Employee ID","Full Name","Department","Position","Contact No.","Status","Actions"];
const empRows=l=>l.map(e=>[e.id,`<b>${esc(full(e))}</b>`,e.dept,esc(e.position),e.contact,pill(e.status),
  `<div class="acts">${ib("eye","view",e.id,"View")}${ib("edit","edit",e.id,"Edit")}${ib("archive","archive",e.id,"Archive","red")}</div>`]);
const nameOf=u=>u.role==="admin"?u.name:full(getEmp(u.empId));

function filt(list,q,cat){
  q=q.trim().toLowerCase();if(!q)return list;
  return list.filter(e=>{
    const m={"Employee ID":[e.id],"Full Name":[full(e)],Department:[e.dept],Position:[e.position],"Employment Status":[e.status]};
    return(m[cat]||[e.id,full(e),e.dept,e.position,e.status,e.contact,e.email]).some(v=>v.toLowerCase().includes(q));
  });
}
const detail=e=>dg([["Employee ID",e.id],["Full name",esc(full(e))],["Gender",e.gender],["Birth date",fmt(e.birth)],["Contact number",e.contact],["Email",esc(e.email)],["Department",e.dept],["Position",esc(e.position)],["Employment date",fmt(e.hired)],["Status",pill(e.status)],["Monthly salary",php(e.salary)],["Salary increase",php(e.increase)],["Leave credits",e.leave]]);
const showEmp=e=>modal({title:"Employee information",wide:true,body:detail(e),actions:[{label:"Close",cls:"light"},{label:"Edit record",onClick:()=>{location.href="update-employee.html?id="+e.id}}]});

function archiveEmp(e,refresh){
  ask({title:"Archive this employee?",text:`<b>${esc(full(e))}</b> (${e.id}) will be moved to the archive and their login account will be disabled. You can restore the record later.`,ok:"Archive",cls:"danger",
    onOk:()=>{e.archived=true;e.archivedOn=today();const u=userOf(e.id);if(u)u.status="Archived";commit();refresh();done("Employee archived",`${esc(full(e))} was moved to the archive.`)}});
}
function restoreEmp(e,refresh){
  ask({title:"Restore this employee?",text:`<b>${esc(full(e))}</b> will return to the active employee list and their account will be re-enabled.`,ok:"Restore",cls:"success",
    onOk:()=>{e.archived=false;e.archivedOn=null;const u=userOf(e.id);if(u)u.status="Active";commit();refresh();done("Employee restored",`${esc(full(e))} is active again.`)}});
}
function empAct(a,id,refresh){
  const e=getEmp(id);
  if(a==="view")showEmp(e);else if(a==="edit")location.href="update-employee.html?id="+id;else if(a==="archive")archiveEmp(e,refresh);else if(a==="restore")restoreEmp(e,refresh);
}

/* ---------- dashboard ---------- */
pages.dashboard=()=>{
  const A=active(),pend=data.requests.filter(r=>r.status==="Pending").length;
  const by=DEPTS.map(d=>[d,A.filter(e=>e.dept===d).length]);
  const top=Math.max(4,Math.ceil(Math.max(...by.map(x=>x[1]))/4)*4);
  const st=STATUSES.map(s=>A.filter(e=>e.status===s).length),tot=st[0]+st[1]+st[2];
  const p1=tot?st[0]/tot*100:0,p2=tot?p1+st[1]/tot*100:0;
  const grad=tot?`conic-gradient(#1f9d63 0 ${p1}%,#f0a020 ${p1}% ${p2}%,#d9534f ${p2}% 100%)`:"#e6edf5";
  const chart=`<div class="chart"><div class="yax">${[1,.75,.5,.25,0].map(k=>`<span>${top*k}</span>`).join("")}</div><div class="bars">${by.map(([d,n])=>`<div class="b"><i style="height:${n/top*160}px"><b>${n}</b></i><em>${d}</em></div>`).join("")}</div></div>`;
  const donut=`<div class="dn"><div class="donut" style="background:${grad}"><div><b>${st[0]}</b><span>Active</span></div></div><ul class="lg">${STATUSES.map((s,i)=>`<li><i style="background:${["#1f9d63","#f0a020","#d9534f"][i]}"></i>${s}<b>${st[i]}</b></li>`).join("")}</ul></div>`;
  $("#view").innerHTML=hero("users","Admin Dashboard","Overview of employee records and workforce activity")
   +`<div class="stats">${stat("users",A.length,"Total employees","view-employee.html","View details →","c1")}${stat("inbox",pend,"Pending requests","process-request.html","Review requests →","c2")}${stat("archive",data.employees.length-A.length,"Archived records","archive-employee.html","View archive →","c3")}${stat("building",new Set(A.map(e=>e.dept)).size,"Departments","generate-reports.html","Open reports →","c4")}</div>`
   +`<div class="g2">${panel(icon("bars",16)+" Employees by department",chart)}${panel(icon("activity",16)+" Employee status",donut)}</div>`
   +panel(icon("clock",16)+" Recent employee records",`<div id="list"></div>`,`<a class="chip" href="view-employee.html">View all employees →</a>`);
  const draw=()=>$("#list").innerHTML=table(EH,empRows([...active()].reverse().slice(0,5)));
  draw();delegate($("#list"),(a,id)=>empAct(a,id,pages.dashboard));
};

/* ---------- view / search ---------- */
pages["view-employee"]=()=>{
  $("#view").innerHTML=hero("users","View Employee Records","Browse employee information and record details")
   +panel("Employee records",`<div class="tb"><div class="sb"><input id="q" placeholder="Search by employee ID, name, department or position"></div><select id="st"><option value="">All status</option>${STATUSES.map(s=>`<option>${s}</option>`).join("")}</select></div><div id="list"></div>`,`<span class="count" id="cnt"></span>`);
  const draw=()=>{const l=filt(active(),$("#q").value,"").filter(e=>!$("#st").value||e.status===$("#st").value);
    $("#cnt").textContent=`${l.length} of ${active().length} employees`;
    $("#list").innerHTML=table(EH,empRows(l),"No employees match your search.")};
  $("#q").oninput=$("#st").onchange=draw;draw();delegate($("#list"),(a,id)=>empAct(a,id,draw));
};
pages["search-employee"]=()=>{
  const cats=["All categories","Employee ID","Full Name","Department","Position","Employment Status"];
  $("#view").innerHTML=hero("search","Search Employee","Find employees by ID, name, department, position or status")
   +panel("Search records",`<div class="tb"><div class="sb"><input id="q" placeholder="Type to search…"></div><select id="cat">${cats.map(c=>`<option>${c}</option>`).join("")}</select></div><div id="list"></div>`,`<span class="count" id="cnt"></span>`);
  const draw=()=>{const q=$("#q").value,l=filt(active(),q,$("#cat").value);
    $("#cnt").textContent=q.trim()?`${l.length} result${l.length===1?"":"s"}`:`${l.length} employees`;
    $("#list").innerHTML=table(EH,empRows(l),q.trim()?`No results for “${esc(q.trim())}”.`:"No employees yet.")};
  $("#q").oninput=$("#cat").onchange=draw;draw();delegate($("#list"),(a,id)=>empAct(a,id,draw));
};

/* ---------- add / update ---------- */
const empFields=(e={},edit=false)=>`
<div class="fs"><h3>Personal information</h3><div class="fg">
${fld("Employee ID","id",{value:e.id||nextId(),ro:edit})}${fld("First name","first",{value:e.first})}${fld("Last name","last",{value:e.last})}
${fld("Gender","gender",{opts:["Male","Female","Prefer not to say"],ph:"Select gender",value:e.gender})}
${fld("Birth date","birth",{type:"date",value:e.birth,max:today()})}${fld("Contact number","contact",{value:e.contact,ph:"09XX-XXX-XXXX"})}
${fld("Email address","email",{type:"email",value:e.email,wide:true,ph:"name@example.com"})}</div></div>
<div class="fs"><h3>Employment information</h3><div class="fg">
${fld("Department","dept",{opts:DEPTS,ph:"Select department",value:e.dept})}${fld("Position","position",{value:e.position,ph:"Job title"})}
${fld("Employment date","hired",{type:"date",value:e.hired,max:today()})}${fld("Employment status","status",{opts:STATUSES,value:e.status||"Active"})}
${fld("Monthly salary (₱)","salary",{type:"number",value:e.salary??"",min:0,step:"0.01",ph:"0.00"})}
${fld("Salary increase (₱)","increase",{type:"number",value:e.increase??0,min:0,step:"0.01",req:false})}</div></div>`;

function checkEmp(v,edit){
  const e={},need=(k,m)=>{if(!v[k])e[k]=m};
  need("first","Enter a first name");need("last","Enter a last name");need("gender","Select a gender");need("dept","Select a department");
  need("position","Enter a position");need("birth","Select the birth date");need("hired","Select the employment date");
  if(!edit){if(!/^EMP-\d{3,}$/.test(v.id))e.id="Use the format EMP-001";else if(getEmp(v.id))e.id="This employee ID already exists"}
  if(v.birth){if(v.birth>today())e.birth="Birth date can't be in the future";else if((Date.now()-new Date(v.birth))/315576e5<18)e.birth="Employee must be at least 18 years old"}
  if(v.hired&&v.hired>today())e.hired="Employment date can't be in the future";
  if(!/^09\d{2}-?\d{3}-?\d{4}$/.test(v.contact))e.contact="Enter a valid mobile number, e.g. 0917-123-4567";
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email))e.email="Enter a valid email address";
  else if(data.employees.some(x=>x.id!==v.id&&x.email.toLowerCase()===v.email.toLowerCase()))e.email="This email is already used by another employee";
  if(v.salary===""||+v.salary<0)e.salary="Enter the monthly salary";
  if(v.increase!==""&&+v.increase<0)e.increase="Must be 0 or more";
  return e;
}
function build(v,old={}){
  const d=v.contact.replace(/\D/g,"");
  return{...old,id:v.id,first:v.first,last:v.last,gender:v.gender,birth:v.birth,contact:`${d.slice(0,4)}-${d.slice(4,7)}-${d.slice(7)}`,email:v.email,
    dept:v.dept,position:v.position,hired:v.hired,status:v.status,salary:+v.salary,increase:+v.increase||0};
}
pages["add-employee"]=()=>{
  $("#view").innerHTML=hero("plus","Add Employee","Register a new employee in the employee directory")
   +panel("New employee",`<form id="f" novalidate>${empFields()}<div class="fa"><a class="btn light" href="view-employee.html">Cancel</a><button type="reset" class="btn outline" id="clr">Clear form</button><button class="btn">Save employee</button></div></form>`);
  const f=$("#f");
  $("#clr").onclick=e=>{e.preventDefault();$("#view").innerHTML="";pages["add-employee"]()};
  f.onsubmit=ev=>{ev.preventDefault();const v=clean(f);if(!setErrors(f,checkEmp(v,false)))return;
    ask({title:"Save employee record?",text:`Add <b>${esc(v.first+" "+v.last)}</b> to the employee directory? A login account will also be created for them.`,ok:"Save employee",
      onOk:()=>{const e=build(v,{leave:15,archived:false,archivedOn:null});data.employees.push(e);
        let u=uname(e),n=u,i=1;while(data.users.some(x=>x.username===n))n=u+(++i);
        data.users.push({empId:e.id,username:n,password:"employee123",role:"employee",status:"Active"});commit();
        done("Employee added",`<b>${esc(full(e))}</b> (${e.id}) is now in the directory.<br>Login: <b>${esc(n)}</b> / <b>employee123</b>`,
          [{label:"Add another",cls:"light",onClick:()=>{pages["add-employee"]()}},{label:"View employees",onClick:()=>{location.href="view-employee.html"}}])}})};
};
pages["update-employee"]=()=>{
  $("#view").innerHTML=hero("edit","Update Employee","Search for a record and edit its information")
   +panel("Find employee",`<div class="tb"><div class="sb"><input id="q" list="names" placeholder="Employee ID (e.g. EMP-001) or name"><datalist id="names">${active().map(e=>`<option value="${e.id}">${esc(full(e))}</option>`).join("")}</datalist></div><button class="btn" id="go">${icon("search",16)} Search employee</button></div>`)
   +`<div id="edit"></div>`;
  const load=e=>{
    $("#edit").innerHTML=panel("Employee information",`<form id="f" novalidate>${empFields(e,true)}<div class="fa"><a class="btn light" href="view-employee.html">Cancel</a><button class="btn">Update record</button></div></form>`,pill(e.status));
    const f=$("#f");
    f.onsubmit=ev=>{ev.preventDefault();const v=clean(f);v.id=e.id;if(!setErrors(f,checkEmp(v,true)))return;
      ask({title:"Update employee record?",text:`Save the changes made to <b>${esc(full(e))}</b> (${e.id})?`,ok:"Update record",
        onOk:()=>{Object.assign(e,build(v,e));commit();load(e);done("Record updated",`${esc(full(e))}'s information was saved.`)}})};
  };
  const find=()=>{const q=$("#q").value.trim().toLowerCase();if(!q)return toast("Enter an employee ID or name to search.","err");
    const m=active().filter(e=>e.id.toLowerCase()===q||full(e).toLowerCase().includes(q));
    if(!m.length){$("#edit").innerHTML="";return toast("No active employee matches your search.","err")}
    if(m.length===1)return load(m[0]);
    $("#edit").innerHTML=panel("Select an employee",table(["ID","Name","Department","Position",""],m.map(e=>[e.id,esc(full(e)),e.dept,esc(e.position),ib("edit","pick",e.id,"Edit this record")])));
    $("#edit").onclick=e=>{const b=e.target.closest("[data-act]");if(b)load(getEmp(b.dataset.id))}};
  $("#go").onclick=find;$("#q").onkeydown=e=>{if(e.key==="Enter")find()};
  const id=new URLSearchParams(location.search).get("id"),e=id&&getEmp(id);
  if(e&&!e.archived)load(e);
};

/* ---------- archive ---------- */
pages["archive-employee"]=()=>{
  $("#view").innerHTML=hero("archive","Archive Employee","Archive active employees and restore archived records")
   +panel("Archive an employee",`<div class="tb"><select id="pick">${active().map(e=>`<option value="${e.id}">${e.id} — ${esc(full(e))}</option>`).join("")}</select><button class="btn danger" id="arc">${icon("archive",16)} Archive employee</button></div>`)
   +panel("Archived records",`<div class="tb"><div class="sb"><input id="q" placeholder="Search archived employees"></div></div><div id="list"></div>`);
  const draw=()=>{
    const l=filt(data.employees.filter(e=>e.archived),$("#q").value,"");
    $("#list").innerHTML=table(["Employee ID","Full Name","Department","Position","Status","Date Archived","Actions"],
      l.map(e=>[e.id,`<b>${esc(full(e))}</b>`,e.dept,esc(e.position),pill(e.status),fmt(e.archivedOn),`<div class="acts">${ib("eye","view",e.id,"View")}${ib("restore","restore",e.id,"Restore","green")}</div>`]),"No archived records.");
    $("#pick").innerHTML=active().map(e=>`<option value="${e.id}">${e.id} — ${esc(full(e))}</option>`).join("");
  };
  $("#q").oninput=draw;draw();
  $("#arc").onclick=()=>{const e=getEmp($("#pick").value);e?archiveEmp(e,draw):toast("There are no active employees to archive.","err")};
  delegate($("#list"),(a,id)=>empAct(a,id,draw));
};

/* ---------- reports ---------- */
const REPORT_TYPES=["Employee Information Report","Department Report","Leave Summary Report","Employee Absence Report","Salary Report"];
function gen(type,dept,from,to){
  const inD=d=>(!from||d>=from)&&(!to||d<=to),dp=e=>dept==="All departments"||e.dept===dept;
  const E=active().filter(dp),R=data.requests.filter(r=>{const e=getEmp(r.empId);return e&&dp(e)&&inD(r.submitted)});
  if(type===REPORT_TYPES[0])return{heads:["Employee ID","Full name","Department","Position","Contact","Employment date","Status"],rows:E.filter(e=>inD(e.hired)).map(e=>[e.id,full(e),e.dept,e.position,e.contact,fmt(e.hired),e.status])};
  if(type===REPORT_TYPES[1])return{heads:["Department","Headcount","Active","On leave","Inactive","Average salary"],rows:DEPTS.filter(d=>dept==="All departments"||d===dept).map(d=>{const L=active().filter(e=>e.dept===d),c=s=>L.filter(e=>e.status===s).length;return[d,L.length,c("Active"),c("On Leave"),c("Inactive"),L.length?php(L.reduce((s,e)=>s+e.salary,0)/L.length):"—"]})};
  if(type===REPORT_TYPES[2])return{heads:["Request","Employee","Type","Dates","Days","Submitted","Status"],rows:R.map(r=>[r.id,full(getEmp(r.empId)),r.type,range(r.start,r.end),r.days,fmt(r.submitted),r.status])};
  if(type===REPORT_TYPES[3]){const m={};R.filter(r=>r.status==="Approved").forEach(r=>{const x=m[r.empId]=m[r.empId]||{n:0,d:0};x.n++;x.d+=r.days});
    return{heads:["Employee ID","Full name","Department","Approved leaves","Total days absent"],rows:Object.entries(m).map(([id,x])=>{const e=getEmp(id);return[id,full(e),e.dept,x.n,x.d]})}}
  return{heads:["Employee ID","Full name","Department","Position","Monthly salary","Increase","Total"],rows:E.map(e=>[e.id,full(e),e.dept,e.position,php(e.salary),php(e.increase),php(e.salary+e.increase)])};
}
pages["generate-reports"]=()=>{
  $("#view").innerHTML=hero("file","Generate Reports","Choose filters and generate a report from the current records")
   +panel("Report filters",`<form id="rf" novalidate><div class="fg">${fld("Type of report","type",{opts:REPORT_TYPES})}${fld("Department","dept",{opts:["All departments",...DEPTS]})}${fld("Start date","from",{type:"date",req:false})}${fld("End date","to",{type:"date",req:false})}</div><p class="hint">Date range applies to employment date (employee reports) or date submitted (leave reports). Department and salary reports use current records.</p><div class="fa"><button type="reset" class="btn light">Clear filters</button><button class="btn">Generate report</button></div></form>`,"","noprint")
   +`<div id="out"></div>`;
  const f=$("#rf");
  f.onsubmit=ev=>{ev.preventDefault();const v=clean(f);
    if(v.from&&v.to&&v.to<v.from)return setErrors(f,{to:"End date must be on or after the start date"});
    setErrors(f,{});const rep=gen(v.type,v.dept,v.from,v.to);
    $("#out").innerHTML=panel(esc(v.type),`<p class="muted small">Generated ${fmt(today())} · Department: ${esc(v.dept)} · Range: ${v.from||v.to?`${fmt(v.from)} to ${fmt(v.to)}`:"All dates"}</p>${table(rep.heads,rep.rows.map(r=>r.map(esc)),"No records match these filters.")}<p class="muted small">Total records: ${rep.rows.length}</p><div class="fa noprint"><button class="btn light" id="csv">${icon("download",16)} Export CSV</button><button class="btn" id="prt">${icon("printer",16)} Print / Save as PDF</button></div>`);
    $("#prt").onclick=()=>window.print();
    $("#csv").onclick=()=>{const t=[rep.heads,...rep.rows].map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(",")).join("\r\n");
      const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+t],{type:"text/csv"}));a.download=v.type.replace(/\s+/g,"-").toLowerCase()+".csv";a.click();toast("CSV file downloaded.")};
    toast("Report generated.");$("#out").scrollIntoView({behavior:"smooth"});
  };
};

/* ---------- manage users ---------- */
function editUser(u,refresh){
  modal({title:"Edit user account",body:`<form id="uf" novalidate><div class="fg">${fld("Employee ID","empId",{value:u.empId,ro:true})}${fld("Username","username",{value:u.username})}${fld("New password","pw",{type:"password",req:false,ph:"Leave blank to keep current"})}${fld("Confirm password","pw2",{type:"password",req:false})}${fld("Account status","status",{opts:["Active","Archived"],value:u.status,ro:u.role==="admin",wide:true})}</div></form>`,
   actions:[{label:"Cancel",cls:"light"},{label:"Save changes",onClick:el=>{
     const f=$("#uf",el),v=clean(f,false),e={},name=(v.username||"").trim();
     if(!/^[a-z0-9._-]{4,}$/i.test(name))e.username="At least 4 characters: letters, numbers, dot, dash or underscore";
     else if(data.users.some(x=>x!==u&&x.username.toLowerCase()===name.toLowerCase()))e.username="This username is already taken";
     if(v.pw){if(v.pw.length<6)e.pw="Use at least 6 characters";if(v.pw2!==v.pw)e.pw2="Passwords do not match"}
     if(!setErrors(f,e))return false;
     const s=session();if(s.username===u.username){s.username=name;sessionStorage.setItem(SKEY,JSON.stringify(s))}
     u.username=name;if(v.pw)u.password=v.pw;if(u.role!=="admin"){u.status=v.status;const em=getEmp(u.empId);if(em){em.archived=v.status==="Archived";em.archivedOn=em.archived?(em.archivedOn||today()):null}}
     commit();refresh();done("Account updated","The user account was saved.")}}]});
  $("#uf").onsubmit=e=>e.preventDefault();
}
pages["manage-users"]=()=>{
  $("#view").innerHTML=hero("lock","Manage User Accounts","Review and edit login accounts")+panel("User accounts",`<div class="tb"><div class="sb"><input id="q" placeholder="Search employee ID, name or username"></div></div><div id="list"></div>`);
  const draw=()=>{const q=$("#q").value.trim().toLowerCase();
    const L=data.users.filter(u=>!q||[u.empId,u.username,nameOf(u)].some(x=>x.toLowerCase().includes(q)));
    $("#list").innerHTML=table(["Emp ID","Name","Username","Role","Status","Actions"],L.map(u=>[u.empId,esc(nameOf(u)),esc(u.username),u.role==="admin"?"Administrator":"Employee",pill(u.status),
      `<div class="acts">${ib("edit","edit",u.username,"Edit account")}${u.role==="admin"?"":u.status==="Active"?ib("archive","toggle",u.username,"Archive account","red"):ib("restore","toggle",u.username,"Reactivate account","green")}</div>`]),"No accounts found.")};
  $("#q").oninput=draw;draw();
  delegate($("#list"),(a,name)=>{const u=data.users.find(x=>x.username===name);
    if(a==="edit")return editUser(u,draw);
    const on=u.status==="Active";
    ask({title:on?"Archive this account?":"Reactivate this account?",text:on?`<b>${esc(nameOf(u))}</b> will no longer be able to sign in.`:`<b>${esc(nameOf(u))}</b> will be able to sign in again.`,ok:on?"Archive":"Reactivate",cls:on?"danger":"success",
      onOk:()=>{u.status=on?"Archived":"Active";commit();draw();done(on?"Account archived":"Account reactivated",`${esc(nameOf(u))}'s account is now ${u.status.toLowerCase()}.`)}})});
};

/* ---------- requests ---------- */
function decide(r,status,rem,refresh){
  const e=getEmp(r.empId);
  if(status==="Approved"){
    if(e.leave<r.days){toast(`${full(e)} only has ${e.leave} leave credit(s) left.`,"err");return false}
    e.leave-=r.days;
  }
  r.status=status;r.remarks=rem;r.decided=today();commit();refresh();
  done(`Request ${status.toLowerCase()}`,`${esc(r.type)} for <b>${esc(full(e))}</b> was ${status.toLowerCase()}.`);
}
pages["process-request"]=()=>{
  $("#view").innerHTML=hero("inbox","Process Request","Review employee leave requests")
   +panel("Leave requests",`<div class="tb"><div class="sb"><input id="q" placeholder="Search employee ID, name or request type"></div><select id="st">${["All status","Pending","Approved","Rejected","Cancelled"].map(s=>`<option>${s}</option>`).join("")}</select></div><div id="list"></div>`);
  const draw=()=>{const q=$("#q").value.trim().toLowerCase(),s=$("#st").value;
    const L=[...data.requests].reverse().filter(r=>{const e=getEmp(r.empId);return(s==="All status"||r.status===s)&&(!q||[r.empId,full(e),r.type].some(x=>x.toLowerCase().includes(q)))});
    $("#list").innerHTML=table(["Request","Emp ID","Employee","Type","Dates","Days","Submitted","Status","Action"],
      L.map(r=>[r.id,r.empId,esc(full(getEmp(r.empId))),r.type,range(r.start,r.end),r.days,fmt(r.submitted),pill(r.status),
        `<div class="acts">${ib("eye","view",r.id,"View")}${r.status==="Pending"?ib("check","approve",r.id,"Approve","green")+ib("x","reject",r.id,"Reject","red"):""}</div>`]),"No requests found.")};
  const review=(r,status)=>{
    const e=getEmp(r.empId),ap=status==="Approved";
    modal({title:`${ap?"Approve":"Reject"} this request?`,center:true,ic:ap?"help":"alert",tone:ap?"success":"danger",
      body:`<p>${ap?`${r.days} leave credit(s) will be deducted from <b>${esc(full(e))}</b>.`:`The employee will see this decision.`}</p><div class="f" style="text-align:left;margin-top:14px"><label for="rr">Remarks <em>(optional)</em></label><textarea id="rr" placeholder="Message for the employee"></textarea></div>`,
      actions:[{label:"Cancel",cls:"light"},{label:ap?"Approve":"Reject",cls:ap?"success":"danger",onClick:el=>decide(r,status,$("#rr",el).value.trim(),draw)}]});
  };
  $("#q").oninput=$("#st").onchange=draw;draw();
  delegate($("#list"),(a,id)=>{
    const r=data.requests.find(x=>x.id===id),e=getEmp(r.empId),pend=r.status==="Pending";
    if(a==="approve")return review(r,"Approved");
    if(a==="reject")return review(r,"Rejected");
    modal({title:"Request details",wide:true,
      body:dg([["Employee",esc(full(e))],["Request type",r.type],["Dates",range(r.start,r.end)],["Working days",r.days],["Leave credits left",e.leave],["Status",pill(r.status)]])
        +`<div class="note"><span>Reason</span>${esc(r.reason)}</div>`+(r.remarks?`<div class="note"><span>Admin remarks</span>${esc(r.remarks)}</div>`:""),
      actions:pend?[{label:"Close",cls:"light"},{label:"Reject",cls:"danger",onClick:()=>{review(r,"Rejected")}},{label:"Approve",cls:"success",onClick:()=>{review(r,"Approved")}}]:[{label:"Close",cls:"light"}]});
  });
};

/* ---------- profile / logout ---------- */
pages.profile=()=>{
  const u=data.users.find(x=>x.username===session().username);
  $("#view").innerHTML=hero("user","Admin Profile","Your account and security settings")
   +panel("Administrator information",`<div class="ph">${avatar(u.name,"lg")}<div><h2>${esc(u.name)}</h2><p class="muted">${u.empId} · ${u.dept}</p></div><button class="btn" id="pw">${icon("key",16)} Change password</button></div>${dg([["Full name",esc(u.name)],["Department",u.dept],["Role","System Administrator"],["Email",esc(u.email)],["Username",esc(u.username)],["Status",pill(u.status)]])}`);
  $("#pw").onclick=changePwd;
};
pages.logout=logoutPage;
boot("admin",pages);
