const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process');
const W=require('../lib/windows.cjs');
const root='D:\\Windows Test',system=path.win32.join(root,'System32','WindowsPowerShell','v1.0','powershell.exe'),native=path.win32.join(root,'Sysnative','WindowsPowerShell','v1.0','powershell.exe');
const fake=(files,env={SystemRoot:root,PATH:''})=>({platform:'win32',env,isFile:p=>files.includes(p)});
assert.equal(W.powerShell(fake([system])),system,'No PATH is needed');
assert.equal(W.powerShell(fake([system,native])),native,'32-bit processes can use Sysnative');
assert.equal(W.powerShell(fake([system],{sYsTeMrOoT:root,PaTh:''})),system,'Windows environment names are case-insensitive');
assert.equal(W.powerShell(fake([system],{windir:root})),system,'windir is supported');
const alternative='E:\\Custom PowerShell\\powershell.exe';
assert.equal(W.powerShell(fake([alternative],{PATH:'"E:\\Custom PowerShell"'})),alternative,'Quoted PATH directories are supported');
assert.equal(W.powerShell(fake(['C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe'],{})),'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe');
assert.throws(()=>W.powerShell(fake([])),/Không tìm thấy Windows PowerShell 5\.1/);
assert.throws(()=>W.powerShell({platform:'linux'}),/Windows 10\/11/);
assert.equal(W.browserLauncher(fake([path.win32.join(root,'System32','rundll32.exe')])),path.win32.join(root,'System32','rundll32.exe'));
console.log('PASS missing PATH, custom Windows root, Sysnative, case-insensitive variables, quoted PATH, and actionable missing-runtime errors.');

async function main(){
 if(process.platform!=='win32'){console.log('SKIP native Windows checks on this platform.');return;}
 const env={...process.env};for(const key of Object.keys(env))if(key.toLowerCase()==='path')env[key]='';
 const executable=W.powerShell({env});assert.ok(path.win32.isAbsolute(executable));assert.ok(fs.existsSync(W.browserLauncher({env})));
 await new Promise((resolve,reject)=>{
  const child=spawn(executable,['-NoProfile','-NonInteractive','-Command','[Console]::WriteLine("STUDY_POWERSHELL_OK")'],{env,windowsHide:true});let out='',err='';const timeout=setTimeout(()=>{child.kill();reject(Error('PowerShell smoke test timed out'));},15000);
  child.stdout.on('data',b=>out+=b);child.stderr.on('data',b=>err+=b);child.on('error',reject);child.on('close',code=>{clearTimeout(timeout);try{assert.equal(code,0,err);assert.match(out,/STUDY_POWERSHELL_OK/);resolve();}catch(e){reject(e);}});
 });
 console.log('PASS Windows PowerShell launches successfully with an empty PATH.');
 if(!process.argv.includes('--ocr'))return;
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'study-powershell-ocr-'));process.env.STUDY_DATA_ROOT=path.join(temp,'Du_lieu_on_tap');
 const previousPath=process.env.PATH;
 try{
  const sharp=require('sharp'),B=require('../lib/banks.cjs'),F=require('../folder-core.js');sharp.cache(false);
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="500"><rect width="1200" height="500" fill="white"/><g fill="black" font-family="Arial" font-size="30"><text x="65" y="90">Which number equals two plus two?</text><text x="65" y="160">A. Two</text><text x="65" y="220">B. Three</text><text x="65" y="280">C. Four</text><text x="65" y="340">D. Five</text></g></svg>';
  const image=await sharp(Buffer.from(svg)).png().toBuffer(),m=B.create(F.manifest('Synthetic OCR test',[1,2].map(n=>({path:'Example/Question_'+n+'.png',size:image.length,modified:1}))));
  for(const i of m.items){fs.mkdirSync(path.dirname(i.absolute),{recursive:true});fs.writeFileSync(i.absolute,image);}
  process.env.PATH='';const bank=await B.runRecognition(m);assert.equal(bank.failures.length,0);assert.equal(bank.questions.length,2);assert.match(bank.questions[0].question,/two/i);assert.ok(B.loadManifest(m.id).items.every(B.available));
  const S=require('../lib/storage.cjs'),again=B.loadManifest(m.id);again.items[0].transform={x:10,y:10,width:1200,height:500,sourceWidth:1210,sourceHeight:510};S.saveManifest(again);S.invalidateOcr(m.id,[0,1]);bank.failures=[{path:again.items[0].path,error:'Synthetic retry'}];S.saveBank(bank);const retried=await B.runRecognition(again);assert.equal(retried.questions[0].assetGeometry,true);assert.deepEqual(retried.questions[0].crop,bank.questions[0].crop,'Re-reading an existing asset must not subtract the old crop twice');assert.equal(S.read(path.join(B.directory(m.id),'ocr.json.gz')).records.find(r=>r.index===1).reuseBank,true,'Healthy questions reuse their bank when the OCR cache is missing');
  console.log('PASS complete image import, Windows OCR, compression, and persistent subject storage with an empty PATH.');
  console.log('PASS retrying a previously cropped asset uses PNG decoding and keeps coordinates in the correct image space.');
  console.log('PASS healthy questions reuse the saved bank instead of running OCR again during repair.');
 }finally{
  if(previousPath===undefined)delete process.env.PATH;else process.env.PATH=previousPath;
  const resolved=path.resolve(temp);if(!resolved.startsWith(path.resolve(os.tmpdir())+path.sep)||!path.basename(resolved).startsWith('study-powershell-ocr-'))throw Error('Unsafe test cleanup');fs.rmSync(resolved,{recursive:true,force:true,maxRetries:3,retryDelay:200});
 }
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
