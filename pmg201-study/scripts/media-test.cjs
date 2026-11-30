const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'study-media-'));process.env.STUDY_DATA_ROOT=path.join(temp,'Du_lieu_on_tap');
const sharp=require('sharp'),B=require('../lib/banks.cjs'),S=require('../lib/storage.cjs'),F=require('../folder-core.js'),C=require('../core.js');sharp.cache(false);
async function main(){
 const base=await sharp({create:{width:320,height:180,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite([{input:await sharp({create:{width:100,height:50,channels:4,background:'#101010'}}).png().toBuffer(),left:30,top:30}]).png().toBuffer();
 const flat=await sharp(base).flatten({background:'white'}).png().toBuffer();
 const images=[base,await sharp(flat).rotate(-90).jpeg().withMetadata({orientation:6}).toBuffer(),await sharp(flat).webp({lossless:true}).toBuffer()];
 const model=F.manifest('Synthetic formats',images.map((b,index)=>({path:'Image_'+index+['.png','.jpg','.webp'][index],size:b.length,modified:1}))),m=B.create(model);
 for(const i of m.items){const n=Number(i.path.match(/Image_(\d)/)[1]);fs.mkdirSync(path.dirname(i.absolute),{recursive:true});fs.writeFileSync(i.absolute,images[n]);}
 await require('../lib/media.cjs').prepare(m);for(const i of m.items){assert.equal(i.imageWidth,320);assert.equal(i.imageHeight,180);assert.ok(i.ocrAbsolute.endsWith('.png'));const meta=await sharp(i.ocrAbsolute).metadata();assert.equal(meta.width,320);assert.equal(meta.height,180);assert.equal((await sharp(i.ocrAbsolute).stats()).isOpaque,true);}
 await require('../lib/media.cjs').prepare(m);assert.ok(m.items.every(i=>i.imageWidth===320&&i.imageHeight===180),'Resuming normalization retains oriented dimensions');
 const ocr=path.join(B.directory(m.id),'ocr');fs.mkdirSync(ocr,{recursive:true});for(const i of m.items)fs.writeFileSync(path.join(ocr,i.index+'.json'),i.index===0?'broken JSON':JSON.stringify({index:i.index,error:'Synthetic recognition failure'}));
 const bank=B.compile(m);assert.equal(bank.questions.length,3);assert.equal(bank.failures.length,3);assert.ok(bank.questions.every(q=>q.noLayout&&C.grade(q,['A']).correct===null));await S.compact(m,bank);assert.ok(B.loadManifest(m.id).items.every(B.available));
 console.log('PASS transparent PNG, EXIF-rotated JPEG, WebP without Windows codecs, resumable normalization, and image-only fallback for failed/corrupt OCR.');
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{if(!path.resolve(temp).startsWith(path.resolve(os.tmpdir())+path.sep)||!path.basename(temp).startsWith('study-media-'))throw Error('Unsafe cleanup');fs.rmSync(temp,{recursive:true,force:true,maxRetries:3,retryDelay:200});});
