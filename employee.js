"use strict";
const pages={};
const me=()=>getEmp(session().empId);
const mine=()=>data.requests.filter(r=>r.empId===me().id).sort((a,b)=>b.submitted.localeCompare(a.submitted)||b.id.localeCompare(a.id));
const personal=e=>[["Employee ID",e.id],["First name",esc(e.first)],["Last name",esc(e.last)],["Gender",e.gender],["Birth date",fmt(e.birth)],["Contact number",e.contact],["Email address",esc(e.email)]];
const employment=e=>[["Department",e.dept],["Position",esc(e.position)],["Employment date",fmt(e.hired)],["Employment status",pill(e.status)],["Username",esc(session().username)]];

pages.dashboard=()=>{
  const e=me(),R=mine(),c=s=>R.filter(r=>r.status===s).length;
  $("#view").innerHTML=hero("grid","Employee Dashboard",`Welcome back, ${esc(e.first)}. Here is your personal overview.`)
   +`<div class="stats">${stat("leaf",e.leave,"Leave credits remaining","view-request.html","View requests →","c2")}${stat("clock",c("Pending"),"Pending requests","view-request.html","Track status →","c3")}${stat("check",c("Approved"),"Approved requests","view-request.html","View details →","c1")}${stat("x",c("Rejected"),"Rejected requests","view-request.html","View details →","c4")}</div>`
   +`<div class="g2">${panel("My employment summary",dg([["Employee ID",e.id],["Department",e.dept],["Position",esc(e.position)],["Employment date",fmt(e.hired)],["Status",pill(e.status)],["Email",esc(e.email)]]),`<a class="chip" href="view-record.html">Full record →</a>`)}
   ${panel("Recent activity",R.length?`<ul class="feed">${R.slice(0,4).map(r=>`<li><div><b>${esc(r.type)}</b><small>${range(r.start,r.end)} · submitted ${fmt(r.submitted)}</small></div>${pill(r.status)}</li>`).join("")}</ul>`:`<p class="muted">No leave requests yet.</p>`)}</div>`;
};
pages.profile=()=>{
  const e=me();
  $("#view").innerHTML=hero("user","My Profile","Your personal and employment information")
   +panel("Profile",`<div class="ph">${avatar(full(e),"lg")}<div><h2>${esc(full(e))}</h2><p class="muted">${e.id} · ${esc(e.position)}</p></div><button class="btn" id="pw">${icon("key",16)} Change password</button></div><div class="fs"><h3>Personal information</h3>${dg(personal(e))}</div><div class="fs"><h3>Employment information</h3>${dg(employment(e))}</div>`);
  $("#pw").onclick=changePwd;
};
pages["view-record"]=()=>{
  const e=me();
  $("#view").innerHTML=hero("file","View Own Record","Your official employee record")
   +panel("Employee record",`<div class="fs"><h3>Personal information</h3>${dg(personal(e))}</div><div class="fs"><h3>Employment information</h3>${dg([...employment(e),["Leave credits",e.leave]])}</div><div class="fa"><a class="btn" href="print-record.html">${icon("printer",16)} Print record</a></div>`);
};
pages["print-record"]=()=>{
  const e=me();
  $("#view").innerHTML=hero("printer","Print Employee Record","Print-friendly copy of your employee information")
   +`<section class="sheet"><div class="pt"><span class="logo">${icon("users",26)}</span><div><h2>EMPLOYEE RECORD</h2><p class="muted small">Employee Record Management System</p></div></div>
   <div class="ph">${avatar(full(e),"lg")}<div><h2>${esc(full(e))}</h2><p class="muted">Employee ID: ${e.id}</p></div></div>
   <h3>Personal details</h3>${dg(personal(e).slice(1))}<h3 style="margin-top:24px">Employment details</h3>${dg(employment(e).slice(0,4))}
   <p class="muted small" style="margin-top:28px">Generated on ${fmt(today())}</p></section>
   <div class="fa noprint"><a class="btn light" href="view-record.html">Back</a><button class="btn" id="prt">${icon("printer",16)} Print record</button></div>`;
  $("#prt").onclick=()=>window.print();
};
pages["submit-leave"]=()=>{
  const e=me();
  $("#view").innerHTML=hero("send","Submit Leave Request","Complete the form to file a leave request")
   +panel("Leave request form",`<form id="f" novalidate><div class="fg">${fld("Leave type","type",{opts:LEAVE_TYPES,ph:"Select leave type"})}${fld("Working days","days",{ro:true,ph:"Calculated from the dates",req:false})}${fld("Start date","start",{type:"date"})}${fld("End date","end",{type:"date"})}${fld("Reason","reason",{type:"textarea",wide:true,ph:"Briefly explain the reason for your leave"})}</div>
   <div class="note">You have <b>${e.leave}</b> leave credit(s). Weekends are not counted.</div><div class="fa"><a class="btn light" href="dashboard.html">Cancel</a><button type="reset" class="btn outline" id="clr">Clear form</button><button class="btn">Submit request</button></div></form>`);
  const f=$("#f"),calc=()=>{const s=f.start.value,en=f.end.value;f.days.value=s&&en&&en>=s?bizDays(s,en):""};
  f.start.onchange=f.end.onchange=calc;$("#clr").onclick=()=>setTimeout(calc);
  f.onsubmit=ev=>{ev.preventDefault();const v=clean(f),er={};calc();v.days=+f.days.value||0;
    if(!v.type)er.type="Select a leave type";
    if(!v.start)er.start="Select the start date";else if(["Vacation Leave","Personal Leave"].includes(v.type)&&v.start<today())er.start="This leave type can't start in the past";
    if(!v.end)er.end="Select the end date";else if(v.start&&v.end<v.start)er.end="End date must be on or after the start date";
    if(!er.start&&!er.end){if(v.days<1)er.end="The selected dates have no working days";
      else if(v.days>e.leave)er.end=`You only have ${e.leave} leave credit(s) left`;
      else if(mine().some(r=>["Pending","Approved"].includes(r.status)&&!(v.end<r.start||v.start>r.end)))er.start="These dates overlap with another request"}
    if(v.reason.length<10)er.reason="Please give a short reason (at least 10 characters)";
    if(!setErrors(f,er))return;
    ask({title:"Submit leave request?",text:`${esc(v.type)} for <b>${range(v.start,v.end)}</b> (${v.days} working day${v.days>1?"s":""}) will be sent to HR for review.`,ok:"Submit request",
      onOk:()=>{const id=nextReq();data.requests.push({id,empId:e.id,type:v.type,start:v.start,end:v.end,days:v.days,reason:v.reason,submitted:today(),status:"Pending",remarks:""});commit();
        done("Request submitted",`Your request <b>${id}</b> is now pending approval.`,[{label:"Submit another",cls:"light",onClick:()=>{pages["submit-leave"]()}},{label:"View requests",onClick:()=>{location.href="view-request.html"}}])}})};
};
pages["view-request"]=()=>{
  $("#view").innerHTML=hero("inbox","View Request","Track the status of your submitted leave requests")
   +panel("My leave requests",`<div class="tb"><div class="sb"><input id="q" placeholder="Search leave type or date"></div><select id="st">${["All status","Pending","Approved","Rejected","Cancelled"].map(s=>`<option>${s}</option>`).join("")}</select></div><div id="list"></div>`);
  const draw=()=>{const q=$("#q").value.trim().toLowerCase(),s=$("#st").value;
    const L=mine().filter(r=>(s==="All status"||r.status===s)&&(!q||(r.type+" "+range(r.start,r.end)+" "+fmt(r.submitted)).toLowerCase().includes(q)));
    $("#list").innerHTML=table(["Leave Type","Date Range","Days","Date Submitted","Status","Details"],L.map(r=>[r.type,range(r.start,r.end),r.days,fmt(r.submitted),pill(r.status),ib("eye","view",r.id,"View details")]),"No leave requests found.")};
  $("#q").oninput=$("#st").onchange=draw;draw();
  delegate($("#list"),(a,id)=>{const r=data.requests.find(x=>x.id===id),pend=r.status==="Pending";
    modal({title:"Leave request details",wide:true,body:dg([["Request",r.id],["Leave type",r.type],["Date range",range(r.start,r.end)],["Working days",r.days],["Date submitted",fmt(r.submitted)],["Status",pill(r.status)]])+`<div class="note"><span>Reason</span>${esc(r.reason)}</div>${r.remarks?`<div class="note"><span>HR remarks</span>${esc(r.remarks)}</div>`:""}`,
      actions:[{label:"Close",cls:"light"},...(pend?[{label:"Cancel request",cls:"danger",onClick:()=>{ask({title:"Cancel this request?",text:"HR will no longer review it. This can't be undone.",ok:"Cancel request",cls:"danger",onOk:()=>{r.status="Cancelled";commit();draw();done("Request cancelled","Your leave request was cancelled.")}})}}]:[])]})});
};
pages.logout=logoutPage;
boot("employee",pages);
