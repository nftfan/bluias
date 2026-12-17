/* Clipboard works independently of Firebase or the profile feed. */
(() => {
 const dialog=document.getElementById("subscribe-dialog");
 const button=document.getElementById("pro-copy-wallet");
 const address=document.getElementById("pro-wallet-address");
 const status=document.getElementById("pro-copy-status");
 if(!dialog||!button||!address||!status)return;
 const label=button.querySelector("span");
 let resetTimer;
 function reset(){clearTimeout(resetTimer);label.textContent="Copy";status.textContent="";}
 function selectAddress(){
  const selection=window.getSelection();
  if(!selection)return false;
  const range=document.createRange();range.selectNodeContents(address);
  selection.removeAllRanges();selection.addRange(range);
  return true;
 }
 button.addEventListener("click",async()=>{
  clearTimeout(resetTimer);
  const value=address.textContent.trim();
  let copied=false;
  try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(value);copied=true;}}catch{}
  if(!copied){
   try{if(selectAddress())copied=document.execCommand("copy");}catch{}
   if(copied)window.getSelection()?.removeAllRanges();
  }
  if(copied){label.textContent="Copied";status.textContent="Wallet address copied.";resetTimer=setTimeout(reset,2500);}
  else{try{selectAddress();}catch{}label.textContent="Copy";status.textContent="Select and copy the wallet address manually.";}
 });
 dialog.addEventListener("close",()=>{reset();dialog.querySelector(".pro-crypto")?.removeAttribute("open");});
})();
