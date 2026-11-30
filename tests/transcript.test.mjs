import test from "node:test";
import assert from "node:assert/strict";
import {extractTranscript} from "../site/transcript-content.mjs";
import {fileFormat} from "../site/resources.mjs";
test("timed captions preserve normalized offsets and timestamps, not HTML execution",async()=>{
 const input="WEBVTT\r\n\r\nNOTE skip this\r\n\r\n00:01.000 --> 00:02.500\r\nFirst <b>cue</b>\r\n \t\r\nsecond\r\n00:03.000 --> 00:04.000 align:start\r\nSecond cue\r\n";
 const normalized=input.replace(/\r\n?/g,"\n"),r=await extractTranscript(new Blob([input]),"vtt");
 assert.equal(r.sections.length,2);
 for(const s of r.sections)assert.equal(normalized.slice(s.start,s.end),s.text);
 assert.equal(r.sections[0].locator,"Caption cue 00:01.000 – 00:02.500");
 assert.match(r.sections[0].text,/<b>/);assert.equal(r.truncated,false);
 const srt=await extractTranscript(new Blob(["1\n00:00:01,000 --> 00:00:02,000\nHello\n\n2\n00:00:03,000 --> 00:00:02,000\nInvalid"]),"srt");
 assert.equal(srt.sections.length,1);assert.equal(srt.truncated,true);
 assert.equal(fileFormat("a.vtt").format,"Captions");
 await assert.rejects(extractTranscript(new Blob(["not captions"]),"vtt"),/header/);
});
