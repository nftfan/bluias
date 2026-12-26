// The future loader should increment /bluiaCredits/{emailKey}/credits,
// preserving email and unlocked. A checkout click never changes the balance.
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
export function initPhotoCredits({db,ref,onValue,runTransaction}){
 const el=id=>document.getElementById("credit-"+id);
 const panel=el("panel"),viewer=el("viewer"),form=el("login"),emailInput=el("email");
 const sessionKey="bluia.credit.email.v1";
 let user="",account=null,data=null,unsubscribe=null,pending=null,mode="",busy=false,generation=0;
 const price="10 credits to unblur";
 function error(message=""){el("error").textContent=message;el("error").hidden=!message;}
 function setBusy(value){
  busy=value;
  for(const id of ["submit","unlock","buy","logout","close"])el(id).disabled=value;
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
  el("email-label").textContent=user?short.slice(0,6)+"…@"+user.split("@")[1].split(".")[0].slice(0,4):"Log in";
  el("account").title=user||"Log in with email";
  el("account").setAttribute("aria-label",user?"Account "+user:"Log in");
  el("count").textContent=balanceOf(data).toLocaleString("en-US")+" credits";
  document.querySelectorAll(".credit-photo").forEach(paint);
  if(panel.open&&mode!=="login"&&user)renderPanel();
 }
 function renderPanel(){
  const login=mode==="login",unlock=mode==="unlock",pack=mode==="buy",accountMode=mode==="account";
  const credits=balanceOf(data),already=pending&&owns(pending.key);
  el("title").textContent=login?"Log in with email":unlock?"Unlock photo":pack?"Buy credits":"Your account";
  form.hidden=!login;el("details").hidden=login;
  if(login)return;
  el("identity").textContent=user;
  el("summary").textContent="Your balance · "+credits.toLocaleString("en-US")+" credits";
  el("prompt").hidden=!unlock;
  el("prompt").textContent=already?"You already own this photo.":credits<10?"This photo costs 10 credits. You need "+(10-credits)+" more.":"Unblur this photo for 10 credits. You can reopen it for free.";
  el("unlock").hidden=!unlock||(!already&&credits<10);
  el("unlock").textContent=already?"View full photo":"Unblur for 10 credits";
  el("buy").hidden=pack;el("buy").classList.toggle("secondary",unlock&&(credits>=10||!!already));
  el("pack").hidden=!pack;el("logout").hidden=!accountMode;
  const checkout=new URL("https://buy.stripe.com/8x2cMXcE8aXQ2CJejJbAs0e");
  checkout.searchParams.set("prefilled_email",user);
  el("checkout").href=checkout.href;
 }
 let destination="account";
 function show(next,item=null){
  pending=item;destination=next;mode=user?next:"login";
  error();renderPanel();
  if(!panel.open)panel.showModal();
  if(mode==="login")emailInput.focus();
 }
 function clearSession(){
  generation++;unsubscribe?.();unsubscribe=null;account=null;data=null;user="";
  try{localStorage.removeItem(sessionKey);}catch{}
  emailInput.value="";viewer.close();refresh();
 }
 async function signIn(email,restore=false){
  if(busy)return;
  const token=++generation;
  setBusy(true);error();
  try{
   const target=ref(db,"bluiaCredits/"+emailKey(email));
   const result=await runTransaction(target,old=>{
    if(old===null)return {email,credits:0};
    if(old.email===email&&old.credits!==undefined)return;
    return {...old,email,credits:old.credits??0};
   },{applyLocally:false});
   if(token!==generation)return;
   data=result.snapshot.val();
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
 el("full").onerror=()=>{el("full").hidden=true;el("image-error").hidden=false;};
 el("viewer-close").onclick=()=>viewer.close();
 viewer.addEventListener("close",()=>el("full").removeAttribute("src"));
 el("account").onclick=()=>show("account");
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
  if(owns(item.key)){panel.close();view(item);return;}
  setBusy(true);error();
  try{
   const result=await runTransaction(account,old=>debitPhoto(old,item.key),{applyLocally:false});
   if(token!==generation)return;
   data=result.snapshot.val();refresh();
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
