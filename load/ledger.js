import {activeAlbum} from "/photo-credits.js?v=7";
export function applyLoad(old,email,amount,id,stamp){
 if(!Number.isSafeInteger(amount)||amount<=0)throw Error("Enter a positive whole number.");
 if(old!==null&&(old.email!==email||!Number.isSafeInteger(old.credits)||old.credits<0))throw Error("Check this account’s email and credit balance in Firebase.");
 if(old?.loads?.[id])return old;
 const credits=(old?.credits??0)+amount;
 if(!Number.isSafeInteger(credits))throw Error("Amount exceeds the balance limit.");
 return {...old,email,credits,loads:{...old?.loads,[id]:{amount,createdAt:stamp}}};
}
export function albumRows(accounts){
 const rows=[];
 for(const a of Object.values(accounts||{})){
  if(typeof a?.email!=="string")continue;
  for(const [code,order] of Object.entries(a.albums||{})){
   if(!/^[A-Z]{4}$/.test(code)||!order)continue;
   const current=activeAlbum(order),count=current?.photoCount||0;
   const photos=new Set(Object.values(current?.photos||{}).filter(url=>{
    if(typeof url!=="string"||url.length>=2048)return false;
    try{const u=new URL(url);return u.protocol==="https:"&&!u.username&&!u.password&&(u.hostname==="pub-09d49e1729be4c218a60f330ac3b61b2.r2.dev"||/\.(?:png|jpe?g|webp|gif)$/i.test(u.pathname))}catch{return false}
   })).size;
   rows.push({email:a.email,code,time:Number(order.unlockedAt)||0,paid:order.paidCredits??500,count,status:!count?"Expired":photos>=count?"Delivered":photos>0?"Partial":"Pending",photos});
  }
 }
 return rows.sort((a,b)=>b.time-a.time);
}
