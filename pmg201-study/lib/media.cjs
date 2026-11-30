const fs=require('node:fs'),path=require('node:path'),S=require('./storage.cjs');
async function prepare(m,progress=()=>{}){
 const sharp=require('./codec.cjs'),items=m.items.filter(i=>i.kind==='question');let done=0;
 // One decoder at a time limits peak memory on smaller computers.
 for(const item of items){
  let cached=false;if(item.asset){try{const raw=S.read(path.join(S.directory(m.id),'ocr',item.index+'.json'));cached=raw.recognizerVersion===3&&!raw.error;}catch{}}
  if(!cached){
   try{
    const bytes=await fs.promises.readFile(item.absolute),image=sharp(bytes,{limitInputPixels:64000000}),meta=await image.metadata();
    if(!meta.width||!meta.height)throw Error('Không đọc được kích thước ảnh.');
    item.imageWidth=meta.width;item.imageHeight=meta.height;
    const transparent=meta.hasAlpha&&!(await sharp(bytes).stats()).isOpaque;
    if(meta.format==='webp'||meta.orientation>1||transparent){
     const relative='.work/'+m.id+'/normalized/'+item.index+'.png',target=S.inside(S.ROOT,path.join(S.ROOT,...relative.split('/')));
     if(item.normalizedRelative!==relative||!fs.existsSync(target)){
      const normalized=await sharp(bytes,{limitInputPixels:64000000}).rotate().flatten({background:'#ffffff'}).png({compressionLevel:1}).toBuffer({resolveWithObject:true});
      fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target+'.part',normalized.data);fs.renameSync(target+'.part',target);item.imageWidth=normalized.info.width;item.imageHeight=normalized.info.height;if(!item.asset)S.invalidateOcr(m.id,[item.index]);
     }else{const current=await sharp(target).metadata();item.imageWidth=current.width;item.imageHeight=current.height;}
     item.normalizedRelative=relative;item.ocrAbsolute=target;
    }
    delete item.normalizationError;
   }catch(e){item.normalizationError=e.message;/* BMP can still be decoded by Windows. */}
  }
  progress(++done,items.length,'prepare');
 }
 S.saveManifest(m);
}
module.exports={prepare};
