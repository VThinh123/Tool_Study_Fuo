const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const B=require('./lib/banks.cjs'),F=require('./folder-core.js');
const S=require('./lib/storage.cjs');
const W=require('./lib/windows.cjs');
const TYPE={'html':'text/html; charset=utf-8','js':'text/javascript; charset=utf-8','css':'text/css; charset=utf-8','png':'image/png','jpg':'image/jpeg','jpeg':'image/jpeg','webp':'image/webp','bmp':'image/bmp','pdf':'application/pdf'};
const STATIC=new Set(['index.html','style.css','app.js','core.js','folder-core.js','folder-loader.js']);
function makeServer(){
 const jobs=new Map(),manifests=new Map(),token=crypto.randomBytes(24).toString('hex');let active=null;
 const equivalent=(a,b)=>a.name===b.name&&a.files.length===b.files.length&&a.files.every((f,i)=>{const g=b.files[i];return f.path===g.path&&f.size===g.size&&f.kind===g.kind&&Math.abs(f.modified-g.modified)<=2;});
 for(const m of B.listManifests())manifests.set(m.id,m);
 function getManifest(id){if(manifests.has(id))return manifests.get(id);if(!fs.existsSync(S.manifestPath(id)))throw Error('Không tìm thấy môn học đã lưu.');const m=B.loadManifest(id);manifests.set(id,m);return m;}
 function json(res,code,value){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value));}
 async function body(req,limit){const chunks=[];let size=0;for await(const b of req){size+=b.length;if(size>limit)throw Error('Dung lượng gửi lên vượt giới hạn.');chunks.push(b);}return Buffer.concat(chunks);}
 function file(res,p,cache=true){if(!fs.existsSync(p)){json(res,404,{error:'Không tìm thấy tệp. Hãy chọn lại thư mục nếu ảnh gốc đã di chuyển.'});return;}const type=TYPE[path.extname(p).slice(1).toLowerCase()]||'application/octet-stream';res.writeHead(200,{'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':cache?'private, max-age=3600':'no-cache'});fs.createReadStream(p).on('error',()=>res.destroy()).pipe(res);}
 const server=http.createServer(async(req,res)=>{
  try{
   const address=server.address(),origin='http://127.0.0.1:'+address.port;
   if(req.headers.host!=='127.0.0.1:'+address.port){json(res,403,{error:'Chỉ truy cập qua địa chỉ cục bộ của tool.'});return;}
   if(req.headers.origin&&req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site'){json(res,403,{error:'Yêu cầu không cùng nguồn.'});return;}
   const url=new URL(req.url,origin),p=url.pathname;
   if(p==='/api/health'&&req.method==='GET'){json(res,200,{app:'study-folders',version:W.RUNTIME_VERSION,pid:process.pid});return;}
   if(p==='/api/session'&&req.method==='GET'){json(res,200,{token,version:W.RUNTIME_VERSION,ocr:'Windows OCR'});return;}
   if(p.startsWith('/api/')&&req.headers['x-study-token']!==token){json(res,403,{error:'Phiên làm việc đã hết hạn. Tải lại trang rồi chọn thư mục.'});return;}
   if(p==='/api/subjects'&&req.method==='GET'){json(res,200,{subjects:B.listSubjects().map(s=>({...s,busy:jobs.get(s.id)?.status==='processing'})),dataFolder:'Du_lieu_on_tap'});return;}
   if(p==='/api/manifest'&&req.method==='POST'){
    const input=JSON.parse((await body(req,5*1024*1024)).toString()),m=F.manifest(input.name,input.files);let id=B.identify(m),stored=manifests.get(id);
    // Browser File.lastModified can truncate Windows timestamps 1 ms differently than Node.
    if(!stored){stored=[...manifests.values()].find(candidate=>equivalent(m,candidate));if(stored)id=stored.id;}
    if(!stored){stored=B.listManifests().find(candidate=>equivalent(m,candidate));if(stored)id=stored.id;}
    if(!stored)stored=B.create(m);manifests.set(id,stored);
    if(stored.root&&stored.items.some(f=>!B.available(f))){stored=B.create(m);manifests.set(id,stored);}
    const ready=B.hasBank(id)&&B.loadBank(id).failures.length===0;
    const missing=stored.items.filter(f=>!B.available(f)).map(f=>f.index);
    json(res,200,{id,ready:ready&&!missing.length,missing,total:stored.items.filter(f=>f.kind==='question').length,sets:new Set(stored.items.filter(f=>f.kind==='question').map(f=>path.posix.dirname(f.path))).size});return;
   }
   let match=p.match(/^\/api\/upload\/([a-f0-9]{32})\/(\d+)$/);
   if(match&&req.method==='POST'){
    const m=getManifest(match[1]),index=Number(match[2]),item=m.items[index];if(!item)throw Error('Tệp không nằm trong thư mục đã chọn.');if(m.root||item.asset)throw Error('Không thể ghi đè ảnh gốc hoặc ảnh đã lưu.');
    const bytes=await body(req,64*1024*1024);if(bytes.length!==item.size)throw Error('Kích thước tệp không khớp. Hãy chọn lại thư mục.');
    fs.mkdirSync(path.dirname(item.absolute),{recursive:true});fs.writeFileSync(item.absolute+'.part',bytes);fs.renameSync(item.absolute+'.part',item.absolute);json(res,200,{ok:true});return;
   }
   match=p.match(/^\/api\/process\/([a-f0-9]{32})$/);
   if(match&&req.method==='POST'){
    const m=getManifest(match[1]),id=m.id;if(active&&active!==id){json(res,409,{error:'Tool đang xử lý một thư mục khác. Hãy đợi xử lý xong rồi thử lại.'});return;}
    if(jobs.get(id)?.status==='processing'){json(res,200,jobs.get(id));return;}
    if(m.items.some(i=>!fs.existsSync(i.absolute)))throw Error('Chưa nhận đủ tệp. Hãy chọn lại thư mục để tiếp tục.');
    const job={status:'processing',done:0,total:m.items.filter(i=>i.kind==='question').length,name:m.name};jobs.set(id,job);active=id;
    B.runRecognition(m,(n,t,phase)=>{job.done=n;job.total=t;job.phase=phase;}).then(bank=>{job.status='ready';job.summary=B.summary(bank);job.failures=bank.failures;}).catch(e=>{job.status='error';job.error=e.message;}).finally(()=>{active=null;});json(res,202,job);return;
   }
   match=p.match(/^\/api\/status\/([a-f0-9]{32})$/);
   if(match&&req.method==='GET'){const id=match[1];getManifest(id);const j=jobs.get(id);if(j){json(res,200,j);return;}json(res,200,B.hasBank(id)?{status:'ready',summary:B.summary(B.loadBank(id))}:{status:'idle'});return;}
   match=p.match(/^\/api\/bank\/([a-f0-9]{32})$/);
   if(match&&req.method==='GET'){getManifest(match[1]);if(!B.hasBank(match[1]))throw Error('Môn học chưa được xử lý.');json(res,200,B.loadBank(match[1]));return;}
   match=p.match(/^\/source\/([a-f0-9]{32})\/(\d+)$/);
   if(match&&req.method==='GET'){const m=getManifest(match[1]),i=m.items[Number(match[2])];if(!i)throw Error('Ảnh không hợp lệ.');file(res,i.absolute);return;}
   const asset=p==='/'?'index.html':p.slice(1);if(req.method==='GET'&&STATIC.has(asset)){file(res,path.join(B.APP,asset),false);return;}
   json(res,404,{error:'Không tìm thấy nội dung.'});
  }catch(e){if(!res.headersSent)json(res,400,{error:e.message});else res.destroy();}
 });
 server.requestTimeout=120000;server.headersTimeout=15000;
 return server;
}
if(require.main===module){const port=Number(process.env.STUDY_PORT||4173),server=makeServer();server.listen(port,'127.0.0.1',()=>console.log('Tool on tap: http://127.0.0.1:'+port));server.on('error',e=>{console.error(e.message);process.exitCode=1;});}
module.exports={makeServer};
