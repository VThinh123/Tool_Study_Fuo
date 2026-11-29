const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const APP=path.resolve(__dirname,'..'),ROOT=path.resolve(process.env.STUDY_DATA_ROOT||path.join(APP,'..','Du_lieu_on_tap'));
const locations=new Map(),inflight=new Map();let assetIndex=null;
const read=p=>JSON.parse((p.endsWith('.gz')?zlib.gunzipSync(fs.readFileSync(p)):fs.readFileSync(p)).toString('utf8').replace(/^\uFEFF/,''));
function inside(root,p){const r=path.relative(path.resolve(root),path.resolve(p));if(r==='..'||r.startsWith('..'+path.sep)||path.isAbsolute(r))throw Error('Đường dẫn dữ liệu vượt khỏi thư mục cho phép.');return path.resolve(p);}
function write(p,value,gzip=false){inside(ROOT,p);fs.mkdirSync(path.dirname(p),{recursive:true});const data=Buffer.from(JSON.stringify(value)),tmp=p+'.tmp';fs.writeFileSync(tmp,gzip?zlib.gzipSync(data,{level:9}):data);fs.renameSync(tmp,p);}
function idOK(id){if(!/^[a-f0-9]{32}$/.test(id))throw Error('Mã môn học không hợp lệ.');return id;}
function discover(){if(!fs.existsSync(ROOT))return;for(const f of fs.readdirSync(ROOT,{withFileTypes:true})){if(!f.isDirectory()||['_assets','.work'].includes(f.name))continue;const dir=inside(ROOT,path.join(ROOT,f.name)),mp=path.join(dir,'manifest.json');if(!fs.existsSync(mp))continue;try{const m=read(mp);if(/^[a-f0-9]{32}$/.test(m.id))locations.set(m.id,dir);}catch{}}}
function directory(id){idOK(id);if(!locations.has(id))discover();return locations.get(id)||inside(ROOT,path.join(ROOT,id));}
function createDirectory(id,name){idOK(id);if(!locations.has(id))discover();if(locations.has(id))return locations.get(id);let slug=String(name).normalize('NFC').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').replace(/[. ]+$/,'').slice(0,80)||'Mon_hoc';if(/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(slug)||['_assets','.work'].includes(slug.toLowerCase()))slug='Mon_'+slug;let dir=inside(ROOT,path.join(ROOT,slug));if(fs.existsSync(dir))dir=inside(ROOT,path.join(ROOT,slug+'--'+id.slice(0,8)));if(fs.existsSync(dir)&&!fs.existsSync(path.join(dir,'manifest.json')))dir=inside(ROOT,path.join(ROOT,slug+'--'+id));fs.mkdirSync(dir,{recursive:true});locations.set(id,dir);return dir;}
function manifestPath(id){return path.join(directory(id),'manifest.json');}
function loadManifest(id){const m=read(manifestPath(id));for(const item of m.items){if(item.asset)item.absolute=inside(ROOT,path.join(ROOT,...item.asset.split('/')));else if(item.inputRelative)item.absolute=inside(ROOT,path.join(ROOT,...item.inputRelative.split('/')));}return m;}
function saveManifest(m){write(manifestPath(m.id),m);}
function bankPath(id){const gz=path.join(directory(id),'bank.json.gz');return fs.existsSync(gz)?gz:path.join(directory(id),'bank.json');}
function hasBank(id){return fs.existsSync(bankPath(id));}
function loadBank(id){return read(bankPath(id));}
function saveBank(bank){write(path.join(directory(bank.id),'bank.json.gz'),bank,true);write(path.join(directory(bank.id),'subject.json'),{id:bank.id,name:bank.name,total:bank.questions.length,sets:new Set(bank.questions.map(q=>q.set)).size,failed:bank.failures.length,updatedAt:bank.generatedAt,ready:true});}
function available(item){try{return fs.statSync(item.absolute).size===(item.storedSize??item.size);}catch{return false;}}
function manifests(){discover();const result=[];for(const id of locations.keys()){try{result.push(loadManifest(id));}catch{}}return result;}
function subjects(){const result=[];for(const m of manifests()){if(!hasBank(m.id))continue;try{const p=path.join(directory(m.id),'subject.json'),b=fs.existsSync(p)?read(p):loadBank(m.id);const missing=m.items.filter(i=>!available(i)).length;result.push({id:m.id,name:m.name,total:b.total??b.questions.length,sets:b.sets??new Set(b.questions.map(q=>q.set)).size,failed:b.failed??b.failures.length,updatedAt:b.updatedAt||b.generatedAt,missing,ready:!missing,folder:path.basename(directory(m.id))});}catch{}}return result.sort((a,b)=>a.name.localeCompare(b.name,'vi',{numeric:true})||b.updatedAt.localeCompare(a.updatedAt));}
function assetFile(p){return inside(ROOT,path.join(ROOT,...p.split('/')));}
function loadAssets(){if(!assetIndex){const p=path.join(ROOT,'_assets','index.json');assetIndex=fs.existsSync(p)?read(p):{};}return assetIndex;}
function flushAssets(){if(assetIndex)write(path.join(ROOT,'_assets','index.json'),assetIndex);}
function visibleRegions(q){if(!q)return [];const f=q.frameCrop||{x:0,y:0,w:q.evidenceCrop?Math.max(1,q.evidenceCrop.x-8):q.width,h:q.height},c=q.crop||f,x=Math.min(f.x,c.x),y=Math.min(f.y,c.y);return [{x,y,w:Math.max(f.x+f.w,c.x+c.w)-x,h:Math.max(f.y+f.h,c.y+c.h)-y},q.evidenceCrop].filter(Boolean).map(r=>({left:Math.max(0,Math.floor(r.x)),top:Math.max(0,Math.floor(r.y)),width:Math.min(q.width,Math.ceil(r.x+r.w))-Math.max(0,Math.floor(r.x)),height:Math.min(q.height,Math.ceil(r.y+r.h))-Math.max(0,Math.floor(r.y))}));}
function region(q){if(!q)return null;const parts=visibleRegions(q),x=Math.min(...parts.map(r=>r.left)),y=Math.min(...parts.map(r=>r.top));const right=Math.max(...parts.map(r=>r.left+r.width)),bottom=Math.max(...parts.map(r=>r.top+r.height));return {left:x,top:y,width:right-x,height:bottom-y,sourceWidth:q.width,sourceHeight:q.height};}
async function storeAsset(item,q){
 const bytes=await fs.promises.readFile(item.absolute),rect=region(q),key=crypto.createHash('sha256').update('visible-lossless-v1').update(bytes).update(JSON.stringify(rect)).digest('hex'),index=loadAssets();
 if(index[key]&&fs.existsSync(assetFile(index[key].file)))return {...index[key]};
 if(inflight.has(key))return inflight.get(key);
 const task=(async()=>{
  let data=bytes,ext=path.extname(item.path).toLowerCase()||'.bin',transform=null,lossless=false;
  if(q&&/\.(png|jpe?g|webp|bmp)$/i.test(item.path)){
   try{
    const sharp=require('sharp'),pieces=[];
    for(const r of visibleRegions(q)){const raw=await sharp(bytes,{limitInputPixels:100000000}).extract(r).ensureAlpha().raw().toBuffer();pieces.push({input:raw,raw:{width:r.width,height:r.height,channels:4},left:r.left-rect.left,top:r.top-rect.top});}
    const encoded=await sharp({create:{width:rect.width,height:rect.height,channels:4,background:'#ffffff'}}).composite(pieces).webp({lossless:true,effort:0}).toBuffer({resolveWithObject:true});
    // Crop only outside the complete question frame and evidence column; no resize.
    if(encoded.data.length<bytes.length){data=encoded.data;ext='.webp';lossless=true;transform={x:rect.left,y:rect.top,width:rect.width,height:rect.height,sourceWidth:q.width,sourceHeight:q.height};}
   }catch(e){if(e.code==='MODULE_NOT_FOUND')throw Error('Thiếu bộ nén ảnh. Chạy npm install trong thư mục tool.');}
  }
  const file='_assets/'+key+ext,target=assetFile(file);fs.mkdirSync(path.dirname(target),{recursive:true});if(!fs.existsSync(target)){const tmp=target+'.tmp';fs.writeFileSync(tmp,data);fs.renameSync(tmp,target);}
  const record={file,storedSize:data.length,originalSize:bytes.length,lossless,transform};index[key]=record;return {...record};
 })();inflight.set(key,task);try{return await task;}finally{inflight.delete(key);}
}
function transformQuestion(q,item){
 const image=item.asset?q.image.split('?')[0]+'?v='+path.basename(item.asset).split('.')[0]:q.image;
 const t=item.transform;if(!t)return {...q,image};
 const original=q.sourceGeometry||{width:q.width,height:q.height,crop:q.crop,frameCrop:q.frameCrop,evidenceCrop:q.evidenceCrop};
 if(original.frameCrop&&original.crop){const a=original.frameCrop,b=original.crop,x=Math.min(a.x,b.x),y=Math.min(a.y,b.y);original.frameCrop={x,y,w:Math.max(a.x+a.w,b.x+b.w)-x,h:Math.max(a.y+a.h,b.y+b.h)-y};}
 const move=r=>r?{x:r.x-t.x,y:r.y-t.y,w:r.w,h:r.h}:r;
 return {...q,image,sourceGeometry:original,width:t.width,height:t.height,crop:move(original.crop),frameCrop:move(original.frameCrop||{x:t.x,y:t.y,w:t.width,h:t.height}),evidenceCrop:move(original.evidenceCrop)};
}
async function compact(m,bank,onProgress=()=>{}){
 const questionByPath=new Map(bank.questions.map(q=>[q.id,q]));let cursor=0,done=0;
 const worker=async()=>{while(cursor<m.items.length){const item=m.items[cursor++];if(!item.asset){const q=questionByPath.get(item.path),stored=await storeAsset(item,q);item.asset=stored.file;item.storedSize=stored.storedSize;item.transform=stored.transform;item.originalSize=item.size;item.absolute=assetFile(stored.file);}done++;onProgress(done,m.items.length);}};
 await Promise.all([worker(),worker()]);flushAssets();saveManifest(m);
 bank.questions=bank.questions.map(q=>transformQuestion(q,m.items.find(i=>i.path===q.id)));saveBank(bank);
 return bank;
}
function packOcr(id){const dir=path.join(directory(id),'ocr');if(!fs.existsSync(dir))return;const records=[];for(const f of fs.readdirSync(dir)){if(!/^\d+\.json$/.test(f))continue;records.push(read(path.join(dir,f)));}if(records.length)write(path.join(directory(id),'ocr.json.gz'),{version:1,records},true);}
function unpackOcr(id){const p=path.join(directory(id),'ocr.json.gz');if(!fs.existsSync(p))return;const dir=path.join(directory(id),'ocr');fs.mkdirSync(dir,{recursive:true});for(const r of read(p).records){const f=path.join(dir,r.index+'.json');if(!fs.existsSync(f))write(f,r);}}
function removeScratch(id){idOK(id);const ocr=inside(ROOT,path.join(directory(id),'ocr'));if(fs.existsSync(ocr))fs.rmSync(ocr,{recursive:true,force:true});const work=inside(path.join(ROOT,'.work'),path.join(ROOT,'.work',id));if(fs.existsSync(work))fs.rmSync(work,{recursive:true,force:true});}
function stats(){let bytes=0,files=0;if(fs.existsSync(ROOT)){const walk=p=>{for(const f of fs.readdirSync(p,{withFileTypes:true})){if(f.isSymbolicLink())continue;const full=path.join(p,f.name);if(f.isDirectory())walk(full);else{bytes+=fs.statSync(full).size;files++;}}};walk(ROOT);}return {bytes,files,subjects:subjects().length};}
function pruneUnusedAssets(){const used=new Set(manifests().flatMap(m=>m.items.map(i=>i.asset).filter(Boolean))),index=loadAssets();let removed=0;for(const [key,a] of Object.entries(index)){if(used.has(a.file))continue;const p=inside(path.join(ROOT,'_assets'),assetFile(a.file));if(fs.existsSync(p)&&/^[a-f0-9]{64}\.[a-z0-9]+$/i.test(path.basename(p))){removed+=fs.statSync(p).size;fs.unlinkSync(p);}delete index[key];}flushAssets();return removed;}
module.exports={ROOT,read,write,inside,directory,createDirectory,manifestPath,loadManifest,saveManifest,bankPath,hasBank,loadBank,saveBank,available,manifests,subjects,region,visibleRegions,compact,transformQuestion,packOcr,unpackOcr,removeScratch,stats,flushAssets,pruneUnusedAssets};
