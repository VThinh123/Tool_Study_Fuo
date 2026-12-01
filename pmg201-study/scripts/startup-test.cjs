const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net'),assert=require('node:assert/strict'),{spawn,execFile}=require('node:child_process');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'study-startup-')),wait=ms=>new Promise(r=>setTimeout(r,ms));let old,ownedPid;
const run=(file,args,env,cwd)=>new Promise((resolve,reject)=>execFile(file,args,{env,cwd,windowsHide:true,timeout:30000},(error,stdout,stderr)=>error?reject(Error(stderr||stdout||error.message)):resolve(stdout)));
async function main(){
 if(process.platform!=='win32'){console.log('SKIP Windows startup integration test.');return;}
 const app=path.join(temp,'Bản tải GitHub & đường dẫn có dấu','pmg201-study');fs.mkdirSync(path.dirname(app),{recursive:true});fs.cpSync(path.resolve(__dirname,'..'),app,{recursive:true});
 const data=path.join(temp,'Dữ liệu dùng thử'),env={...process.env,STUDY_DATA_ROOT:data,STUDY_NO_BROWSER:'1'};for(const key of Object.keys(env))if(key.toLowerCase()==='path')env[key]='';
 const probe=net.createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));const port=probe.address().port;await new Promise(r=>probe.close(r));env.STUDY_PORT=String(port);const origin='http://127.0.0.1:'+port;
 const oldDir=path.join(temp,'Old instance with spaces');fs.mkdirSync(oldDir);const oldFile=path.join(oldDir,'server.cjs');fs.writeFileSync(oldFile,'const http=require("node:http");http.createServer((q,r)=>{r.setHeader("Content-Type","application/json");r.end(JSON.stringify({app:"study-folders",version:4,pid:process.pid,appDirectory:__dirname,busy:false}));}).listen('+port+',"127.0.0.1");');old=spawn(process.execPath,[oldFile],{windowsHide:true,stdio:'ignore'});
 for(let i=0;i<60;i++){try{if((await(await fetch(origin+'/api/health')).json()).version===4)break;}catch{}await wait(100);}
 console.log((await run(process.execPath,[path.join(app,'start.cjs')],env,temp)).trim());const health=await(await fetch(origin+'/api/health')).json();assert.equal(health.version,require('../lib/windows.cjs').RUNTIME_VERSION);assert.equal(health.appDirectory,app);assert.equal(health.dataDirectory,data);ownedPid=health.pid;assert.notEqual(ownedPid,old.pid);
 await run(process.execPath,[path.join(app,'start.cjs')],env,temp);assert.equal((await(await fetch(origin+'/api/health')).json()).pid,ownedPid);
 console.log('PASS cold startup from a copied Unicode path, native dependencies, empty PATH, custom port, old-server replacement, and reuse of the correct running instance.');
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{if(ownedPid){try{process.kill(ownedPid);}catch{}await wait(300);}if(old)old.kill();const resolved=path.resolve(temp);if(!resolved.startsWith(path.resolve(os.tmpdir())+path.sep)||!path.basename(resolved).startsWith('study-startup-'))throw Error('Unsafe test cleanup');fs.rmSync(resolved,{recursive:true,force:true,maxRetries:5,retryDelay:200});});
