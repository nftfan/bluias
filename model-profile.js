import {initFanComments} from "/model-comments.js?v=20261217-3";
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getDatabase,ref,onValue,query,limitToLast} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
// Shared model profile logic. Set data-model-name, data-model-tag, data-model-index
// and data-model-cutoff on the page's main element. The tag is the first name.
const profile=document.querySelector("main[data-model-name]");
const name=profile.dataset.modelName;
const normalizeTag=value=>typeof value==="string"?value.trim().replace(/\s+/g," ").slice(0,40).toLocaleLowerCase():"";
const tag=normalizeTag(profile.dataset.modelTag||name.split(" ")[0]);
const index=Math.max(0,Number(profile.dataset.modelIndex)||0);
const modelKey=profile.dataset.modelKey||"";
const cutoff=Date.parse(profile.dataset.modelCutoff||"")||Infinity;
const config={apiKey:"AIzaSyAz1o6e_J275u_KF7JFgDE6eNsJPw6bOMU",authDomain:"jacobflyer-8c49c.firebaseapp.com",databaseURL:"https://jacobflyer-8c49c-default-rtdb.firebaseio.com",projectId:"jacobflyer-8c49c",storageBucket:"jacobflyer-8c49c.firebasestorage.app",messagingSenderId:"599616508590",appId:"1:599616508590:web:0dd3c27564668a6a30133f"};
const db=getDatabase(initializeApp(config));
let setCommentModel=()=>{};
try{setCommentModel=initFanComments(db);}catch(error){console.warn("Comments initialization failed",error);const status=document.querySelector(".fan-status");if(status)status.textContent="Comments are temporarily unavailable."; }
const R2_PUBLIC="https://pub-09d49e1729be4c218a60f330ac3b61b2.r2.dev/";
const photoIsValid=url=>typeof url==="string"&&url.length<2048&&/^https:\/\//.test(url)&&(url.startsWith(R2_PUBLIC)||/\.(?:png|jpe?g|webp|gif)(?:[?#]|$)/i.test(url));
const isModelTag=value=>/^models?(?: photos?)?$/i.test(normalizeTag(value));
const newest=(a,b)=>b.time-a.time||b.key.localeCompare(a.key);
const oldest=(a,b)=>a.time-b.time||a.key.localeCompare(b.key);
const feed=document.getElementById("feed"),avatar=document.getElementById("avatar"),avatarImg=document.getElementById("avatar-img"),cover=document.getElementById("cover-img"),placeholder=document.getElementById("placeholder"),viewer=document.getElementById("viewer"),fullPhoto=document.getElementById("full-photo"),subscription=document.getElementById("subscribe-dialog");
let dp=null,posts=[],loaded=false;
const sources={vee:null,pro:null};
const failed={vee:false,pro:false};
const coverStatus=document.getElementById("cover-status");
const coverFrame=cover.parentElement;
let coverUrl="",lastRender="";
function openSubscribe(){if(!subscription.open)subscription.showModal();}
document.getElementById("subscribe").addEventListener("click",openSubscribe);
document.getElementById("subscribe-close").addEventListener("click",()=>subscription.close());
subscription.addEventListener("click",e=>{if(e.target===subscription)subscription.close();});
function openStory(){const story=posts[0];if(!story)return;fullPhoto.src=story.url;fullPhoto.alt=name+" latest story";if(!viewer.open)viewer.showModal();}
avatar.addEventListener("click",openStory);
document.getElementById("close").addEventListener("click",()=>viewer.close());
viewer.addEventListener("click",e=>{if(e.target===viewer)viewer.close();});
viewer.addEventListener("close",()=>fullPhoto.removeAttribute("src"));
function lockIcon(){const crown=document.createElement("span");crown.className="lock-symbol";crown.setAttribute("aria-hidden","true");crown.textContent="♛";return crown;}
function lockedTile(post){
 const b=document.createElement("button");b.type="button";b.className="preview-tile locked-tile";b.setAttribute("aria-label","View "+name+" photo — subscribe");
 const img=document.createElement("img");img.src=post.url;img.alt=name+" photo";img.loading="lazy";img.decoding="async";img.addEventListener("error",()=>{img.hidden=true;b.setAttribute("aria-label","Photo unavailable — subscribe");});
 b.append(img,lockIcon());b.addEventListener("click",openSubscribe);return b;
}
function render(){
 const state=loaded?(failed.vee||failed.pro?"Could not load photos.":"No photos yet"):"Loading…";
 const signature=JSON.stringify(posts.length?posts.map(p=>[p.key,p.url]):[state]);
 if(signature===lastRender)return;
 lastRender=signature;feed.replaceChildren();
 if(!posts.length){const p=document.createElement("p");p.className="state";p.setAttribute("role","status");p.textContent=state;feed.append(p);return;}
 const grid=document.createElement("div");grid.className="preview-grid";
 posts.forEach((post,index)=>{const tile=lockedTile(post);if(index===0)tile.classList.add("latest-clear");else tile.classList.add("older-blurred");grid.append(tile);});
 feed.append(grid);
}
function refresh(){
 loaded=sources.vee!==null&&sources.pro!==null;const all=[...(sources.vee||[]),...(sources.pro||[])];
 // Wait for both sources before assigning the oldest portrait to avoid showing the wrong model.
 if(loaded){
  dp=modelKey?(all.find(p=>p.key===modelKey&&isModelTag(p.tag))||null):(all.filter(p=>isModelTag(p.tag)&&p.time<=cutoff).sort(oldest)[index]||null);
  if(dp&&dp.url!==coverUrl){coverUrl=dp.url;coverFrame.classList.remove("is-unavailable");coverStatus.textContent="Loading cover…";coverStatus.hidden=false;cover.src=dp.url;cover.hidden=false;avatarImg.src=dp.url;avatarImg.hidden=false;placeholder.hidden=true;}
  else if(!dp){coverUrl="";cover.hidden=true;cover.removeAttribute("src");avatarImg.hidden=true;avatarImg.removeAttribute("src");placeholder.hidden=false;coverStatus.hidden=false;coverStatus.textContent="Cover unavailable";coverFrame.classList.add("is-unavailable");}
 }
 setCommentModel(dp?.key||"");
 const seen=new Set(dp?[dp.url]:[]);
 posts=all.filter(p=>normalizeTag(p.tag)===tag).sort(newest).filter(p=>{if(seen.has(p.url))return false;seen.add(p.url);return true;});
 avatar.disabled=!posts.length;avatar.classList.toggle("has-story",posts.length>0);
 avatar.setAttribute("aria-label",posts.length?"View "+name+" latest story":name+" display photo — no story yet");
 avatar.title=posts.length?"View latest story":"No story yet";
 render();
}
cover.addEventListener("load",()=>{coverStatus.hidden=true;coverFrame.classList.remove("is-unavailable");});
cover.addEventListener("error",()=>{cover.hidden=true;coverStatus.hidden=false;coverStatus.textContent="Cover unavailable";coverFrame.classList.add("is-unavailable");});
avatarImg.addEventListener("error",()=>{avatarImg.hidden=true;placeholder.hidden=false;});
function receive(kind,snapshot){failed[kind]=false;const items=[];snapshot.forEach(child=>{const val=child.val();if(!val||typeof val!=="object")return;
 const postTag=normalizeTag(val.photoTag);if(!isModelTag(postTag)&&postTag!==tag)return;
 const url=val.photoUrl||val.imageUrl;if(!photoIsValid(url))return;
 items.push({key:kind+"-"+child.key,url,tag:postTag,time:typeof val.createdAt==="number"?val.createdAt:0,text:typeof val.text==="string"?val.text.trim():""});
 });sources[kind]=items;refresh();
}
function subscribe(kind,path){const source=ref(db,path);onValue(source,snap=>receive(kind,snap),()=>{onValue(query(source,limitToLast(300)),snap=>receive(kind,snap),()=>{failed[kind]=true;sources[kind]=[];refresh();});});}
render();
subscribe("vee","veeChatMessages");subscribe("pro","proChannelMedia");
setTimeout(()=>{for(const kind of Object.keys(sources)){if(sources[kind]===null){failed[kind]=true;sources[kind]=[];}}refresh();},15000);
