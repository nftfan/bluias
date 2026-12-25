const DASHBOARD_HTML="<!doctype html>\n<html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\"><meta name=\"robots\" content=\"noindex,nofollow,noarchive\"><title>Bluia Sisters | Album orders</title>\n<style>\n:root{color-scheme:light;--ink:#172d4d;--blue:#2264ce;--pink:#da427b;--muted:#6b7b90;--border:#dce5f2;--bg:#f4f8ff}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.5 system-ui,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif}main{max-width:1000px;margin:auto;padding:17px 13px 40px}header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:4px 0 16px}.brand{font:800 21px/1 Georgia,serif;color:var(--pink)}.panel{background:#fff;border:1px solid var(--border);border-radius:15px;padding:16px;box-shadow:0 6px 25px #17477c0b}h1{font-size:23px;margin:0 0 3px;letter-spacing:-.7px}p{margin:0;color:var(--muted);font-size:12px}button,input,select{font:inherit}button{border:0;cursor:pointer}button:disabled{opacity:.5;cursor:default}.btn{display:inline-flex;align-items:center;justify-content:center;min-height:36px;border-radius:8px;padding:8px 12px;font-size:12px;font-weight:750;background:var(--blue);color:#fff;white-space:nowrap;gap:5px}.btn.secondary{background:#edf4ff;color:#1855b4;border:1px solid #dbe8fc}.btn.delivered{background:#e8f5ee;color:#176b3f}.btn:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid #6f9ee4;outline-offset:2px}.login-form{display:grid;gap:9px;max-width:360px;margin-top:16px}label{font-size:12px;font-weight:700}input,select{border:1px solid var(--border);border-radius:8px;min-height:40px;padding:8px 10px;background:#fcfdff;color:var(--ink);min-width:0}#status{padding:10px 12px;background:#edf4ff;color:#2658a2;border-radius:8px;font-size:12px;margin:10px 0}#status:empty{display:none}#status.error{background:#fff1f3;color:#b2274b}.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0}.stat{padding:10px;background:#f5f8ff;border:1px solid var(--border);border-radius:10px}.stat strong{font-size:22px;display:block;line-height:1.2;color:#174eab}.stat span{font-size:10px;color:var(--muted);font-weight:700}.toolbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:12px 0}.toolbar input{flex:1;min-width:150px}.table-shell{overflow-x:auto;border:1px solid var(--border);border-radius:10px}table{width:100%;border-collapse:collapse;text-align:left}th,td{padding:9px 10px;border-bottom:1px solid #e8eef6;vertical-align:middle;font-size:12px}th{background:#f4f7fc;color:#526781;font-size:11px;white-space:nowrap}tr:last-child td{border-bottom:0}td.email{overflow-wrap:anywhere;min-width:145px}td.album{min-width:112px}.album-cell{display:flex;align-items:center;gap:8px}.album-cover{width:46px;aspect-ratio:9/16;border-radius:6px;object-fit:cover;background:#eef3fb;border:1px solid var(--border);flex:none}.album-placeholder{display:grid;place-items:center;color:#6b7b90;font-size:10px}.album-code{font-family:ui-monospace,Consolas,monospace;font-size:14px;font-weight:850;color:#194e9f}.sub{color:var(--muted);font-size:10px;overflow-wrap:anywhere}.pill{display:inline-flex;align-items:center;border-radius:6px;font-weight:800;font-size:10px;padding:4px 6px;white-space:nowrap}.pill.pending{background:#fff1d9;color:#926016}.pill.delivered{background:#e8f5ee;color:#176b3f}.pill.review{background:#fff1f3;color:#b2274b}.empty{text-align:center;padding:28px 14px;color:var(--muted)}[hidden]{display:none!important}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}\n@media(max-width:680px){main{padding:12px 9px 24px}.panel{padding:12px}.table-shell{overflow:visible;border:0}thead{display:none}table,tbody,tr,td{display:block;width:100%}tr{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--border);border-radius:10px;padding:10px;margin-bottom:8px;gap:4px}td{padding:3px 4px;border:0;min-width:0!important}td.album,td.email{grid-column:1/-1}.album-cover{width:40px}td.status{align-self:center}td.actions{text-align:right}.stats{gap:5px}.stat{padding:8px}}\n</style></head>\n<body><main><header><span class=\"brand\">BLUIA SISTERS</span><button id=\"logout\" type=\"button\" class=\"btn secondary\" hidden>Sign out</button></header>\n<section class=\"panel\"><h1>Album orders</h1><p>Verified Stripe payments and album delivery.</p><div id=\"status\" role=\"status\" aria-live=\"polite\">Checking access…</div>\n<form id=\"login\" class=\"login-form\" hidden><label for=\"token\">Owner access key</label><input id=\"token\" type=\"password\" autocomplete=\"current-password\" required placeholder=\"Enter your private access key\"><button class=\"btn\" type=\"submit\" id=\"login-submit\">Sign in</button></form>\n<div id=\"orders\" hidden><div class=\"stats\"><div class=\"stat\"><strong id=\"total\">0</strong><span>Loaded orders</span></div><div class=\"stat\"><strong id=\"pending\">0</strong><span>Pending delivery</span></div><div class=\"stat\"><strong id=\"delivered\">0</strong><span>Delivered</span></div></div>\n<div class=\"toolbar\"><input id=\"search\" type=\"search\" placeholder=\"Search code or email…\" aria-label=\"Search orders\"><select id=\"filter\" aria-label=\"Filter delivery status\"><option value=\"all\">All orders</option><option value=\"pending\">Pending</option><option value=\"delivered\">Delivered</option></select><button id=\"refresh\" class=\"btn secondary\" type=\"button\">Refresh</button></div>\n<div class=\"table-shell\"><table><thead><tr><th>Album</th><th>Customer email</th><th>Paid</th><th>Status</th><th>Action</th></tr></thead><tbody id=\"rows\"></tbody></table><p class=\"empty\" id=\"empty\" hidden>No orders yet.</p></div><button id=\"more\" class=\"btn secondary\" style=\"margin-top:12px\" type=\"button\" hidden>Load more orders</button><p class=\"sub\" style=\"margin-top:12px\">Paid means Stripe confirmed the original payment. Check Stripe for refunds or disputes before fulfilling.</p></div>\n</section></main>\n<script>\nconst el=id=>document.getElementById(id);\nlet orders=[],nextBefore=\"\",generation=0;\nfunction message(s,error=false){el(\"status\").textContent=s;el(\"status\").classList.toggle(\"error\",error);}\nfunction signedOut(){generation++;orders=[];nextBefore=\"\";el(\"rows\").replaceChildren();el(\"orders\").hidden=true;el(\"logout\").hidden=true;el(\"login\").hidden=false;message(\"Sign in to view paid orders.\");}\nasync function request(path,options={}){const response=await fetch(path,{credentials:\"same-origin\",cache:\"no-store\",...options});if(response.status===401){signedOut();throw Error(\"Unauthorized\");}if(!response.ok)throw Error(\"Request failed\");return response.json();}\nfunction fmtDate(n){return Number.isFinite(n)?new Intl.DateTimeFormat(\"en-GB\",{dateStyle:\"medium\",timeStyle:\"short\",timeZone:\"Europe/Brussels\"}).format(new Date(n)):\"—\";}\nfunction fmtMoney(amount,currency){try{return new Intl.NumberFormat(\"en-US\",{style:\"currency\",currency:currency.toUpperCase()}).format(amount/100);}catch{return String(amount/100)+\" \"+currency;}}\nfunction node(tag,text,className){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(className)n.className=className;return n;}\nasync function copyText(value,button){try{await navigator.clipboard.writeText(value);button.textContent=\"Copied\";setTimeout(()=>button.textContent=\"Copy\",1200);}catch{message(\"Could not copy. You can select the email address manually.\",true);}}\nfunction render(){\n const q=el(\"search\").value.trim().toLowerCase(),filter=el(\"filter\").value;el(\"total\").textContent=orders.length;el(\"pending\").textContent=orders.filter(x=>x.status===\"pending\").length;el(\"delivered\").textContent=orders.filter(x=>x.status===\"delivered\").length;\n const visible=orders.filter(x=>(filter===\"all\"||x.status===filter)&&(!q||[x.album_code,x.customer_email,x.session_id].some(v=>String(v||\"\").toLowerCase().includes(q))));\n const rows=el(\"rows\");rows.replaceChildren();el(\"empty\").hidden=visible.length>0;el(\"empty\").textContent=orders.length?\"No matching orders.\":\"No paid album orders yet.\";\n for(const order of visible){\n  const tr=node(\"tr\"),album=node(\"td\",undefined,\"album\"),cell=node(\"div\",undefined,\"album-cell\"),info=node(\"div\"),code=node(\"div\",order.album_code||\"Unassigned\",\"album-code\"),date=node(\"div\",fmtDate(order.paid_at),\"sub\");\n  if(order.cover_url){const img=node(\"img\",undefined,\"album-cover\");img.src=order.cover_url;img.alt=\"Album cover\";img.loading=\"lazy\";img.referrerPolicy=\"no-referrer\";img.addEventListener(\"error\",()=>img.replaceWith(node(\"div\",\"No cover\",\"album-cover album-placeholder\")));cell.append(img);}else cell.append(node(\"div\",\"No cover\",\"album-cover album-placeholder\"));\n  info.append(code,date);cell.append(info);album.append(cell);\n  const email=node(\"td\",undefined,\"email\"),strong=node(\"div\",order.customer_email||\"Email unavailable\"),copy=node(\"button\",\"Copy\",\"btn secondary\");copy.type=\"button\";copy.disabled=!order.customer_email;copy.addEventListener(\"click\",()=>copyText(order.customer_email,copy));email.append(strong,copy);\n  const paid=node(\"td\",fmtMoney(order.amount_total,order.currency));paid.append(node(\"div\",\"Verified\",\"sub\"));\n  const status=node(\"td\",undefined,\"status\"),pill=node(\"span\",order.status===\"delivered\"?\"Delivered\":order.album_code&&order.customer_email?\"Pending\":\"Needs review\",\"pill \"+(order.status===\"delivered\"?\"delivered\":order.album_code&&order.customer_email?\"pending\":\"review\"));status.append(pill);if(order.delivered_at)status.append(node(\"div\",fmtDate(order.delivered_at),\"sub\"));\n  const action=node(\"td\",undefined,\"actions\"),button=node(\"button\",order.status===\"delivered\"?\"Undo\":\"Mark delivered\",\"btn \"+(order.status===\"delivered\"?\"secondary\":\"delivered\"));button.type=\"button\";button.addEventListener(\"click\",async()=>{button.disabled=true;const ticket=generation;try{const updated=await request(\"/api/orders/status\",{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify({sessionId:order.session_id,status:order.status===\"delivered\"?\"pending\":\"delivered\"})});if(ticket!==generation)return;order.status=updated.status;order.delivered_at=updated.delivered_at;render();message(\"\");}catch(error){if(ticket===generation)message(\"Unable to update delivery status.\",true);}finally{button.disabled=false;}});action.append(button);\n  if(order.customer_email){const mail=node(\"a\",\"Email customer\",\"btn secondary\");mail.href=\"mailto:\"+encodeURIComponent(order.customer_email)+\"?subject=\"+encodeURIComponent(\"Your Bluia Sisters album \"+(order.album_code||\"\"));mail.style.cssText=\"text-decoration:none;margin-top:5px\";action.append(document.createElement(\"br\"),mail);}\n  tr.append(album,email,paid,status,action);rows.append(tr);\n }\n el(\"more\").hidden=!nextBefore;\n}\nasync function load(reset=true){const ticket=++generation;el(\"refresh\").disabled=true;el(\"more\").disabled=true;try{const query=reset?\"\":(\"?before=\"+encodeURIComponent(nextBefore));const data=await request(\"/api/orders\"+query);if(ticket!==generation)return;orders=reset?data.orders:[...orders,...data.orders];nextBefore=data.nextBefore||\"\";el(\"login\").hidden=true;el(\"logout\").hidden=false;el(\"orders\").hidden=false;render();message(\"\");}catch(error){if(ticket===generation)message(\"Unable to load orders. Check your Worker setup.\",true);}finally{el(\"refresh\").disabled=false;el(\"more\").disabled=false;}}\nel(\"login\").addEventListener(\"submit\",async e=>{e.preventDefault();const token=el(\"token\").value;el(\"login-submit\").disabled=true;message(\"Signing in…\");try{await request(\"/api/login\",{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify({token})});el(\"token\").value=\"\";await load();}catch{message(\"Sign-in failed. Check your private access key.\",true);}finally{el(\"login-submit\").disabled=false;}});\nel(\"logout\").addEventListener(\"click\",async()=>{try{await request(\"/api/logout\",{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:\"{}\"});}catch{}signedOut();});\nel(\"refresh\").addEventListener(\"click\",()=>load());el(\"more\").addEventListener(\"click\",()=>{if(nextBefore)load(false);});el(\"filter\").addEventListener(\"change\",render);el(\"search\").addEventListener(\"input\",render);\nload();\n</script></body></html>";

const LINK_ID="plink_1Up2xS1b889EkXVQ1dkHDJJ1";
const FIREBASE="https://jacobflyer-8c49c-default-rtdb.firebaseio.com";
const COOKIE="__Host-bluia-album-admin";
const SESSION_SECONDS=12*60*60;
const encoder=new TextEncoder();
const allowedTypes=new Set(["checkout.session.completed","checkout.session.async_payment_succeeded"]);
const securityHeaders={"Cache-Control":"no-store, private","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow, noarchive","Content-Security-Policy":"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src https:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"};
function reply(body,status=200,extra={}){return new Response(JSON.stringify(body),{status,headers:{...securityHeaders,"Content-Type":"application/json; charset=utf-8",...extra}});}
function html(){return new Response(DASHBOARD_HTML,{headers:{...securityHeaders,"Content-Type":"text/html; charset=utf-8"}});}
function toHex(bytes){return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");}
function fromHex(value){if(!/^[a-f0-9]+$/i.test(value)||value.length%2)return null;return Uint8Array.from(value.match(/../g),x=>parseInt(x,16));}
async function keyFor(secret){return crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);}
async function sign(secret,text){return toHex(await crypto.subtle.sign("HMAC",await keyFor(secret),encoder.encode(text)));}
async function verify(secret,text,signature){const bytes=fromHex(signature||"");if(!bytes||bytes.length!==32)return false;return crypto.subtle.verify("HMAC",await keyFor(secret),bytes,encoder.encode(text));}
async function digest(text){return new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(text)));}
async function safeEqual(a,b){const x=await digest(a),y=await digest(b);let mismatch=0;for(let i=0;i<x.length;i++)mismatch|=x[i]^y[i];return mismatch===0;}
export async function verifyStripeSignature(payload,header,secret,now=Math.floor(Date.now()/1000)){
 if(!header||!secret)return false;
 const parts=header.split(",").map(x=>x.trim());
 const timestamp=parts.find(x=>x.startsWith("t="))?.slice(2);
 if(!/^\d+$/.test(timestamp||"")||Math.abs(now-Number(timestamp))>300)return false;
 for(const part of parts.filter(x=>x.startsWith("v1="))){
  if(await verify(secret,timestamp+"."+payload,part.slice(3)))return true;
 }
 return false;
}
export function parseReference(reference){
 const value=typeof reference==="string"?reference:"";
 const match=/^([A-Z]{4})(?:__((?:vee|pro)-[A-Za-z0-9_-]{1,120}))?$/.exec(value);
 return match?{code:match[1],postKey:match[2]||null}:{code:null,postKey:null};
}
export function paymentRecord(event,linkId=LINK_ID,live=true){
 if(!allowedTypes.has(event?.type)||event.livemode!==live)return null;
 const s=event.data?.object;if(!s||s.object!=="checkout.session"||s.livemode!==live)return null;
 const link=typeof s.payment_link==="string"?s.payment_link:s.payment_link?.id;
 if(link!==linkId||s.mode!=="payment"||s.payment_status!=="paid"||typeof s.id!=="string"||!/^cs_(?:live|test)_[A-Za-z0-9_]+$/.test(s.id))return null;
 if(!Number.isInteger(s.amount_total)||s.amount_total<=0||typeof s.currency!=="string"||!/^[a-z]{3}$/.test(s.currency))return null;
 const {code,postKey}=parseReference(s.client_reference_id);
 const email=s.customer_details?.email||s.customer_email;
 return {sessionId:s.id,paymentIntentId:typeof s.payment_intent==="string"?s.payment_intent:s.payment_intent?.id||null,albumCode:code,postKey,
  customerEmail:typeof email==="string"&&email.length<=254?email:null,amountTotal:s.amount_total,currency:s.currency,paidAt:Number.isSafeInteger(event.created)&&event.created>0?event.created*1000:Date.now(),eventId:typeof event.id==="string"?event.id:null};
}
function validPhoto(url){if(typeof url!=="string"||url.length>=2048)return null;try{const u=new URL(url);if(u.protocol!=="https:"||u.username||u.password)return null;if(u.hostname==="pub-09d49e1729be4c218a60f330ac3b61b2.r2.dev"||/\.(png|jpe?g|webp|gif)$/i.test(u.pathname))return u.href;}catch{}return null;}
async function coverFor(postKey){
 const match=/^(vee|pro)-([A-Za-z0-9_-]{1,120})$/.exec(postKey||"");if(!match)return null;
 const path=match[1]==="vee"?"veeChatMessages":"proChannelMedia";
 try{
  const response=await fetch(FIREBASE+"/"+path+"/"+encodeURIComponent(match[2])+".json",{headers:{Accept:"application/json"},signal:AbortSignal.timeout(4000)});
  if(!response.ok)return null;const item=await response.json();
  if(String(item?.photoTag||"").trim().toLowerCase()!=="albums"||item?.videoUrl)return null;
  return validPhoto(item.photoUrl||item.imageUrl);
 }catch{return null;}
}
async function enrichCover(db,record){
 if(!record.postKey)return;
 const existing=await db.prepare("SELECT cover_url FROM album_orders WHERE session_id=?").bind(record.sessionId).first();
 if(existing?.cover_url)return;
 const url=await coverFor(record.postKey);if(url)await db.prepare("UPDATE album_orders SET cover_url=? WHERE session_id=? AND cover_url IS NULL").bind(url,record.sessionId).run();
}
export async function storePaidOrder(db,record){
 await db.prepare("INSERT INTO album_orders(session_id,payment_intent_id,album_code,post_key,customer_email,amount_total,currency,paid_at,event_id,status) VALUES(?,?,?,?,?,?,?,?,?,'pending') ON CONFLICT(session_id) DO NOTHING")
  .bind(record.sessionId,record.paymentIntentId,record.albumCode,record.postKey,record.customerEmail,record.amountTotal,record.currency,record.paidAt,record.eventId).run();
}
async function webhook(request,env,ctx){
 if(!env.ORDERS||!env.STRIPE_WEBHOOK_SECRET)return reply({error:"Webhook not configured"},503);
 if(Number(request.headers.get("Content-Length")||0)>1048576)return reply({error:"Payload too large"},413);
 const raw=await request.text();if(raw.length>1048576)return reply({error:"Payload too large"},413);
 if(!await verifyStripeSignature(raw,request.headers.get("Stripe-Signature"),env.STRIPE_WEBHOOK_SECRET))return reply({error:"Invalid signature"},400);
 let event;try{event=JSON.parse(raw);}catch{return reply({error:"Invalid event"},400);}
 const record=paymentRecord(event,env.ALBUM_PAYMENT_LINK_ID||LINK_ID,env.STRIPE_LIVEMODE!=="false");
 if(!record)return reply({received:true,ignored:true});
 // Commit the paid record before acknowledging; retry on a database error.
 await storePaidOrder(env.ORDERS,record);
 if(record.postKey)ctx.waitUntil(enrichCover(env.ORDERS,record).catch(()=>console.warn("Album cover lookup failed")));
 return reply({received:true});
}
function adminConfigured(env){return !!(env.ORDERS&&typeof env.ADMIN_TOKEN==="string"&&env.ADMIN_TOKEN.length>=32&&typeof env.SESSION_SECRET==="string"&&env.SESSION_SECRET.length>=32);}
function corsSafe(request){return request.headers.get("Origin")===new URL(request.url).origin&&/^application\/json(?:\s*;|$)/i.test(request.headers.get("Content-Type")||"");}
async function makeSession(secret){const deadline=Math.floor(Date.now()/1000)+SESSION_SECONDS;const nonce=toHex(crypto.getRandomValues(new Uint8Array(16)));const payload=deadline+"."+nonce;return payload+"."+await sign(secret,payload);}
async function authorized(request,env){
 if(!adminConfigured(env))return false;
 const cookie=(request.headers.get("Cookie")||"").split(";").map(s=>s.trim()).find(s=>s.startsWith(COOKIE+"="))?.slice(COOKIE.length+1);
 if(!cookie)return false;
 const match=/^(\d+)\.([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(cookie);
 if(!match||Number(match[1])<Math.floor(Date.now()/1000))return false;
 return verify(env.SESSION_SECRET,match[1]+"."+match[2],match[3]);
}
const cookieOptions="; Path=/; Secure; HttpOnly; SameSite=Strict";
async function login(request,env){
 if(!adminConfigured(env))return reply({error:"Admin not configured"},503);
 if(!corsSafe(request))return reply({error:"Invalid origin"},403);
 let data;try{data=await request.json();}catch{return reply({error:"Invalid request"},400);}
 if(typeof data.token!=="string"||data.token.length>256||!await safeEqual(data.token,env.ADMIN_TOKEN))return reply({error:"Unauthorized"},401);
 const session=await makeSession(env.SESSION_SECRET);
 return reply({ok:true},200,{"Set-Cookie":COOKIE+"="+session+cookieOptions+"; Max-Age="+SESSION_SECONDS});
}
function parseBefore(cursor){
 if(!cursor)return null;
 const match=/^(\d{1,15})\|(cs_(?:live|test)_[A-Za-z0-9_]+)$/.exec(cursor);
 if(!match)return false;return {time:Number(match[1]),id:match[2]};
}
async function listOrders(request,env){
 const cursor=parseBefore(new URL(request.url).searchParams.get("before"));if(cursor===false)return reply({error:"Invalid cursor"},400);
 let statement;
 if(cursor)statement=env.ORDERS.prepare("SELECT session_id,album_code,customer_email,amount_total,currency,paid_at,cover_url,status,delivered_at FROM album_orders WHERE paid_at < ? OR (paid_at=? AND session_id < ?) ORDER BY paid_at DESC,session_id DESC LIMIT 101").bind(cursor.time,cursor.time,cursor.id);
 else statement=env.ORDERS.prepare("SELECT session_id,album_code,customer_email,amount_total,currency,paid_at,cover_url,status,delivered_at FROM album_orders ORDER BY paid_at DESC,session_id DESC LIMIT 101");
 const {results}=await statement.all();const orders=results.slice(0,100),last=orders.at(-1);
 return reply({orders,nextBefore:results.length>100&&last?last.paid_at+"|"+last.session_id:""});
}
async function updateOrder(request,env){
 if(!corsSafe(request))return reply({error:"Invalid origin"},403);
 let data;try{data=await request.json();}catch{return reply({error:"Invalid request"},400);}
 if(typeof data.sessionId!=="string"||!/^cs_(?:live|test)_[A-Za-z0-9_]+$/.test(data.sessionId)||!["pending","delivered"].includes(data.status))return reply({error:"Invalid order or status"},400);
 const deliveredAt=data.status==="delivered"?Date.now():null;
 const result=await env.ORDERS.prepare("UPDATE album_orders SET status=?, delivered_at=? WHERE session_id=?").bind(data.status,deliveredAt,data.sessionId).run();
 if(!result.meta?.changes)return reply({error:"Order not found"},404);
 return reply({status:data.status,delivered_at:deliveredAt});
}
export default {async fetch(request,env,ctx){
 try{
 const path=new URL(request.url).pathname,method=request.method;
 if(path==="/"&&method==="GET")return html();
 if(path==="/stripe/webhook"&&method==="POST")return await webhook(request,env,ctx);
 if(path==="/api/login"&&method==="POST")return await login(request,env);
 if(path.startsWith("/api/")){
  if(!adminConfigured(env))return reply({error:"Admin not configured"},503);
  if(!await authorized(request,env))return reply({error:"Unauthorized"},401);
  if(path==="/api/orders"&&method==="GET")return await listOrders(request,env);
  if(path==="/api/orders/status"&&method==="POST")return await updateOrder(request,env);
  if(path==="/api/logout"&&method==="POST"){if(!corsSafe(request))return reply({error:"Invalid origin"},403);return reply({ok:true},200,{"Set-Cookie":COOKIE+"="+cookieOptions+"; Max-Age=0"});}
 }
 return reply({error:"Not found"},404);
 }catch(error){console.error("Album orders Worker request failed");return reply({error:"Server error"},500);}
}};
