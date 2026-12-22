/* Uses the existing model name, and a non-customer reference to identify the selected model. */
(() => {
 function initMarriage(){
  const profile=document.querySelector("main[data-model-name]");
  const action=document.getElementById("marriage-action"),trigger=document.getElementById("marriage-trigger"),dialog=document.getElementById("marriage-dialog"),checkout=document.getElementById("marriage-checkout");
  if(!profile||!action||!trigger||!dialog||!checkout)return;
  const name=profile.dataset.modelName;
  if(!name||name==="Bluia Model"||!profile.dataset.modelTag)return;
  const text="Marry "+name;
  document.getElementById("marriage-trigger-name").textContent=text;
  document.getElementById("marriage-title").textContent=text;
  document.getElementById("marriage-bride-name").textContent=name;
  const modelSlug=name.toLowerCase().replace(/[^a-z0-9_-]+/g,"-").replace(/^-+|-+$/g,"");
  const modelKey=(profile.dataset.modelKey||"").replace(/[^a-zA-Z0-9_-]/g,"-");
  const reference=("marriage_"+modelSlug+(modelKey?"_"+modelKey:"")).slice(0,200);
  const payment=new URL("https://buy.stripe.com/9B628j8nSaXQelr7VlbAs0d");
  payment.searchParams.set("client_reference_id",reference);
  checkout.href=payment.toString();
  trigger.addEventListener("click",()=>{if(!dialog.open)dialog.showModal();});
  document.getElementById("marriage-close").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close();});
  action.hidden=false;
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initMarriage,{once:true});
 else initMarriage();
})();
