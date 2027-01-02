import {initPhotoCredits,MODEL_PRICE,canSeeFace} from "/photo-credits.js?v=11";
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getDatabase,ref,onValue,query,limitToLast,get,runTransaction,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
// Shared model profile logic. Set data-model-name, data-model-tag, data-model-index
// and data-model-cutoff on the page's main element. The tag is the first name.
const profile=document.querySelector("main[data-model-name]");
const name=profile.dataset.modelName;
const normalizeTag=value=>typeof value==="string"?value.trim().replace(/^#+\s*/,"").replace(/\s+/g," ").slice(0,40).toLocaleLowerCase():"";
const tag=normalizeTag(profile.dataset.modelTag||name.split(" ")[0]);
const ownPhotoTag=value=>{const t=normalizeTag(value);return t===tag||t===normalizeTag(name);};
const index=Math.max(0,Number(profile.dataset.modelIndex)||0);
const modelKey=profile.dataset.modelKey||"";
const cutoff=Date.parse(profile.dataset.modelCutoff||"")||Infinity;
const config={apiKey:"AIzaSyAz1o6e_J275u_KF7JFgDE6eNsJPw6bOMU",authDomain:"jacobflyer-8c49c.firebaseapp.com",databaseURL:"https://jacobflyer-8c49c-default-rtdb.firebaseio.com",projectId:"jacobflyer-8c49c",storageBucket:"jacobflyer-8c49c.firebasestorage.app",messagingSenderId:"599616508590",appId:"1:599616508590:web:0dd3c27564668a6a30133f"};
const db=getDatabase(initializeApp(config));
const R2_PUBLIC="https://pub-09d49e1729be4c218a60f330ac3b61b2.r2.dev/";
const photoIsValid=url=>typeof url==="string"&&url.length<2048&&/^https:\/\//.test(url)&&(url.startsWith(R2_PUBLIC)||/\.(?:png|jpe?g|webp|gif)(?:[?#]|$)/i.test(url));
const isPortrait=value=>/^models?(?: photos?)?$/i.test(normalizeTag(value));
const newest=(a,b)=>b.time-a.time||b.key.localeCompare(a.key);
const isModelTag=value=>isPortrait(value)||normalizeTag(value)==="popular";
const oldest=(a,b)=>a.time-b.time||a.key.localeCompare(b.key);
const feed=document.getElementById("feed"),cover=document.getElementById("cover-img");
let dp=null,posts=[],loaded=false;
const sources={vee:null,pro:null};
const failed={vee:false,pro:false};
const coverStatus=document.getElementById("cover-status");
const coverFrame=cover.parentElement;
let coverUrl="",lastRender="";
function lockIcon(){
 const lock=document.createElement("span");lock.className="lock-symbol";lock.setAttribute("aria-hidden","true");
 lock.innerHTML='<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';return lock;
}
const button=document.getElementById("subscribe");
const label=document.getElementById("model-subscribe-label");
const description=document.getElementById("model-subscribe-description");
const viewer=document.getElementById("credit-viewer");
const faceButton=document.getElementById("face-reveal");
let owned=false,account=null,revealed=false;
function paintFace(){
 const popular=normalizeTag(dp?.tag)==="popular";
 const visible=popular||revealed;
 cover.classList.toggle("popular-portrait",popular);
 cover.classList.toggle("face-visible",visible);
 faceButton.hidden=visible||!dp||cover.hidden||!coverStatus.hidden;
}
function tile(post,i,clear){
 const b=document.createElement("button");b.type="button";
 b.className="preview-tile "+(clear?"model-open":"locked-tile older-blurred");
 b.setAttribute("aria-haspopup","dialog");
 if(!clear){
  b.append(lockIcon());
  b.setAttribute("aria-label","Unlock "+name+" photos for "+MODEL_PRICE.toLocaleString("en-US")+" credits");
  b.onclick=()=>button.click();
 }else{
  const img=document.createElement("img");img.alt=name+" photo "+(i+1);
  img.loading=i<3?"eager":"lazy";img.decoding="async";img.src=post.url;
  b.append(img);
  b.onclick=()=>{
   document.getElementById("credit-image-error").hidden=true;
   const full=document.getElementById("credit-full");full.hidden=false;full.alt=img.alt;full.src=post.url;
   viewer.showModal();
  };
 }
 return b;
}
function render(){
 const visible=owned?posts:posts.filter((p,i)=>((revealed||normalizeTag(dp?.tag)==="popular")&&i===0)||account?.unlocked?.[p.key]===true);
 const signature=JSON.stringify([owned,loaded,visible.map(p=>[p.key,p.url])]);
 if(signature===lastRender)return;
 lastRender=signature;feed.replaceChildren();
 feed.setAttribute("aria-label",name+(owned?" photos":" photo previews"));
 if(owned&&!visible.length){
  const message=document.createElement("p");message.className="model-empty";
  message.textContent=!loaded?"Loading photos…":failed.vee||failed.pro?"Could not load all photos. Refresh to try again.":"New photos of "+name+" will appear here.";
  feed.append(message);return;
 }
 const grid=document.createElement("div");grid.className="preview-grid";
 visible.forEach((post,i)=>grid.append(tile(post,i,true)));
 if(!owned)for(let i=visible.length;i<6;i++)grid.append(tile(null,i,false));
 feed.append(grid);
}
initPhotoCredits({db,ref,onValue,get,runTransaction,serverTimestamp,model:{
 name,post:modelKey||tag+"-bluia",button,faceButton,
 render(unlocked,current){
  const visible=canSeeFace(current,name);
  if((owned&&!unlocked)||(revealed&&!visible))viewer.close();
  revealed=visible;paintFace();
  owned=unlocked;account=current;button.disabled=owned;
  label.textContent=owned?"✓ Unlocked":"Unlock · "+MODEL_PRICE.toLocaleString("en-US")+" credits";
  description.textContent=owned?"You’ve unlocked current and new photos of "+name+".":"Unlock current and new photos of "+name+" · "+MODEL_PRICE.toLocaleString("en-US")+" credits.";
  document.getElementById("model-subscription-action").hidden=false;
  render();
 }
}});
function refresh(){
 loaded=sources.vee!==null&&sources.pro!==null;const all=[...(sources.vee||[]),...(sources.pro||[])];
 // Wait for both sources before assigning the oldest portrait to avoid showing the wrong model.
 if(loaded){
  dp=modelKey?(all.find(p=>p.key===modelKey&&isModelTag(p.tag))||null):(all.filter(p=>isPortrait(p.tag)&&p.time<=cutoff).sort(oldest)[index]||null);
  if(dp&&dp.url!==coverUrl){coverUrl=dp.url;coverFrame.classList.remove("is-unavailable");coverStatus.textContent="Loading cover…";coverStatus.hidden=false;cover.src=dp.url;cover.hidden=false;}
  else if(!dp){coverUrl="";cover.hidden=true;cover.removeAttribute("src");coverStatus.hidden=false;coverStatus.textContent="Cover unavailable";coverFrame.classList.add("is-unavailable");}
 }
 paintFace();
 const seen=new Set();
 posts=all.filter(p=>ownPhotoTag(p.tag)).sort(newest).filter(p=>{if(seen.has(p.url))return false;seen.add(p.url);return true;});
 render();
}
cover.addEventListener("load",()=>{coverStatus.hidden=true;paintFace();coverFrame.classList.remove("is-unavailable");});
cover.addEventListener("error",()=>{cover.hidden=true;paintFace();coverStatus.hidden=false;coverStatus.textContent="Cover unavailable";coverFrame.classList.add("is-unavailable");});
function receive(kind,snapshot){failed[kind]=false;const items=[];snapshot.forEach(child=>{const val=child.val();if(!val||typeof val!=="object"||val.videoUrl)return;
 const postTag=normalizeTag(val.photoTag);if(!isModelTag(postTag)&&!ownPhotoTag(postTag))return;
 const url=val.photoUrl||val.imageUrl;if(!photoIsValid(url))return;
 items.push({key:kind+"-"+child.key,url,tag:postTag,time:typeof val.createdAt==="number"?val.createdAt:0,text:typeof val.text==="string"?val.text.trim():""});
 });sources[kind]=items;refresh();
}
function subscribe(kind,path){const source=ref(db,path);onValue(source,snap=>receive(kind,snap),()=>{onValue(query(source,limitToLast(300)),snap=>receive(kind,snap),()=>{failed[kind]=true;sources[kind]=[];refresh();});});}
render();
subscribe("vee","veeChatMessages");subscribe("pro","proChannelMedia");
setTimeout(()=>{for(const kind of Object.keys(sources)){if(sources[kind]===null){failed[kind]=true;sources[kind]=[];}}refresh();},15000);
