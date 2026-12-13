import {initializeApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getDatabase,ref,onValue,query,limitToLast} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
// Shared model profile logic. Set data-model-name, data-model-tag, data-model-index
// and data-model-cutoff on the page's main element. The tag is the first name.
const profile=document.querySelector("main[data-model-name]");
const name=profile.dataset.modelName;
const normalizeTag=value=>typeof value==="string"?value.trim().replace(/\s+/g," ").slice(0,40).toLocaleLowerCase():"";
const tag=normalizeTag(profile.dataset.modelTag||name.split(" ")[0]);
const index=Math.max(0,Number(profile.dataset.modelIndex)||0);
const cutoff=Date.parse(profile.dataset.modelCutoff||"")||Infinity;
const config={apiKey:"AIzaSyAz1o6e_J275u_KF7JFgDE6eNsJPw6bOMU",authDomain:"jacobflyer-8c49c.firebaseapp.com",databaseURL:"https://jacobflyer-8c49c-default-rtdb.firebaseio.com",projectId:"jacobflyer-8c49c",storageBucket:"jacobflyer-8c49c.firebasestorage.app",messagingSenderId:"599616508590",appId:"1:599616508590:web:0dd3c27564668a6a30133f"};
const db=getDatabase(initializeApp(config));
const R2_PUBLIC="https://pub-09d49e1729be4c218a60f330ac3b61b2.r2.dev/";
const photoIsValid=url=>typeof url==="string"&&url.length<2048&&/^https:\/\//.test(url)&&(url.startsWith(R2_PUBLIC)||/\.(?:png|jpe?g|webp|gif)(?:[?#]|$)/i.test(url));
const isModelTag=value=>/^models?(?: photos?)?$/i.test(normalizeTag(value));
const newest=(a,b)=>b.time-a.time||b.key.localeCompare(a.key);
const oldest=(a,b)=>a.time-b.time||a.key.localeCompare(b.key);
const feed=document.getElementById("feed"),avatar=document.getElementById("avatar"),avatarImg=document.getElementById("avatar-img"),cover=document.getElementById("cover-img"),placeholder=document.getElementById("placeholder"),viewer=document.getElementById("viewer"),fullPhoto=document.getElementById("full-photo"),subscription=document.getElementById("subscribe-dialog");
let active="latest",dp=null,posts=[],loaded=false;
const sources={vee:null,pro:null};
function openSubscribe(){if(!subscription.open)subscription.showModal();}
document.getElementById("subscribe").addEventListener("click",openSubscribe);
document.getElementById("subscribe-close").addEventListener("click",()=>subscription.close());
subscription.addEventListener("click",e=>{if(e.target===subscription)subscription.close();});
function openStory(){const story=posts[0];if(!story)return;fullPhoto.src=story.url;fullPhoto.alt=name+" latest story";if(!viewer.open)viewer.showModal();}
avatar.addEventListener("click",openStory);
document.getElementById("close").addEventListener("click",()=>viewer.close());
viewer.addEventListener("click",e=>{if(e.target===viewer)viewer.close();});
viewer.addEventListener("close",()=>fullPhoto.removeAttribute("src"));
function lockIcon(){const lock=document.createElement("span");lock.className="lock-symbol";lock.setAttribute("aria-hidden","true");lock.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';return lock;}
function lockedTile(post){const b=document.createElement("button");b.type="button";b.className="preview-tile locked-tile";b.setAttribute("aria-label",post?"Locked photo — subscribe":"Locked gallery placeholder — subscribe");
 if(post){const img=document.createElement("img");img.src=post.url;img.alt="";img.loading="lazy";img.decoding="async";b.append(img);}
 const shade=document.createElement("span");shade.className="tile-shade";b.append(shade,lockIcon());b.addEventListener("click",openSubscribe);return b;
}
function lockedGrid(items,minimum=9){
 const section=document.createElement("section");section.setAttribute("aria-label","Locked gallery previews");
 const title=document.createElement("p");title.className="locked-caption";title.textContent="Locked gallery";section.append(title);
 const grid=document.createElement("div");grid.className="preview-grid";
 for(const item of items)grid.append(lockedTile(item));
 for(let i=items.length;i<minimum;i++)grid.append(lockedTile(null));
 section.append(grid);return section;
}
function galleryCard(){const card=document.createElement("div");card.className="gallery-card";const title=document.createElement("strong");title.textContent="Unlock the full gallery";const p=document.createElement("p");p.textContent="Explore the shared collection, latest updates and membership options.";const a=document.createElement("a");a.href="#subscribe";a.textContent="Subscribe to Bluia Sisters";a.addEventListener("click",e=>{e.preventDefault();openSubscribe();});card.append(title,p,a);return card;}
function latestPost(post){const article=document.createElement("article");article.className="today-post";
 const b=document.createElement("button");b.type="button";b.className="today-photo";b.setAttribute("aria-label","View photo — subscribe");const img=document.createElement("img");img.src=post.url;img.alt=name+" photo";img.loading="lazy";img.decoding="async";b.append(img,lockIcon());b.addEventListener("click",openSubscribe);article.append(b);
 if(post.text){const p=document.createElement("p");p.textContent=post.text;article.append(p);}
 if(post.time>0&&Number.isFinite(new Date(post.time).getTime())){const t=document.createElement("time");t.className="post-time";t.dateTime=new Date(post.time).toISOString();t.textContent=new Date(post.time).toLocaleString(undefined,{timeZone:"Europe/Brussels",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});article.append(t);}
 return article;
}
function render(){
 for(const b of profile.querySelectorAll("[data-tab]")){const selected=b.dataset.tab===active;b.setAttribute("aria-selected",String(selected));if(selected)feed.setAttribute("aria-labelledby",b.id);}
 feed.replaceChildren();
 if(active==="about"){const section=document.createElement("section");section.className="about-me-panel";const h=document.createElement("h2");h.textContent="About "+name.split(" ")[0];const p=document.createElement("p");p.textContent="Welcome to "+name+"’s personal photo gallery.";section.append(h,p);feed.append(section);}
 else if(active==="photos"){feed.append(lockedGrid(posts));}
 else{
  if(posts.length){const list=document.createElement("div");list.className="latest-list";for(const post of posts)list.append(latestPost(post));feed.append(list);}
  else{const p=document.createElement("p");p.className="state";p.setAttribute("role","status");p.textContent=loaded?"No posts yet.":"Loading latest posts…";feed.append(p);}
  // Keep the locked gallery section, but do not repeat the DP as filler.
  feed.append(lockedGrid([],9));
 }
 feed.append(galleryCard());
}
for(const button of profile.querySelectorAll("[data-tab]"))button.addEventListener("click",()=>{active=button.dataset.tab;render();});
function refresh(){
 if(sources.vee===null||sources.pro===null)return;
 loaded=true;const all=[...sources.vee,...sources.pro];
 dp=all.filter(p=>isModelTag(p.tag)&&p.time<=cutoff).sort(oldest)[index]||null;
 if(dp){cover.src=dp.url;cover.hidden=false;avatarImg.src=dp.url;avatarImg.hidden=false;placeholder.hidden=true;}
 else{cover.hidden=true;cover.removeAttribute("src");avatarImg.hidden=true;avatarImg.removeAttribute("src");placeholder.hidden=false;}
 const seen=new Set(dp?[dp.url]:[]);
 posts=all.filter(p=>normalizeTag(p.tag)===tag).sort(newest).filter(p=>{if(seen.has(p.url))return false;seen.add(p.url);return true;});
 avatar.disabled=!posts.length;avatar.classList.toggle("has-story",posts.length>0);
 avatar.setAttribute("aria-label",posts.length?"View "+name+" latest story":name+" display photo — no story yet");
 avatar.title=posts.length?"View latest story":"No story yet";
 render();
}
function receive(kind,snapshot){const items=[];snapshot.forEach(child=>{const val=child.val();if(!val||typeof val!=="object")return;
 const postTag=normalizeTag(val.photoTag);if(!isModelTag(postTag)&&postTag!==tag)return;
 const url=val.photoUrl||val.imageUrl;if(!photoIsValid(url))return;
 items.push({key:kind+"-"+child.key,url,tag:postTag,time:typeof val.createdAt==="number"?val.createdAt:0,text:typeof val.text==="string"?val.text.trim():""});
 });sources[kind]=items;refresh();
}
function subscribe(kind,path){const source=ref(db,path);onValue(source,snap=>receive(kind,snap),()=>{onValue(query(source,limitToLast(300)),snap=>receive(kind,snap),()=>{sources[kind]=[];refresh();});});}
render();
subscribe("vee","veeChatMessages");subscribe("pro","proChannelMedia");
