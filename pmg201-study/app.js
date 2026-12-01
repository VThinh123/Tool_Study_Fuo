(() => {
 'use strict';
 const $=id=>document.getElementById(id), C=window.PMG, L=window.StudyImageLayout, Q=window.StudyQuiz;
 let data={questions:[],documents:[]},key='',sets=[];
 const blank=()=>({version:2,records:{},overrides:{},layouts:{},set:'all',filter:'all',current:null,retry:null,quiz:null});
 let state=blank();
 let list=[],index=0,shuffled=false;
 function warn(s){$('storageWarning').textContent=s;$('storageWarning').hidden=false;}
 function persist(){if(!key)return;try{localStorage.setItem(key,JSON.stringify(state));}catch(e){warn('Trình duyệt chưa cho lưu tiến độ. Dùng nút Sao lưu trước khi đóng trang.');}}
 function learningRecord(id){return state.records[id]||(state.records[id]={selected:[],checked:false,bookmarked:false});}
 function record(id){return state.quiz?(state.quiz.answers[id]||(state.quiz.answers[id]={selected:[]})):learningRecord(id);}
 function effective(q){return C.effective(q,state.overrides,state.layouts);}
 function current(){return list[index]?effective(list[index]):null;}
 function restoredProgress(input,strict=false){const progress=C.validateBackup({...input,version:1},data.questions);let quiz=null;try{quiz=Q.restore(input.quiz,data.questions,progress);}catch(e){if(strict)throw e;warn('Lượt quiz đã lưu không còn tương thích. Tiến độ ôn tập và đánh dấu vẫn được giữ.');}return {...progress,quiz};}
 function quizConfig(){return {set:$('quizSet').value,pool:$('quizPool').value,count:Number($('quizCount').value),knownOnly:$('quizKnown').checked};}
 function updateQuizPool(){const n=Q.pool(data.questions,state,quizConfig()).length;let count=Number($('quizCount').value);if(!Number.isInteger(count)||count<1)count=Math.min(20,n);$('quizCount').max=n;$('quizCount').value=Math.min(count,n);$('quizAvailable').textContent=n?'Có '+n+' câu phù hợp. Mỗi câu chỉ xuất hiện một lần trong quiz.':'Không có câu phù hợp. Thử đổi bộ đề, nguồn câu hoặc bỏ chọn chỉ câu có đáp án tham khảo.';$('quizStart').disabled=!n;}
 function openQuiz(){if(!data.id)return;$('quizSet').replaceChildren(...[...$('setSelect').options].map(o=>new Option(o.textContent,o.value)));$('quizSet').value=state.quiz?.set||state.set;$('quizPool').value=state.quiz?.pool||'all';$('quizKnown').checked=state.quiz?state.quiz.knownOnly:true;$('quizCount').value=state.quiz?.ids.length||20;$('quizSetupNote').textContent=state.quiz?'Bắt đầu sẽ thay lượt quiz hiện tại. Kết quả ôn tập được giữ.':'Chọn số câu và nguồn. Đáp án chỉ hiện sau khi nộp bài; tiến độ ôn tập không bị đặt lại.';$('quizError').hidden=true;updateQuizPool();$('quizDialog').showModal();}
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const format=a=>a.length?a.join(', '):'Chưa xác định';
 const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase();
 function repairImage(q){const match=q.image.match(/^\/source\/([a-f0-9]{32})\/(\d+)/);if(match)window.dispatchEvent(new CustomEvent('study-repair-image',{detail:{bankId:match[1],index:Number(match[2])}}));}
 function editPicture(q){
  if(state.quiz&&!state.quiz.submitted){warn('Nộp hoặc thoát quiz trước khi mở ảnh nguồn để chỉnh vùng, vì ảnh nguồn có thể chứa đáp án.');return;}
  const dialog=document.createElement('dialog');dialog.className='image-dialog crop-dialog';const title=document.createElement('h2');title.textContent='Chỉnh vùng câu hỏi';const help=document.createElement('p');help.textContent='Kéo chuột để khoanh đủ đề và các phương án. Ảnh gốc có thể chứa đáp án. Nếu ảnh gốc cũng trắng hoặc thiếu chữ, dùng Khôi phục ảnh để nhập lại tệp nguồn.';
  const area=document.createElement('div');area.className='crop-editor';const preview=document.createElement('img');preview.alt='Ảnh gốc để khoanh vùng câu hỏi';preview.draggable=false;const box=document.createElement('div');box.className='crop-selection';box.hidden=true;area.append(preview,box);
  const actions=document.createElement('div');actions.className='dialog-actions';const cancel=document.createElement('button');cancel.textContent='Đóng';const restore=document.createElement('button');restore.textContent='Khôi phục ảnh';const save=document.createElement('button');save.textContent='Lưu vùng đã chọn';save.className='primary';save.disabled=true;actions.append(cancel,restore,save);dialog.append(title,help,area,actions);document.body.append(dialog);
  let start=null,selection=null,png=false;preview.onerror=()=>{if(!png){png=true;const url=new URL(q.image,location.href);url.searchParams.set('format','png');preview.src=url.href;}else help.textContent='Không tải được ảnh gốc. Bấm Khôi phục ảnh rồi chọn lại thư mục đề.';};preview.src=q.image;
  const point=e=>{const r=area.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))};};
  area.onpointerdown=e=>{if(!preview.naturalWidth)return;e.preventDefault();start=point(e);area.setPointerCapture(e.pointerId);};area.onpointermove=e=>{if(!start)return;const p=point(e);selection={x:Math.min(start.x,p.x),y:Math.min(start.y,p.y),w:Math.abs(p.x-start.x),h:Math.abs(p.y-start.y)};box.hidden=false;box.style.cssText=`left:${selection.x*100}%;top:${selection.y*100}%;width:${selection.w*100}%;height:${selection.h*100}%;`;save.disabled=selection.w<.015||selection.h<.015;};area.onpointerup=()=>{start=null;};
  cancel.onclick=()=>dialog.close();restore.onclick=()=>{dialog.close();repairImage(q);};save.onclick=()=>{if(!selection)return;state.layouts[q.id]={...(state.layouts[q.id]||{count:q.options.length,required:q.required}),picture:{...selection,source:q.image}};persist();dialog.close();render();};dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
 }
 function status(q){const r=state.quiz?state.quiz.answers[q.id]:state.records[q.id];if(state.quiz?!state.quiz.submitted:!r?.checked)return null;const g=C.grade(effective(q),r?.selected||[]);return g.valid?g.correct:null;}
 function buildList(preserve=true){
  if(state.quiz||state.retry){state.set=(state.quiz||state.retry).set;state.filter='all';$('setSelect').value=state.set;$('filter').value='all';$('search').value='';}
  const previous=preserve?state.current:null;
  const term=norm($('search').value.trim()),retryIds=state.retry?new Set(state.retry.ids):null;
  list=state.quiz?state.quiz.ids.map(id=>data.questions.find(q=>q.id===id)).filter(Boolean):data.questions.filter(q=>{
   if(state.set!=='all'&&q.set!==state.set)return false;
   if(retryIds)return retryIds.has(q.id);
   if(term&&!norm(q.question+' '+q.options.map(o=>o.text).join(' ')+' '+q.set+' '+q.page).includes(term))return false;
   const r=state.records[q.id],f=state.filter;
   return f==='all'||f==='unanswered'&&!r?.checked||f==='wrong'&&r?.checked&&status(q)===false||f==='bookmarked'&&r?.bookmarked||f==='unknown'&&effective(q).answer.length!==effective(q).required||f==='review'&&effective(q).needsReview;
  });
  shuffled=false;$('shuffle').textContent='Trộn câu';
  const found=list.findIndex(q=>q.id===previous);index=Math.max(0,found);render();
 }
 function image(container,q,crop,label){
  const signature=JSON.stringify([q.image,crop]);if(container.dataset.image===signature&&container.childElementCount)return;container.dataset.image=signature;
  container.replaceChildren();crop=C.imageRect(crop,q.width,q.height);
  const picture=document.createElement('div');picture.className='source-image image-crop';picture.style.aspectRatio=`${crop.w} / ${crop.h}`;picture.style.paddingTop='0';picture.setAttribute('role','img');picture.setAttribute('aria-label',label);
  const spacer=document.createElement('div');spacer.setAttribute('aria-hidden','true');const im=document.createElement('img');im.alt='';im.decoding='async';im.draggable=false;picture.append(spacer,im);container.append(picture);
  const place=()=>{picture.style.aspectRatio=`${crop.w} / ${crop.h}`;spacer.style.paddingTop=(crop.h/crop.w*100)+'%';im.style.cssText=`left:${-crop.x/crop.w*100}%;top:${-crop.y/crop.h*100}%;width:${q.width/crop.w*100}%;height:${q.height/crop.h*100}%;`;};place();
  const notice=document.createElement('div');notice.className='image-status small-note';notice.setAttribute('role','status');notice.textContent='Đang tải ảnh…';container.append(notice);
  let fallback=false,timer,updateSize=()=>{};
  const active=()=>container.dataset.image===signature&&im.isConnected;
  const fail=async()=>{if(!active())return;clearTimeout(timer);picture.hidden=true;notice.hidden=false;notice.classList.add('notice');notice.replaceChildren();const message=document.createElement('p');message.textContent='Không tải được ảnh câu hỏi. Hãy thử tải lại; nếu vẫn lỗi, chọn lại thư mục đề để khôi phục tệp ảnh.';notice.append(message);const retry=document.createElement('button');retry.type='button';retry.className='subtle image-retry';retry.textContent='Thử tải lại ảnh';retry.onclick=()=>load(false);const restore=document.createElement('button');restore.type='button';restore.className='subtle image-restore';restore.textContent='Khôi phục ảnh';restore.onclick=()=>repairImage(q);notice.append(retry,restore);try{const response=await fetch(q.image,{method:'HEAD',cache:'no-store'});if(!response.ok&&active())message.textContent=response.status===404?'Tệp ảnh đã mất hoặc thư viện chưa được sao chép đầy đủ. Chọn lại thư mục đề để tool khôi phục ảnh.':'Không tải được ảnh (HTTP '+response.status+'). Mở lại Mo_Tool_On_Tap.cmd rồi tải lại trang.';}catch{if(active())message.textContent='Mất kết nối với chương trình trên máy. Mở lại Mo_Tool_On_Tap.cmd rồi thử tải ảnh.';}};
  const load=usePng=>{if(!active())return;clearTimeout(timer);fallback=usePng;picture.hidden=false;notice.hidden=false;notice.classList.remove('notice');notice.textContent=usePng?'Đang tải ảnh tương thích PNG…':'Đang tải ảnh…';try{const url=new URL(q.image,location.href);if(url.origin!==location.origin||!/^\/source\/[a-f0-9]{32}\/\d+$/.test(url.pathname))throw Error('Đường dẫn ảnh không hợp lệ');if(usePng)url.searchParams.set('format','png');url.searchParams.set('retry',String(Date.now()));im.src=url.href;timer=setTimeout(()=>{if(!active())return;if(!fallback)load(true);else fail();},30000);}catch{fail();}};
  im.onload=()=>{if(!active())return;clearTimeout(timer);if(!im.naturalWidth||!im.naturalHeight){fail();return;}if(!fallback&&Math.abs(im.naturalWidth/im.naturalHeight-Number(q.width)/Number(q.height))>.001){load(true);return;}picture.hidden=false;picture.dataset.loaded='true';notice.hidden=true;
   if(container.id!=='questionImage')return;
   try{const full=C.pictureCrop(q,true),scale=Math.min(1,1400/q.width,1000/q.height),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(q.width*scale));canvas.height=Math.max(1,Math.round(q.height*scale));const context=canvas.getContext('2d',{willReadFrequently:true});context.fillStyle='white';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(im,0,0,canvas.width,canvas.height);const px=context.getImageData(0,0,canvas.width,canvas.height).data;
    let result=L.analyze(px,canvas.width,canvas.height,{x:full.x*scale,y:full.y*scale,w:full.w*scale,h:full.h*scale});if(result.kind==='empty'&&!q.manualCrop&&(full.y>0||full.h<q.height*.95)){const broader=L.analyze(px,canvas.width,canvas.height,{x:full.x*scale,y:0,w:full.w*scale,h:canvas.height});if(broader.kind==='text'&&broader.rows>=2)result=broader;}if(result.crop)result.crop={x:result.crop.x/scale,y:result.crop.y/scale,w:result.crop.w/scale,h:result.crop.h/scale};
    if(!q.manualCrop&&result.kind==='text'){crop=C.imageRect(result.crop,q.width,q.height);place();updateSize();picture.dataset.expanded='true';picture.dataset.autoCrop='text';}
    else if(result.kind==='empty'){notice.hidden=false;notice.classList.add('notice');notice.textContent='Không tìm thấy chữ trong vùng câu hỏi. Viền ảnh hoặc nút chuyển ảnh không được xem là nội dung. Mở ảnh nguồn để chọn lại vùng; nếu nguồn cũng trắng, cần nhập lại ảnh có câu hỏi.';const edit=document.createElement('button');edit.type='button';edit.textContent='Xem nguồn / chỉnh vùng';edit.onclick=()=>editPicture(q);const restore=document.createElement('button');restore.type='button';restore.textContent='Khôi phục ảnh';restore.onclick=()=>repairImage(q);notice.append(document.createElement('br'),edit,restore);picture.dataset.blank='true';}
   }catch{/* Image display still works when canvas reads are restricted. */}
  };
  im.onerror=()=>{if(!active())return;if(!fallback)load(true);else fail();};
  if(container.id==='questionImage'||container.id==='originalImage'){
   const viewport=document.createElement('div');viewport.className='picture-viewport';viewport.tabIndex=0;viewport.setAttribute('aria-label','Ảnh câu hỏi, cuộn ngang để xem khi phóng to');picture.remove();viewport.append(picture);
   const toolbar=document.createElement('div');toolbar.className='picture-toolbar';const caption=document.createElement('span');caption.textContent='Câu hỏi trong ảnh';toolbar.append(caption);
   let zoom=100;try{zoom=Number(localStorage.getItem('study-picture-zoom'))||100;}catch{}zoom=Math.max(75,Math.min(300,zoom));
   const output=document.createElement('output');output.className='picture-scale';output.setAttribute('aria-label','Mức phóng ảnh');
   const apply=()=>{picture.style.width=zoom+'%';picture.style.maxWidth=Math.round(crop.w*1.5*zoom/100)+'px';picture.style.marginInline='auto';output.textContent=zoom+'%';try{localStorage.setItem('study-picture-zoom',String(zoom));}catch{}};
   updateSize=apply;
   const button=(text,action,handler,aria)=>{const b=document.createElement('button');b.type='button';b.className='subtle';b.textContent=text;b.dataset.zoom=action;if(aria)b.setAttribute('aria-label',aria);b.addEventListener('click',handler);return b;};
   toolbar.append(button('−','out',()=>{zoom=Math.max(75,zoom-25);apply();},'Thu nhỏ ảnh câu hỏi'),output,button('+','in',()=>{zoom=Math.min(300,zoom+25);apply();},'Phóng to ảnh câu hỏi'),button('Vừa khung','fit',()=>{zoom=100;apply();viewport.scrollLeft=0;}),button('Ảnh lớn','dialog',()=>{image($('zoomImage'),q,crop,label);$('zoomImage').style.width=Math.max(crop.w*1.35,Math.min(1500,window.innerWidth-100))+'px';$('imageDialog').showModal();}),button('Chỉnh vùng ảnh','crop',()=>editPicture(q)));
   container.append(toolbar,viewport);apply();
  }
  load(false);
 }
 function render(){
  const q=current();$('empty').hidden=!!q;
  document.querySelector('.question-meta').hidden=!q;document.querySelector('.question-card').hidden=!q;document.querySelector('.navigation').hidden=!q;$('originalQuestion').hidden=!q;
  $('result').hidden=true;$('lockedEvidence').hidden=false;$('evidenceContent').hidden=true;
  if(!q){updateStats();renderGrid();return;}
  state.current=q.id;persist();const stored=record(q.id),r=state.quiz?{...stored,checked:state.quiz.submitted,bookmarked:!!state.records[q.id]?.bookmarked}:stored;
  $('position').textContent=`CÂU ${index+1} / ${list.length}`;
  $('typeBadge').textContent=q.required>1?`Chọn ${q.required} đáp án`:'Chọn 1 đáp án';
  $('setName').textContent=q.set;$('pageNumber').textContent=`Ảnh ${q.page} · Bộ ${q.setCount||data.questions.filter(x=>x.set===q.set).length} câu`;
  image($('questionImage'),q,C.pictureCrop(q),'Ảnh gốc chứa toàn bộ câu hỏi và các phương án');
  $('choiceHint').textContent=q.noLayout?'Chưa nhận diện được bố cục. Dùng Chỉnh vùng ảnh để khoanh câu hỏi; đối chiếu và hiệu chỉnh đáp án trước khi chấm.':q.required>1?`Chọn đủ ${q.required} đáp án theo ảnh. Kết quả chỉ đúng khi khớp toàn bộ.`:'Đọc câu hỏi trong ảnh và chọn một đáp án bên dưới.';
  $('optionCount').innerHTML=Array.from({length:7},(_,i)=>`<option value="${i+2}">${i+2} lựa chọn</option>`).join('');$('optionCount').value=q.options.length;
  $('requiredCount').innerHTML=Array.from({length:q.options.length},(_,i)=>`<option value="${i+1}">${i+1} đáp án</option>`).join('');$('requiredCount').value=q.required;
  $('options').setAttribute('role',q.required===1?'radiogroup':'group');
  $('options').replaceChildren();
  for(const o of q.options){
   const b=document.createElement('button');b.className='option'+(q.required>1?' multi':'')+(r.selected.includes(o.key)?' selected':'');b.type='button';b.dataset.key=o.key;
   b.setAttribute('role',q.required===1?'radio':'checkbox');b.setAttribute('aria-checked',String(r.selected.includes(o.key)));b.setAttribute('aria-disabled',String(r.checked));
   b.innerHTML=`<span class="letter">${esc(o.key)}</span>`;b.setAttribute('aria-label','Đáp án '+o.key);
   if(r.checked&&q.answer.length===q.required){if(q.answer.includes(o.key))b.classList.add('correct');else if(r.selected.includes(o.key))b.classList.add('incorrect');}
   b.addEventListener('click',()=>choose(o.key));$('options').append(b);
  }
  const graded=!state.quiz&&r.checked,grade=graded?C.grade(q,r.selected):null,last=index===list.length-1;
  $('selectionInfo').textContent=state.quiz?(state.quiz.submitted?'Đã nộp quiz · Đang xem kết quả':`Đã chọn ${r.selected.length} / ${q.required} · Đáp án hiện sau khi nộp bài`):graded?(grade.correct===true?'Đã trả lời đúng':grade.correct===false?'Có thể làm lại hoặc sang câu tiếp theo':'Chưa rõ đáp án · Có thể làm lại hoặc tiếp tục')+(last?' · Câu cuối trong danh sách':''):`Đã chọn ${r.selected.length} / ${q.required}`;
  $('check').textContent=state.quiz?(state.quiz.submitted?'Xem câu tiếp':last?'Nộp bài quiz':'Lưu và sang câu tiếp'):graded?(last?'Đã đến câu cuối':'Câu tiếp theo'):'Kiểm tra đáp án';$('check').disabled=state.quiz?.submitted?last:graded?last:r.selected.length!==q.required;
  $('check').title=graded&&last?'Bạn đang ở câu cuối trong danh sách hiện tại.':'';
  $('retryQuestion').hidden=!graded||grade.correct===true;
  document.querySelector('.choice-settings').hidden=!!state.quiz;$('editAnswer').hidden=!!state.quiz;
  $('bookmark').textContent=r.bookmarked?'★ Đã đánh dấu':'☆ Đánh dấu';$('bookmark').classList.toggle('bookmarked',r.bookmarked);$('bookmark').setAttribute('aria-pressed',String(r.bookmarked));
  $('prev').disabled=index===0;$('next').disabled=last;$('next').hidden=graded;
  $('keyboardHint').textContent=r.checked&&last?'Bạn đang ở câu cuối':state.quiz&&!state.quiz.submitted?'A–H để chọn · Enter để lưu / chuyển câu':r.checked?'Enter để đến câu tiếp theo':'A–H để chọn · Enter để kiểm tra';
  image($('originalImage'),q,C.pictureCrop(q,true),'Trọn khung câu hỏi gốc, cột đáp án được ẩn');
  for(const button of document.querySelectorAll('[data-zoom=crop]')){button.disabled=!!state.quiz&&!state.quiz.submitted;button.title=button.disabled?'Nộp hoặc thoát quiz trước khi mở ảnh nguồn.':'';}
  if(r.checked)renderResult(q,r);
  updateStats();renderGrid();
 }
 function choose(k){const q=current(),r=record(q.id);if(state.quiz?state.quiz.submitted:r.checked)return;r.selected=C.toggle(r.selected,k,q.required);persist();render();}
 function submitQuiz(){if(!state.quiz||state.quiz.submitted)return;const result=Q.summary(data.questions,state);if(result.unanswered&&!confirm(`Còn ${result.unanswered} câu chưa chọn đủ đáp án. Nộp bài quiz bây giờ?`))return;Q.submit(state);persist();render();window.scrollTo(0,0);}
 function check(){const q=current();if(!q)return;const r=record(q.id);if(state.quiz){if(state.quiz.submitted){navigate(index+1);return;}if(!C.grade(q,r.selected).valid)return;if(index<list.length-1)navigate(index+1);else submitQuiz();return;}if(r.checked){navigate(index+1);return;}const g=C.grade(q,r.selected);if(!g.valid)return;r.checked=true;persist();render();}
 function retryQuestion(){const q=current();if(!q||state.quiz)return;const r=record(q.id);if(!r.checked)return;r.checked=false;r.selected=[];persist();render();}
 function renderResult(q,r){
  const g=C.grade(q,r.selected),result=$('result');result.hidden=false;
  result.className='result'+(!g.valid||g.correct===null?' neutral':g.correct===false?' bad':'');
  const title=!g.valid?'Chưa trả lời đủ đáp án':g.correct===null?'Cần đối chiếu đáp án':g.correct?'Bạn đã chọn đúng theo đáp án tham khảo':'Chưa khớp với đáp án tham khảo';
  result.innerHTML=`<strong>${title}</strong><p>Bạn chọn: <b>${esc(format(r.selected))}</b> · Đáp án tham khảo: <b>${esc(format(q.answer))}</b>.</p>`;
  if(q.source!=='personal'){const p=document.createElement('p');p.textContent=C.answerDescription(q);result.append(p);}
  if(q.conflict&&q.source==='poll'){const p=document.createElement('p');p.className='small-note';p.textContent='Lời giải hoặc bình luận có ý kiến khác; kết quả vẫn ưu tiên tỷ lệ bình chọn.';result.append(p);}
  $('lockedEvidence').hidden=true;$('evidenceContent').hidden=false;
  $('sourceBadge').textContent=({pinned:'NGUỒN DỰ PHÒNG: LỜI GIẢI TRONG ẢNH',comments:'NGUỒN DỰ PHÒNG: BÌNH LUẬN NGƯỜI DÙNG',poll:'ƯU TIÊN: TỶ LỆ BÌNH CHỌN CAO NHẤT',personal:'ĐÁP ÁN BẠN ĐÃ HIỆU CHỈNH',unknown:'CHƯA XÁC ĐỊNH ĐƯỢC ĐÁP ÁN'})[q.source];
  $('referenceAnswer').textContent=format(q.answer);
  $('sourceNote').textContent=q.source==='personal'?(q.note||'Bạn đã lưu đáp án riêng cho câu này.'):C.answerDescription(q);
  $('poll').replaceChildren();
  if(q.pollRows.length){const heading=document.createElement('p');heading.className='small-note';heading.textContent='Bình chọn trong ảnh · Ưu tiên chấm theo tỷ lệ';$('poll').append(heading);}
  for(const p of q.pollRows.filter(p=>q.options.some(o=>o.key===p.key))){const row=document.createElement('div');row.className='poll-row';row.style.setProperty('--pct',(Number.isFinite(p.percent)?p.percent:0)+'%');row.innerHTML=`<strong>${p.key}</strong><span>${Number.isFinite(p.count)?p.count+' lượt':'—'}</span><span>${Number.isFinite(p.percent)?p.percent+'%':'—'}</span>`;$('poll').append(row);}
  if(q.commentVotes?.length){const h=document.createElement('p');h.className='small-note';h.textContent='Tổng hợp bình luận đọc được';$('poll').append(h);for(const [a,n] of q.commentVotes){const row=document.createElement('div');row.className='poll-row';row.style.setProperty('--pct','0%');row.innerHTML=`<strong>${esc(a.replaceAll(',',', '))}</strong><span>${n} bình luận</span>`;$('poll').append(row);}}
  $('evidenceImage').replaceChildren();if(q.evidenceCrop)image($('evidenceImage'),q,q.evidenceCrop,'Ảnh nguồn: bình chọn, lời giải và bình luận người dùng');else{const p=document.createElement('p');p.className='notice';p.textContent='Ảnh này không có cột đáp án được nhận diện. Bạn có thể hiệu chỉnh sau khi đối chiếu tài liệu.';$('evidenceImage').append(p);}
 }
 function updateStats(){
  const quiz=state.quiz;$('quizPanel').hidden=!quiz;$('setSelect').disabled=!!quiz;$('shuffle').disabled=!!quiz;$('reset').disabled=!!quiz;
  if(quiz){const s=Q.summary(data.questions,state);$('done').textContent=s.answered;$('correct').textContent=quiz.submitted?s.correct:'—';$('accuracy').textContent=quiz.submitted&&s.gradable?Math.round(s.correct/s.gradable*100)+'%':'—';$('retryWrong').disabled=true;$('filter').disabled=true;$('search').disabled=true;$('retryPanel').hidden=true;
   $('quizTitle').textContent=quiz.submitted?'Kết quả quiz ngẫu nhiên':'Quiz ngẫu nhiên · '+s.total+' câu';$('quizProgress').textContent=quiz.submitted?`Điểm ${s.score===null?'chưa xác định':s.score+'/10'} · Đúng ${s.correct}/${s.gradable} câu có đáp án · Sai ${s.wrong} · Chưa đủ đáp án ${s.unanswered} · Cần đối chiếu ${s.unknown}`:`${quiz.set==='all'?'Tất cả bộ đề':quiz.set} · Đã trả lời ${s.answered}/${s.total} · Đáp án được ẩn đến khi nộp bài`;
   $('quizSubmit').hidden=quiz.submitted;$('quizApply').hidden=!quiz.submitted;$('quizApply').disabled=quiz.applied||!s.answered;$('quizApply').textContent=quiz.applied?'Đã cập nhật tiến độ':'Lưu kết quả vào tiến độ';return;
  }
  const scope=data.questions.filter(q=>state.set==='all'||q.set===state.set),done=scope.filter(q=>state.records[q.id]?.checked),results=done.map(q=>status(q)),graded=results.filter(r=>r!==null),correct=results.filter(r=>r===true),wrong=results.filter(r=>r===false);
  $('done').textContent=done.length;$('correct').textContent=correct.length;$('accuracy').textContent=graded.length?Math.round(correct.length/graded.length*100)+'%':'—';
  const retry=state.retry,roundDone=retry?retry.ids.filter(id=>state.records[id]?.checked).length:0;
  $('retryWrong').textContent='Làm lại câu sai ('+wrong.length+')';$('retryWrong').disabled=!wrong.length||!!retry&&roundDone<retry.ids.length;$('retryWrong').title=retry&&roundDone<retry.ids.length?'Hoàn thành lượt hiện tại hoặc thoát để bắt đầu lượt khác.':state.set==='all'?'Làm lại các câu sai của môn đang mở.':'Làm lại các câu sai trong bộ đề đang chọn.';
  $('filter').disabled=!!retry;$('search').disabled=!!retry;$('retryPanel').hidden=!retry;
  if(retry){const ids=new Set(retry.ids),round=scope.filter(q=>ids.has(q.id)),checked=round.filter(q=>state.records[q.id]?.checked),grades=checked.map(q=>status(q)),bad=grades.filter(g=>g===false).length,unknown=grades.filter(g=>g===null).length;
   $('retryTitle').textContent=roundDone===retry.ids.length?'Đã hoàn thành lượt làm lại':'Đang làm lại '+retry.ids.length+' câu sai';
   $('retryProgress').textContent=`${retry.set==='all'?'Tất cả bộ đề':retry.set} · Đã kiểm tra ${roundDone}/${retry.ids.length} · Đúng ${grades.filter(g=>g===true).length} · Còn sai ${bad}`+(unknown?' · Cần đối chiếu '+unknown:'');
  }
 }
 function renderGrid(){
  const answered=q=>state.quiz?C.grade(effective(q),state.quiz.answers[q.id]?.selected||[]).valid:!!state.records[q.id]?.checked;
  const done=list.filter(answered).length;$('gridCount').textContent=`${done}/${list.length}`;$('progressBar').style.width=(list.length?done/list.length*100:0)+'%';
  $('questionGrid').replaceChildren();
  list.forEach((q,i)=>{const b=document.createElement('button'),r=state.records[q.id];b.textContent=i+1;b.className=i===index?'current':'';if(answered(q))b.classList.add(status(q)===true?'done-correct':status(q)===false?'done-wrong':'done-seen');if(r?.bookmarked)b.classList.add('marked');b.title=`${q.set} · Ảnh ${q.page}`;b.setAttribute('aria-label',`Câu ${i+1}, ${q.set}, ảnh ${q.page}`);if(i===index)b.setAttribute('aria-current','true');b.addEventListener('click',()=>navigate(i));$('questionGrid').append(b);});
 }
 function navigate(i){if(i<0||i>=list.length)return;index=i;render();document.querySelector('.question-meta').scrollIntoView({behavior:'smooth',block:'start'});}
 $('check').addEventListener('click',check);$('retryQuestion').addEventListener('click',retryQuestion);$('prev').addEventListener('click',()=>navigate(index-1));$('next').addEventListener('click',()=>navigate(index+1));
 function configureChoices(){const q=current();if(!q)return;const count=Number($('optionCount').value),required=Math.min(count,Number($('requiredCount').value));state.layouts[q.id]={...(state.layouts[q.id]||{}),count,required};const r=record(q.id);r.selected=[];r.checked=false;persist();render();}
 $('optionCount').addEventListener('change',configureChoices);$('requiredCount').addEventListener('change',configureChoices);
 $('bookmark').addEventListener('click',()=>{const q=current();learningRecord(q.id).bookmarked=!learningRecord(q.id).bookmarked;persist();render();});
 $('setSelect').addEventListener('change',()=>{if(state.quiz)return;state.retry=null;state.set=$('setSelect').value;buildList(false);persist();});$('filter').addEventListener('change',()=>{state.filter=$('filter').value;buildList(false);persist();});
 let timer;$('search').addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>buildList(false),180);});
 $('clearFilters').addEventListener('click',()=>{state.retry=null;state.filter='all';state.set='all';$('filter').value='all';$('setSelect').value='all';$('search').value='';buildList(false);});
 $('retryWrong').addEventListener('click',()=>{if(state.quiz||!C.retryWrong(data.questions,state).length)return;clearTimeout(timer);$('filter').value='all';$('search').value='';persist();buildList(false);window.scrollTo(0,0);});
 $('exitRetry').addEventListener('click',()=>{state.retry=null;state.filter='all';$('filter').value='all';$('search').value='';persist();buildList();});
 $('quizOpen').addEventListener('click',openQuiz);$('quizNew').addEventListener('click',openQuiz);$('quizCancel').addEventListener('click',()=>$('quizDialog').close());for(const id of ['quizSet','quizPool','quizKnown'])$(id).addEventListener('change',updateQuizPool);
 $('quizForm').addEventListener('submit',e=>{e.preventDefault();try{Q.create(data.questions,state,quizConfig());clearTimeout(timer);$('search').value='';$('quizDialog').close();persist();buildList(false);window.scrollTo(0,0);}catch(error){$('quizError').textContent=error.message;$('quizError').hidden=false;}});
 $('quizSubmit').addEventListener('click',submitQuiz);$('quizApply').addEventListener('click',()=>{Q.apply(data.questions,state);persist();render();});$('quizExit').addEventListener('click',()=>{Q.exit(state);$('setSelect').value=state.set;$('filter').value=state.filter;persist();buildList();});
 $('shuffle').addEventListener('click',()=>{for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}index=0;shuffled=true;$('shuffle').textContent='Trộn lại';render();});
 $('reset').addEventListener('click',()=>{if(!list.length||!confirm(`Làm lại ${list.length} câu đang hiển thị? Đánh dấu và đáp án đã hiệu chỉnh vẫn được giữ.`))return;for(const q of list){const r=record(q.id);r.selected=[];r.checked=false;}state.filter='all';$('filter').value='all';persist();buildList(false);});
 $('export').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({...state,bankId:data.id,bankName:data.name,exportedAt:new Date().toISOString()},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=data.name.replace(/[^\p{L}\p{N}_-]/gu,'_')+'-tien-do.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 $('import').addEventListener('click',()=>$('importFile').click());$('importFile').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>5000000)throw Error('Tệp quá lớn. Hãy chọn tệp sao lưu từ tool.');const input=JSON.parse(await file.text());if(input.version===2&&input.bankId!==data.id)throw Error('Tệp sao lưu thuộc thư mục môn học khác. Hãy chọn đúng thư mục rồi khôi phục.');if(input.version===1){if(!data.questions.some(q=>q.legacyId))throw Error('Bản sao lưu PMG201c cũ không thuộc môn học này.');const map=new Map(data.questions.filter(q=>q.legacyId).map(q=>[q.legacyId,q.id]));for(const field of ['records','overrides'])input[field]=Object.fromEntries(Object.entries(input[field]||{}).filter(([id])=>map.has(id)).map(([id,r])=>[map.get(id),r]));}else if(input.version!==2)throw Error('Không nhận diện được tệp sao lưu.');const restored=restoredProgress(input,true);if(!confirm('Khôi phục sẽ thay thế tiến độ và đáp án hiệu chỉnh của môn đang mở. Tiếp tục?'))return;state={...state,...restored,version:2};persist();buildList();}catch(err){alert(err.message);}finally{e.target.value='';}});
 $('editAnswer').addEventListener('click',()=>{const q=current();$('editChoices').innerHTML=q.options.map(o=>`<label><input type="checkbox" name="answer" value="${o.key}" ${q.answer.includes(o.key)?'checked':''}>${o.key}</label>`).join('');$('editRequired').innerHTML=q.options.map((o,i)=>`<option value="${i+1}">${i+1} đáp án</option>`).join('');$('editRequired').value=q.required;$('editNote').value=q.note||'';$('editDialog').showModal();});
 $('cancelEdit').addEventListener('click',()=>$('editDialog').close());$('editForm').addEventListener('submit',e=>{e.preventDefault();const q=current(),answer=[...$('editChoices').querySelectorAll('input:checked')].map(x=>x.value),required=Number($('editRequired').value);if(answer.length!==required){alert(`Hãy chọn đúng ${required} đáp án để lưu.`);return;}state.overrides[q.id]={answer,required,note:$('editNote').value.trim()};if(state.layouts[q.id])state.layouts[q.id].required=required;const r=record(q.id);if(r.selected.length!==required){r.checked=false;r.selected=[];}persist();$('editDialog').close();render();});
 $('closeImage').addEventListener('click',()=>$('imageDialog').close());
 document.addEventListener('keydown',e=>{if(['INPUT','TEXTAREA','SELECT','BUTTON','SUMMARY'].includes(document.activeElement.tagName)||document.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey)return;const q=current();if(!q)return;const r=record(q.id);let k=e.key.toUpperCase();if(/^[1-8]$/.test(k))k=String.fromCharCode(64+Number(k));if(q.options.some(o=>o.key===k)){e.preventDefault();choose(k);}else if(e.key==='Enter'){e.preventDefault();if(r.checked)navigate(index+1);else check();}});
 window.StudyApp={load(bank){
  for(const id of ['questionImage','originalImage','evidenceImage','zoomImage']){delete $(id).dataset.image;$(id).replaceChildren();}
  if(key)persist();data=bank;window.STUDY_DATA=bank;key='study-folders-v2:'+bank.id;state={...blank(),bankId:bank.id,bankName:bank.name};$('storageWarning').hidden=true;
  try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved){if(saved.bankId!==bank.id)throw Error('Mã môn không khớp');state={...state,...restoredProgress(saved),version:2,set:saved.set||'all',filter:saved.filter||'all',current:saved.current||null};}}
  catch(e){warn('Không đọc được tiến độ đã lưu. Dùng Sao lưu để giữ kết quả trước khi đóng trang.');}
  sets=[...new Set(data.questions.map(q=>q.set))];$('setSelect').innerHTML=`<option value="all">Tất cả ${sets.length} bộ đề · ${data.questions.length} câu</option>`+sets.map(s=>`<option value="${esc(s)}">${esc(s)} · ${data.questions.filter(q=>q.set===s).length} câu</option>`).join('');
  if(!sets.includes(state.set))state.set='all';if(!['all','wrong','unanswered','bookmarked','unknown','review'].includes(state.filter))state.filter='all';$('setSelect').value=state.set;$('filter').value=state.filter;$('search').value='';
  $('subjectName').textContent=bank.name;$('subjectEyebrow').textContent=bank.name.toUpperCase();document.title=bank.name+' · Góc ôn tập';$('bankInfo').textContent=`${data.questions.length} câu · ${sets.length} bộ đề`;
  $('documents').innerHTML=data.documents.map(d=>`<a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.name)}</a>`).join('');$('documentsPanel').hidden=!data.documents.length;$('documentsTitle').textContent=`Tài liệu đọc riêng (${data.documents.length})`;
  if(bank.failures?.length)warn(`${bank.failures.length} tệp chưa đọc được. Bạn có thể thử nạp lại thư mục. Các câu còn lại vẫn học được.`);
  $('folderScreen').hidden=true;$('studyScreen').hidden=false;for(const id of ['changeFolder','export','import'])$(id).hidden=false;buildList();window.scrollTo(0,0);
 },hasBank(){return !!data.id;}};
})();
