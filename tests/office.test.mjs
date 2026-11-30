import test from "node:test";
import assert from "node:assert/strict";
import {fixtureZip,docxFixture} from "./office-fixtures.mjs";
import {zipDirectory,readPart} from "../site/office-content.mjs";
import {canIndex} from "../site/content.mjs";
test("Office ZIP reads only explicit bounded parts and checks CRC",async()=>{
 const zip=zipDirectory(docxFixture);assert.ok((await readPart(zip,"word/document.xml")).includes("Quantum coherence"));
 assert.ok((await readPart(zipDirectory(fixtureZip({"content.xml":"stored"},{method:0})),"content.xml")).includes("stored"));
 await assert.rejects(readPart(zipDirectory(fixtureZip({"content.xml":"corrupt"},{corrupt:true})),"content.xml"),/damaged/);
 await assert.rejects(readPart(zipDirectory(fixtureZip({"content.xml":"x".repeat(1024*1024+1)})),"content.xml"),/oversized/);
 assert.throws(()=>zipDirectory(fixtureZip({"../content.xml":"bad"})),/damaged/);
 assert.throws(()=>zipDirectory(new Uint8Array(20)),/damaged/);
 assert.equal(canIndex({type:"local-file",label:"a.docx",format:"Document"}),true);
 assert.equal(canIndex({type:"local-file",label:"a.xlsx",format:"Spreadsheet"}),true);
});
