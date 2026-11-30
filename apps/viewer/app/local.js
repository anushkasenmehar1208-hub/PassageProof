const enc=new TextEncoder(), dec=new TextDecoder("utf-8",{fatal:true});
const ensure=(x,msg)=>{if(!x)throw Error(msg)};
const bytes=(s,n)=>{ensure(typeof s==="string"&&s.length===2*n&&/^[a-f0-9]+$/.test(s),"Invalid hexadecimal field");return Uint8Array.from(s.match(/../g).map(x=>parseInt(x,16)))};
const hex=x=>Array.from(x,b=>b.toString(16).padStart(2,"0")).join("");
const sha=async x=>new Uint8Array(await crypto.subtle.digest("SHA-256",x));
const join=(...xs)=>{const a=new Uint8Array(xs.reduce((n,x)=>n+x.length,0));let i=0;for(const x of xs){a.set(x,i);i+=x.length}return a};
const uint=(s,n)=>{ensure(typeof s==="string"&&/^(0|[1-9][0-9]{0,18})$/.test(s),"Invalid counter");let v=BigInt(s);ensure(v<=((1n<<BigInt(n*8))-1n),"Counter overflow");const a=new Uint8Array(n);for(let i=n-1;i>=0;i--){a[i]=Number(v&255n);v>>=8n}return a};
const b64=(s,max)=>{ensure(typeof s==="string"&&s.length<=Math.ceil(max/3)*4&&/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(s),"Invalid base64");return Uint8Array.from(atob(s),c=>c.charCodeAt(0))};
export async function loadJson(file,max=25*1024*1024){ensure(file&&file.size>0&&file.size<=max,"File missing or too large");return JSON.parse(dec.decode(await file.arrayBuffer()))}
export async function inspectBundle(bundle,pdfFile){
 const empty={file:"Unavailable",signature:"Unavailable",chain:"Unknown",revision:"Unknown",trust:"Unknown",notice:"No independently authenticated chain evidence. Demo issuer only."};
 try{
  ensure(bundle?.schemaVersion===1&&bundle.networkMagic===1&&Array.isArray(bundle.registryLineage)&&bundle.registryLineage.length<=256&&Array.isArray(bundle.documentLineage)&&bundle.documentLineage.length<=256,"Unsupported bundle");
  const {integritySha256,...payload}=bundle;
  ensure(hex(await sha(enc.encode(JSON.stringify(payload))))===integritySha256,"Bundle checksum mismatch");
  const d=bundle.documentLineage.find(s=>s.datum?.revision===bundle.targetRevision&&["issue","revise"].includes(s.action?.action));
  ensure(d&&d.datum.documentPolicy===bundle.documentAsset?.policyId&&d.datum.documentName===bundle.documentAsset?.assetName,"Missing signed revision");
  const datum=d.datum,reg=bundle.registryLineage.find(s=>s.ref===d.registryRefAtAction)?.datum;
  ensure(reg&&reg.keyEpoch===datum.keyEpoch&&datum.deploymentId===bundle.deploymentId&&reg.deploymentId===bundle.deploymentId&&reg.registryPolicy===datum.registryPolicy&&reg.registryName===datum.registryName,"Inconsistent registry reference");
  const header=join(enc.encode("PassageProof:revision:v1\0"),uint("1",2),uint("1",4),bytes(bundle.deploymentId,32),bytes(datum.registryPolicy,28),bytes(datum.registryName,32),bytes(datum.documentPolicy,28),bytes(datum.documentName,32),uint(d.action.action==="issue"?"1":"2",1),uint(datum.revision,8),bytes(datum.previousHeaderDigest,32),bytes(datum.commitment,32),uint(datum.keyEpoch,8));
  const hash=await sha(header);ensure(hex(hash)===datum.headerDigest,"Header digest mismatch");
  let signature="Unavailable on this browser";
  try{const key=await crypto.subtle.importKey("raw",bytes(reg.documentPublicKey,32),{name:"Ed25519"},false,["verify"]);signature=await crypto.subtle.verify({name:"Ed25519"},key,bytes(d.action.signature,64),hash)?"Valid for supplied key (untrusted)":"Invalid"}catch(e){if(e.message==="Invalid hexadecimal field")throw e;}
  let file="Unavailable (select a PDF and a disclosed opening)";
  const disclosure=bundle.disclosedDocument;
  if(disclosure&&pdfFile){
   ensure(pdfFile.size<=10*1024*1024&&pdfFile.size>0&&disclosure.warning==="CONTAINS_CONFIDENTIAL_DOCUMENT_AND_OPENING","Unsupported PDF or disclosure");
   const data=new Uint8Array(await pdfFile.arrayBuffer());let opening;
   try{
    ensure(dec.decode(data.slice(0,5))==="%PDF-","Not a PDF");
    const meta=b64(disclosure.canonicalMetadataBase64,4096),m=JSON.parse(dec.decode(meta));
    ensure(Object.keys(m).sort().join(",")==="byteLength,claimedIssuedAt,documentType,mediaType,schemaVersion"&&m.byteLength===String(data.length)&&m.schemaVersion==="1"&&m.mediaType==="application/pdf"&&["offer","contract","fee_receipt"].includes(m.documentType),"Metadata/file mismatch");
    const canonical=JSON.stringify({byteLength:m.byteLength,claimedIssuedAt:m.claimedIssuedAt,documentType:m.documentType,mediaType:m.mediaType,schemaVersion:m.schemaVersion});
    ensure(canonical===dec.decode(meta),"Noncanonical metadata");
    opening=bytes(disclosure.openingHex,32);
    const digest=await sha(join(enc.encode("PassageProof:commit:v1\0"),opening,await sha(data),await sha(meta)));
    file=hex(digest)===datum.commitment?"Matches supplied commitment":"Does not match supplied commitment";
   }catch{file="Does not match or unsupported file/metadata"}finally{data.fill(0);opening?.fill(0)}
  }
  return {...empty,file,signature,revision:"Bundle claims revision "+bundle.targetRevision+" (current status unknown)",notice:"Bundle checksum is not authentication. Local signature and file checks cannot establish chain authorization, current revision or issuer identity."};
 }catch(e){return {...empty,notice:"Bundle rejected: "+(e instanceof Error?e.message:"invalid input")}}
}
const str=(s,n=1000)=>typeof s==="string"&&s.length<=n;
export function inspectReport(r){
 ensure(r?.schemaVersion==="1"&&["complete","partial","needs_manual_review","failed"].includes(r.status)&&Array.isArray(r.findings)&&r.findings.length<=30&&Array.isArray(r.inputVersionIds)&&r.inputVersionIds.length===2&&r.inputVersionIds.every(x=>str(x,128))&&Array.isArray(r.inputDigests)&&r.inputDigests.length===2,"Unsupported comparison report");
 const safe=r.findings.map(f=>{
  ensure(["salary","fee","employer"].includes(f.category)&&["changed","uncertain"].includes(f.change)&&["high","medium","low"].includes(f.reviewPriority)&&str(f.explanation,1000)&&["deterministic","model_assisted"].includes(f.method),"Malformed finding");
  const spans=(list,side)=>{ensure(Array.isArray(list)&&list.length<=64,"Too many spans");return list.map(s=>{ensure(s.documentId===r.inputVersionIds[side]&&s.privateFileDigest===r.inputDigests[side]&&Number.isInteger(s.pageNumber)&&s.pageNumber>=1&&s.pageNumber<=20&&Number.isInteger(s.startCodePoint)&&Number.isInteger(s.endCodePoint)&&s.startCodePoint>=0&&s.endCodePoint<=100000&&str(s.exactQuote,10000)&&Array.from(s.exactQuote).length===s.endCodePoint-s.startCodePoint,"Invalid report evidence");return {pageNumber:s.pageNumber,exactQuote:s.exactQuote}})};
  return {category:f.category,change:f.change,reviewPriority:f.reviewPriority,explanation:f.explanation,beforeEvidence:spans(f.beforeEvidence,0),afterEvidence:spans(f.afterEvidence,1),method:f.method,reviewQuestion:str(f.reviewQuestion,200)?f.reviewQuestion:null};
 });
 return {status:r.status,findings:safe,modelRunStatus:["succeeded","unavailable","invalid_output","not_run"].includes(r.modelRunStatus)?r.modelRunStatus:"unknown"};
}
