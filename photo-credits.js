// The future loader should increment /bluiaCredits/{emailKey}/credits,
// preserving email, unlocked and albums. A checkout click never changes the balance.
export function emailKey(email){
 return encodeURIComponent(email.trim().toLowerCase()).replace(/\./g,"%2E");
}
export function balanceOf(data){
 return Number.isSafeInteger(data?.credits)&&data.credits>=0?data.credits:0;
}
const ACCESS_MS=60*86400000;
// Older purchases without a timestamp receive a full term from rollout.
const LEGACY_START=Date.UTC(2026,11,26,21);
function expiresAt(time){
 return (Number.isFinite(time)&&time>0?time:LEGACY_START)+ACCESS_MS;
}
function activeAccount(raw,now){
 if(!raw)return null;
 const active={...raw,unlocked:{},albums:{},models:{}};
 let next=Infinity;
 function include(time){
  const end=expiresAt(time);
  if(end<=now)return false;
  next=Math.min(next,end);
  return true;
 }
 for(const [key,value] of Object.entries(raw.unlocked||{})){
  if(value===true&&include(raw.photoUnlockedAt?.[key]))active.unlocked[key]=true;
 }
 for(const [key,order] of Object.entries(raw.models||{})){
  if(order&&include(order.unlockedAt))active.models[key]=order;
 }
 for(const [code,order] of Object.entries(raw.albums||{})){
  const current=activeAlbum(order,now);
  if(current){
   active.albums[code]=current;
   include(current.firstActiveAt);
  }
 }
 return {active,next};
}
export function debitPhoto(data,key,when,now=Date.now()){
 if(!data||(data.unlocked?.[key]===true&&expiresAt(data.photoUnlockedAt?.[key])>now)||balanceOf(data)<10)return;
 return {...data,credits:data.credits-10,unlocked:{...data.unlocked,[key]:true},photoUnlockedAt:{...data.photoUnlockedAt,[key]:when}};
}
export function modelTag(tag){
 const first=typeof tag==="string"?tag.trim().replace(/^#+\s*/,"").replace(/\s+bluia$/i,"").toLowerCase():"";
 return /^[a-z]{2,40}$/.test(first)?first:"";
}
export function debitModel(data,name,post,when,now=Date.now()){
 const key=modelTag(name);
 if(!key||!data||(data.models?.[key]&&expiresAt(data.models[key].unlockedAt)>now)||balanceOf(data)<1000)return;
 return {...data,credits:data.credits-1000,models:{...data.models,[key]:{name,post,paidCredits:1000,unlockedAt:when}}};
}
const BATCH_SIZE=20;
function albumBatches(order){
 return order?Array.from(order.batches||[order.unlockedAt||LEGACY_START]):[];
}
export function activeAlbum(order,now=Date.now()){
 const batches=albumBatches(order);
 const live=batches.map(time=>expiresAt(time)>now);
 const times=batches.filter((_,i)=>live[i]);
 if(!times.length)return null;
 // Each group of 20 private delivery slots follows its own purchase date.
 const photos=Object.values(order.photos||{}).filter((_,i)=>live[Math.floor(i/BATCH_SIZE)]);
 return {...order,photos,photoCount:times.length*BATCH_SIZE,firstActiveAt:Math.min(...times)};
}
export function debitAlbum(data,code,post,when,now=Date.now(),expectedCount=0){
 if(!/^[A-Z]{4}$/.test(code)||balanceOf(data)<500)return;
 const old=data.albums?.[code],batches=albumBatches(old);
 const count=batches.filter(time=>expiresAt(time)>now).length*BATCH_SIZE;
 // Reject stale confirmations, including a retry after another tab paid.
 if(count!==expectedCount)return;
 const slot=batches.findIndex(time=>expiresAt(time)<=now);
 batches[slot<0?batches.length:slot]=when;
 const order={...old,code,post:old?.post||post,paidCredits:(old?.paidCredits??(old?500:0))+500,unlockedAt:when,batches};
 return {...data,credits:data.credits-500,albums:{...data.albums,[code]:order}};
}
export function albumTag(value){
 const tag=typeof value==="string"?value.trim().replace(/^#+\s*/,"").toUpperCase():"";
 return /^[A-Z]{4}$/.test(tag)?tag:"";
}
export function albumPhotoUrl(value){
 if(typeof value!=="string"||value.length>=2048)return "";
 try{
  const u=new URL(value);
  if(u.protocol!=="https:"||u.username||u.password)return "";
  return u.hostname==="pub-09d49e1729be4c218a60f330ac3b61b2.r2.dev"||/\.(?:png|jpe?g|webp|gif)$/i.test(u.pathname)?u.href:"";
 }catch{return "";}
}
export function unlockedPhotos(pictures,account,codeIndex){
 const byUrl=new Map(),albums=account?.albums||{};
 const stamp=value=>Number.isFinite(value)&&value>0?value:0;
 function add(item,when){
  const url=albumPhotoUrl(item.url);
  if(!url)return;
  const unlockedAt=stamp(when)||stamp(item.time);
  const old=byUrl.get(url);
  if(!old||unlockedAt>old.unlockedAt)byUrl.set(url,{...item,url,unlockedAt});
 }
 for(const item of pictures){
  if(item.videoUrl)continue;
  if(account?.unlocked?.[item.key]===true)add(item,account.photoUnlockedAt?.[item.key]);
  const model=account?.models?.[modelTag(item.tag)];
  if(model)add(item,model.unlockedAt);
  const tagged=albums[albumTag(item.tag)];
  if(tagged)add(item,tagged.unlockedAt);
  const code=codeIndex.get(item.key),album=code&&albums[code];
  if(album&&(!album.post||album.post===item.key))add(item,album.unlockedAt);
 }
 for(const [code,order] of Object.entries(albums)){
  if(!/^[A-Z]{4}$/.test(code)||!order)continue;
  if(order.post){
   const cover=pictures.find(p=>p.key===order.post&&!p.videoUrl);
   if(cover)add(cover,order.unlockedAt);
  }
  for(const [index,url] of Object.entries(order.photos||{})){
   add({key:"album-"+code+"-"+index,url,time:0,tag:code},order.unlockedAt);
  }
 }
 return [...byUrl.values()].sort((a,b)=>b.unlockedAt-a.unlockedAt||b.time-a.time);
}
export function initPhotoCredits({db,ref,onValue,runTransaction,get,serverTimestamp,album=null,model=null,onAccountChange=null}){
 const el=id=>document.getElementById("credit-"+id);
 const panel=el("panel"),viewer=el("viewer"),form=el("login"),emailInput=el("email");
 const sessionKey="bluia.credit.email.v1";
 let user="",account=null,data=null,unsubscribe=null,pending=null,mode="",busy=false,generation=0;
 let raw=null,offset=0,timer,nextExpiry=Infinity;
 const now=()=>Date.now()+offset;
 function applyAccount(value){
  clearTimeout(timer);
  if(now()>=nextExpiry)viewer?.close();
  raw=value;
  const state=activeAccount(value,now());
  data=state?.active||null;
  nextExpiry=state?.next??Infinity;
  if(Number.isFinite(nextExpiry)){
   timer=setTimeout(checkExpiry,Math.min(2147483647,Math.max(1,nextExpiry-now())));
  }
 }
 function checkExpiry(){
  if(!raw)return;
  applyAccount(raw);
  refresh();
 }
 onValue(ref(db,".info/serverTimeOffset"),snap=>{
  offset=Number(snap.val())||0;
  checkExpiry();
 });
 document.addEventListener("visibilitychange",()=>{if(!document.hidden&&now()>=nextExpiry)checkExpiry();});
 window.addEventListener("pageshow",()=>{if(now()>=nextExpiry)checkExpiry();});
 const price="10 credits to unlock";
 function error(message=""){el("error").textContent=message;el("error").hidden=!message;}
 function setBusy(value){
  busy=value;
  for(const id of ["submit","switch","unlock","buy","logout","close"])el(id).disabled=value;
 }
 function owns(key,tag){return data?.unlocked?.[key]===true||!!data?.albums?.[albumTag(tag)]||!!data?.models?.[modelTag(tag)];}
 function paint(button){
  const unlocked=owns(button.dataset.creditKey,button.dataset.creditTag);
  button.classList.toggle("preview-clear",unlocked);
  if(!unlocked)button.classList.remove("revealing");
  button.setAttribute("aria-label",unlocked?"View full photo":price);
 }
 function refresh(){
  const short=user.split("@")[0];
  el("email-label").textContent=user?short.slice(0,6)+"…@"+user.split("@")[1].split(".")[0].slice(0,4):"Login";
  el("signup").hidden=!!user;
  if(model)model.render(!!data?.models?.[modelTag(model.name)],data);
  if(album)album.render(!!data?.albums?.[album.code],data?.albums?.[album.code]);
  el("account").title=user||"Log in with email";
  el("account").setAttribute("aria-label",user?"Account "+user:"Log in");
  el("count").textContent=balanceOf(data).toLocaleString("en-US")+" credits";
  document.querySelectorAll(".credit-photo").forEach(paint);
  if(panel.open&&mode!=="login"&&user)renderPanel();
  onAccountChange?.(user?data:null);
 }
 function renderPanel(){
  const signup=mode==="signup",login=mode==="login"||signup,unlock=mode==="unlock",pack=mode==="buy",accountMode=mode==="account";
  const isModel=pending?.kind==="model",isAlbum=pending?.kind==="album",cost=isModel?1000:isAlbum?500:10;
  if(isAlbum&&unlock&&pending.count===undefined)pending.count=data?.albums?.[pending.code]?.photoCount||0;
  const quantity=pending?.count?"20 more photos":"20 photos";
  const credits=balanceOf(data),already=isModel?!!data?.models?.[modelTag(pending.name)]:isAlbum?false:pending&&owns(pending.key,pending.tag);
  el("title").textContent=login?(signup?"Sign up with email":"Log in with email"):unlock?(isModel?"Unlock "+pending.name:isAlbum?"Unlock "+quantity:"Unlock photo"):pack?"Buy credits":"Your account";
  form.hidden=!login;el("details").hidden=login;
  if(login){
   el("submit").textContent=signup?"Sign up":"Login";
   el("switch").textContent=signup?"Already registered? Log in":"Sign up";
   return;
  }
  el("identity").textContent=user;
  el("summary").textContent="Your balance · "+credits.toLocaleString("en-US")+" credits";
  el("prompt").hidden=!unlock;
  const subject=isModel?pending.name:isAlbum?"Album "+pending.code+" · "+quantity:"This photo";
  el("prompt").textContent=already?(isModel?"Model already unlocked.":"This photo is already unlocked."):
   credits<cost?subject+" costs "+cost.toLocaleString("en-US")+" credits for 60 days. You need "+(cost-credits).toLocaleString("en-US")+" more.":
   isModel?"Unlock current and new photos of "+subject+" for 60 days for 1,000 credits.":isAlbum?subject+" · 500 credits for 60 days.":"Unlock this photo for 60 days for 10 credits.";
  el("unlock").hidden=!unlock||(!already&&credits<cost);
  el("unlock").textContent=already?(isAlbum||isModel?"Done":"View full photo"):"Unlock for "+cost.toLocaleString("en-US")+" credits";
  el("buy").hidden=pack;el("buy").classList.toggle("secondary",unlock&&(credits>=cost||!!already));
  el("pack").hidden=!pack;el("logout").hidden=!accountMode;
  const checkout=new URL("https://buy.stripe.com/8x2cMXcE8aXQ2CJejJbAs0e");
  checkout.searchParams.set("prefilled_email",user);
  el("checkout").href=checkout.href;
 }
 let destination="account";
 function show(next,item=null,authMode="login"){
  pending=item;destination=next;mode=user?next:authMode;
  error();renderPanel();
  if(!panel.open)panel.showModal();
  if(!user)emailInput.focus();
 }
 function clearSession(){
  generation++;unsubscribe?.();unsubscribe=null;account=null;applyAccount(null);user="";
  try{localStorage.removeItem(sessionKey);}catch{}
  emailInput.value="";viewer?.close();refresh();
 }
 async function signIn(email,restore=false){
  if(busy)return;
  const token=++generation;
  setBusy(true);error();
  try{
   const target=ref(db,"bluiaCredits/"+emailKey(email));
   const signup=!restore&&mode==="signup";
   const snapshot=signup?(await runTransaction(target,old=>old===null?{email,credits:0}:undefined,{applyLocally:false})).snapshot:await get(target);
   if(token!==generation)return;
   applyAccount(snapshot.val());
   if(!data){
    if(restore){try{localStorage.removeItem(sessionKey);}catch{}}
    if(!restore||panel.open){mode="signup";renderPanel();error("No account found. Select Sign up to create one.");}
    return;
   }
   if(!data||data.email!==email)throw Error("Account unavailable");
   unsubscribe?.();user=email;account=target;
   try{localStorage.setItem(sessionKey,email);}catch{}
   unsubscribe=onValue(target,snap=>{
    if(token!==generation)return;
    const value=snap.val();
    if(value?.email!==email){clearSession();panel.close();return;}
    applyAccount(value);refresh();
   },()=>{
    if(token!==generation)return;
    clearSession();show("account");error("Could not read your credits. Please log in again.");
   });
   refresh();
   if(panel.open){
    if(destination==="account")panel.close();
    else {mode=destination;renderPanel();}
   }
  }catch{
   if(token!==generation)return;
   applyAccount(null);user="";account=null;refresh();
   if(!restore||panel.open)error("Could not load your account. Please try again.");
  }finally{setBusy(false);}
 }
 function view(item){
  if(!owns(item.key,item.tag))return;
  el("image-error").hidden=true;el("full").hidden=false;
  el("full").src=item.url;viewer.showModal();
 }
 if(viewer){
 el("full").onerror=()=>{el("full").hidden=true;el("image-error").hidden=false;};
 el("viewer-close").onclick=()=>viewer.close();
 viewer.addEventListener("close",()=>el("full").removeAttribute("src"));
 }
 el("account").onclick=()=>show("account");
 el("signup").onclick=()=>show("account",null,"signup");
 el("switch").onclick=()=>show(destination,pending,mode==="signup"?"login":"signup");
 if(model){
  model.button.onclick=()=>show("unlock",{kind:"model",name:model.name,post:model.post});
  model.render(false,null);
 }
 if(album){
  album.button.onclick=()=>show("unlock",{kind:"album",code:album.code,post:album.post});
  album.render(false);
 }
 el("balance").onclick=()=>show("buy");
 el("close").onclick=()=>panel.close();
 panel.addEventListener("cancel",event=>{if(busy)event.preventDefault();});
 panel.addEventListener("close",()=>{pending=null;error();});
 el("logout").onclick=()=>{panel.close();clearSession();};
 el("buy").onclick=()=>show("buy");
 form.onsubmit=event=>{event.preventDefault();signIn(emailInput.value.trim().toLowerCase());};
 el("unlock").onclick=async()=>{
  if(!pending||!account||busy)return;
  const item=pending,token=generation;
  if(item.kind==="model"&&data?.models?.[modelTag(item.name)]){panel.close();return;}
  if(!item.kind&&owns(item.key,item.tag)){panel.close();view(item);return;}
  setBusy(true);error();
  try{
   const isAlbum=item.kind==="album";
   const update=old=>{
    const time=now();
    if(item.kind==="model")return debitModel(old,item.name,item.post,serverTimestamp(),time);
    if(isAlbum)return debitAlbum(old,item.code,item.post,serverTimestamp(),time,item.count);
    const albumOrder=old?.albums?.[albumTag(item.tag)],modelOrder=old?.models?.[modelTag(item.tag)];
    if((albumOrder&&expiresAt(albumOrder.unlockedAt)>time)||(modelOrder&&expiresAt(modelOrder.unlockedAt)>time))return;
    return debitPhoto(old,item.key,serverTimestamp(),time);
   };
   const result=await runTransaction(account,update,{applyLocally:false});
   if(token!==generation)return;
   applyAccount(result.snapshot.val());refresh();
   if(item.kind==="model"){
    if(data?.models?.[modelTag(item.name)])panel.close();
    else error("Could not unlock this model. Check your balance and try again.");
    return;
   }
   if(isAlbum){
    if(result.committed)panel.close();
    else {show("unlock",{kind:"album",code:item.code,post:item.post});error("Your balance or album changed. Review the new total before confirming.");}
    return;
   }
   if(!owns(item.key,item.tag)){error("Unable to unlock. Check your balance and try again.");return;}
   panel.close();
   if(result.committed){
    for(const button of document.querySelectorAll(".credit-photo")){
     if(button.dataset.creditKey!==item.key)continue;
     button.classList.add("revealing");
     setTimeout(()=>button.classList.remove("revealing"),800);
    }
   }else view(item);
  }catch{error("Could not confirm the unlock. Please try again.");}
  finally{setBusy(false);}
 };
 let saved="";
 try{saved=localStorage.getItem(sessionKey)||"";}catch{}
 if(saved&&saved.length<=254&&/^[^\s@]+@[^\s@]+$/.test(saved))signIn(saved,true);
 return function createCreditPhoto(post){
  const button=document.createElement("button");button.type="button";button.className="preview-tile credit-photo";
  button.dataset.creditKey=post.key;button.dataset.creditTag=post.tag||"";button.setAttribute("aria-haspopup","dialog");
  const img=document.createElement("img");img.alt="";img.loading="lazy";img.decoding="async";img.src=post.url;
  const label=document.createElement("span");label.className="locked-preview-label";label.textContent=price;
  button.append(img,label);paint(button);
  button.onclick=()=>owns(post.key,post.tag)?view(post):show("unlock",post);
  return button;
 };
}
