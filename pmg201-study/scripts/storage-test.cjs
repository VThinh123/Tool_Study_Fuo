const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'study-storage-test-'));process.env.STUDY_DATA_ROOT=path.join(temp,'Du_lieu_on_tap');
const sharp=require('sharp'),B=require('../lib/banks.cjs'),S=require('../lib/storage.cjs'),F=require('../folder-core.js'),C=require('../core.js');
sharp.cache(false);
async function main(){
 const source=await sharp({create:{width:220,height:120,channels:4,background:'#4a96d1'}}).png({compressionLevel:0}).toBuffer();
 const model=F.manifest('Môn kiểm thử',[{path:'Đề 1/Trang_001.png',size:source.length,modified:1},{path:'Đề 2/Trang_001.png',size:source.length,modified:1}]),m=B.create(model);
 for(const i of m.items){fs.mkdirSync(path.dirname(i.absolute),{recursive:true});fs.writeFileSync(i.absolute,source);}
 const q=i=>({id:i.path,set:path.posix.dirname(i.path),page:1,width:220,height:120,crop:{x:20,y:20,w:90,h:50},frameCrop:{x:10,y:10,w:120,h:80},evidenceCrop:{x:150,y:10,w:60,h:100},image:B.sourceUrl(m.id,i.index),options:['A','B'].map(key=>({key})),required:1,pollRows:[{key:'A',percent:100,count:10},{key:'B',percent:0,count:0}],pinned:['B'],community:['B']});
 const bank=B.saveBank(m,m.items.map(q));await S.compact(m,bank);
 assert.ok(fs.existsSync(path.join(S.ROOT,'Môn kiểm thử','bank.json.gz')));assert.ok(fs.existsSync(path.join(S.ROOT,'Môn kiểm thử','manifest.json')));assert.ok(m.items.every(B.available));assert.equal(m.items[0].asset,m.items[1].asset);assert.ok(m.items[0].storedSize<source.length);
 const stored=B.loadBank(m.id);assert.equal(stored.questions.length,2);assert.deepEqual(stored.questions[0].answer,['A']);assert.equal(stored.questions[0].source,'poll');assert.equal(B.listSubjects().length,1);
 const first=stored.questions[0];assert.equal(m.items[0].transform,null);assert.match(first.image,/\?v=img2-[a-f0-9]{64}$/);
 const originalPixels=await sharp(source).ensureAlpha().raw().toBuffer(),storedPixels=await sharp(m.items[0].absolute).ensureAlpha().raw().toBuffer();assert.ok(originalPixels.equals(storedPixels),'Every original pixel is preserved, including outside the detected crop');
 const legacy={...m.items[0],transform:{x:10,y:10,width:210,height:110}},movedQ=S.transformQuestion(q(m.items[0]),legacy);assert.equal(movedQ.crop.x,10);assert.deepEqual(S.transformQuestion(movedQ,legacy).crop,movedQ.crop);
 const crop=C.pictureCrop(first);assert.ok(crop.x>=0&&crop.x+crop.w<first.evidenceCrop.x);assert.ok(stored.questions.every(q=>q.id.startsWith('Đề')));
 const raw=path.join(B.directory(m.id),'ocr');fs.mkdirSync(raw);fs.writeFileSync(path.join(raw,'0.json'),JSON.stringify({index:0,recognizerVersion:3,main:[]}));S.packOcr(m.id);S.removeScratch(m.id);assert.ok(fs.existsSync(path.join(B.directory(m.id),'ocr.json.gz')));assert.ok(!fs.existsSync(raw));S.unpackOcr(m.id);assert.equal(S.read(path.join(raw,'0.json')).index,0);S.removeScratch(m.id);
 const before=fs.statSync(S.bankPath(m.id)).size;assert.ok(before<Buffer.byteLength(JSON.stringify(stored)));
 assert.throws(()=>S.directory('../escape'));assert.throws(()=>S.inside(S.ROOT,path.dirname(S.ROOT)));
 const originalId=m.id,moved=path.join(temp,'MovedLibrary');fs.renameSync(S.ROOT,moved);
 const code='const B=require('+JSON.stringify(path.join(B.APP,'lib','banks.cjs'))+');const m=B.loadManifest('+JSON.stringify(originalId)+');if(!m.items.every(B.available))process.exit(1);console.log(B.loadBank(m.id).questions.length);';
 const count=execFileSync(process.execPath,['-e',code],{env:{...process.env,STUDY_DATA_ROOT:moved},encoding:'utf8'}).trim();assert.equal(count,'2');
 console.log('PASS subject directories, compressed JSON, shared images, exact visible pixels, source geometry, OCR packing, retained identifiers, and portable library paths.');
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{const resolved=path.resolve(temp),allowed=path.resolve(os.tmpdir())+path.sep;if(!resolved.startsWith(allowed)||!path.basename(resolved).startsWith('study-storage-test-'))throw Error('Unsafe test cleanup');fs.rmSync(resolved,{recursive:true,force:true});});
