const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const APP=path.resolve(__dirname,'..'),ROOT=path.resolve(APP,'..',process.env.STUDY_DATA_ROOT||'Du_lieu_on_tap');
const locations=new Map(),inflight=new Map();let assetIndex=null;
const read=p=>JSON.parse((p.endsWith('.gz')?zlib.gunzipSync(fs.readFileSync(p)):fs.readFileSync(p)).toString('utf8').replace(/^\uFEFF/,''));
function inside(root,p){const r=path.relative(path.resolve(root),path.resolve(p));if(r==='..'||r.startsWith('..'+path.sep)||path.isAbsolute(r))throw Error('Đường dẫn dữ liệu vượt khỏi thư mục cho phép.');return path.resolve(p);}
function write(p,value,gzip=false){inside(ROOT,p);fs.mkdirSync(path.dirname(p),{recursive:true});const data=Buffer.from(JSON.stringify(value)),tmp=p+'.tmp';fs.writeFileSync(tmp,gzip?zlib.gzipSync(data,{level:9}):data);fs.renameSync(tmp,p);}
function idOK(id){if(!/^[a-f0-9]{32}$/.test(id))throw Error('Mã môn học không hợp lệ.');return id;}
function discover(){if(!fs.existsSync(ROOT))return;for(const f of fs.readdirSync(ROOT,{withFileTypes:true})){if(!f.isDirectory()||['_assets','.work'].includes(f.name))continue;const dir=inside(ROOT,path.join(ROOT,f.name)),mp=path.join(dir,'manifest.json');if(!fs.existsSync(mp))continue;try{const m=read(mp);if(/^[a-f0-9]{32}$/.test(m.id))locations.set(m.id,dir);}catch{}}}
function directory(id){idOK(id);if(locations.has(id)&&!fs.existsSync(locations.get(id)))locations.delete(id);if(!locations.has(id))discover();return locations.get(id)||inside(ROOT,path.join(ROOT,id));}
function createDirectory(id,name){idOK(id);if(!locations.has(id))discover();if(locations.has(id))return locations.get(id);let slug=String(name).normalize('NFC').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').replace(/[. ]+$/,'').slice(0,80)||'Mon_hoc';if(/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(slug)||['_assets','.work'].includes(slug.toLowerCase()))slug='Mon_'+slug;let dir=inside(ROOT,path.join(ROOT,slug));if(fs.existsSync(dir))dir=inside(ROOT,path.join(ROOT,slug+'--'+id.slice(0,8)));if(fs.existsSync(dir)&&!fs.existsSync(path.join(dir,'manifest.json')))dir=inside(ROOT,path.join(ROOT,slug+'--'+id));fs.mkdirSync(dir,{recursive:true});locations.set(id,dir);return dir;}
function manifestPath(id){return path.join(directory(id),'manifest.json');}
function loadManifest(id){const m=read(manifestPath(id));for(const item of m.items){if(item.asset)item.absolute=inside(ROOT,path.join(ROOT,...item.asset.split('/')));else if(item.inputRelative)item.absolute=inside(ROOT,path.join(ROOT,...item.inputRelative.split('/')));if(item.normalizedRelative)item.ocrAbsolute=inside(ROOT,path.join(ROOT,...item.normalizedRelative.split('/')));}return m;}
function saveManifest(m){write(manifestPath(m.id),m);}
function bankPath(id){const gz=path.join(directory(id),'bank.json.gz');return fs.existsSync(gz)?gz:path.join(directory(id),'bank.json');}
function hasBank(id){return fs.existsSync(bankPath(id));}
function imageUrl(id,item){return '/source/'+id+'/'+item.index+'?v=img2-'+(item.asset?path.basename(item.asset).split('.')[0]:item.size+'-'+item.modified);}
function loadBank(id){const bank=read(bankPath(id)),m=loadManifest(id),items=new Map(m.items.map(i=>[i.path,i]));bank.questions=bank.questions.map(q=>{const item=items.get(q.id);return item?{...q,image:imageUrl(id,item)}:q;});bank.documents=(bank.documents||[]).map(d=>{const item=items.get(d.name);return item?{...d,url:imageUrl(id,item)}:d;});return bank;}
function saveBank(bank){write(path.join(directory(bank.id),'bank.json.gz'),bank,true);write(path.join(directory(bank.id),'subject.json'),{id:bank.id,name:bank.name,total:bank.questions.length,sets:new Set(bank.questions.map(q=>q.set)).size,failed:bank.failures.length,updatedAt:bank.generatedAt,ready:true});}
function available(item){try{return fs.statSync(item.absolute).size===(item.storedSize??item.size);}catch{return false;}}
function invalidateOcr(id,list){const indices=new Set(list),packed=path.join(directory(id),'ocr.json.gz');if(fs.existsSync(packed)){let raw;try{raw=read(packed);if(!Array.isArray(raw.records))throw Error('Invalid OCR cache');}catch{fs.renameSync(packed,packed+'.damaged-'+Date.now());}if(raw?.records){raw.records=raw.records.filter(r=>!indices.has(r.index));write(packed,raw,true);}}for(const index of indices){const p=path.join(directory(id),'ocr',index+'.json');if(fs.existsSync(p))fs.unlinkSync(p);}}
function prepareRepair(m,forced=[]){
 const force=new Set(forced),indices=new Set();for(const item of m.items){if(available(item)&&!force.has(item.index))continue;indices.add(item.index);const rebuild=force.has(item.index)||!!item.asset||item.forceAsset;const rel='.work/'+m.id+'/files/'+item.index+path.extname(item.path).toLowerCase();for(const field of ['asset','storedSize','transform','storageMode','normalizedRelative','ocrAbsolute','imageWidth','imageHeight','normalizationError'])delete item[field];if(rebuild)item.forceAsset=true;else delete item.forceAsset;item.inputRelative=rel;item.absolute=inside(ROOT,path.join(ROOT,...rel.split('/')));}
 if(!indices.size)return;m.root=null;
 invalidateOcr(m.id,indices);
 saveManifest(m);
}
function manifests(){discover();const result=[];for(const id of locations.keys()){try{result.push(loadManifest(id));}catch{}}return result;}
function subjects(){const result=[];for(const m of manifests()){if(!hasBank(m.id))continue;const missing=m.items.filter(i=>!available(i)).length,base={id:m.id,name:m.name,missing,pending:!m.items.every(i=>i.asset),folder:path.basename(directory(m.id))};try{const p=path.join(directory(m.id),'subject.json');let b;try{b=read(p);if(!Number.isFinite(b.total)||!Number.isFinite(b.sets))throw Error('Invalid subject summary');}catch{b=loadBank(m.id);}result.push({...base,total:b.total??b.questions.length,sets:b.sets??new Set(b.questions.map(q=>q.set)).size,failed:b.failed??b.failures.length,updatedAt:b.updatedAt||b.generatedAt||'',ready:!missing&&!base.pending});}catch{result.push({...base,total:0,sets:0,failed:0,updatedAt:'',ready:false,error:'Dữ liệu môn bị hỏng. Chọn lại thư mục đề để khôi phục.'});}}return result.sort((a,b)=>a.name.localeCompare(b.name,'vi',{numeric:true})||b.updatedAt.localeCompare(a.updatedAt));}
function assetFile(p){return inside(ROOT,path.join(ROOT,...p.split('/')));}
function loadAssets(){if(!assetIndex){const p=path.join(ROOT,'_assets','index.json');assetIndex=fs.existsSync(p)?read(p):{};}return assetIndex;}
function flushAssets(){if(assetIndex)write(path.join(ROOT,'_assets','index.json'),assetIndex);}
function visibleRegions(q){if(!q)return [];const f=q.frameCrop||{x:0,y:0,w:q.evidenceCrop?Math.max(1,q.evidenceCrop.x-8):q.width,h:q.height},c=q.crop||f,x=Math.min(f.x,c.x),y=Math.min(f.y,c.y);return [{x,y,w:Math.max(f.x+f.w,c.x+c.w)-x,h:Math.max(f.y+f.h,c.y+c.h)-y},q.evidenceCrop].filter(Boolean).map(r=>({left:Math.max(0,Math.floor(r.x)),top:Math.max(0,Math.floor(r.y)),width:Math.min(q.width,Math.ceil(r.x+r.w))-Math.max(0,Math.floor(r.x)),height:Math.min(q.height,Math.ceil(r.y+r.h))-Math.max(0,Math.floor(r.y))}));}
function region(q){if(!q)return null;const parts=visibleRegions(q),x=Math.min(...parts.map(r=>r.left)),y=Math.min(...parts.map(r=>r.top));const right=Math.max(...parts.map(r=>r.left+r.width)),bottom=Math.max(...parts.map(r=>r.top+r.height));return {left:x,top:y,width:right-x,height:bottom-y,sourceWidth:q.width,sourceHeight:q.height};}
async function storeAsset(item,q){
 const bytes=await fs.promises.readFile(item.ocrAbsolute||item.absolute),key=crypto.createHash('sha256').update('full-image-v3').update(bytes).digest('hex'),index=loadAssets();
 if(!item.forceAsset&&index[key]&&fs.existsSync(assetFile(index[key].file))&&fs.statSync(assetFile(index[key].file)).size===index[key].storedSize)return {...index[key]};
 if(inflight.has(key))return inflight.get(key);
 const task=(async()=>{
  let data=bytes,ext=item.normalizedRelative?'.png':path.extname(item.path).toLowerCase()||'.bin',transform=null,lossless=false;
  if(q&&/\.(png|jpe?g|webp|bmp)$/i.test(item.path)){
   try{
    const encoded=await require('./codec.cjs')(bytes,{limitInputPixels:64000000}).webp({lossless:true,effort:2}).toBuffer();
    // Keep every pixel. Cropping belongs to the viewer, never destructive storage.
    if(encoded.length<bytes.length){data=encoded;ext='.webp';lossless=true;}
   }catch(e){if(e.code==='MODULE_NOT_FOUND')throw Error('Thiếu bộ nén ảnh. Chạy npm install trong thư mục tool.');}
  }
  const file='_assets/'+key+ext,target=assetFile(file);fs.mkdirSync(path.dirname(target),{recursive:true});if(item.forceAsset||!fs.existsSync(target)||fs.statSync(target).size!==data.length){const tmp=target+'.tmp';fs.writeFileSync(tmp,data);fs.renameSync(tmp,target);}
  const record={file,storedSize:data.length,originalSize:bytes.length,lossless,transform,storageMode:'full-image-v3'};index[key]=record;return {...record};
 })();inflight.set(key,task);try{return await task;}finally{inflight.delete(key);}
}
function transformQuestion(q,item){
 const image=item.asset?q.image.split('?')[0]+'?v=img2-'+path.basename(item.asset).split('.')[0]:q.image;
 if(q.assetGeometry)return {...q,image};
 const t=item.transform;if(!t)return {...q,image};
 const original=q.sourceGeometry||{width:q.width,height:q.height,crop:q.crop,frameCrop:q.frameCrop,evidenceCrop:q.evidenceCrop};
 if(original.frameCrop&&original.crop){const a=original.frameCrop,b=original.crop,x=Math.min(a.x,b.x),y=Math.min(a.y,b.y);original.frameCrop={x,y,w:Math.max(a.x+a.w,b.x+b.w)-x,h:Math.max(a.y+a.h,b.y+b.h)-y};}
 const move=r=>r?{x:r.x-t.x,y:r.y-t.y,w:r.w,h:r.h}:r;
 return {...q,image,sourceGeometry:original,width:t.width,height:t.height,crop:move(original.crop),frameCrop:move(original.frameCrop||{x:t.x,y:t.y,w:t.width,h:t.height}),evidenceCrop:move(original.evidenceCrop)};
}
async function compact(m,bank,onProgress=()=>{}){
 const questionByPath=new Map(bank.questions.map(q=>[q.id,q]));let cursor=0,done=0;
 const worker=async()=>{while(cursor<m.items.length){const item=m.items[cursor++];if(!item.asset){const q=questionByPath.get(item.path),stored=await storeAsset(item,q);item.asset=stored.file;item.storedSize=stored.storedSize;item.transform=stored.transform;item.storageMode=stored.storageMode;item.originalSize=item.size;item.absolute=assetFile(stored.file);}done++;onProgress(done,m.items.length);}};
 await Promise.all([worker(),worker()]);flushAssets();saveManifest(m);
 const items=new Map(m.items.map(i=>[i.path,i]));bank.questions=bank.questions.map(q=>transformQuestion(q,items.get(q.id)));for(const item of m.items){delete item.ocrAbsolute;delete item.normalizedRelative;delete item.forceAsset;}if(m.items.every(i=>i.asset))m.root=null;saveManifest(m);saveBank(bank);
 return bank;
}
function packOcr(id){const dir=path.join(directory(id),'ocr');if(!fs.existsSync(dir))return;const records=[];for(const f of fs.readdirSync(dir)){if(!/^\d+\.json$/.test(f))continue;records.push(read(path.join(dir,f)));}if(records.length)write(path.join(directory(id),'ocr.json.gz'),{version:1,records},true);}
function unpackOcr(id){const p=path.join(directory(id),'ocr.json.gz');if(!fs.existsSync(p))return;let packed;try{packed=read(p);if(!Array.isArray(packed.records))throw Error('Invalid OCR cache');}catch{fs.renameSync(p,p+'.damaged-'+Date.now());return;}const dir=path.join(directory(id),'ocr');fs.mkdirSync(dir,{recursive:true});for(const r of packed.records){const f=path.join(dir,r.index+'.json');if(!fs.existsSync(f))write(f,r);}}
function removeScratch(id){idOK(id);const ocr=inside(ROOT,path.join(directory(id),'ocr')),work=inside(path.join(ROOT,'.work'),path.join(ROOT,'.work',id));for(const p of [ocr,work])if(fs.existsSync(p)){try{fs.rmSync(p,{recursive:true,force:true,maxRetries:5,retryDelay:200});}catch(e){console.warn('Có thể dọn thư mục tạm sau khi đóng tool:',p,e.code);}}}
function stats(){let bytes=0,files=0;if(fs.existsSync(ROOT)){const walk=p=>{for(const f of fs.readdirSync(p,{withFileTypes:true})){if(f.isSymbolicLink())continue;const full=path.join(p,f.name);if(f.isDirectory())walk(full);else{bytes+=fs.statSync(full).size;files++;}}};walk(ROOT);}return {bytes,files,subjects:subjects().length};}
function pruneUnusedAssets(){const used=new Set(manifests().flatMap(m=>m.items.map(i=>i.asset).filter(Boolean))),index=loadAssets();let removed=0;for(const [key,a] of Object.entries(index)){if(used.has(a.file))continue;const p=inside(path.join(ROOT,'_assets'),assetFile(a.file));if(fs.existsSync(p)&&/^[a-f0-9]{64}\.[a-z0-9]+$/i.test(path.basename(p))){removed+=fs.statSync(p).size;fs.unlinkSync(p);}delete index[key];}flushAssets();return removed;}
module.exports={ROOT,read,write,inside,directory,createDirectory,manifestPath,loadManifest,saveManifest,bankPath,hasBank,loadBank,saveBank,available,prepareRepair,invalidateOcr,manifests,subjects,region,visibleRegions,compact,transformQuestion,packOcr,unpackOcr,removeScratch,stats,flushAssets,pruneUnusedAssets};
