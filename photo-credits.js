// The future loader should increment /bluiaCredits/{emailKey}/credits,
// preserving email, unlocked and albums. A checkout click never changes the balance.
export function emailKey(email){
 return encodeURIComponent(email.trim().toLowerCase()).replace(/\./g,"%2E");
}
export function balanceOf(data){
 return Number.isSafeInteger(data?.credits)&&data.credits>=0?data.credits:0;
}
export function debitPhoto(data,key){
 if(!data||data.unlocked?.[key]===true||balanceOf(data)<10)return;
 return {...data,credits:data.credits-10,unlocked:{...data.unlocked,[key]:true}};
}
export function debitAlbum(data,code,post,when){
 if(!/^[A-Z]{4}$/.test(code)||!data||data.albums?.[code]||balanceOf(data)<500)return;
 return {...data,credits:data.credits-500,albums:{...data.albums,[code]:{code,post,paidCredits:500,unlockedAt:when}}};
}
export function initPhotoCredits({db,ref,onValue,runTransaction,get,serverTimestamp,album=null}){
 const el=id=>document.getElementById("credit-"+id);
 const panel=el("panel"),viewer=el("viewer"),form=el("login"),emailInput=el("email");
 const sessionKey="bluia.credit.email.v1";
 let user="",account=null,data=null,unsubscribe=null,pending=null,mode="",busy=false,generation=0;
 const price="10 credits to unlock";
 function error(message=""){el("error").textContent=message;el("error").hidden=!message;}
 function setBusy(value){
  busy=value;
  for(const id of ["submit","switch","unlock","buy","logout","close"])el(id).disabled=value;
 }
 function owns(key){return data?.unlocked?.[key]===true;}
 function paint(button){
  const unlocked=owns(button.dataset.creditKey);
  button.classList.toggle("preview-clear",unlocked);
  if(!unlocked)button.classList.remove("revealing");
  button.setAttribute("aria-label",unlocked?"View full photo":price);
 }
 function refresh(){
  const short=user.split("@")[0];
  el("email-label").textContent=user?short.slice(0,6)+"…@"+user.split("@")[1].split(".")[0].slice(0,4):"Login";
  el("signup").hidden=!!user;
  if(album)album.render(!!data?.albums?.[album.code],data?.albums?.[album.code]);
  el("account").title=user||"Log in with email";
  el("account").setAttribute("aria-label",user?"Account "+user:"Log in");
  el("count").textContent=balanceOf(data).toLocaleString("en-US")+" credits";
  document.querySelectorAll(".credit-photo").forEach(paint);
  if(panel.open&&mode!=="login"&&user)renderPanel();
 }
 function renderPanel(){
  const signup=mode==="signup",login=mode==="login"||signup,unlock=mode==="unlock",pack=mode==="buy",accountMode=mode==="account";
  const isAlbum=pending?.kind==="album",cost=isAlbum?500:10;
  const credits=balanceOf(data),already=isAlbum?!!data?.albums?.[pending.code]:pending&&owns(pending.key);
  el("title").textContent=login?(signup?"Sign up with email":"Log in with email"):unlock?(isAlbum?"Unlock full Album":"Unlock photo"):pack?"Buy credits":"Your account";
  form.hidden=!login;el("details").hidden=login;
  if(login){
   el("submit").textContent=signup?"Sign up":"Login";
   el("switch").textContent=signup?"Already registered? Log in":"Sign up";
   return;
  }
  el("identity").textContent=user;
  el("summary").textContent="Your balance · "+credits.toLocaleString("en-US")+" credits";
  el("prompt").hidden=!unlock;
  const subject=isAlbum?"Album "+pending.code:"This photo";
  el("prompt").textContent=already?(isAlbum?"Album already unlocked.":"You already own this photo."):
   credits<cost?subject+" costs "+cost+" credits. You need "+(cost-credits)+" more.":
   isAlbum?subject+" costs 500 credits. Photos take 5 minutes to 24 hours to appear.":"Unlock this photo for 10 credits. You can reopen it for free.";
  el("unlock").hidden=!unlock||(!already&&credits<cost);
  el("unlock").textContent=already?(isAlbum?"Done":"View full photo"):"Unlock for "+cost+" credits";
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
  generation++;unsubscribe?.();unsubscribe=null;account=null;data=null;user="";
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
   data=snapshot.val();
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
    data=value;refresh();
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
   data=null;user="";account=null;refresh();
   if(!restore||panel.open)error("Could not load your account. Please try again.");
  }finally{setBusy(false);}
 }
 function view(item){
  if(!owns(item.key))return;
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
  if(item.kind==="album"&&data?.albums?.[item.code]){panel.close();return;}
  if(item.kind!=="album"&&owns(item.key)){panel.close();view(item);return;}
  setBusy(true);error();
  try{
   const isAlbum=item.kind==="album";
   const update=isAlbum?old=>debitAlbum(old,item.code,item.post,serverTimestamp()):old=>debitPhoto(old,item.key);
   const result=await runTransaction(account,update,{applyLocally:false});
   if(token!==generation)return;
   data=result.snapshot.val();refresh();
   if(isAlbum){
    if(data?.albums?.[item.code])panel.close();
    else error("Could not unlock this album. Check your balance and try again.");
    return;
   }
   if(!owns(item.key)){error("Unable to unlock. Check your balance and try again.");return;}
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
  button.dataset.creditKey=post.key;button.setAttribute("aria-haspopup","dialog");
  const img=document.createElement("img");img.alt="";img.loading="lazy";img.decoding="async";img.src=post.url;
  const label=document.createElement("span");label.className="locked-preview-label";label.textContent=price;
  button.append(img,label);paint(button);
  button.onclick=()=>owns(post.key)?view(post):show("unlock",post);
  return button;
 };
}
