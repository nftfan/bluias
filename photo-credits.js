// The future loader should increment /bluiaCredits/{emailKey}/credits,
// preserving email, unlocked, models, albums and girlfriend relationships. A checkout click never changes the balance.
export function emailKey(email){
 return encodeURIComponent(email.trim().toLowerCase()).replace(/\./g,"%2E");
}
export function balanceOf(data){
 return Number.isSafeInteger(data?.credits)&&data.credits>=0?data.credits:0;
}
export function debitPhoto(data,key,when){
 if(!data||data.unlocked?.[key]===true||balanceOf(data)<10)return;
 return {...data,credits:data.credits-10,unlocked:{...data.unlocked,[key]:true},photoUnlockedAt:{...data.photoUnlockedAt,[key]:when}};
}
export function modelTag(tag){
 const first=typeof tag==="string"?tag.trim().replace(/^#+\s*/,"").replace(/\s+bluia$/i,"").toLowerCase():"";
 return /^[a-z]{2,40}$/.test(first)?first:"";
}
export const MODEL_PRICE=1000;
export const GIRLFRIEND_PRICE=100;
export function debitModel(data,name,post,when){
 const key=modelTag(name);
 if(!key||!data||data.models?.[key]||balanceOf(data)<MODEL_PRICE)return;
 return {...data,credits:data.credits-MODEL_PRICE,models:{...data.models,[key]:{name,post,paidCredits:MODEL_PRICE,unlockedAt:when}}};
}
export function addGirlfriend(data,name,post,when){
 const key=modelTag(name);
 if(!key||!data||data.girlfriends?.[key]||data.models?.[key]||balanceOf(data)<GIRLFRIEND_PRICE)return;
 return {...data,credits:data.credits-GIRLFRIEND_PRICE,girlfriends:{...(data.girlfriends||{}),[key]:{name,post,addedAt:when}}};
}
// Read existing purchases so owners keep their photos after album sales ended.
function previouslyPurchased(data,key,tag){
 const albums=data?.albums;
 return !!albums&&(!!albums[albumTag(tag)]||Object.values(albums).some(order=>order?.post===key));
}
function albumTotal(batches){
 // Timestamp-only entries were sold in sets of 20.
 return batches.reduce((sum,batch)=>sum+(batch?.photoCount??20),0);
}
function albumBatches(order){
 if(!order)return [];
 // Purchases made before repeat unlocks were introduced represent one set.
 const batches=Object.values(order.batches||{});
 return batches.length?batches:[order.unlockedAt||0];
}
export function purchasedAlbum(order){
 if(!order)return null;
 const photoCount=albumTotal(albumBatches(order));
 return {...order,photoCount,photos:Object.values(order.photos||{}).slice(0,photoCount)};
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
export function unlockedPhotos(pictures,account){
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
  const girlfriend=account?.girlfriends?.[modelTag(item.tag)];
  if(girlfriend)add(item,girlfriend.addedAt);
  const tagged=albums[albumTag(item.tag)];
  if(tagged)add(item,tagged.unlockedAt);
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
export function initPhotoCredits({db,ref,onValue,runTransaction,get,serverTimestamp,model=null,onAccountChange=null}){
 const el=id=>document.getElementById("credit-"+id);
 const panel=el("panel"),viewer=el("viewer"),form=el("login"),emailInput=el("email");
 const sessionKey="bluia.credit.email.v1";
 let user="",account=null,data=null,unsubscribe=null,pending=null,mode="",busy=false,generation=0;
 function applyAccount(value){
  data=value;
  if(value?.albums){
   const albums={};
   for(const [code,order] of Object.entries(value.albums)){
    if(order)albums[code]=purchasedAlbum(order);
   }
   data={...value,albums};
  }
 }
 const price="10 credits to unlock";
 function error(message=""){el("error").textContent=message;el("error").hidden=!message;}
 function setBusy(value){
  busy=value;
  for(const id of ["submit","switch","unlock","buy","logout","close"])el(id).disabled=value;
 }
 function owns(key,tag){return data?.unlocked?.[key]===true||previouslyPurchased(data,key,tag)||!!data?.models?.[modelTag(tag)]||!!data?.girlfriends?.[modelTag(tag)];}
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
  if(model)model.render(!!data?.models?.[modelTag(model.name)]||!!data?.girlfriends?.[modelTag(model.name)],data,user);
  el("account").title=user||"Log in with email";
  el("account").setAttribute("aria-label",user?"Account "+user:"Log in");
  el("count").textContent=balanceOf(data).toLocaleString("en-US")+" credits";
  document.querySelectorAll(".credit-photo").forEach(paint);
  if(panel.open&&mode!=="login"&&user)renderPanel();
  onAccountChange?.(user?data:null);
 }
 function renderPanel(){
  const signup=mode==="signup",login=mode==="login"||signup,unlock=mode==="unlock",pack=mode==="buy",accountMode=mode==="account";
  const isModel=pending?.kind==="model",isGirlfriend=pending?.kind==="girlfriend";
  const cost=isGirlfriend?GIRLFRIEND_PRICE:isModel?MODEL_PRICE:10;
  const credits=balanceOf(data);
  const already=isModel?!!data?.models?.[modelTag(pending.name)]:isGirlfriend?!!data?.girlfriends?.[modelTag(pending.name)]||!!data?.models?.[modelTag(pending.name)]:pending&&owns(pending.key,pending.tag);
  el("title").textContent=login?(signup?"Sign up with email":"Log in with email"):unlock?(isGirlfriend?"Add Girlfriend":isModel?"Unlock "+pending.name:"Unlock photo"):pack?"Buy credits":"Your account";
  form.hidden=!login;el("details").hidden=login;
  if(login){
   el("buy").hidden=true;
   el("submit").textContent=signup?"Sign up":"Login";
   el("switch").textContent=signup?"Already registered? Log in":"Sign up";
   return;
  }
  el("identity").textContent=user;
  el("summary").textContent="Your balance · "+credits.toLocaleString("en-US")+" credits";
  el("prompt").hidden=!unlock;
  const subject=isModel||isGirlfriend?pending.name:"This photo";
  let prompt="";
  if(already)prompt=isGirlfriend?"Already in your My Gallery.":isModel?"Model already unlocked.":"This photo is already unlocked.";
  else if(isGirlfriend)prompt=credits<cost?"Adding "+subject+" to My Gallery costs "+cost+" credits. You need "+(cost-credits)+" more.":"Add "+subject+" to your My Gallery for "+cost+" credits.";
  else if(credits<cost)prompt=subject+" costs "+cost.toLocaleString("en-US")+" credits. You need "+(cost-credits).toLocaleString("en-US")+" more.";
  else prompt=isModel?"Unlock all current and new photos of "+subject+" for 1,000 credits.":"Unlock this photo for 10 credits.";
  el("prompt").textContent=prompt;
  el("unlock").hidden=!unlock||(!already&&credits<cost);
  el("unlock").textContent=already?(isModel?"Done":isGirlfriend?"Already added":"View full photo"):isGirlfriend?"Add Girlfriend · "+cost+" credits":"Unlock for "+cost.toLocaleString("en-US")+" credits";
  el("buy").hidden=!unlock||already||credits>=cost;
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
  model.button.onclick=()=>{
   const key=modelTag(model.name);
   if(data?.girlfriends?.[key]||data?.models?.[key]){
    window.location.assign("/?gallery=my-gallery&section=girlfriends");
    return;
   }
   show("unlock",{kind:"girlfriend",name:model.name,post:model.post});
  };
  model.render(false,null,"");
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
  const girlfriendKey=item.kind==="girlfriend"?modelTag(item.name):"";
  if(item.kind==="model"&&data?.models?.[modelTag(item.name)]){panel.close();return;}
  if(item.kind==="girlfriend"&&(data?.girlfriends?.[girlfriendKey]||data?.models?.[girlfriendKey])){panel.close();return;}
  if(!item.kind&&owns(item.key,item.tag)){panel.close();view(item);return;}
  setBusy(true);error();
  try{
   const update=old=>{
    if(item.kind==="model")return debitModel(old,item.name,item.post,serverTimestamp());
    if(item.kind==="girlfriend")return addGirlfriend(old,item.name,item.post,serverTimestamp());
    const albumOrder=previouslyPurchased(old,item.key,item.tag),modelOrder=old?.models?.[modelTag(item.tag)];
    if(albumOrder||modelOrder)return;
    return debitPhoto(old,item.key,serverTimestamp());
   };
   const result=await runTransaction(account,update,{applyLocally:false});
   if(token!==generation)return;
   applyAccount(result.snapshot.val());refresh();
   if(item.kind==="model"){
    if(data?.models?.[modelTag(item.name)])panel.close();
    else error("Could not unlock this model. Check your balance and try again.");
    return;
   }
   if(item.kind==="girlfriend"){
    if(data?.girlfriends?.[girlfriendKey]||data?.models?.[girlfriendKey])panel.close();
    else error("Could not add "+item.name+". You need "+GIRLFRIEND_PRICE+" credits.");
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
