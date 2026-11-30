import assert from "node:assert/strict";
import {chromium} from "playwright-core";
import {spawn} from "node:child_process";
import {mkdirSync,writeFileSync} from "node:fs";
import {homedir} from "node:os";
import {join} from "node:path";
import {privatePilotDisclosure} from "../viewer/pilot-disclosure.mjs";
import {extractPdf} from "../../dist/src/analysis/pdf.js";
import {compareDocuments} from "../../dist/src/analysis/compare.js";
import {assistReport} from "../../dist/src/analysis/model.js";
import {syntheticPdf} from "../analysis/synthetic-pdf.mjs";
// Private draft only: real synthetic pilot and local AI; no worker data, uploads or network writes.
const out=".toolchains/p7-demo";
mkdirSync(out,{recursive:true,mode:0o700});
const server=spawn(process.execPath,["tools/viewer/serve.mjs"],{stdio:"pipe"});
const bin=process.env.PP_CHROMIUM||join(homedir(),"Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell");
let browser;
const scenes=[];
const add=async(page,name,narration)=>{const path=out+"/"+String(scenes.length+1).padStart(2,"0")+"-"+name+".png";await page.screenshot({path,animations:"disabled"});scenes.push({path,narration});};
try{
 await new Promise((ok,bad)=>{server.stdout.once("data",ok);server.once("exit",()=>bad(Error("server exited")));setTimeout(()=>bad(Error("server timeout")),5000).unref()});
 browser=await chromium.launch({executablePath:bin,headless:true});
 const ctx=await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:1,acceptDownloads:true});
 const page=await ctx.newPage();
 const cards=await ctx.newPage();
 async function card(eyebrow,title,subtitle,lines,narration,name){
  await cards.setContent('<html><head><meta charset="utf-8"><style>body{margin:0;background:#123b2c;color:#f9f6ec;font-family:Arial,sans-serif;padding:100px;box-sizing:border-box}.tag{font-size:25px;letter-spacing:4px;color:#c6dca7}h1{font-size:76px;line-height:1.05;margin:35px 0}p{font-size:32px;line-height:1.4;max-width:1200px}.line{border-left:5px solid #d5b464;margin:28px 0;padding-left:22px;font-size:29px}.foot{position:absolute;bottom:70px;color:#c6dca7;font-size:22px}</style></head><body><div class="tag">'+eyebrow+'</div><h1>'+title+'</h1><p>'+subtitle+'</p>'+lines.map(x=>'<div class="line">'+x+'</div>').join("")+'<div class="foot">TEAM LUNAFY • UNIHACK 2026 • SYNTHETIC TESTNET PROTOTYPE</div></body></html>');
  await add(cards,name,narration);
 }
 await card("PASSAGEPROOF / 01","Know what changed.<br>Keep your evidence.","Document provenance and private comparison for migrant workers.",["Verify a document without a wallet.","Track authorized revisions.","Review exact source passages."],"Imagine receiving an employment offer before travelling overseas, then being handed a different contract. Which version was signed? Which terms changed? PassageProof is Team Lunafy's prototype for preserving document evidence. It combines Cardano provenance with local document comparison, without requiring workers to own a wallet. All examples in this demonstration are fictional.","title");
 await page.goto("http://127.0.0.1:4317");await page.getByRole("button",{name:"Check live pilot"}).waitFor();
 await add(page,"workspace","Our application runs on the worker's device. The local inspection and public blockchain verification are deliberately separate. A signature identifies a key, not an official employer or government approval. The browser does not upload the selected documents.");
 const response=page.waitForResponse(r=>r.url().endsWith("/api/public/pilot/2"));
 await page.getByRole("button",{name:"Check live pilot"}).click();const r2=await (await response).json();
 await page.getByText(/Confirmed public history • Current revision/).waitFor({timeout:35000});
 await page.locator(".public-panel").scrollIntoViewIfNeeded();
 await add(page,"current","This is a fresh read of our deployed Cardano Preprod pilot. The independent verifier checks pinned transaction history, issuer signatures and the current state. Revision two is currently confirmed. This is actual testnet evidence, not a simulated blockchain screen. The result does not yet say that a selected PDF matches.");
 const {proof,pdf}=privatePilotDisclosure(2,r2);
 try{
  await page.locator("#pilot-pdf").setInputFiles({name:"fictional-contract.pdf",mimeType:"application/pdf",buffer:pdf});
  await page.locator("#pilot-proof").setInputFiles({name:"private-disclosure.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(proof))});
  await page.getByRole("button",{name:"Match selected pilot PDF"}).click();
  await page.getByText("Matches confirmed pilot revision 2",{exact:true}).waitFor();await page.locator(".proof-panel").scrollIntoViewIfNeeded();
  await add(page,"match","Now the operator selects the fictional contract and its private disclosure. The browser checks the document commitment locally against the confirmed revision. A matching result means these selected bytes correspond to that commitment. Neither the PDF nor its opening goes to the blockchain provider.");
  const altered=Buffer.from(pdf);altered[altered.length-2]^=1;
  await page.locator("#pilot-pdf").setInputFiles({name:"altered-contract.pdf",mimeType:"application/pdf",buffer:altered});
  await page.getByRole("button",{name:"Match selected pilot PDF"}).click();await page.getByText("Does not match confirmed pilot commitment.",{exact:true}).waitFor();
  await add(page,"tampered","Changing just one byte causes the commitment check to fail. This is why merely displaying a blockchain transaction is not sufficient. PassageProof also checks the actual selected file. A mismatch calls for further investigation rather than an automatic accusation of fraud.");
  altered.fill(0);
 }finally{pdf.fill(0)}
 await page.locator("#pilot-revision").selectOption("1");await page.getByRole("button",{name:"Check live pilot"}).click();await page.getByText(/Confirmed public history • Superseded revision/).waitFor({timeout:35000});await page.locator(".public-panel").scrollIntoViewIfNeeded();
 await add(page,"superseded","Revision one remains a historically confirmed document, but it has been superseded by revision two. The distinction between historical authenticity and current status matters. A valid old version should not be mistaken for the current agreement.");
 await page.getByRole("button",{name:"02 Review comparison"}).click();
 const a=extractPdf(syntheticPdf(["Employer: Northstar Ltd","Salary: USD 1200 per month","Agreed fee: USD 100 total"]));
 const b=extractPdf(syntheticPdf(["Employer: Northstar Ltd","Salary: USD 900 per month","Agreed fee: USD 100 total"]));
 const report=await assistReport(compareDocuments(a,b),a,b);
 assert.equal(report.modelRunStatus,"succeeded");
 await page.locator("#report").setInputFiles({name:"synthetic-local-ai-report.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(report))});
 await page.getByRole("button",{name:"Open report"}).click();await page.getByText(/Model: succeeded/).waitFor();await page.locator(".workspace").scrollIntoViewIfNeeded();
 await add(page,"comparison","The second workflow compares the two fictional documents. Our deterministic extraction identifies a salary change from twelve hundred to nine hundred dollars per month. A real local Qwen model assists with a bounded review question. The report preserves the exact quoted text and source page. The model cannot invent a new finding, and it does not make a legal or fraud verdict.");
 await page.getByRole("checkbox").check();const dl=page.waitForEvent("download");await page.getByRole("button",{name:"Export evidence"}).click();await dl;
 await add(page,"export","The worker may deliberately export a private evidence report after acknowledging that it contains document excerpts. Clearing the session removes the current browser view, but exported copies cannot be recalled. Keeping sensitive materials local is a design goal, not a claim of absolute anonymity.");
 await card("PASSAGEPROOF / SCOPE","What we have demonstrated","Real Cardano Preprod issuance and revision, local document verification, and evidence-grounded AI comparison.",["New issuer lifecycle: compiled and tested locally; live acceptance pending.","Midnight: genuine local proof generated; network verification pending.","Adoption and independent human review are still to be validated."],"Our current prototype demonstrates real Cardano issuance and revision, private file matching and advisory comparison. The new lifecycle scripts are locally tested but await live acceptance. Our optional Midnight fee-cap circuit has generated a genuine local proof, but has not been accepted on Midnight Preprod. The adoption hypothesis is free worker verification, with issuers or support organizations bearing operational costs. We are not claiming a commercial deployment or official approval. PassageProof gives workers a clearer way to preserve and question the evidence.","close");
 writeFileSync(out+"/scenes.json",JSON.stringify({scope:"PRIVATE_DRAFT_REAL_SYNTHETIC_SCREEN_CAPTURES",capturedAt:new Date().toISOString(),scenes},null,2)+"\n",{mode:0o600});
 console.log("PASS: "+scenes.length+" actual captured demo scenes and narration prepared.");
}finally{await browser?.close();server.kill()}
