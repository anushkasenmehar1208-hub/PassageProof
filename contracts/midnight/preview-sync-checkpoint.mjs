import {createCipheriv,createDecipheriv,hkdfSync,randomBytes} from "node:crypto";
import {closeSync,fsyncSync,lstatSync,mkdirSync,openSync,readFileSync,renameSync,unlinkSync,writeFileSync} from "node:fs";
import {dirname} from "node:path";
const LIMIT=64*1024*1024;
const HEADER=Buffer.from("PP-SYNC1");
const AAD=Buffer.from("PassageProof/preview/wallet-sdk-2.0.1/ledger-v9/read-only-sync/v1");
export function deriveCheckpointKey(seed) {
  if(!(seed instanceof Uint8Array)||seed.length!==32)throw Error("Invalid checkpoint key material");
  return Buffer.from(hkdfSync("sha256",seed,Buffer.from("PassageProof preview cache v1"),AAD,32));
}
function validate(record){
  if(record?.version!==1||record.network!=="preview"||record.sdk!=="2.0.1"||
    !/^[0-9a-f]{64}$/.test(record.walletFingerprint??"")||
    !Number.isSafeInteger(record.savedAt)||record.savedAt<=0||
    !["shielded","unshielded","dust"].every(k=>typeof record.snapshots?.[k]==="string"&&record.snapshots[k].length>0)||
    !["shielded","unshielded","dust"].every(k=>/^[0-9]+$/.test(record.cursors?.[k]??"")))throw Error("Invalid checkpoint schema");
  return record;
}
export function sealCheckpoint(record,key){
  validate(record);
  const plain=Buffer.from(JSON.stringify(record));
  try{
    if(plain.length>LIMIT)throw Error("Checkpoint too large");
    const nonce=randomBytes(12),c=createCipheriv("aes-256-gcm",key,nonce);c.setAAD(AAD);
    const encrypted=Buffer.concat([c.update(plain),c.final()]);
    return Buffer.concat([HEADER,nonce,c.getAuthTag(),encrypted]);
  }finally{plain.fill(0);}
}
export function openCheckpoint(bytes,key,expectedFingerprint){
  if(bytes.length<37||bytes.length>LIMIT+36||!bytes.subarray(0,8).equals(HEADER))throw Error("Invalid checkpoint envelope");
  const d=createDecipheriv("aes-256-gcm",key,bytes.subarray(8,20));d.setAAD(AAD);d.setAuthTag(bytes.subarray(20,36));
  const plain=Buffer.concat([d.update(bytes.subarray(36)),d.final()]);
  try{
    const record=validate(JSON.parse(plain.toString("utf8")));
    if(record.walletFingerprint!==expectedFingerprint)throw Error("Checkpoint wallet mismatch");
    if(record.savedAt>Date.now()+60_000||Date.now()-record.savedAt>7*24*60*60*1000)throw Error("Checkpoint expired or future-dated (7-day maximum)");
    return record;
  }finally{plain.fill(0);}
}
export function loadCheckpoint(path,key,fingerprint){
  let st;try{st=lstatSync(path);}catch(e){if(e.code==="ENOENT")return null;throw e;}
  if(!st.isFile()||st.isSymbolicLink()||(st.mode&0o077)!==0||st.size>LIMIT+36)throw Error("Unsafe checkpoint file");
  return openCheckpoint(readFileSync(path),key,fingerprint);
}
export function saveCheckpoint(path,key,record){
  const dir=dirname(path);mkdirSync(dir,{recursive:true,mode:0o700});
  const st=lstatSync(dir);if(!st.isDirectory()||st.isSymbolicLink()||(st.mode&0o077)!==0)throw Error("Unsafe checkpoint directory");
  const temp=path+"."+randomBytes(8).toString("hex")+".tmp";
  let fd;
  try{
    fd=openSync(temp,"wx",0o600);
    writeFileSync(fd,sealCheckpoint(record,key));fsyncSync(fd);closeSync(fd);fd=undefined;
    renameSync(temp,path);
  }finally{if(fd!==undefined)closeSync(fd);try{unlinkSync(temp);}catch(e){if(e.code!=="ENOENT")throw e;}}
}
