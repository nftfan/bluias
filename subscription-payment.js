/* Present delivery instructions before sending the customer to Stripe. */
(() => {
 const dialog=document.getElementById("subscribe-dialog"), next=document.getElementById("pro-checkout-dialog");
 const buy=document.getElementById("pro-buy"),back=document.getElementById("pro-checkout-back"),close=document.getElementById("pro-checkout-close");
 if(!dialog||!next||!buy||!back||!close)return;
 buy.addEventListener("click",()=>{if(dialog.open)dialog.close();if(!next.open)next.showModal();});
 back.addEventListener("click",()=>{if(next.open)next.close();if(!dialog.open)dialog.showModal();});
 close.addEventListener("click",()=>next.close());
 next.addEventListener("click",event=>{if(event.target===next)next.close();});
})();
