const assert=require('node:assert/strict'),L=require('../image-layout.js');
const width=900,height=700,make=()=>{const a=new Uint8ClampedArray(width*height*4);a.fill(255);return a;};
function rect(a,x,y,w,h){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){const i=(yy*width+xx)*4;a[i]=a[i+1]=a[i+2]=0;}}
function chrome(a){rect(a,890,2,9,650);rect(a,4,2,886,1);rect(a,4,652,886,1);for(let k=0;k<22;k++)rect(a,858+Math.abs(k-11),330+k,4,1);}
function text(a,x,y,n=24){for(let i=0;i<n;i++)rect(a,x+i*10,y,5,13);}
let blank=make();chrome(blank);assert.equal(L.analyze(blank,width,height).kind,'empty','Borders and a next-image arrow must not be accepted as question text');
const a=make();chrome(a);for(const y of [70,130,190,250])text(a,70,y);text(a,750,640,4);let result=L.analyze(a,width,height);assert.equal(result.kind,'text');assert.equal(result.rows,4);assert.ok(result.crop.x<=70&&result.crop.y<=70&&result.crop.x+result.crop.w>=305&&result.crop.y+result.crop.h>=263);assert.ok(result.crop.x+result.crop.w<850&&result.crop.y+result.crop.h<600,'Crop must exclude black frame, arrow and isolated footer');
rect(a,80,320,500,2);rect(a,80,320,2,140);rect(a,578,320,2,140);rect(a,80,458,500,2);text(a,70,520,8);text(a,70,570,8);result=L.analyze(a,width,height);assert.ok(result.crop.y+result.crop.h>=583,'Do not cut off the last answer or a diagram');
const right=make();text(right,600,100);assert.equal(L.analyze(right,width,height,{x:0,y:0,w:500,h:700}).kind,'empty','The answer/comment column stays outside analysis bounds');
const graphic=make();rect(graphic,100,150,80,40);assert.equal(L.analyze(graphic,width,height).kind,'graphic','Keep meaningful non-text graphics visible');
const short=make();text(short,70,60);for(const y of [200,310,440,580])text(short,70,y,2);const last=L.analyze(short,width,height);assert.equal(last.kind,'text');assert.ok(last.crop.y+last.crop.h>=593,'Do not remove short numeric answer rows separated by large gaps');
console.log('PASS viewer border/arrow rejection, text-bound crop, isolated footer exclusion, diagrams, final answers, and answer-column bounds.');
