// PDF.js is copied from a pinned build-time package; no CDN, viewer scripting, forms or rendering.
// Only extracted text is consumed; source locations are page-relative decoded text offsets.
import {PDF_BYTES,PDF_PAGES,CONTENT_BYTES,SECTION_LIMIT,sections,referenceMentions} from "./content.mjs";
const root=new URL("./vendor/pdfjs/",import.meta.url);
export async function extractPdf(file){
 if(file.size>PDF_BYTES)throw Error("PDF exceeds the 16 MiB input limit. Select a smaller PDF.");
 const lib=await import(new URL("pdf.mjs",root).href);
 const port=new Worker(new URL("pdf.worker.mjs",root),{type:"module"});
 const worker=new lib.PDFWorker({port});
 let task,timer,abort;
 const stopped=new Promise((_,reject)=>{abort=reject;timer=setTimeout(()=>reject(Error("PDF extraction timed out; choose a smaller document.")),20000)});
 try{
  task=lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),worker,disableAutoFetch:true,disableStream:true,disableRange:true,enableXfa:false,isEvalSupported:false,useSystemFonts:false,stopAtErrors:true,cMapUrl:new URL("cmaps/",root).href,cMapPacked:true,standardFontDataUrl:new URL("standard_fonts/",root).href,wasmUrl:new URL("wasm/",root).href,useWorkerFetch:true});
  task.onPassword=()=>abort(Error("Encrypted PDF is not supported."));
  return await Promise.race([stopped,(async()=>{
   const doc=await task.promise,out=[];let total=0,truncated=doc.numPages>PDF_PAGES;
   for(let p=1;p<=Math.min(PDF_PAGES,doc.numPages);p++){
    if(out.length>=SECTION_LIMIT||total>=CONTENT_BYTES){truncated=true;break}
    const page=await doc.getPage(p),reader=page.streamTextContent().getReader();
    let text="",cut=false;
    try{while(true){const {done,value}=await reader.read();if(done)break;
     for(const item of value.items||[]){if(typeof item.str!=="string")continue;
      const str=item.str+(item.hasEOL?"\n":" "),room=CONTENT_BYTES-total-text.length;
      if(str.length>room){text+=str.slice(0,Math.max(0,room));cut=true;break}text+=str;
     }if(cut){await reader.cancel();break}
    }}finally{reader.releaseLock();page.cleanup()}
    const s=sections(text),remaining=SECTION_LIMIT-out.length;
    for(const v of s.sections.slice(0,remaining))out.push({...v,label:"Page "+p+" · "+v.label,page:p,references:referenceMentions(v.text)});
    total+=text.length;if(cut||s.truncated||s.sections.length>remaining){truncated=true;break}
   }
   return {sections:out,truncated,bytes:file.size,extractedChars:total,format:"PDF",pages:doc.numPages};
  })()]);
 }finally{clearTimeout(timer);try{await Promise.race([task?.destroy(),new Promise(resolve=>setTimeout(resolve,300))])}catch{}port.terminate();worker.destroy()}
}
