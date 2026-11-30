import { readFileSync } from "node:fs";
import { getDocument, version } from "pdfjs-dist/legacy/build/pdf.mjs";
const MAX=10*1024*1024;
let task;
try {
  const bytes=readFileSync(0);
  if(bytes.length<8||bytes.length>MAX||bytes.subarray(0,5).toString()!=="%PDF-")throw Error("unsupported input");
  task=getDocument({data:new Uint8Array(bytes),stopAtErrors:true,isEvalSupported:false,disableFontFace:true,useSystemFonts:false,disableAutoFetch:true,disableStream:true,disableRange:true,verbosity:0});
  const pdf=await task.promise;
  if(pdf.numPages<1||pdf.numPages>20||await pdf.getAttachments()||await pdf.getJSActions())throw Error("unsupported document");
  const pages=[];let size=0;
  for(let n=1;n<=pdf.numPages;n++){
    const p=await pdf.getPage(n);
    if(await p.getJSActions()||(await p.getAnnotations()).length)throw Error("unsupported annotation");
    const content=await p.getTextContent({disableNormalization:true});
    let text="",lastY;
    for(const item of content.items){
      if(!("str" in item))continue;
      const y=item.transform[5];
      if(text&&!text.endsWith("\n"))text+=lastY!==undefined&&Math.abs(y-lastY)>2?"\n":" ";
      text+=item.str;
      if(item.hasEOL)text+="\n";
      lastY=y;
    }
    size+=Array.from(text).length;if(size>100000)throw Error("text limit");
    pages.push(text);
  }
  process.stdout.write(JSON.stringify({version,pages}));
}catch{process.stdout.write(JSON.stringify({error:"Unsupported or unreliable PDF extraction"}));}
finally{if(task)await task.destroy();}
