var C="walks-v5";
var F=["./","index.html","manifest.json","icon-192.png","icon-512.png"];
self.addEventListener("install",function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(F)}));self.skipWaiting()});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==C}).map(function(x){return caches.delete(x)}))}));self.clients.claim()});
self.addEventListener("fetch",function(e){
 if(e.request.method!=="GET")return;
 if(new URL(e.request.url).origin!==self.location.origin)return;
 e.respondWith(fetch(e.request).then(function(r){var cp=r.clone();caches.open(C).then(function(c){c.put(e.request,cp)});return r}).catch(function(){return caches.match(e.request)}))
});

function idb(){return new Promise(function(res,rej){var r=indexedDB.open("walks-db",1);r.onupgradeneeded=function(){r.result.createObjectStore("kv")};r.onsuccess=function(){res(r.result)};r.onerror=function(){rej(r.error)}})}
function idbGet(k){return idb().then(function(db){return new Promise(function(res){var q=db.transaction("kv").objectStore("kv").get(k);q.onsuccess=function(){res(q.result)};q.onerror=function(){res()}})})}
function idbSet(k,v){return idb().then(function(db){return new Promise(function(res,rej){var t=db.transaction("kv","readwrite");t.objectStore("kv").put(v,k);t.oncomplete=function(){res()};t.onerror=function(){rej(t.error)}})})}
function dd(d){return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}

function build(){
 return idbGet("data").then(function(D){
  var now=new Date(),y=new Date(now);y.setDate(y.getDate()-1);
  var td=dd(now),yd=dd(y),days=(D&&D.days)||[],L=[],ex=[],ln={};
  [yd,td].forEach(function(x){var r=days.filter(function(l){return l.date===x})[0];if(r){ex.push(x);ln[x]=r.line;L.push(x===td?"▶ "+(r.cline||r.line):r.line)}});
  return {body:L.length?L.join("\n\n"):"אין ימים שמורים לאתמול ולהיום",dates:ex,lines:ln,edit:ex.indexOf(td)>=0?td:(ex[0]||td)}
 })
}
function show(test){
 return build().then(function(b){
  return self.registration.showNotification(test?"Walks (בדיקה)":"Walks",{body:b.body,tag:"walks-daily",renotify:true,lang:"he",dir:"rtl",icon:"icon-192.png",badge:"badge-96.png",data:{dates:b.dates,edit:b.edit,lines:b.lines},actions:[{action:"ok",title:"אשר"},{action:"edit",title:"שנה"}]})
 })
}
self.addEventListener("push",function(e){
 e.waitUntil(show(false).catch(function(){return self.registration.showNotification("Walks",{body:"פתח את האפליקציה לאישור היום"})}))
});
self.addEventListener("message",function(e){if(e.data&&e.data.type==="test")e.waitUntil(show(true))});
self.addEventListener("notificationclick",function(e){
 var n=e.notification,d=n.data||{},a=e.action;n.close();
 if(a==="ok"){
  e.waitUntil(idbGet("confirm").then(function(c){c=c||[];(d.dates||[]).forEach(function(x){c=c.filter(function(y){return (y&&y.d)!==x&&y!==x});c.push({d:x,l:(d.lines||{})[x]})});return idbSet("confirm",c)}).then(function(){return clients.matchAll({type:"window",includeUncontrolled:true})}).then(function(cs){cs.forEach(function(c){c.postMessage({type:"conf"})})}));
  return
 }
 var url=new URL("./?edit="+(d.edit||""),self.registration.scope).href;
 e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(function(cs){
  if(cs.length){cs[0].postMessage({type:"edit",date:d.edit});return cs[0].focus()}
  return clients.openWindow(url)
 }))
});
