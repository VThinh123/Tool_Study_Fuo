const fs=require('node:fs'),path=require('node:path');
const RUNTIME_VERSION=5;
function executable(relative,label,{env=process.env,platform=process.platform,isFile=p=>{try{return fs.statSync(p).isFile();}catch{return false;}}}={}){
 if(platform!=='win32')throw Error('Chức năng đọc ảnh cần Windows 10/11 và Windows PowerShell. Hãy chạy tool trên máy Windows.');
 const get=name=>Object.entries(env).find(([key])=>key.toLowerCase()===name.toLowerCase())?.[1]||'';
 const clean=value=>String(value).trim().replace(/^"(.*)"$/,'$1');
 const roots=[get('SystemRoot'),get('windir'),get('SystemDrive')?get('SystemDrive')+'\\Windows':'','C:\\Windows'].map(clean).filter(p=>path.win32.isAbsolute(p));
 const candidates=[];
 // Sysnative reaches the native system directory from a 32-bit Node process.
 for(const root of new Set(roots))for(const dir of ['Sysnative','System32'])candidates.push(path.win32.join(root,dir,relative));
 for(const entry of get('PATH').split(';').map(clean))if(path.win32.isAbsolute(entry))candidates.push(path.win32.join(entry,path.win32.basename(relative)));
 for(const candidate of new Set(candidates))if(isFile(candidate))return candidate;
 throw Error('Không tìm thấy '+label+' trên máy. Tool cần Windows 10/11 với Windows PowerShell tích hợp. Xem mục PowerShell ENOENT trong docs/HUONG_DAN_NGUOI_MOI.md.');
}
const powerShell=options=>executable('WindowsPowerShell\\v1.0\\powershell.exe','Windows PowerShell 5.1',options);
const browserLauncher=options=>executable('rundll32.exe','chương trình Windows rundll32.exe',options);
function port(env=process.env){const n=Number(env.STUDY_PORT||4173);if(!Number.isInteger(n)||n<1024||n>65535)throw Error('STUDY_PORT phải là số cổng từ 1024 đến 65535.');return n;}
module.exports={RUNTIME_VERSION,powerShell,browserLauncher,port};
