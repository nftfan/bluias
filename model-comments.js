import {ref,onValue,get,runTransaction,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import {getAuth,signInAnonymously} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const ROOT="bluiaFanCommentsV1",DAY=86400000;
const MARK="bluia-fan-last-day-v1",VISITOR="bluia-fan-visitor-v1";
const cleanCountry=value=>typeof value==="string"&&/^[A-Z]{2}$/.test(value)&&!["XX","ZZ","EU","UN"].includes(value)?value:"";
const flag=code=>cleanCountry(code)?String.fromCodePoint(...[...code].map(c=>127397+c.charCodeAt(0))):"";
const validComment=c=>c&&typeof c.modelKey==="string"&&typeof c.text==="string"&&c.text.trim()&&c.text.length<=300&&typeof c.createdAt==="number";
function unpack(snapshot){
 const all=[];snapshot.forEach(day=>day.forEach(slot=>{const c=slot.val();if(validComment(c))all.push(c);}));
 return all;
}
export function watchCommentCounts(db,callback){
 return onValue(ref(db,ROOT),snap=>{
  const counts=new Map();
  for(const c of unpack(snap))counts.set(c.modelKey,(counts.get(c.modelKey)||0)+1);
  callback(counts);
 },()=>callback(null));
}
async function country(){
 try{
  const response=await fetch("/cdn-cgi/trace",{cache:"no-store",signal:AbortSignal.timeout(2500)});
  if(response.ok){const code=(await response.text()).match(/^loc=([A-Z]{2})$/m)?.[1];if(cleanCountry(code))return code;}
 }catch{}
 try{
  const response=await fetch("https://api.country.is/",{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(4000)});
  if(response.ok)return cleanCountry((await response.json()).country);
 }catch{}
 return "";
}
async function visitor(db){
 try{
  const auth=getAuth(db.app);
  await auth.authStateReady();
  return (auth.currentUser|| (await signInAnonymously(auth)).user).uid;
 }catch(error){
  if(!["auth/operation-not-allowed","auth/admin-restricted-operation","auth/configuration-not-found"].includes(error.code))throw error;
  let id=localStorage.getItem(VISITOR);
  if(!/^browser_[a-f0-9]{32}$/.test(id||"")){
   id="browser_"+crypto.randomUUID().replace(/-/g,"");
   localStorage.setItem(VISITOR,id);
  }
  return id;
 }
}
export function initFanComments(db){
 const section=document.getElementById("fan-comments");
 if(!section)return ()=>{};
 const form=section.querySelector("form"),input=section.querySelector("textarea"),button=section.querySelector("button"),status=section.querySelector(".fan-status"),thread=section.querySelector(".fan-thread");
 let key=document.querySelector("main[data-model-name]")?.dataset.modelKey||"",all=[],ready=false,busy=false,offset=0,readFailed=false,clockReady=false;
 const today=()=>Math.floor((Date.now()+offset)/DAY)*DAY;
 function marked(){try{return localStorage.getItem(MARK)===String(today());}catch{return false;}}
 function state(){
  button.disabled=busy||!key||!ready||!clockReady||marked()||!input.value.trim();
  if(!busy){
   if(marked())status.textContent="You’ve already commented today.";
   else if(readFailed)status.textContent="Comments are temporarily unavailable.";
   else if(!ready||!clockReady)status.textContent="Connecting…";
   else status.textContent="One comment per day across all models.";
  }
 }
 function bubbleFor(c){
  const bubble=document.createElement("article");bubble.className="fan-bubble";
  const author=document.createElement("div");author.className="fan-author";author.textContent="Bluia Fan"+(flag(c.country)?" "+flag(c.country):"");
  const body=document.createElement("p");body.textContent=c.text;
  bubble.append(author,body);return bubble;
 }
 function render(){
  const comments=key?all.filter(c=>c.modelKey===key).sort((a,b)=>b.createdAt-a.createdAt):[];
  const fragment=document.createDocumentFragment();
  comments.forEach(c=>fragment.append(bubbleFor(c)));
  thread.replaceChildren(fragment);
  const chat=document.getElementById("chat-trigger"),badge=chat?.querySelector(".chat-notification"),recent=document.getElementById("chat-recent-comments"),recentThread=document.getElementById("chat-recent-thread");
  if(badge){badge.hidden=!ready||!key;badge.textContent=String(comments.length);}
  if(chat)chat.setAttribute("aria-label",ready&&key?"Open chat, "+comments.length+" fan comments":"Open chat");
  if(recent&&recentThread){
   recent.hidden=!ready||!key||!comments.length;
   recentThread.replaceChildren(...comments.slice(0,5).map(bubbleFor));
  }
 }
 section.hidden=false;
 onValue(ref(db,".info/serverTimeOffset"),snap=>{offset=Number(snap.val())||0;clockReady=true;state();},()=>{clockReady=true;state();});
 onValue(ref(db,ROOT),snap=>{all=unpack(snap);ready=true;readFailed=false;render();state();},()=>{ready=false;readFailed=true;render();state();});
 input.addEventListener("input",state);
 window.addEventListener("storage",e=>{if(e.key===MARK)state();});
 document.addEventListener("visibilitychange",state);
 setInterval(state,60000);
 form.addEventListener("submit",async e=>{
  e.preventDefault();
  const text=input.value.trim(),portrait=key;
  if(!text||text.length>300||!portrait||!ready||!clockReady||busy||marked())return;
  busy=true;button.disabled=true;status.textContent="Posting…";
  let resultMessage="";
  try{
   const uid=await visitor(db);
   const code=await country();
   const day=today();
   const slot=ref(db,ROOT+"/"+day+"/"+uid);
   const result=await runTransaction(slot,current=>current===null?{modelKey:portrait,text,country:code,dayStart:day,createdAt:serverTimestamp()}:undefined,{applyLocally:false});
   try{localStorage.setItem(MARK,String(day));}catch{}
   if(result.committed){input.value="";resultMessage="Comment posted.";}
   else resultMessage="You’ve already commented today.";
  }catch(error){
   resultMessage="Could not post your comment. Please try again.";
   console.warn("Bluia comment failed",error.code||error.message);
  }finally{busy=false;state();status.textContent=resultMessage;}
 });
 render();state();
 return nextKey=>{const next=nextKey||"";if(next===key)return;key=next;render();state();};
}
