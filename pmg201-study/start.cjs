const path=require('node:path'),{spawn}=require('node:child_process');
const url='http://127.0.0.1:4173';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function health(){try{const r=await fetch(url+'/api/health',{signal:AbortSignal.timeout(700)}),v=await r.json();return v.app==='study-folders'?v:null;}catch{return null;}}
async function main(){
 let current=await health();
 if(current&&current.version<3){await new Promise((resolve,reject)=>{const p=spawn('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(__dirname,'scripts','stop-old-server.ps1'),'-AppDirectory',__dirname],{windowsHide:true,stdio:'inherit'});p.on('error',reject);p.on('exit',code=>code===0?resolve():reject(Error('Can dong phien ban tool cu truoc khi mo lai.')));});for(let i=0;i<15&&await health();i++)await wait(100);current=await health();}
 if(!current){const child=spawn(process.execPath,[path.join(__dirname,'server.cjs')],{cwd:__dirname,detached:true,windowsHide:true,stdio:'ignore'});child.unref();for(let i=0;i<50;i++){await wait(200);current=await health();if(current)break;}}
 if(!current||current.version<3)throw Error('Khong khoi dong duoc tool moi. Thu chay: node pmg201-study/server.cjs');
 const browser=spawn('rundll32.exe',['url.dll,FileProtocolHandler',url+'/?v=library-6'],{detached:true,windowsHide:true,stdio:'ignore'});browser.unref();console.log('Da mo tool: '+url);
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
