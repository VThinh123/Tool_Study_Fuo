(function(root){
 'use strict';
 function same(a,b){return [...a].sort().join(',')===[...b].sort().join(',');}
 const ANSWER_POLICY='poll-first-v1';
 function resolveAnswer(q){
  const keys=(q.options||[]).map(o=>o.key),required=q.required||1;
  const valid=a=>Array.isArray(a)&&a.length===required&&new Set(a).size===a.length&&a.every(k=>keys.includes(k));
  const hasEvidence=['pollRows','community','pinned','commentVotes'].some(k=>Array.isArray(q[k]));
  if(!hasEvidence)return {answer:q.answer||[],source:q.source||'unknown',answerPolicy:ANSWER_POLICY,selectionReason:'legacy',conflict:!!q.conflict,needsReview:!!q.needsReview};
  const byKey=new Map();
  for(const r of q.pollRows||[]){if(!keys.includes(r.key)||!Number.isFinite(r.percent)||r.percent<0||r.percent>100)continue;if(!byKey.has(r.key))byKey.set(r.key,{...r,count:Number.isFinite(r.count)&&r.count>=0?r.count:null});}
  const positive=[...byKey.values()].filter(r=>r.percent>0),countsKnown={};
  for(const pct of new Set(positive.map(r=>r.percent)))countsKnown[pct]=positive.filter(r=>r.percent===pct).every(r=>r.count>0);
  const compare=(a,b)=>b.percent-a.percent||(countsKnown[a.percent]?b.count-a.count:0);
  const ranked=positive.sort((a,b)=>compare(a,b)||a.key.localeCompare(b.key));
  const enough=ranked.length>=required,cutoff=enough?ranked[required-1]:null;
  const tied=enough&&ranked.length>required&&compare(cutoff,ranked[required])===0;
  let answer=[],source='unknown',selectionReason='unresolved-no-poll';
  if(enough&&!tied){answer=ranked.slice(0,required).map(r=>r.key).sort();source='poll';selectionReason=ranked.slice(required).some(r=>r.percent===cutoff.percent)?'poll-count-tiebreak':'poll-highest';}
  else {
   const admissible=a=>{
    if(!valid(a))return false;
    if(!ranked.length)return true;
    if(!enough)return ranked.every(r=>a.includes(r.key));
    const mandatory=ranked.filter(r=>compare(r,cutoff)<0).map(r=>r.key),eligible=ranked.filter(r=>compare(r,cutoff)<=0).map(r=>r.key);
    return mandatory.every(k=>a.includes(k))&&a.every(k=>eligible.includes(k));
   };
   const suffix=tied?'poll-tie':ranked.length?'poll-incomplete':'no-poll';
   for(const [candidate,origin] of [[q.community,'comments'],[q.pinned,'pinned']]){if(admissible(candidate)){answer=[...candidate].sort();source=origin;selectionReason=origin+'-'+suffix;break;}}
   if(!answer.length)selectionReason='unresolved-'+suffix;
  }
  const conflict=!!answer.length&&[q.community,q.pinned].some(a=>valid(a)&&!same(a,answer));
  return {answer,source,answerPolicy:ANSWER_POLICY,selectionReason,conflict,needsReview:source!=='poll'||conflict};
 }
 function answerDescription(q){
  if(q.source==='poll'){
   const selected=q.answer.map(k=>{const r=(q.pollRows||[]).find(r=>r.key===k);return k+(r?' ('+r.percent+'%'+(r.count>0?', '+r.count+' lượt':'')+')':'');}).join(', ');
   if(q.selectionReason==='poll-count-tiebreak')return 'Các phương án ở vị trí cần chọn có cùng tỷ lệ; ưu tiên số lượt bình chọn cao hơn. Chọn '+selected+'.';
   return q.required===1?'Ưu tiên '+selected+' vì có tỷ lệ bình chọn cao nhất.':'Ưu tiên '+q.required+' đáp án có tỷ lệ bình chọn cao nhất: '+selected+'.';
  }
  const reason=q.selectionReason||'',why=reason.includes('poll-tie')?'Bình chọn đồng hạng ở vị trí cần chọn':reason.includes('poll-incomplete')?'Bình chọn chưa xác định đủ số đáp án':'Chưa có tỷ lệ bình chọn xác định được đáp án';
  if(q.source==='comments')return why+'; dùng tổ hợp được nhiều bình luận đọc được chọn nhất.';
  if(q.source==='pinned')return why+' và bình luận chưa kết luận được; dùng dòng đáp án trong lời giải.';
  return why+'; bình luận và lời giải cũng chưa đủ để chấm câu này.';
 }
 function toggle(selected,key,required){if(required===1)return selected.includes(key)?[]:[key];return selected.includes(key)?selected.filter(x=>x!==key):selected.length<required?[...selected,key]:selected;}
 function grade(q,selected){if(selected.length!==q.required)return {valid:false,reason:`Hãy chọn đủ ${q.required} đáp án.`};if(!q.answer.length||q.answer.length!==q.required||q.answer.some(k=>!q.options.some(o=>o.key===k)))return {valid:true,correct:null};return {valid:true,correct:same(q.answer,selected)};}
 function effective(q,overrides,layouts={}){const o=overrides[q.id],l=layouts[q.id];let result=l?{...q,options:Array.from({length:l.count},(_,i)=>({key:String.fromCharCode(65+i),text:''})),required:l.required}:q;result={...result,...resolveAnswer(result)};if(o)result={...result,answer:o.answer,required:l?l.required:o.required,source:'personal',note:o.note,needsReview:false};return result;}
 function pictureCrop(q,full=false){
  const w=q.width,h=q.height,right=q.evidenceCrop?Math.min(w,Math.max(1,Math.floor(q.evidenceCrop.x)-8)):w;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const rect=r=>{const x=clamp(Math.floor(r.x),0,right-1),y=clamp(Math.floor(r.y),0,h-1);return {x,y,w:clamp(Math.ceil(r.w),1,right-x),h:clamp(Math.ceil(r.h),1,h-y)};};
  const frame=rect(q.frameCrop||{x:0,y:0,w:right,h});if(full)return frame;
  const r=q.crop||frame,p=24,x=clamp(Math.floor(r.x-p),frame.x,frame.x+frame.w-1);let y=clamp(Math.floor(r.y-p),frame.y,frame.y+frame.h-1);
  if(q.frameCrop&&r.x<500&&r.y-frame.y<100)y=frame.y;
  return {x,y,w:Math.max(1,Math.min(frame.x+frame.w,Math.ceil(r.x+r.w+p))-x),h:Math.max(1,Math.min(frame.y+frame.h,Math.ceil(r.y+r.h+p))-y)};
 }
 function validateBackup(value,questions){
  if(!value||value.version!==1||!value.records||!value.overrides)throw Error('Tệp sao lưu không đúng định dạng của tool ôn tập.');
  const map=new Map(questions.map(q=>[q.id,q]));const records={},overrides={},layouts={};
  for(const [id,l] of Object.entries(value.layouts||{})){if(!map.has(id))continue;if(!l||!Number.isInteger(l.count)||l.count<2||l.count>8||!Number.isInteger(l.required)||l.required<1||l.required>l.count)throw Error('Thiết lập lựa chọn không hợp lệ.');layouts[id]={count:l.count,required:l.required};map.set(id,effective(map.get(id),{},layouts));}
  for(const [id,r] of Object.entries(value.records)){const q=map.get(id);if(!q)continue;if(!r||!Array.isArray(r.selected)||r.selected.some(k=>!q.options.some(o=>o.key===k))||new Set(r.selected).size!==r.selected.length||typeof r.bookmarked!=='boolean'||typeof r.checked!=='boolean')throw Error('Dữ liệu tiến độ không hợp lệ.');records[id]={selected:r.selected,bookmarked:r.bookmarked,checked:r.checked};}
  for(const [id,o] of Object.entries(value.overrides)){const q=map.get(id);if(!q)continue;if(!o||!Array.isArray(o.answer)||!Number.isInteger(o.required)||o.required<1||o.required>q.options.length||o.answer.length!==o.required||new Set(o.answer).size!==o.answer.length||o.answer.some(k=>!q.options.some(x=>x.key===k))||typeof o.note!=='string')throw Error('Dữ liệu đáp án hiệu chỉnh không hợp lệ.');overrides[id]={answer:o.answer,required:o.required,note:o.note.slice(0,4000)};}
  return {version:1,records,overrides,layouts};
 }
 const api={same,toggle,grade,effective,validateBackup,pictureCrop,resolveAnswer,answerDescription,ANSWER_POLICY};if(typeof module==='object'&&module.exports)module.exports=api;else root.PMG=api;
})(typeof window==='object'?window:globalThis);
