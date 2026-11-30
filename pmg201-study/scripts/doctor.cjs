const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const W=require('../lib/windows.cjs'),S=require('../lib/storage.cjs');
function check(){
 if(process.platform!=='win32')throw Error('Tool cần Windows 10/11 để đọc ảnh bằng Windows OCR.');
 if(Number(process.versions.node.split('.')[0])<22)throw Error('Cần Node.js 22 trở lên. Hãy cập nhật Node.js rồi mở lại tool.');
 try{require('../lib/codec.cjs');}catch{throw Error('Bộ nén/giải mã ảnh chưa được cài đúng cho máy này. Chạy lại Cai_Dat_Lan_Dau.cmd trên chính máy đang dùng; không chép node_modules từ máy khác.');}
 try{fs.mkdirSync(S.ROOT,{recursive:true});const p=S.inside(S.ROOT,path.join(S.ROOT,'.write-test-'+crypto.randomUUID()));fs.writeFileSync(p,'ok',{flag:'wx'});fs.unlinkSync(p);}catch(e){throw Error(e.code==='ENOSPC'?'Ổ đĩa đã đầy. Giải phóng chỗ trống rồi mở lại tool.':'Không ghi được dữ liệu môn. Giải nén tool vào Documents hoặc thư mục có quyền ghi, rồi mở lại.');}
 let ocr;try{ocr=W.powerShell();}catch(e){ocr=e.message;}
 return {node:process.version,architecture:process.arch,dataFolder:S.ROOT,powerShell:ocr};
}
if(require.main===module){try{console.log(JSON.stringify(check(),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={check};
