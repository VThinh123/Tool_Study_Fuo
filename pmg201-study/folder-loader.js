(() => {
 'use strict';
 const $=id=>document.getElementById(id),F=window.StudyFolders;
 let token='',selected=null,files=new Map(),busy=false,subjects=[],repair=null;
 function error(message){$('folderError').textContent=message;$('folderError').hidden=false;}
 async function api(p,options={}){let response;try{response=await fetch('/api/'+p,{...options,headers:{'X-Study-Token':token,...options.headers}});}catch{throw Error('Mất kết nối với chương trình trên máy. Mở lại Mo_Tool_On_Tap.cmd rồi thử lại.');}let value;try{value=await response.json();}catch{throw Error('Không nhận được dữ liệu của tool. Kiểm tra chương trình đang dùng địa chỉ này rồi mở lại Mo_Tool_On_Tap.cmd.');}if(!response.ok)throw Error(value.error||'Không kết nối được tool.');return value;}
 function progress(title,detail,percent){$('loadProgress').hidden=false;$('loadTitle').textContent=title;$('loadDetail').textContent=detail;$('loadBar').style.width=Math.max(0,Math.min(100,percent))+'%';}
 function setBusy(b){busy=b;$('chooseFolder').disabled=b;$('loadFolder').disabled=b;$('returnStudy').disabled=b;$('subjectSelect').disabled=b;for(const button of document.querySelectorAll('.subject-open'))button.disabled=b||button.dataset.available!=='true';}
 function showPicker(){if(busy)return;$('folderScreen').hidden=false;$('studyScreen').hidden=true;$('returnStudy').hidden=!window.StudyApp.hasBank();$('export').hidden=true;$('import').hidden=true;$('changeFolder').hidden=true;document.title='Góc ôn tập · Chọn thư mục môn học';window.scrollTo(0,0);}
 async function openBank(id){const bank=await api('bank/'+id);if(!bank.questions.length)throw Error('Chưa đọc được câu hỏi nào. Kiểm tra định dạng ảnh và thử nạp lại.');window.StudyApp.load(bank);repair=null;$('returnStudy').hidden=false;try{sessionStorage.removeItem('study-pending-import');}catch{}await refreshLibrary();$('subjectSelect').value=id;}
 function beginRepair(bankId,indices){if(busy)return;repair={bankId,indices};showPicker();error('Chọn lại đúng thư mục môn để khôi phục ảnh bị lỗi. Tiến độ và các câu khác vẫn được giữ.');$('chooseFolder').click();}
 window.addEventListener('study-repair-image',e=>beginRepair(e.detail.bankId,[e.detail.index]));
 async function refreshLibrary(){
  const value=await api('subjects');subjects=value.subjects;$('subjectLibrary').hidden=!subjects.length;$('subjectSwitchLabel').hidden=!subjects.length;$('libraryCount').textContent=subjects.length+' môn';$('subjectCards').replaceChildren();$('subjectSelect').replaceChildren();
  const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Chọn môn đã lưu';$('subjectSelect').append(placeholder);
  for(const s of subjects){
   const option=document.createElement('option');option.value=s.id;option.textContent=s.name+' · '+s.total+' câu';option.disabled=!s.ready||s.busy;$('subjectSelect').append(option);
   const card=document.createElement('article');card.className='subject-card';const title=document.createElement('h3');title.textContent=s.name;const info=document.createElement('p');info.textContent=s.total.toLocaleString('vi-VN')+' câu · '+s.sets+' bộ đề';
   const status=document.createElement('span');status.className='subject-status';status.textContent=s.busy?'Đang xử lý':s.error|| (s.pending?'Lần nhập trước chưa hoàn tất. Chọn lại thư mục để tiếp tục.':s.missing?'Thiếu '+s.missing+' tệp, cần nhập lại':s.failed?s.failed+' ảnh cần kiểm tra':'Đã lưu trên máy');
   const button=document.createElement('button');button.className='primary subject-open';button.type='button';button.dataset.subject=s.id;button.dataset.available=String(!s.busy);button.textContent=s.ready?'Mở môn':'Khôi phục môn';button.disabled=busy||s.busy;button.addEventListener('click',()=>s.ready?selectSubject(s.id):beginRepair(s.id,[]));card.append(title,info,status,button);$('subjectCards').append(card);
  }
  const add=document.createElement('option');add.value='__new__';add.textContent='Thêm môn mới…';$('subjectSelect').append(add);if(window.STUDY_DATA)$('subjectSelect').value=window.STUDY_DATA.id;
 }
 async function selectSubject(id){if(busy||!id)return;setBusy(true);$('folderError').hidden=true;try{await openBank(id);}catch(e){showPickerAfterError();error(e.message);}finally{setBusy(false);}}
 function showPickerAfterError(){$('folderScreen').hidden=false;$('studyScreen').hidden=true;}
 $('subjectSelect').addEventListener('change',()=>{const id=$('subjectSelect').value;if(id==='__new__'){repair=null;showPicker();}else selectSubject(id);});
 async function poll(id){
  for(;;){const status=await api('status/'+id);if(status.status==='ready'){progress('Đã đọc xong câu hỏi','Đang mở bộ đề của bạn…',100);await openBank(id);return;}if(status.status==='error')throw Error('Chưa xử lý được thư mục: '+status.error);if(status.status==='idle')throw Error('Lần nạp trước chưa hoàn tất. Hãy chọn lại thư mục để tiếp tục.');progress(status.phase==='compact'?'Đang tối ưu và lưu môn học':status.phase==='prepare'?'Đang chuẩn hóa ảnh cho máy này':'Đang đọc câu hỏi và đáp án',`${status.done} / ${status.total} ảnh · ${status.name}`,status.total?status.done/status.total*100:0);await new Promise(r=>setTimeout(r,900));}
 }
 $('chooseFolder').addEventListener('click',()=>{if(!busy){$('folderInput').value='';$('folderInput').click();}});
 $('folderInput').addEventListener('change',e=>{
  $('folderError').hidden=true;$('loadProgress').hidden=true;selected=null;
  try{selected=F.fromFiles(e.target.files);files=new Map(Array.from(e.target.files).map(f=>[(f.webkitRelativePath||f.name).split('/').slice(f.webkitRelativePath?1:0).join('/').normalize('NFC'),f]));const questions=selected.files.filter(f=>f.kind==='question'),groups=new Map();for(const f of questions){const group=f.path.includes('/')?f.path.slice(0,f.path.lastIndexOf('/')):selected.name;groups.set(group,(groups.get(group)||0)+1);}$('folderName').textContent=selected.name;$('folderCounts').textContent=`${questions.length} ảnh câu hỏi · ${groups.size} bộ đề · ${selected.files.length-questions.length} tài liệu đi kèm`;$('folderSets').replaceChildren();for(const [name,n] of groups){const row=document.createElement('div');row.textContent=name+' · '+n+' câu';$('folderSets').append(row);}$('folderPreview').hidden=false;$('loadFolder').disabled=!token;}
  catch(err){$('folderPreview').hidden=true;error(err.message);}
 });
 $('loadFolder').addEventListener('click',async()=>{
  if(!selected||busy)return;if(!token){error('Hãy mở Mo_Tool_On_Tap.cmd để khởi động tool trên máy.');return;}
  setBusy(true);$('folderError').hidden=true;
  try{
   progress('Đang kiểm tra thư mục',selected.name,2);const m=await api('manifest',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...selected,repair})});
   if(m.ready){await openBank(m.id);return;}
   if(m.missing.length){const paths=new Map((m.missingFiles||[]).map(f=>[f.index,f.path]));let cursor=0,done=0,failure=null;const worker=async()=>{try{while(cursor<m.missing.length&&!failure){const index=m.missing[cursor++],file=files.get(paths.get(index)||selected.files[index].path);if(!file)throw Error('Thiếu tệp đã chọn. Hãy chọn lại thư mục.');await api('upload/'+m.id+'/'+index,{method:'POST',body:file});done++;progress('Đang nhận ảnh vào tool',`${done} / ${m.missing.length} tệp · Tệp được giữ trên máy của bạn`,done/m.missing.length*100);}}catch(e){failure=e;}};await Promise.all(Array.from({length:Math.min(3,m.missing.length)},worker));if(failure)throw failure;}
   try{sessionStorage.setItem('study-pending-import',m.id);}catch{}await api('process/'+m.id,{method:'POST'});await poll(m.id);
  }catch(err){error(err.message);}finally{setBusy(false);}
 });
 $('changeFolder').addEventListener('click',showPicker);$('returnStudy').addEventListener('click',()=>{if(!window.StudyApp.hasBank())return;$('folderScreen').hidden=true;$('studyScreen').hidden=false;for(const id of ['changeFolder','export','import'])$(id).hidden=false;});
 async function init(){
  if(location.protocol==='file:'){$('launchHelp').hidden=false;$('loadFolder').disabled=true;return;}
  try{const session=await api('session');token=session.token;if(session.version<6)throw Error('Cần mở lại Mo_Tool_On_Tap.cmd để chạy bản sửa vùng ảnh và quiz.');$('launchHelp').hidden=true;await refreshLibrary();let pending;try{pending=sessionStorage.getItem('study-pending-import');}catch{}if(pending&&/^[a-f0-9]{32}$/.test(pending)){setBusy(true);try{await poll(pending);}catch(e){error(e.message);}finally{setBusy(false);}}}
  catch(err){$('launchHelp').hidden=false;error(err.message);}
 }
 init();
})();
