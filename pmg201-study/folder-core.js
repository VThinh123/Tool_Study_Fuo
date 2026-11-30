(function(root){
 'use strict';
 const image=/\.(png|jpe?g|bmp|webp)$/i, document=/\.(pdf|webp)$/i;
 function natural(a,b){const aa=a.match(/\d+|\D+/g)||[],bb=b.match(/\d+|\D+/g)||[];for(let i=0;i<Math.min(aa.length,bb.length);i++){let x=aa[i],y=bb[i];if(x===y)continue;if(/^\d+$/.test(x)&&/^\d+$/.test(y)){x=x.replace(/^0+/,'')||'0';y=y.replace(/^0+/,'')||'0';if(x.length!==y.length)return x.length-y.length;if(x!==y)return x<y?-1:1;}else{const l=x.toLowerCase(),r=y.toLowerCase();if(l!==r)return l<r?-1:1;}}return aa.length-bb.length||(a===b?0:a<b?-1:1);}
 function cleanPath(p){if(typeof p!=='string'||p.length>1500||p.includes('\\')||p.includes('\0')||p.startsWith('/')||p.split('/').some(s=>!s||s==='.'||s==='..'||s.includes(':')))throw Error('Đường dẫn tệp không hợp lệ.');return p.normalize('NFC');}
 function manifest(name,files){
  if(typeof name!=='string'||!name.trim()||name.length>200)throw Error('Tên thư mục không hợp lệ.');
  if(!Array.isArray(files)||files.length>20000)throw Error('Thư mục có quá nhiều tệp (tối đa 20.000).');
  const seen=new Set();const usable=files.filter(f=>image.test(f.path)||document.test(f.path)).map(f=>{const p=cleanPath(f.path);if(seen.has(p.toLowerCase()))throw Error('Có đường dẫn tệp trùng nhau.');seen.add(p.toLowerCase());if(!Number.isSafeInteger(f.size)||f.size<0||f.size>64*1024*1024||!Number.isSafeInteger(f.modified)||f.modified<0)throw Error('Thông tin tệp không hợp lệ hoặc tệp lớn hơn 64 MB.');return {path:p,size:f.size,modified:f.modified};});
  const nested=usable.some(f=>image.test(f.path)&&f.path.includes('/'));
  const entries=usable.map(f=>{const pe=nested&&!f.path.includes('/')&&/(?:^|[\s_-])PE(?:\d|HCM|[\s_.-]|$)/i.test(f.path);return {...f,kind:image.test(f.path)&&!pe?'question':'document'};}).sort((a,b)=>natural(a.path,b.path));
  const questions=entries.filter(f=>f.kind==='question');
  if(!questions.length)throw Error('Không tìm thấy ảnh câu hỏi PNG, JPG, BMP hoặc WebP trong thư mục đã chọn.');
  if(questions.length>5000)throw Error('Mỗi lần chọn tối đa 5.000 ảnh câu hỏi. Hãy chọn riêng thư mục môn học.');
  return {name:name.trim().normalize('NFC'),files:entries};
 }
 function canonical(m){return JSON.stringify({name:m.name,files:m.files.map(f=>[f.path,f.size,f.modified,f.kind])});}
 function fromFiles(files){const list=Array.from(files);if(!list.length)throw Error('Bạn chưa chọn thư mục.');const first=list[0].webkitRelativePath||list[0].name;const folder=first.includes('/')?first.split('/')[0]:'Bộ câu hỏi';return manifest(folder,list.map(f=>({path:(f.webkitRelativePath||f.name).split('/').slice(first.includes('/')?1:0).join('/'),size:f.size,modified:Math.floor(f.lastModified)})));}
 const api={manifest,canonical,fromFiles,cleanPath};if(typeof module==='object'&&module.exports)module.exports=api;else root.StudyFolders=api;
})(typeof window==='object'?window:globalThis);
