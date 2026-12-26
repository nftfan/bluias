(()=>{
 const email="vbluia@outlook.com";
 const tools=document.querySelector(".site-masthead .credit-tools");
 if(!tools)return;
 const button=document.createElement("button");
 button.type="button";
 button.className="support-trigger";
 button.title="Support";
 button.setAttribute("aria-label","Support");
 button.setAttribute("aria-haspopup","dialog");
 button.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 14v-3a9 9 0 0 1 18 0v5a5 5 0 0 1-5 5h-4"/><rect x="3" y="11" width="4" height="7" rx="2"/><rect x="17" y="11" width="4" height="7" rx="2"/></svg><span>Support</span>`;
 const dialog=document.createElement("dialog");
 dialog.className="credit-panel";
 dialog.setAttribute("aria-labelledby","support-heading");
 dialog.innerHTML=`<button type="button" class="credit-close" aria-label="Close support">×</button>
 <h2 id="support-heading">Bluia Support</h2>
 <p>Need help with your account, credits or unlocks?</p>
 <a class="support-address" href="mailto:${email}">${email}</a>
 <div class="support-actions"><a class="credit-action" href="mailto:${email}">Email us</a>
 <button type="button" class="credit-action secondary">Copy email</button></div>
 <p role="status" hidden></p>`;
 const status=dialog.querySelector('[role="status"]');
 button.onclick=()=>{status.hidden=true;dialog.showModal();};
 dialog.querySelector(".credit-close").onclick=()=>dialog.close();
 dialog.querySelector(".secondary").onclick=async()=>{
  try{
   await navigator.clipboard.writeText(email);
   status.textContent="Email address copied.";
  }catch{
   status.textContent="Select the email address above to copy it manually.";
  }
  status.hidden=false;
 };
 document.body.append(dialog);
 tools.append(button);
})();
