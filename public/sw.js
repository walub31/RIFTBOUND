const CACHE='riftbound-shell-v0.2.2';
const BASE=self.registration.scope;
const SHELL=[new URL('index.html',BASE).toString(),new URL('manifest.webmanifest',BASE).toString(),new URL('icon.svg',BASE).toString()];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys()
    .then(keys=>Promise.all(keys.filter(key=>key.startsWith('riftbound-shell-')&&key!==CACHE).map(key=>caches.delete(key))))
    .then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;
  // Always ask the server for the latest app shell, preventing stale PWA HTML.
  if(request.mode==='navigate'||url.pathname.endsWith('/index.html')){
    event.respondWith(fetch(new Request(request,{cache:'no-store'}))
      .then(response=>response)
      .catch(()=>caches.match(new URL('index.html',BASE).toString())));
    return;
  }
  event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{
    if(response.ok&&['script','style','image','font'].includes(request.destination)){
      const copy=response.clone();
      caches.open(CACHE).then(cache=>cache.put(request,copy));
    }
    return response;
  }).catch(()=>caches.match(request))));
});
