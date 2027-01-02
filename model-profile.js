import {initPhotoCredits,GIRLFRIEND_PRICE} from "/photo-credits.js?v=15";
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getDatabase,ref,onValue,query,limitToLast,get,runTransaction,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
// Model profiles show one cover portrait and account relationship controls.
const profile=document.querySelector("main[data-model-name]");
const name=profile.dataset.modelName;
const normalizeTag=value=>typeof value==="string"?value.trim().replace(/^#+\s*/,"").replace(/\s+/g," ").slice(0,40).toLocaleLowerCase():"";
const tag=normalizeTag(profile.dataset.modelTag||name.split(" ")[0]);
const modelKey=profile.dataset.modelKey||"";
const index=Math.max(0,Number(profile.dataset.modelIndex)||0);
const cutoff=Date.parse(profile.dataset.modelCutoff||"")||Infinity;
const config={apiKey:"AIzaSyAz1o6e_J275u_KF7JFgDE6eNsJPw6bOMU",authDomain:"jacobflyer-8c49c.firebaseapp.com",databaseURL:"https://jacobflyer-8c49c-default-rtdb.firebaseio.com",projectId:"jacobflyer-8c49c",storageBucket:"jacobflyer-8c49c.firebasestorage.app",messagingSenderId:"599616508590",appId:"1:599616508590:web:0dd3c27564668a6a30133f"};
const db=getDatabase(initializeApp(config));
const R2_PUBLIC="https://pub-09d49e1729be4c218a60f330ac3b61b2.r2.dev/";
const photoIsValid=url=>typeof url==="string"&&url.length<2048&&/^https:\/\//.test(url)&&(url.startsWith(R2_PUBLIC)||/\.(?:png|jpe?g|webp|gif)(?:[?#]|$)/i.test(url));
const isPortrait=value=>/^models?(?: photos?)?$/i.test(normalizeTag(value));
const isModelTag=value=>isPortrait(value)||normalizeTag(value)==="popular";
const oldest=(a,b)=>a.time-b.time||a.key.localeCompare(b.key);
const cover=document.getElementById("cover-img");
const coverStatus=document.getElementById("cover-status");
const coverFrame=cover.parentElement;
const sources={vee:null,pro:null};
let coverUrl="";
function renderCover(){
 if(sources.vee===null||sources.pro===null)return;
 const all=[...sources.vee,...sources.pro];
 const item=modelKey?all.find(post=>post.key===modelKey&&isModelTag(post.tag)):all.filter(post=>isPortrait(post.tag)&&post.time<=cutoff).sort(oldest)[index];
 if(item&&item.url!==coverUrl){
  coverUrl=item.url;coverFrame.classList.remove("is-unavailable");
  coverStatus.textContent="Loading cover…";coverStatus.hidden=false;
  cover.alt=name+" cover photo";cover.src=item.url;cover.hidden=false;
 }else if(!item){
  coverUrl="";cover.hidden=true;cover.removeAttribute("src");
  coverStatus.textContent="Cover unavailable";coverStatus.hidden=false;coverFrame.classList.add("is-unavailable");
 }
}
cover.addEventListener("load",()=>{coverStatus.hidden=true;coverFrame.classList.remove("is-unavailable");});
cover.addEventListener("error",()=>{cover.hidden=true;coverStatus.textContent="Cover unavailable";coverStatus.hidden=false;coverFrame.classList.add("is-unavailable");});
function receive(kind,snapshot){
 const items=[];
 snapshot.forEach(child=>{
  const value=child.val();if(!value||typeof value!=="object"||value.videoUrl)return;
  const postTag=normalizeTag(value.photoTag);
  if(!isModelTag(postTag))return;
  const url=value.photoUrl||value.imageUrl;if(!photoIsValid(url))return;
  items.push({key:kind+"-"+child.key,url,tag:postTag,time:typeof value.createdAt==="number"?value.createdAt:0});
 });
 sources[kind]=items;renderCover();
}
function subscribe(kind,path){
 const source=ref(db,path);
 onValue(source,snapshot=>receive(kind,snapshot),()=>{
  onValue(query(source,limitToLast(300)),snapshot=>receive(kind,snapshot),()=>{
   sources[kind]=[];renderCover();
  });
 });
}
subscribe("vee","veeChatMessages");
subscribe("pro","proChannelMedia");
setTimeout(()=>{
 if(sources.vee===null)sources.vee=[];
 if(sources.pro===null)sources.pro=[];
 renderCover();
},15000);
const button=document.getElementById("subscribe");
const label=document.getElementById("model-subscribe-label");
initPhotoCredits({db,ref,onValue,get,runTransaction,serverTimestamp,model:{
 name,post:modelKey||tag+"-bluia",button,
 render(isGirlfriend){
  button.disabled=isGirlfriend;
  button.setAttribute("aria-pressed",String(isGirlfriend));
  button.classList.toggle("is-girlfriend",isGirlfriend);
  label.textContent=isGirlfriend?"My Girlfriend":"Add Girlfriend · "+GIRLFRIEND_PRICE+" Credits";
  document.getElementById("model-subscription-action").hidden=false;
 }
}});
