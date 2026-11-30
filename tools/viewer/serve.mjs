import {createServer} from "node:http";
import {readFile,stat} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
const root=resolve("apps/viewer/out");
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".txt":"text/plain; charset=utf-8",".svg":"image/svg+xml",".ico":"image/x-icon",".woff2":"font/woff2"};
const server=createServer(async(req,res)=>{
 const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'","Permissions-Policy":"camera=(), microphone=(), geolocation=()"};
 try{
  if(!["GET","HEAD"].includes(req.method)||!["127.0.0.1:4317","localhost:4317"].includes(req.headers.host))throw Error("unsupported");
  const path=decodeURIComponent(new URL(req.url,"http://127.0.0.1:4317").pathname);
  const file=resolve(root,"."+ (path==="/"?"/index.html":path));
  if(!file.startsWith(root+sep)||!(await stat(file)).isFile())throw Error("not found");
  res.writeHead(200,{...headers,"Content-Type":mime[extname(file)]??"application/octet-stream"});res.end(req.method==="HEAD"?undefined:await readFile(file));
 }catch{res.writeHead(404,headers);res.end("Not found")}
});
server.listen(4317,"127.0.0.1",()=>console.log("PassageProof local viewer http://127.0.0.1:4317"));
