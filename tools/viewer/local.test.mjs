import assert from "node:assert/strict";
import {test} from "node:test";
import * as viewer from "../../apps/viewer/app/local.js";

const report = (status, extractionWarnings=[]) => ({
  schemaVersion:"1", status, modelRunStatus:"not_run", findings:[], inputVersionIds:["before","after"],
  inputDigests:["a".repeat(64),"b".repeat(64)], extractionWarnings,
});

test("manual review retains warnings and does not imply no differences", () => {
  const checked = viewer.inspectReport(report("needs_manual_review", ["Page 1 has no extractable text"]));
  assert.deepEqual(checked.extractionWarnings, ["Page 1 has no extractable text"]);
  assert.match(viewer.comparisonOutcome(checked), /could not complete/i);
});

test("only a completed empty report presents a no-differences outcome", () => {
  assert.equal(typeof viewer.comparisonOutcome, "function");
  for (const status of ["failed","partial","needs_manual_review"]) {
    assert.doesNotMatch(viewer.comparisonOutcome(viewer.inspectReport(report(status))), /no supported differences/i);
  }
  assert.match(viewer.comparisonOutcome(viewer.inspectReport(report("complete"))), /no supported differences/i);
});

test("metadata date policy accepts null and canonical UTC calendar dates", () => {
  assert.equal(typeof viewer.isCanonicalIssueTime, "function");
  assert.equal(viewer.isCanonicalIssueTime(null),true);
  assert.equal(viewer.isCanonicalIssueTime("2024-02-29T00:00:00.000Z"),true);
  assert.equal(viewer.isCanonicalIssueTime("2025-02-29T00:00:00.000Z"),false);
  assert.equal(viewer.isCanonicalIssueTime("2026-12-02"),false);
});

test("public pilot request cancels using the basic AbortController API", async () => {
  assert.equal(typeof viewer.readPublicPilot, "function");
  const caller = new AbortController();
  let argumentsSeen;
  const request = (_url,opts) => new Promise((_resolve,reject) => {
    argumentsSeen=opts;
    opts.signal.addEventListener("abort",()=>reject(opts.signal.reason),{once:true});
  });
  await assert.rejects(viewer.readPublicPilot(2,caller,5,request),{name:"AbortError"});
  assert.equal(caller.signal.aborted,true);
  assert.equal(argumentsSeen.method,"GET");
  assert.equal(argumentsSeen.cache,"no-store");
});

test("successful public request clears its deadline and uses the fixed route", async () => {
  assert.equal(typeof viewer.readPublicPilot, "function");
  const caller=new AbortController();
  const result=await viewer.readPublicPilot(1,caller,15,async(url)=>{
    assert.equal(url,"/api/public/pilot/1");
    return {ok:true,json:async()=>({status:"CONFIRMED"})};
  });
  assert.deepEqual(result,{status:"CONFIRMED"});
  await new Promise(resolve=>setTimeout(resolve,30));
  assert.equal(caller.signal.aborted,false);
});

test("public request rejects unknown revisions without fetching", async () => {
  assert.equal(typeof viewer.readPublicPilot,"function");
  await assert.rejects(viewer.readPublicPilot(3,new AbortController(),15,async()=>assert.fail("unexpected fetch")),/Unsupported pilot revision/);
});

test("contradictory complete reports with warnings or failed models are visibly incomplete",()=>{
 const r=report("complete",["Page 2 unavailable"]);assert.equal(viewer.inspectReport(r).status,"needs_manual_review");
 assert.equal(viewer.inspectReport({...report("complete"),modelRunStatus:"unavailable"}).status,"partial");
});
test("changed findings require evidence on both sides",()=>{
 const f={category:"salary",change:"changed",reviewPriority:"high",explanation:"Salary differs",method:"deterministic",beforeEvidence:[],afterEvidence:[]};
 assert.throws(()=>viewer.inspectReport({...report("complete"),findings:[f]}),/lacks evidence/);
 assert.equal(viewer.inspectReport({...report("complete"),findings:[{...f,change:"uncertain"}]}).status,"partial");
});

test("malformed extraction warnings and unknown model status cannot produce a complete report",()=>{
 for(const extractionWarnings of [undefined,null,["x".repeat(501)],[null],Array(41).fill("warning")])assert.throws(()=>viewer.inspectReport({...report("complete"),extractionWarnings}),/Malformed extraction warnings/);
 for(const modelRunStatus of [undefined,null,"unknown"])assert.throws(()=>viewer.inspectReport({...report("complete"),modelRunStatus}),/Malformed model status/);
});
