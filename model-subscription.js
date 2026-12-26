/* One model-specific subscription link, shared by every model profile. */
(function(){
 "use strict";
 const checkoutUrl="https://buy.stripe.com/4gMbITgUo0jc1yF3F5bAs04";
 window.initModelSubscription=function(name){
  const profile=document.querySelector("main[data-model-name]");
  if(!profile||typeof name!=="string"||!/^[A-Za-z]{2,40} Bluia$/.test(name))return;
  const action=document.getElementById("model-subscription-action"),button=document.getElementById("subscribe"),dialog=document.getElementById("subscribe-dialog"),pay=document.getElementById("model-stripe-pay");
  if(!action||!button||!dialog||!pay||action.dataset.ready==="true")return;
  action.dataset.ready="true";
  const label="Subscribe to "+name;
  document.getElementById("model-subscribe-label").textContent="Subscribe this model";
  button.setAttribute("aria-label",label);
  const description=document.getElementById("model-subscribe-description");
  if(description)description.textContent="Unlock exclusive updates from "+name+". Subscribe to her Bluia Pro for just $4.99/month.";
  document.getElementById("subscribe-title").textContent=label;
  document.getElementById("model-daily-detail").textContent="Get daily new photos of "+name+".";
  document.getElementById("model-gallery-detail").textContent="Enjoy the full collection of "+name+" in high quality.";
  const url=new URL(checkoutUrl);
  url.searchParams.set("client_reference_id","model_"+name.replace(/\s+/g,"_"));
  pay.href=url.href;
  function open(){if(!dialog.open)dialog.showModal();}
  button.addEventListener("click",open);
  document.getElementById("subscribe-close").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close();});
  document.getElementById("feed").addEventListener("click",event=>{if(event.target.closest(".locked-tile"))open();});
  action.hidden=false;
 };
})();