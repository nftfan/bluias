import {initPhotoCredits,GIRLFRIEND_PRICE} from "/photo-credits.js?v=15";
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getDatabase,ref,onValue,get,runTransaction,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
// Model profiles use account state for girlfriend membership.
const profile=document.querySelector("main[data-model-name]");
const name=profile.dataset.modelName;
const normalizeTag=value=>typeof value==="string"?value.trim().replace(/^#+\s*/,"").replace(/\s+/g," ").slice(0,40).toLocaleLowerCase():"";
const tag=normalizeTag(profile.dataset.modelTag||name.split(" ")[0]);
const modelKey=profile.dataset.modelKey||"";
const config={apiKey:"AIzaSyAz1o6e_J275u_KF7JFgDE6eNsJPw6bOMU",authDomain:"jacobflyer-8c49c.firebaseapp.com",databaseURL:"https://jacobflyer-8c49c-default-rtdb.firebaseio.com",projectId:"jacobflyer-8c49c",storageBucket:"jacobflyer-8c49c.firebasestorage.app",messagingSenderId:"599616508590",appId:"1:599616508590:web:0dd3c27564668a6a30133f"};
const db=getDatabase(initializeApp(config));
const button=document.getElementById("subscribe");
const label=document.getElementById("model-subscribe-label");
const description=document.getElementById("model-subscribe-description");
initPhotoCredits({db,ref,onValue,get,runTransaction,serverTimestamp,model:{
 name,post:modelKey||tag+"-bluia",button,
 render(isGirlfriend){
  button.disabled=isGirlfriend;
  button.setAttribute("aria-pressed",String(isGirlfriend));
  button.classList.toggle("is-girlfriend",isGirlfriend);
  label.textContent=isGirlfriend?"My Girlfriend":"Add Girlfriend · "+GIRLFRIEND_PRICE+" Credits";
  description.textContent=isGirlfriend?name+" is in your My Gallery.":"Add "+name+" to your My Gallery for "+GIRLFRIEND_PRICE+" credits.";
  document.getElementById("model-subscription-action").hidden=false;
 }
}});
