(function(root){
 'use strict';const C=typeof module==='object'&&module.exports?require('./core.js'):root.PMG;
 const validSet=(set,questions)=>set==='all'||questions.some(q=>q.set===set);
 function pool(questions,state,config){return questions.filter(q=>{if(config.set!=='all'&&q.set!==config.set)return false;const r=state.records[q.id];if(config.pool==='unanswered'&&r?.checked)return false;if(config.pool==='wrong'){if(!r?.checked)return false;const g=C.grade(C.effective(q,state.overrides,state.layouts),r.selected);if(!g.valid||g.correct!==false)return false;}const e=C.effective(q,state.overrides,state.layouts);return !config.knownOnly||C.grade(e,e.answer).correct===true;});}
 function create(questions,state,config,random=Math.random){
  if(!validSet(config.set,questions)||!['all','unanswered','wrong'].includes(config.pool)||!Number.isInteger(config.count))throw Error('Thiết lập quiz không hợp lệ.');
  const candidates=pool(questions,state,config);if(config.count<1||config.count>candidates.length)throw Error('Chọn từ 1 đến '+candidates.length+' câu trong nguồn hiện tại.');
  const ids=candidates.map(q=>q.id);for(let i=0;i<config.count;i++){const j=i+Math.floor(random()*(ids.length-i));[ids[i],ids[j]]=[ids[j],ids[i]];}
  const returnTo=state.quiz?state.quiz.returnTo:{set:state.set||'all',filter:state.filter||'all',current:state.current||null};
  state.quiz={ids:ids.slice(0,config.count),answers:{},submitted:false,applied:false,set:config.set,pool:config.pool,knownOnly:!!config.knownOnly,returnTo};state.set=config.set;state.filter='all';state.current=state.quiz.ids[0];return state.quiz;
 }
 function summary(questions,state){
  const result={total:0,answered:0,correct:0,wrong:0,unknown:0,unanswered:0,gradable:0,score:null},quiz=state.quiz;if(!quiz)return result;const map=new Map(questions.map(q=>[q.id,q]));
  for(const id of quiz.ids){if(!map.has(id))continue;result.total++;const q=C.effective(map.get(id),state.overrides,state.layouts),selected=quiz.answers[id]?.selected||[],known=C.grade(q,q.answer).correct===true;if(known)result.gradable++;const g=C.grade(q,selected);if(!g.valid){result.unanswered++;continue;}result.answered++;if(g.correct===true)result.correct++;else if(g.correct===false)result.wrong++;else result.unknown++;}
  if(result.gradable)result.score=Math.round(result.correct/result.gradable*100)/10;return result;
 }
 function submit(state){if(!state.quiz)return false;state.quiz.submitted=true;return true;}
 function apply(questions,state){if(!state.quiz?.submitted||state.quiz.applied)return 0;const map=new Map(questions.map(q=>[q.id,q]));let n=0;for(const id of state.quiz.ids){if(!map.has(id))continue;const selected=state.quiz.answers[id]?.selected||[];if(!C.grade(C.effective(map.get(id),state.overrides,state.layouts),selected).valid)continue;state.records[id]={...(state.records[id]||{bookmarked:false}),selected:[...selected],checked:true};n++;}state.quiz.applied=true;return n;}
 function exit(state){if(!state.quiz)return;const back=state.quiz.returnTo;state.quiz=null;state.set=back.set;state.filter=back.filter;state.current=back.current;}
 function restore(raw,questions,state){
  if(raw==null)return null;if(!raw||!Array.isArray(raw.ids)||raw.ids.length>5000||raw.ids.some(id=>typeof id!=='string')||typeof raw.submitted!=='boolean'||typeof raw.set!=='string'||!raw.answers||typeof raw.answers!=='object'||Array.isArray(raw.answers))throw Error('Lượt quiz trong bản sao lưu không hợp lệ.');
  const map=new Map(questions.map(q=>[q.id,q])),ids=[...new Set(raw.ids)].filter(id=>map.has(id)&&(raw.set==='all'||map.get(id).set===raw.set));if(!ids.length||!validSet(raw.set,questions))return null;
  const answers={};for(const id of ids){const r=raw.answers[id];if(!r)continue;const q=C.effective(map.get(id),state.overrides,state.layouts);if(!Array.isArray(r.selected)||new Set(r.selected).size!==r.selected.length||r.selected.length>q.required||r.selected.some(k=>!q.options.some(o=>o.key===k)))throw Error('Lựa chọn trong lượt quiz không hợp lệ.');answers[id]={selected:[...r.selected]};}
  const back=raw.returnTo||{},set=validSet(back.set,questions)?back.set:'all',filter=['all','unanswered','wrong','bookmarked','unknown','review'].includes(back.filter)?back.filter:'all';
  return {ids,answers,submitted:raw.submitted,applied:!!raw.applied&&raw.submitted,set:raw.set,pool:['all','unanswered','wrong'].includes(raw.pool)?raw.pool:'all',knownOnly:!!raw.knownOnly,returnTo:{set,filter,current:map.has(back.current)?back.current:null}};
 }
 const api={pool,create,summary,submit,apply,exit,restore};if(typeof module==='object'&&module.exports)module.exports=api;else root.StudyQuiz=api;
})(typeof window==='object'?window:globalThis);
