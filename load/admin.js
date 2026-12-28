const config={apiKey:"AIzaSyAz1o6e_J275u_KF7JFgDE6eNsJPw6bOMU",authDomain:"jacobflyer-8c49c.firebaseapp.com",databaseURL:"https://jacobflyer-8c49c-default-rtdb.firebaseio.com",projectId:"jacobflyer-8c49c",storageBucket:"jacobflyer-8c49c.firebasestorage.app",messagingSenderId:"599616508590",appId:"1:599616508590:web:0dd3c27564668a6a30133f"};
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getDatabase,ref,get,runTransaction,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import {emailKey} from "/photo-credits.js?v=9";
import {albumRows,applyLoad} from "./ledger.js?v=4";
const db=getDatabase(initializeApp(config));
const $=id=>document.getElementById(id);
let requests=[],pending=null,loading=false,lastRetry=null,sequence=0;
const normalize=()=>$("email").value.trim().toLowerCase();
const target=email=>ref(db,"bluiaCredits/"+emailKey(email));
const fmt=n=>n.toLocaleString("en-US");
function feedback(msg,bad=false){$("feedback").textContent=msg;$("feedback").classList.toggle("bad",bad);}
function failure(e){
 return /permission|denied/i.test(e.message)?"Firebase denied this request.":e.message;
}
function masked(email){
 if(expanded)return email;
 const [name,domain]=email.split("@");
 return name.slice(0,2)+"…@"+(domain||"").slice(0,2)+"…";
}
let modelOrders=[];
function drawModels(){
 const q=$("modelSearch").value.trim().toLowerCase();
 const shown=modelOrders.filter(row=>(row.name+" "+row.email).toLowerCase().includes(q));
 $("modelCount").textContent=shown.length;
 $("modelEmpty").hidden=shown.length>0;
 $("modelEmpty").textContent=modelOrders.length?"No matching model unlocks.":"No models unlocked yet.";
 const fragment=document.createDocumentFragment();
 for(const row of shown){
  const tr=document.createElement("tr");
  for(const value of [row.time?new Date(row.time).toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"short"}):"—",masked(row.email),row.name,fmt(row.paid)]){
   const td=document.createElement("td");td.textContent=value;tr.append(td);
  }
  fragment.append(tr);
 }
 $("modelRows").replaceChildren(fragment);
}
$("modelSearch").oninput=drawModels;
function draw(){
 const q=$("search").value.trim().toLowerCase(),filter=$("filter").value;
 const shown=requests.filter(r=>(!filter||r.status===filter)&&(r.email+" "+r.code).toLowerCase().includes(q));
 $("count").textContent=shown.length;$("empty").hidden=!!shown.length;
 $("empty").textContent=requests.length?"No matching requests.":"No album requests yet.";
 const fragment=document.createDocumentFragment();
 for(const r of shown){
  const tr=document.createElement("tr");
  const cell=(value)=>{const td=document.createElement("td");td.textContent=value;tr.append(td);return td;};
  cell(r.time?new Date(r.time).toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"short"}):"—");
  cell(masked(r.email));const code=document.createElement("code");code.textContent=r.code;cell("").append(code);cell(r.count);cell(r.paid);
  const pill=document.createElement("span");pill.className="pill"+(r.status==="Delivered"?" done":"");pill.textContent=r.status==="Partial"?r.photos+" photos":r.status;cell("").append(pill);
  const copy=document.createElement("button");copy.textContent="Copy code";copy.onclick=async()=>{try{await navigator.clipboard.writeText(r.code);copy.textContent="Copied";setTimeout(()=>copy.textContent="Copy code",1400);}catch{copy.textContent="Select code to copy";}};
  cell("").append(copy);fragment.append(tr);
 }
 $("rows").replaceChildren(fragment);
}

async function refresh(){
 if(loading)return;
 const seq=++sequence;$("refresh").disabled=true;
 try{
  const snapshot=await get(ref(db,"bluiaCredits"));
  if(seq!==sequence)return;
  const accounts=snapshot.val()||{};
  if(expanded){
   const byEmail=new Map();
   for(const a of Object.values(accounts)){
    if(typeof a?.email!=="string")continue;
    const email=a.email.trim().toLowerCase();
    if(email)byEmail.set(email,{email,credits:a.credits??0});
   }
   $("copyStatus").textContent="";directory=[...byEmail.values()].sort((a,b)=>a.email.localeCompare(b.email));drawDirectory();
  }
  modelOrders=[];
  for(const account of Object.values(accounts)){
   if(typeof account?.email!=="string")continue;
   for(const order of Object.values(account.models||{})){
    if(typeof order?.name==="string")modelOrders.push({email:account.email,name:order.name,time:Number(order.unlockedAt)||0,paid:Number(order.paidCredits)||1000});
   }
  }
  modelOrders.sort((a,b)=>b.time-a.time);drawModels();
  requests=albumRows(accounts);draw();
  $("updated").textContent="Updated "+new Date().toLocaleTimeString()+" · Refreshes every minute";
  $("problem").textContent="";
 }catch(e){
  if(expanded)$("copyStatus").textContent="Could not load accounts. "+failure(e);
  $("problem").textContent="Could not read unlocks. "+failure(e);
  $("empty").hidden=true;$("modelEmpty").hidden=true;
 }finally{$("refresh").disabled=false;}
}
$("refresh").onclick=refresh;$("search").oninput=draw;$("filter").onchange=draw;
$("email").oninput=$("amount").oninput=()=>feedback("");
$("loadForm").onsubmit=async event=>{
 event.preventDefault();if(loading)return;
 const email=normalize(),amount=$("amount").valueAsNumber;
 $("review").disabled=true;feedback("");
 try{
  const old=(await get(target(email))).val();
  if(normalize()!==email||$("amount").valueAsNumber!==amount)return;
  const id=lastRetry?.email===email&&lastRetry.amount===amount?lastRetry.id:crypto.randomUUID();
  const next=applyLoad(old,email,amount,id,Date.now());
  if(old?.loads?.[id]){lastRetry=null;feedback("Previous load confirmed. Balance · "+fmt(old.credits)+" credits.");return;}
  pending={email,amount,id};
  $("reviewText").textContent=email+"\n"+(old?"Current balance · "+fmt(old.credits):"New account · 0 credits")+"\nAdd "+fmt(amount)+" credits → "+fmt(next.credits)+" credits";
  $("confirm").showModal();
 }catch(e){feedback(failure(e),true);}finally{$("review").disabled=false;}
};
$("cancel").onclick=()=>$("confirm").close();
$("confirm").oncancel=e=>{if(loading)e.preventDefault();};
$("add").onclick=async()=>{
 if(!pending||loading)return;
 loading=true;$("add").disabled=$("cancel").disabled=true;
 const {email,amount,id}=pending;
 try{
  lastRetry=pending;
  const result=await runTransaction(target(email),old=>applyLoad(old,email,amount,id,serverTimestamp()),{applyLocally:false});
  const saved=result.snapshot.val();
  if(!saved?.loads?.[id])throw Error("Unable to confirm this load.");
  lastRetry=null;
  feedback("Added "+fmt(amount)+" credits to "+email+". Balance · "+fmt(saved.credits)+" credits.");
 }catch(e){feedback(failure(e)+" Review the same email and amount to check the previous attempt.",true);}
 finally{pending=null;loading=false;$("confirm").close();$("add").disabled=$("cancel").disabled=false;}
};
let expanded=false,directory=[],matches=[],batch=null;
async function openLoader(input=""){
 let key=input.trim().split("#").pop()||location.hash.slice(1);
 if(location.hash)history.replaceState(null,"",location.pathname);
 try{key=key||sessionStorage.getItem("bluia-cm")||sessionStorage.getItem("bluia-em-preview")||""}catch{}
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key))),b=>b.toString(16).padStart(2,"0")).join("");
 if(!["a4e584b14c17956c18b212757a4be13d31cb39feee8caf4555e4585451df1ea7","a99f6cd33605633353c3f38fa984058b4bd61f74c500c6d054e1ddbe8af9cc79"].includes(hash)){
if(input)$("accessStatus").textContent="Link not recognized. Paste the complete private link.";return;}
 try{sessionStorage.setItem("bluia-cm",key)}catch{}
 expanded=true;
 $("directory").hidden=false;
 $("access").hidden=true;
 $("link").value="";
 $("copyStatus").textContent="Loading accounts…";
}
$("accessForm").onsubmit=async event=>{
 event.preventDefault();
 await openLoader($("link").value);
 if(expanded){await refresh();bulkMessage("");}
};
function setMode(bulk){
 $("singlePanel").hidden=bulk;$("bulkPanel").hidden=!bulk;
 $("single").setAttribute("aria-pressed",String(!bulk));$("bulk").setAttribute("aria-pressed",String(bulk));
}
$("single").onclick=()=>setMode(false);
$("bulk").onclick=()=>setMode(true);
async function copyEmails(value){
 try{await navigator.clipboard.writeText(value);$("copyStatus").textContent="Copied.";}
 catch{$("copyStatus").textContent="Select the email to copy it manually.";}
}
function drawDirectory(){
 const query=$("accountSearch").value.trim().toLowerCase();
 matches=directory.filter(r=>r.email.includes(query));
 $("accountCount").textContent=query?matches.length+" / "+directory.length:directory.length;
 $("copyAll").disabled=!matches.length;
 $("copyAll").textContent=query?"Copy results":"Copy all";
 const frag=document.createDocumentFragment();
 for(const r of matches){
  const row=document.createElement("tr"),button=document.createElement("button");
  row.insertCell().textContent=r.email;row.insertCell().textContent=fmt(r.credits);
  button.textContent="Copy";button.onclick=()=>copyEmails(r.email);
  row.insertCell().append(button);frag.append(row);
 }
 $("accountRows").replaceChildren(frag);
}
$("accountSearch").oninput=drawDirectory;
$("copyAll").onclick=()=>copyEmails(matches.map(r=>r.email).join("\n"));
function parseList(value,amount){
 const items=value.trim().toLowerCase().split(/[\s,;]+/).filter(Boolean);
 const emails=[...new Set(items)];
 const invalid=emails.filter(e=>e.length>254||!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(e)||emailKey(e).length>768);
 if(invalid.length)throw Error("Check these addresses before continuing: "+invalid.join(", "));
 if(!emails.length)throw Error("Enter at least one email.");
 if(!Number.isSafeInteger(amount)||amount<1||!Number.isSafeInteger(amount*emails.length))throw Error("Check the amount per email.");
 return {emails,amount,duplicates:items.length-emails.length};
}
function bulkMessage(message,bad=false){
 $("bulkStatus").textContent=message;$("bulkStatus").classList.toggle("bad",bad);
}
function reviewBatch(){
 const {emails,amount,duplicates}=batch;
 const known=new Set(directory.map(r=>r.email));
 $("bulkSummary").textContent=fmt(emails.length)+" unique emails × "+fmt(amount)+" credits each\nTotal · "+fmt(emails.length*amount)+" credits\n"+duplicates+" duplicates skipped. Missing accounts will be created.";
 const frag=document.createDocumentFragment();
 for(const email of emails){
  const li=document.createElement("li");li.textContent=email+(!expanded||known.has(email)?"":" · New account");frag.append(li);
 }
 $("bulkAdd").textContent=expanded?"Add credits":"Open directory";
 $("bulkList").replaceChildren(frag);$("bulkConfirm").showModal();
}
$("bulkForm").onsubmit=e=>{
 e.preventDefault();if(loading)return;
 try{
  const parsed=parseList($("emails").value,$("each").valueAsNumber);
  if(!batch?.retry)batch={...parsed,id:crypto.randomUUID()};
  reviewBatch();
 }catch(error){bulkMessage(error.message,true);}
};
$("retry").onclick=reviewBatch;
$("finish").onclick=()=>{
 if(!batch?.retry||loading)return;
 if(!window.confirm("Clear the retry list? Check balances before starting another load for these emails."))return;
 batch=null;$("bulkForm").reset();$("emails").readOnly=$("each").readOnly=$("bulkReview").disabled=false;
 $("finish").hidden=$("retry").hidden=true;bulkMessage("");
};
$("bulkCancel").onclick=()=>$("bulkConfirm").close();
function lockBatch(value){
 for(const id of ["each","emails","bulkReview","bulkAdd","single","bulk","retry"])$(id).disabled=value;
}
$("bulkAdd").onclick=async()=>{
 if(loading||!batch)return;
 if(!expanded){
  $("bulkConfirm").close();
  bulkMessage("Open the directory below to confirm this load. Your list is saved on this page.",true);
  $("link").focus();return;
 }
 const {emails,amount,id}=batch;
 loading=true;lockBatch(true);$("finish").hidden=true;$("bulkConfirm").close();
 let done=0,index=0;const failures=[];
 async function worker(){
  while(index<emails.length){
   const email=emails[index++];
   try{
    const result=await runTransaction(target(email),old=>applyLoad(old,email,amount,id,serverTimestamp()),{applyLocally:false});
    if(result.snapshot.val()?.loads?.[id]?.amount!==amount)throw Error("Unconfirmed");
   }catch{failures.push(email);}
   bulkMessage("Processed "+(++done)+" of "+emails.length+" emails…");
  }
 }
 await Promise.all(Array.from({length:Math.min(4,emails.length)},worker));
 loading=false;lockBatch(false);
 $("finish").hidden=$("retry").hidden=!failures.length;
 if(failures.length){
  batch={emails:failures,id,amount,duplicates:0,retry:true};
  $("emails").value=failures.join("\n");
  $("emails").readOnly=$("each").readOnly=$("bulkReview").disabled=true;
  bulkMessage((done-failures.length)+" confirmed. "+failures.length+" unconfirmed. Retry uses the same transaction ID to prevent double credits.",true);
 }else{
  bulkMessage("Confirmed "+fmt(amount)+" credits each for "+fmt(done)+" accounts.");
  $("emails").readOnly=$("each").readOnly=false;
  $("bulkForm").reset();batch=null;
 }
 refresh();
};

await openLoader();
setInterval(()=>{if(!document.hidden)refresh();},60000);
refresh();
