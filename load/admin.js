const config={apiKey:"AIzaSyAz1o6e_J275u_KF7JFgDE6eNsJPw6bOMU",authDomain:"jacobflyer-8c49c.firebaseapp.com",databaseURL:"https://jacobflyer-8c49c-default-rtdb.firebaseio.com",projectId:"jacobflyer-8c49c",storageBucket:"jacobflyer-8c49c.firebasestorage.app",messagingSenderId:"599616508590",appId:"1:599616508590:web:0dd3c27564668a6a30133f"};
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getDatabase,ref,get,runTransaction,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import {emailKey} from "/photo-credits.js?v=7";
import {albumRows,applyLoad} from "./ledger.js?v=2";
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
setInterval(()=>{if(!document.hidden)refresh();},60000);
refresh();
