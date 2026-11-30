// Small deterministic ZIP fixture builder. Used only in tests.
import {deflateRawSync} from "node:zlib";
function crc32(bytes){let crc=-1;for(const b of bytes){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return (crc^-1)>>>0}
export function fixtureZip(parts,{method=8,corrupt=false}={}){
 const locals=[],central=[];let offset=0;
 for(const [name,value] of Object.entries(parts)){
  const n=Buffer.from(name),raw=Buffer.from(value),data=method===8?deflateRawSync(raw):raw,crc=crc32(raw),a=Buffer.alloc(30),b=Buffer.alloc(46);
  a.writeUInt32LE(0x04034b50,0);a.writeUInt16LE(20,4);a.writeUInt16LE(method,8);a.writeUInt32LE(crc,14);a.writeUInt32LE(data.length,18);a.writeUInt32LE(raw.length,22);a.writeUInt16LE(n.length,26);
  b.writeUInt32LE(0x02014b50,0);b.writeUInt16LE(20,4);b.writeUInt16LE(20,6);b.writeUInt16LE(method,10);b.writeUInt32LE(corrupt?(crc^1)>>>0:crc,16);b.writeUInt32LE(data.length,20);b.writeUInt32LE(raw.length,24);b.writeUInt16LE(n.length,28);b.writeUInt32LE(offset,42);
  locals.push(a,n,data);central.push(b,n);offset+=a.length+n.length+data.length;
 }
 const cd=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(Object.keys(parts).length,8);end.writeUInt16LE(Object.keys(parts).length,10);end.writeUInt32LE(cd.length,12);end.writeUInt32LE(offset,16);return Buffer.concat([...locals,cd,end])
}
export const docxFixture=fixtureZip({"word/document.xml":'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Quantum coherence fixture https://doi.org/10.1234/abc</w:t></w:r></w:p></w:body></w:document>',"word/_rels/document.xml.rels":'<Relationships><Relationship Target="https://invalid.example/private" TargetMode="External"/></Relationships>',"word/vbaProject.bin":"Do not execute"});
