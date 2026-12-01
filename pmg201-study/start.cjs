const fs=require('node:fs'),os=require('node:os'),crypto=require('node:crypto'),path=require('node:path'),{spawn}=require('node:child_process');
const W=require('./lib/windows.cjs'),S=require('./lib/storage.cjs'),port=W.port(),url='http://127.0.0.1:'+port;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const same=(a,b)=>a&&b&&path.resolve(a).toLowerCase()===path.resolve(b).toLowerCase();
async function health(){try{const r=await fetch(url+'/api/health',{signal:AbortSignal.timeout(1000)});let v;try{v=await r.json();}catch{throw Error('Cổng '+port+' đang được ứng dụng khác sử dụng. Hãy kiểm tra cổng rồi mở lại tool.');}if(v.app!=='study-folders')throw Error('Cổng '+port+' đang được ứng dụng khác sử dụng.');return v;}catch(e){if(e.cause?.code==='ECONNREFUSED'||e.name==='TimeoutError')return null;throw e;}}
async function main(){
 require('./scripts/doctor.cjs').check();
 let current=await health();
 if(current&&current.version>W.RUNTIME_VERSION)throw Error('Một phiên bản tool mới hơn đang chạy. Hãy dùng bản mới nhất từ GitHub.');
 const different=current&&(current.appDirectory&&!same(current.appDirectory,__dirname)||current.dataDirectory&&!same(current.dataDirectory,S.ROOT));
 if(current&&(current.version<W.RUNTIME_VERSION||different)){
  if(current.busy)throw Error('Tool đang nhập ảnh. Đợi nhập xong rồi mở bản cập nhật để tránh ngắt dữ liệu.');
  await new Promise((resolve,reject)=>{const p=spawn(W.powerShell(),['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(__dirname,'scripts','stop-old-server.ps1'),'-AppDirectory',__dirname,'-Port',String(port),'-MinimumVersion',String(different?W.RUNTIME_VERSION+1:W.RUNTIME_VERSION)],{windowsHide:true,stdio:'inherit'});p.once('error',reject);p.once('close',code=>code===0?resolve():reject(Error('Chưa đóng được phiên bản tool cũ. Đóng đúng cửa sổ chạy server rồi mở lại.')));});
  for(let i=0;i<30&&await health();i++)await wait(100);current=await health();
 }
 if(!current){
  const log=path.join(os.tmpdir(),'study-start-'+crypto.createHash('sha256').update(__dirname).digest('hex').slice(0,12)+'.log');
  if(fs.existsSync(log)&&fs.statSync(log).size>128*1024)fs.writeFileSync(log,'');const fd=fs.openSync(log,'a');let spawnError;
  try{const child=spawn(process.execPath,[path.join(__dirname,'server.cjs')],{cwd:__dirname,detached:true,windowsHide:true,stdio:['ignore',fd,fd]});child.once('error',e=>{spawnError=e;});child.unref();}finally{fs.closeSync(fd);}
  for(let i=0;i<60;i++){await wait(200);if(spawnError)throw spawnError;current=await health();if(current)break;}
  if(!current)throw Error('Không khởi động được tool. Nhật ký: '+log+'\n'+fs.readFileSync(log,'utf8').slice(-2000));
 }
 if(current.version<W.RUNTIME_VERSION||current.appDirectory&&!same(current.appDirectory,__dirname))throw Error('Bản tool cũ vẫn chạy. Đóng phiên bản cũ rồi mở lại Mo_Tool_On_Tap.cmd.');
 if(process.env.STUDY_NO_BROWSER!=='1')try{const browser=spawn(W.browserLauncher(),['url.dll,FileProtocolHandler',url+'/?v=answer-actions-11'],{detached:true,windowsHide:true,stdio:'ignore'});await new Promise((resolve,reject)=>{browser.once('error',reject);browser.once('spawn',resolve);});browser.unref();}catch{console.log('Không tự mở được trình duyệt. Hãy mở địa chỉ bên dưới bằng trình duyệt hiện đại.');}
 console.log('Đã mở tool: '+url);
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
