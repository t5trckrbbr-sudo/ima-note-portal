import {handleApi} from './api.js';
import assets from './assets.generated.js';
export default {async fetch(request,env,ctx){const url=new URL(request.url);let response;if(url.pathname.startsWith('/api/'))response=await handleApi(request,env);else{
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
 const key=url.pathname==='/'?'/index.html':url.pathname,asset=assets[key];
 if(!asset)return new Response('Not found',{status:404});
 const headers={'Content-Type':asset.type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'};
 let body=null;
 if(asset.base64){
  headers['Content-Disposition']=(asset.type==='application/pdf'||asset.type.startsWith('image/')?'inline':'attachment')+'; filename="'+key.slice(1)+'"';
  if(request.method==='GET')body=decodeDocument(asset.base64);
 }else if(request.method==='GET')body=asset.body;
 response=new Response(body,{headers});
 }
 const headers=new Headers(response.headers);headers.set('Referrer-Policy','strict-origin-when-cross-origin');headers.set('X-Content-Type-Options','nosniff');
 return new Response(response.body,{status:response.status,headers});
}};


// Decode only the requested document. Ordinary dashboard requests stay text-only.
function decodeDocument(base64) {
 const raw=atob(base64);
 const bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return bytes;
}
