const config={apiKey:"AIzaSyAz1o6e_J275u_KF7JFgDE6eNsJPw6bOMU",authDomain:"jacobflyer-8c49c.firebaseapp.com",databaseURL:"https://jacobflyer-8c49c-default-rtdb.firebaseio.com",projectId:"jacobflyer-8c49c",storageBucket:"jacobflyer-8c49c.firebasestorage.app",messagingSenderId:"599616508590",appId:"1:599616508590:web:0dd3c27564668a6a30133f"};
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,setPersistence,inMemoryPersistence} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {emailKey} from "/photo-credits.js?v=2";
import {albumRows,applyLoad} from "./ledger.js?v=1";
const auth=getAuth(initializeApp(config)),provider=new GoogleAuthProvider();
provider.addScope("https://www.googleapis.com/auth/firebase.database");
provider.addScope("https://www.googleapis.com/auth/userinfo.email");
provider.setCustomParameters({prompt:"select_account"});
const $=id=>document.getElementById(id);
let token="",accounts={},requests=[],pending=null,loading=false,session=0,lastRetry=null,sequence=0;
const normalize=()=>$("email").value.trim().toLowerCase();
const pathFor=email=>"bluiaCredits/"+encodeURIComponent(emailKey(email));
const fmt=n=>n.toLocaleString("en-US");
function feedback(msg,bad=false){$("feedback").textContent=msg;$("feedback").classList.toggle("bad",bad);}
function logout(){
 session++;sequence++;token="";accounts={};requests=[];pending=null;lastRetry=null;
 $("workspace").hidden=true;$("gate").hidden=false;$("exit").hidden=true;$("rows").replaceChildren();
 for(const id of ["hint","identity","feedback","authError","problem","reviewText","updated","count"])$(id).textContent="";
 $("confirm").close();$("loadForm").reset();$("search").value="";$("filter").value="";signOut(auth).catch(()=>{});
}
async function request(path,headers={},value){
 const current=session;
 if(!token)throw Error("Sign in again.");
 const response=await fetch(config.databaseURL+"/"+path+".json",{
  method:value===undefined?"GET":"PUT",cache:"no-store",referrerPolicy:"no-referrer",
  headers:{Authorization:"Bearer "+token,...headers},body:value===undefined?undefined:JSON.stringify(value)
 });
 if(current!==session)throw Error("Session changed.");
 if(response.status===401||response.status===403){logout();$("authError").textContent="Access denied or expired. Sign in with a Google account that administers this Firebase database.";throw Error("Administrator access required.");}
 if(!response.ok&&response.status!==412)throw Error("Firebase request failed ("+response.status+").");
 return response;
}
function hint(){
 const email=normalize(),account=accounts[emailKey(email)];
 $("hint").textContent=!email||!$("email").validity.valid?"":account?"Current balance · "+fmt(account.credits??0)+" credits":"New email · Confirm to create a credit account.";
}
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
  cell(r.email);const code=document.createElement("code");code.textContent=r.code;cell("").append(code);cell(r.paid);
  const pill=document.createElement("span");pill.className="pill"+(r.status==="Delivered"?" done":"");pill.textContent=r.status==="Partial"?r.photos+" photos":r.status;cell("").append(pill);
  const copy=document.createElement("button");copy.textContent="Copy email";copy.onclick=async()=>{try{await navigator.clipboard.writeText(r.email);copy.textContent="Copied";setTimeout(()=>copy.textContent="Copy email",1400);}catch{copy.textContent="Select email to copy";}};
  cell("").append(copy);fragment.append(tr);
 }
 $("rows").replaceChildren(fragment);
}
async function refresh(){
 if(!token||loading)return;
 const seq=++sequence;$("refresh").disabled=true;
 try{
  const result=await (await request("bluiaCredits")).json();
  if(seq!==sequence||!token)return;
  accounts=result||{};requests=albumRows(accounts);draw();hint();
  $("updated").textContent="Updated "+new Date().toLocaleTimeString()+" · Refreshes every minute";
  $("problem").textContent="";
 }catch(e){if(token){$("problem").textContent=e.message+" Use Refresh to try again.";$("empty").hidden=true;}}
 finally{$("refresh").disabled=false;}
}
$("login").onclick=async()=>{
 $("login").disabled=true;$("authError").textContent="";
 try{
  const result=await signInWithPopup(auth,provider);
  token=GoogleAuthProvider.credentialFromResult(result)?.accessToken||"";
  if(!token)throw Error("Google did not return an access token.");
  // A normal customer account cannot read database rules. Check admin permission before loading any accounts.
  const check=await request(".settings/rules");
  if(!check.ok||!(await check.json())?.rules)throw Error("Could not verify Firebase administrator access.");
  $("identity").textContent=result.user.email;$("exit").hidden=false;$("gate").hidden=true;$("workspace").hidden=false;
  await refresh();
 }catch(e){
  const description=$("authError").textContent||({"auth/unauthorized-domain":"Add this domain to Firebase Authentication’s authorized domains.","auth/operation-not-allowed":"Enable Google sign-in in Firebase Authentication.","auth/popup-blocked":"Allow popups and try signing in again.","auth/popup-closed-by-user":"Sign-in cancelled."}[e.code]||e.message);
  logout();$("authError").textContent=description;
 }finally{$("login").disabled=false;}
};
$("exit").onclick=logout;$("refresh").onclick=refresh;$("search").oninput=draw;$("filter").onchange=draw;
$("email").oninput=()=>{feedback("");hint();};$("amount").oninput=()=>feedback("");
$("loadForm").onsubmit=async event=>{
 event.preventDefault();if(loading||!token)return;
 const email=normalize(),amount=$("amount").valueAsNumber;
 $("review").disabled=true;feedback("");
 try{
  const old=await (await request(pathFor(email))).json();
  if(!token||normalize()!==email||$("amount").valueAsNumber!==amount)return;
  const id=lastRetry?.email===email&&lastRetry.amount===amount?lastRetry.id:crypto.randomUUID();
  const next=applyLoad(old,email,amount,id,Date.now());
  if(old?.loads?.[id]){lastRetry=null;feedback("Previous load confirmed. Balance · "+fmt(old.credits)+" credits.");await refresh();return;}
  pending={email,amount,id};
  $("reviewText").textContent=email+"\n"+(old?"Current balance · "+fmt(old.credits):"New account · 0 credits")+"\nAdd "+fmt(amount)+" credits → "+fmt(next.credits)+" credits";
  $("confirm").showModal();
 }catch(e){feedback(e.message,true);}finally{$("review").disabled=false;}
};
$("cancel").onclick=()=>$("confirm").close();
$("confirm").oncancel=e=>{if(loading)e.preventDefault();};
$("add").onclick=async()=>{
 if(!pending||loading||!token)return;
 loading=true;sequence++;$("add").disabled=$("cancel").disabled=true;
 const {email,amount,id}=pending,path=pathFor(email);
 try{
  let saved=null;
  for(let i=0;i<5;i++){
   const snapshot=await request(path,{"X-Firebase-ETag":"true"});
   const old=await snapshot.json(),etag=snapshot.headers.get("etag");
   if(!etag)throw Error("Firebase did not return a version. No change made.");
   if(old?.loads?.[id]){saved=old;break;}
   const next=applyLoad(old,email,amount,id,{".sv":"timestamp"});
   lastRetry={email,amount,id};
   const write=await request(path,{"if-match":etag,"Content-Type":"application/json"},next);
   if(write.status===412)continue;
   saved=await write.json();break;
  }
  if(!saved)throw Error("This balance changed. Review it again.");
  if(!token)return;
  lastRetry=null;
  accounts[emailKey(email)]=saved;hint();feedback("Added "+fmt(amount)+" credits to "+email+". Balance · "+fmt(saved.credits)+" credits.");
 }catch(e){if(token)feedback(e.message+(lastRetry?" Review the same email and amount to check the previous attempt.":""),true);}
 finally{pending=null;loading=false;$("confirm").close();$("add").disabled=$("cancel").disabled=false;if(token)await refresh();}
};
setInterval(()=>{if(!document.hidden&&token&&!$("workspace").hidden)refresh();},60000);
setPersistence(auth,inMemoryPersistence).then(()=>{$("login").disabled=false;}).catch(()=>{$("authError").textContent="Unable to initialize Google sign-in. Reload this page.";});
