const path=require('node:path'),{spawn}=require('node:child_process');
const W=require('./lib/windows.cjs');
const url='http://127.0.0.1:4173';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function health(){try{const r=await fetch(url+'/api/health',{signal:AbortSignal.timeout(700)}),v=await r.json();return v.app==='study-folders'?v:null;}catch{return null;}}
async function main(){
 let current=await health();
 if(current&&current.version<W.RUNTIME_VERSION){await new Promise((resolve,reject)=>{const p=spawn(W.powerShell(),['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(__dirname,'scripts','stop-old-server.ps1'),'-AppDirectory',__dirname,'-MinimumVersion',String(W.RUNTIME_VERSION)],{windowsHide:true,stdio:'inherit'});p.on('error',reject);p.on('close',code=>code===0?resolve():reject(Error('Can dong phien ban tool cu truoc khi mo lai.')));});for(let i=0;i<15&&await health();i++)await wait(100);current=await health();}
 if(!current){const child=spawn(process.execPath,[path.join(__dirname,'server.cjs')],{cwd:__dirname,detached:true,windowsHide:true,stdio:'ignore'});child.unref();for(let i=0;i<50;i++){await wait(200);current=await health();if(current)break;}}
 if(!current||current.version<W.RUNTIME_VERSION)throw Error('Khong khoi dong duoc tool moi. Thu chay: node pmg201-study/server.cjs');
 const browser=spawn(W.browserLauncher(),['url.dll,FileProtocolHandler',url+'/?v=powershell-fix-7'],{detached:true,windowsHide:true,stdio:'ignore'});await new Promise((resolve,reject)=>{browser.once('error',reject);browser.once('spawn',resolve);});browser.unref();console.log('Da mo tool: '+url);
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
