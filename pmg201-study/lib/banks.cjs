const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
const F=require('../folder-core.js');
const C=require('../core.js');
const S=require('./storage.cjs');
const W=require('./windows.cjs');
const APP=path.resolve(__dirname,'..'),CACHE=S.ROOT,VERSION='folder-v2.1';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
function identify(m){return crypto.createHash('sha256').update(VERSION+'\n'+F.canonical(m)).digest('hex').slice(0,32);}
function scan(root){root=fs.realpathSync(root);const files=[];function walk(dir,rel=''){for(const d of fs.readdirSync(dir,{withFileTypes:true})){if(d.isSymbolicLink()||d.name.startsWith('.'))continue;const p=path.join(dir,d.name),r=rel?rel+'/'+d.name:d.name;if(d.isDirectory())walk(p,r);else if(d.isFile()&&/\.(png|jpe?g|bmp|webp|pdf)$/i.test(d.name)){const s=fs.statSync(p);files.push({path:r,size:s.size,modified:Math.floor(s.mtimeMs)});}}}walk(root);const m=F.manifest(path.basename(root),files);return {...m,id:identify(m),root};}
function directory(id){return S.directory(id);}
function create(m,root=null){const id=identify(m);S.createDirectory(id,m.name);const items=m.files.map((f,index)=>{const inputRelative='.work/'+id+'/files/'+index+path.extname(f.path).toLowerCase();return {...f,index,inputRelative:root?undefined:inputRelative,absolute:root?path.join(root,...f.path.split('/')):path.join(CACHE,...inputRelative.split('/'))};});const manifest={...m,id,version:VERSION,items,root};S.saveManifest(manifest);return manifest;}
function sourceUrl(id,i){return '/source/'+id+'/'+i;}
function summary(bank){return {id:bank.id,name:bank.name,total:bank.questions.length,sets:new Set(bank.questions.map(q=>q.set)).size,review:bank.questions.filter(q=>q.needsReview).length,failed:bank.failures.length};}
function saveBank(m,questions,failures=[]){const counts={};for(const q of questions)counts[q.set]=(counts[q.set]||0)+1;for(const q of questions){Object.assign(q,C.resolveAnswer(q));q.setCount=counts[q.set];q.imageMode=true;}const bank={version:2,answerPolicy:C.ANSWER_POLICY,presentation:'source-image',id:m.id,name:m.name,generatedAt:new Date().toISOString(),questions,failures,documents:m.items.filter(f=>f.kind==='document').map(f=>({name:f.path,url:sourceUrl(m.id,f.index)}))};S.saveBank(bank);return bank;}
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase();
function answers(s){const t=norm(s).toUpperCase().replace(/\b(VA|AND)\b/g,',');if(!/^\s*[A-H]+(?:[\s,;/&.+-]*[A-H]+)*[.!]?\s*$/.test(t))return [];return [...new Set(t.match(/[A-H]/g)||[])].sort();}
function lines(raw){return (raw||[]).filter(l=>l.words?.length).map(l=>({...l,x:Math.min(...l.words.map(w=>w.x)),y:Math.min(...l.words.map(w=>w.y)),right:Math.max(...l.words.map(w=>w.x+w.w))})).sort((a,b)=>a.y-b.y||a.x-b.x);}
function rows(raw){const list=[];for(const l of raw){let r=list.find(r=>Math.abs(r.y-l.y)<7);if(!r){r={y:l.y,parts:[]};list.push(r);}r.parts.push(l);}return list.sort((a,b)=>a.y-b.y).map(r=>({y:r.y,x:Math.min(...r.parts.map(p=>p.x)),text:r.parts.sort((a,b)=>a.x-b.x).map(p=>p.text).join(' ')}));}
function readPoll(raw){
 const sl=lines(raw.side),grouped=rows(sl),heading=grouped.find(l=>/^binh.{0,5}ch/.test(norm(l.text)));
 if(!heading)return [];
 const stop=grouped.find(l=>l.y>heading.y&&(/^binh.{0,5}lu/.test(norm(l.text))||/them ph/.test(norm(l.text))))?.y||heading.y+450;
 const scale=(raw.width||2560)/2560,sideX=raw.evidenceCrop?raw.evidenceCrop.x-5:(raw.width||2560)*.8453,sideWidth=(raw.width||2560)-sideX,step=50.5*scale;
 const labels=sl.flatMap(l=>l.words||[]).filter(w=>/^[A-H]$/i.test(w.t)&&w.x>=sideX&&w.x<=sideX+Math.min(85*scale,sideWidth*.25)&&w.y>heading.y+30*scale&&w.y<stop).map(w=>({key:w.t.toUpperCase(),y:w.y}));
 const anchors=labels.map(l=>l.y-(l.key.charCodeAt(0)-65)*step).sort((a,b)=>a-b),anchor=anchors.length?anchors[Math.floor(anchors.length/2)]:heading.y+68*scale;
 const found=new Map();
 for(const r of rows(sl.filter(l=>l.y>heading.y+30*scale&&l.y<stop&&l.x>sideX+sideWidth*.45))){
  const text=r.text.replace(/O/g,'0').replace(/(\d{1,3})\s*0\/0/g,'$1%'),match=text.match(/(\d{1,3})\s*%/);if(!match)continue;
  const percent=Number(match[1]);if(percent>100)continue;
  const label=labels.find(l=>Math.abs(l.y-r.y)<14*scale),index=label?label.key.charCodeAt(0)-65:Math.round((r.y-anchor)/step);if(index<0||index>7)continue;
  const countText=text.slice(0,match.index).match(/\d+/g),count=countText?Number(countText.at(-1)):null;
  found.set(index,{key:String.fromCharCode(65+index),count,percent});
 }
 if(!found.size)return [];
 const last=Math.max(...found.keys(),...labels.map(l=>l.key.charCodeAt(0)-65));
 return Array.from({length:last+1},(_,i)=>found.get(i)||{key:String.fromCharCode(65+i),count:null,percent:null});
}
function parse(m,item,raw){
 const main=rows(lines(raw.main)),side=rows(lines(raw.side));
 const header=side.find(l=>/^binh.{0,5}lu/.test(norm(l.text)))?.y||raw.evidenceCrop?.y||0;
 const pin=side.find(l=>/dap\s+[a-z]{1,4}\s*[:;]/.test(norm(l.text)));
 const pinned=pin?answers(pin.text.split(/[:;]/).slice(1).join(':').split(/\s*[-–(]/)[0]):[];
 const pinEnd=side.find(l=>pin&&l.y>pin.y&&/da\s+ghim/.test(norm(l.text)))?.y||0;
 const candidateRows=[...lines(raw.side).filter(l=>answers(l.text).length),...(raw.answerRows||[])].sort((a,b)=>a.y-b.y);
 const tally={};let lastY=-100;for(const l of candidateRows){if(l.y<header+25||pin&&l.y<pinEnd||Math.abs(l.y-lastY)<12)continue;const a=answers(l.text);if(!a.length)continue;lastY=l.y;const k=a.join(',');tally[k]=(tally[k]||0)+1;}
 const votes=Object.entries(tally).sort((a,b)=>b[1]-a[1]);const community=votes.length&&(!votes[1]||votes[0][1]>votes[1][1])?votes[0][0].split(','):[];
 const pollRows=readPoll(raw);
 const max=Math.max(0,...pollRows.map(r=>r.percent)),poll=max?pollRows.filter(r=>r.percent===max).map(r=>r.key):[];
 const answer=pinned.length?pinned:community.length?community:poll;
 const source=pinned.length?'pinned':community.length?'comments':poll.length?'poll':'unknown';
 const whole=main.map(l=>l.text).join(' ')+' '+(raw.instructions||[]).map(l=>l.text).join(' ');
 const request=norm(whole).match(/(?:choose|select|chon)\s*(?:exactly\s+)?(?:([1-8])(?=\D|$)|(one|two|three|four|five|six|seven|eight|mot|hai|ba|bon|nam|sau|bay|tam)\b)/i),requested=request?.[1]||request?.[2];
 const numbers={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,mot:1,hai:2,ba:3,bon:4,nam:5,sau:6,bay:7,tam:8};let required=Number(requested)||numbers[requested]||0;
 if(!required)required=/choose two|select two/i.test(whole)?2:pinned.length>1?pinned.length:1;
 let options=[],stem=[];
 const anchors=main.filter(r=>/^[A-H]\s*[.)_-](?:\s|$)/i.test(r.text));const floor=anchors.length?Math.min(...anchors.map(r=>r.y))-45:Infinity;
 for(const r of main){const a=r.text.match(/^([A-H])\s*[.)_-]\s*(.*)/i)||(r.y>=floor?r.text.match(/^([A-H])\s+(.*)/i):null);if(a)options.push({key:a[1].toUpperCase(),text:a[2]});else if(options.length)options.at(-1).text+=' '+r.text;else if(!/^MULTIPLE CHOICE|fuoverflow|^\(?choose/i.test(r.text))stem.push(r.text);}
 const question=stem.join(' '),vietnamese=/[À-ỹĐđ]/.test(whole);
 const parseIssue=options.length<2||options.some((o,i)=>o.key!==String.fromCharCode(65+i)||!o.text)||!question||answer.some(k=>!options.some(o=>o.key===k));
 const imageMode=vietnamese||parseIssue||/diagram|formula|chart|PERT|sơ đồ|bảng sau/i.test(whole);
 if(imageMode){const count=Math.max(parseIssue?4:Math.min(8,options.length),...answer.map(k=>k.charCodeAt(0)-64));options=Array.from({length:count},(_,i)=>({key:String.fromCharCode(65+i),text:'Phương án '+String.fromCharCode(65+i)+' trong ảnh'}));}
 const pollOptionCount=Math.max(required,...pollRows.map(r=>r.key.charCodeAt(0)-64));
 if(pollOptionCount>options.length)options=Array.from({length:pollOptionCount},(_,i)=>({key:String.fromCharCode(65+i),text:'Phương án '+String.fromCharCode(65+i)+' trong ảnh'}));
 const conflict=Boolean(pinned.length&&community.length&&pinned.join()!==community.join()||pinned.length&&poll.length&&pinned.join()!==poll.join());
 const set=item.path.includes('/')?item.path.slice(0,item.path.lastIndexOf('/')):m.name;
 const page=Number(path.basename(item.path,path.extname(item.path)).match(/(\d+)$/)?.[1]||item.index+1);
 return {id:item.path,set,page,question,options,required,answer,source,pinned,community,poll,pollRows,commentVotes:votes,conflict,explanation:'',image:sourceUrl(m.id,item.index),width:raw.width,height:raw.height,crop:raw.crop,frameCrop:raw.frameCrop,evidenceCrop:raw.evidenceCrop,assetGeometry:raw.coordinateSpace==='asset',imageMode:true,needsReview:source!=='pinned'||conflict||required!==answer.length,recognition:'Ảnh gốc; OCR chỉ phục vụ tìm kiếm và nhận diện thông tin đáp án'};
}
function compile(m){const questions=[],failures=[],previous=hasPrevious();function hasPrevious(){try{return new Map(S.loadBank(m.id).questions.map(q=>[q.id,q]));}catch{return new Map();}}
 for(const item of m.items.filter(i=>i.kind==='question')){try{const raw=read(path.join(directory(m.id),'ocr',item.index+'.json'));if(raw.reuseBank&&previous.has(item.path)){questions.push(previous.get(item.path));continue;}if(raw.error)throw Error(raw.error);questions.push(S.transformQuestion(parse(m,item,raw),item));}catch(e){
  if(item.asset&&previous.has(item.path)){questions.push(previous.get(item.path));continue;}
  failures.push({path:item.path,error:e.message});if(item.imageWidth&&item.imageHeight){const set=item.path.includes('/')?path.posix.dirname(item.path):m.name,frame={x:0,y:0,w:item.imageWidth,h:item.imageHeight};questions.push({id:item.path,set,page:item.index+1,question:'',width:item.imageWidth,height:item.imageHeight,crop:frame,frameCrop:frame,evidenceCrop:null,image:sourceUrl(m.id,item.index),options:['A','B','C','D'].map(key=>({key,text:''})),required:1,answer:[],pinned:[],community:[],poll:[],pollRows:[],commentVotes:[],source:'unknown',imageMode:true,noLayout:true,needsReview:true});}
 }}return saveBank(m,questions,failures);}
async function runRecognition(m,onProgress=()=>{}){
 const shell=W.powerShell();S.unpackOcr(m.id);
 try{const previous=S.loadBank(m.id),failed=new Set(previous.failures.map(f=>f.path)),known=new Set(previous.questions.filter(q=>!q.noLayout).map(q=>q.id));for(const i of m.items)if(i.asset&&known.has(i.path)&&!failed.has(i.path)){const p=path.join(directory(m.id),'ocr',i.index+'.json');if(!fs.existsSync(p))S.write(p,{index:i.index,recognizerVersion:3,reuseBank:true});}}catch{}
 await require('./media.cjs').prepare(m,onProgress);S.saveManifest(m);
 await new Promise((resolve,reject)=>{const proc=spawn(shell,['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(APP,'scripts','recognize-bank.ps1'),'-ManifestPath',S.manifestPath(m.id)],{windowsHide:true});let output='',tail='';proc.stdout.on('data',b=>{output+=b.toString();let n;while((n=output.indexOf('\n'))>=0){const line=output.slice(0,n).trim();output=output.slice(n+1);const match=line.match(/^PROGRESS (\d+) (\d+)/);if(match)onProgress(Number(match[1]),Number(match[2]),'ocr');}});proc.stderr.on('data',b=>tail=(tail+b.toString()).slice(-3000));proc.on('error',e=>reject(Error('Không thể khởi chạy Windows PowerShell ('+e.code+'). Kiểm tra thành phần Windows PowerShell trên máy.')));proc.on('close',code=>code===0?resolve():reject(Error(tail||'Windows OCR đã dừng, mã '+code)));});
 const bank=compile(m);await S.compact(m,bank,(n,t)=>onProgress(n,t,'compact'));S.packOcr(m.id);S.removeScratch(m.id);return bank;
}
module.exports={APP,CACHE,VERSION,read,identify,scan,create,directory,sourceUrl,summary,saveBank,parse,compile,runRecognition,answers,readPoll,loadBank:S.loadBank,hasBank:S.hasBank,loadManifest:S.loadManifest,listSubjects:S.subjects,listManifests:S.manifests,available:S.available};
