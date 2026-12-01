"use strict";
const mediaCacheName = "armstrong-hd-original1";
const atlasUrl = page => "punch-hd/" + page + ".jpg?v=original1";
let mediaCache;

async function preloadGameMedia(onProgress) {
 const cache = await caches.open(mediaCacheName);
 const urls = ["intro.mp4", ...Array.from({length:314}, (_, page) => atlasUrl(page))];
 const existing = new Set((await cache.keys()).map(request => request.url));
 const pending = urls.filter(url => !existing.has(new URL(url, document.baseURI).href));
 let loaded = urls.length - pending.length;
 onProgress(loaded, urls.length);
 async function downloadNext() {
  while (pending.length) {
   const url = pending.shift();
   const response = await fetch(url, {cache:"no-store"});
   if (!response.ok) throw new Error("Media download failed: " + response.status);
   await cache.put(url, response);
   onProgress(++loaded, urls.length);
  }
 }
 const results = await Promise.allSettled(Array.from({length:4}, downloadNext));
 const failure = results.find(result => result.status === "rejected");
 if (failure) throw failure.reason;
 mediaCache = cache;
}
