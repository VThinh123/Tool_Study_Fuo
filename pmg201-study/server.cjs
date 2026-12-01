const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const B=require('./lib/banks.cjs'),F=require('./folder-core.js');
const S=require('./lib/storage.cjs');
const W=require('./lib/windows.cjs');
const TYPE={'html':'text/html; charset=utf-8','js':'text/javascript; charset=utf-8','css':'text/css; charset=utf-8','png':'image/png','jpg':'image/jpeg','jpeg':'image/jpeg','webp':'image/webp','bmp':'image/bmp','pdf':'application/pdf'};
const STATIC=new Set(['index.html','style.css','app.js','core.js','image-layout.js','quiz-core.js','folder-core.js','folder-loader.js']);
function makeServer(){
 const jobs=new Map(),manifests=new Map(),pngCache=new Map(),pngPending=new Map(),token=crypto.randomBytes(24).toString('hex');let active=null,pngBytes=0;
 const equivalent=(a,b,metadata=true)=>{if(metadata&&a.name!==b.name||a.files.length!==b.files.length)return false;const files=new Map(b.files.map(f=>[f.path,f]));return a.files.every(f=>{const g=files.get(f.path);return g&&f.size===g.size&&f.kind===g.kind&&(!metadata||Math.abs(f.modified-g.modified)<=2);});};
 const explain=e=>['EACCES','EPERM'].includes(e.code)?'Tool chưa có quyền đọc/ghi dữ liệu. Hãy giải nén vào thư mục có quyền ghi (ví dụ Documents hoặc ổ D:), rồi mở lại. Không chạy trực tiếp trong ZIP hay Program Files.':e.code==='ENOSPC'?'Ổ đĩa không đủ chỗ để lưu môn. Hãy giải phóng dung lượng rồi nhập lại.':e.message;
 for(const m of B.listManifests())manifests.set(m.id,m);
 function getManifest(id,reload=false){if(!reload&&manifests.has(id))return manifests.get(id);if(!fs.existsSync(S.manifestPath(id)))throw Error('Không tìm thấy môn học đã lưu.');const m=B.loadManifest(id);manifests.set(id,m);return m;}
 function json(res,code,value){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value));}
 async function body(req,limit){const chunks=[];let size=0;for await(const b of req){size+=b.length;if(size>limit)throw Error('Dung lượng gửi lên vượt giới hạn.');chunks.push(b);}return Buffer.concat(chunks);}
 function file(res,p,cache=true,head=false){if(!fs.existsSync(p)||!fs.statSync(p).isFile()){json(res,404,{error:'Không tìm thấy tệp ảnh. Chọn lại thư mục đề để khôi phục; khi chuyển máy cần chép cả Du_lieu_on_tap và _assets.'});return;}const type=TYPE[path.extname(p).slice(1).toLowerCase()]||'application/octet-stream';res.writeHead(200,{'Content-Type':type,'Content-Length':fs.statSync(p).size,'X-Content-Type-Options':'nosniff','Cache-Control':cache?'private, max-age=3600':'no-cache'});if(head){res.end();return;}fs.createReadStream(p).on('error',()=>res.destroy()).pipe(res);}
 async function png(res,p,head){
  if(!fs.existsSync(p)){json(res,404,{error:'Thiếu ảnh trong thư viện. Chọn lại thư mục đề để khôi phục.'});return;}
  const stat=fs.statSync(p),key=p+':'+stat.size+':'+stat.mtimeMs;let bytes=pngCache.get(key);
  if(!bytes){let pending=pngPending.get(key);if(!pending){pending=require('./lib/codec.cjs')(p,{limitInputPixels:64000000}).flatten({background:'#ffffff'}).png({compressionLevel:3}).toBuffer();pngPending.set(key,pending);}try{bytes=await pending;}catch{json(res,422,{error:'Không giải mã được tệp ảnh này. Hãy kiểm tra ảnh gốc hoặc đổi sang PNG rồi nhập lại.'});return;}finally{pngPending.delete(key);}
   if(bytes.length<=32*1024*1024&&!pngCache.has(key)){while(pngBytes+bytes.length>32*1024*1024&&pngCache.size){const first=pngCache.keys().next().value;pngBytes-=pngCache.get(first).length;pngCache.delete(first);}pngCache.set(key,bytes);pngBytes+=bytes.length;}
  }
  res.writeHead(200,{'Content-Type':'image/png','Content-Length':bytes.length,'X-Content-Type-Options':'nosniff','Cache-Control':'private, max-age=3600'});res.end(head?undefined:bytes);
 }
 const server=http.createServer(async(req,res)=>{
  try{
   const address=server.address(),origin='http://127.0.0.1:'+address.port;
   if(req.headers.host!=='127.0.0.1:'+address.port){json(res,403,{error:'Chỉ truy cập qua địa chỉ cục bộ của tool.'});return;}
   if(req.headers.origin&&req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site'){json(res,403,{error:'Yêu cầu không cùng nguồn.'});return;}
   const url=new URL(req.url,origin),p=url.pathname;
   if(p==='/api/health'&&req.method==='GET'){json(res,200,{app:'study-folders',version:W.RUNTIME_VERSION,pid:process.pid,appDirectory:B.APP,dataDirectory:S.ROOT,busy:!!active});return;}
   if(p==='/api/session'&&req.method==='GET'){json(res,200,{token,version:W.RUNTIME_VERSION,ocr:'Windows OCR'});return;}
   if(p.startsWith('/api/')&&req.headers['x-study-token']!==token){json(res,403,{error:'Phiên làm việc đã hết hạn. Tải lại trang rồi chọn thư mục.'});return;}
   if(p==='/api/subjects'&&req.method==='GET'){json(res,200,{subjects:B.listSubjects().map(s=>({...s,busy:jobs.get(s.id)?.status==='processing'})),dataFolder:'Du_lieu_on_tap'});return;}
   if(p==='/api/manifest'&&req.method==='POST'){
    const input=JSON.parse((await body(req,5*1024*1024)).toString()),m=F.manifest(input.name,input.files);let id=B.identify(m),stored=manifests.get(id);
    if(input.repair){const previous=getManifest(input.repair.bankId);if(!equivalent(m,previous,false))throw Error('Hãy chọn đúng thư mục chứa bộ đề gốc của môn cần khôi phục.');stored=previous;id=previous.id;}
    // Browser File.lastModified can truncate Windows timestamps 1 ms differently than Node.
    if(!stored){stored=[...manifests.values()].find(candidate=>equivalent(m,candidate));if(stored)id=stored.id;}
    if(!stored){stored=B.listManifests().find(candidate=>equivalent(m,candidate));if(stored)id=stored.id;}
    if(!stored)stored=B.create(m);manifests.set(id,stored);
    if(jobs.get(id)?.status==='processing'){json(res,409,{error:'Môn này đang được xử lý. Hãy chờ hoàn tất trước khi nhập lại.'});return;}
    let forced=[];if(input.repair){if(input.repair.bankId!==id||!Array.isArray(input.repair.indices)||input.repair.indices.length>100||input.repair.indices.some(i=>!Number.isInteger(i)||!stored.items[i]))throw Error('Hãy chọn đúng thư mục của môn cần khôi phục ảnh.');forced=input.repair.indices;}
    if(forced.length||stored.items.some(f=>!B.available(f)))S.prepareRepair(stored,forced);
    let ready=false;if(B.hasBank(id)){try{ready=B.loadBank(id).failures.length===0&&stored.items.every(i=>i.asset);}catch{S.prepareRepair(stored,stored.items.map(i=>i.index));}}
    const missing=stored.items.filter(f=>!B.available(f)).map(f=>f.index);
    if(!ready||missing.length){W.powerShell();try{require('sharp');}catch{throw Error('Bộ đọc ảnh chưa được cài đúng trên máy. Chạy lại Cai_Dat_Lan_Dau.cmd rồi nhập đề.');}}
    json(res,200,{id,ready:ready&&!missing.length,missing,missingFiles:missing.map(index=>({index,path:stored.items[index].path})),total:stored.items.filter(f=>f.kind==='question').length,sets:new Set(stored.items.filter(f=>f.kind==='question').map(f=>path.posix.dirname(f.path))).size});return;
   }
   let match=p.match(/^\/api\/upload\/([a-f0-9]{32})\/(\d+)$/);
   if(match&&req.method==='POST'){
    const m=getManifest(match[1]),index=Number(match[2]),item=m.items[index];if(!item)throw Error('Tệp không nằm trong thư mục đã chọn.');if(jobs.get(m.id)?.status==='processing'){json(res,409,{error:'Không thể thay ảnh khi môn đang được xử lý.'});return;}if(m.root||item.asset)throw Error('Không thể ghi đè ảnh gốc hoặc ảnh đã lưu.');
    const bytes=await body(req,64*1024*1024);if(bytes.length!==item.size)throw Error('Kích thước tệp không khớp. Hãy chọn lại thư mục.');
    fs.mkdirSync(path.dirname(item.absolute),{recursive:true});fs.writeFileSync(item.absolute+'.part',bytes);fs.renameSync(item.absolute+'.part',item.absolute);json(res,200,{ok:true});return;
   }
   match=p.match(/^\/api\/process\/([a-f0-9]{32})$/);
   if(match&&req.method==='POST'){
    const m=getManifest(match[1]),id=m.id;if(active&&active!==id){json(res,409,{error:'Tool đang xử lý một thư mục khác. Hãy đợi xử lý xong rồi thử lại.'});return;}
    if(jobs.get(id)?.status==='processing'){json(res,200,jobs.get(id));return;}
    if(m.items.some(i=>!fs.existsSync(i.absolute)))throw Error('Chưa nhận đủ tệp. Hãy chọn lại thư mục để tiếp tục.');
    const job={status:'processing',done:0,total:m.items.filter(i=>i.kind==='question').length,name:m.name};jobs.set(id,job);active=id;
    B.runRecognition(m,(n,t,phase)=>{job.done=n;job.total=t;job.phase=phase;}).then(bank=>{manifests.delete(id);job.status='ready';job.summary=B.summary(bank);job.failures=bank.failures;}).catch(e=>{job.status='error';job.error=explain(e);}).finally(()=>{active=null;});json(res,202,job);return;
   }
   match=p.match(/^\/api\/status\/([a-f0-9]{32})$/);
   if(match&&req.method==='GET'){const id=match[1],m=getManifest(id);const j=jobs.get(id);if(j){json(res,200,j);return;}json(res,200,B.hasBank(id)&&m.items.every(i=>i.asset)?{status:'ready',summary:B.summary(B.loadBank(id))}:{status:'idle'});return;}
   match=p.match(/^\/api\/bank\/([a-f0-9]{32})$/);
   if(match&&req.method==='GET'){getManifest(match[1]);if(!B.hasBank(match[1]))throw Error('Môn học chưa được xử lý.');json(res,200,B.loadBank(match[1]));return;}
   match=p.match(/^\/source\/([a-f0-9]{32})\/(\d+)$/);
   if(match&&['GET','HEAD'].includes(req.method)){const m=getManifest(match[1],true),i=m.items[Number(match[2])];if(!i)throw Error('Ảnh không hợp lệ.');const imagePath=!i.asset&&i.ocrAbsolute&&fs.existsSync(i.ocrAbsolute)?i.ocrAbsolute:i.absolute;if(url.searchParams.get('format')==='png'){await png(res,imagePath,req.method==='HEAD');return;}file(res,imagePath,!!i.asset,req.method==='HEAD');return;}
   const asset=p==='/'?'index.html':p.slice(1);if(req.method==='GET'&&STATIC.has(asset)){file(res,path.join(B.APP,asset),false);return;}
   json(res,404,{error:'Không tìm thấy nội dung.'});
  }catch(e){if(!res.headersSent)json(res,400,{error:explain(e)});else res.destroy();}
 });
 server.requestTimeout=120000;server.headersTimeout=15000;
 return server;
}
if(require.main===module){const port=W.port(),server=makeServer();server.listen(port,'127.0.0.1',()=>console.log('Tool on tap: http://127.0.0.1:'+port));server.on('error',e=>{console.error(e.message);process.exitCode=1;});}
module.exports={makeServer};
