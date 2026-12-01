(function(root){
 'use strict';
 // Work on a small decoded bitmap; never change the saved source image.
 function analyze(pixels,width,height,bounds){
  const x0=Math.max(0,Math.floor(bounds?.x||0)),y0=Math.max(0,Math.floor(bounds?.y||0)),x1=Math.min(width,Math.ceil(x0+(bounds?.w||width))),y1=Math.min(height,Math.ceil(y0+(bounds?.h||height))),rw=x1-x0,rh=y1-y0;
  if(rw<3||rh<3)return {kind:'empty',rows:0};
  const mask=new Uint8Array(width*height),queue=new Int32Array(width*height),glyphs=[],graphics=[];
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*width+x)*4;if(pixels[i+3]>40&&pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722<190)mask[y*width+x]=1;}
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const seed=y*width+x;if(!mask[seed])continue;let head=0,tail=1,left=x,right=x,top=y,bottom=y;queue[0]=seed;mask[seed]=0;
   while(head<tail){const p=queue[head++],py=Math.floor(p/width),px=p-py*width;left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=px+dx,yy=py+dy;if(xx<x0||xx>=x1||yy<y0||yy>=y1)continue;const n=yy*width+xx;if(mask[n]){mask[n]=0;queue[tail++]=n;}}
   }
   const w=right-left+1,h=bottom-top+1,c={x:left,y:top,w,h,n:tail};
   // Ignore frame edges, scrollbars and next/previous viewer buttons.
   if((w>rw*.65&&h<5)||(h>rh*.5&&w<12)||(w>rw*.9&&h>rh*.7))continue;
   if((left>x0+rw*.91||right<x0+rw*.035)&&top>y0+rh*.18&&bottom<y0+rh*.85&&w>10&&h>10)continue;
   if(w>30&&h>24&&tail>350&&left>x0+2&&right<x1-2)graphics.push(c);
   else if(tail>=2&&h>=2&&h<=Math.max(35,Math.min(80,rh*.14))&&w<=Math.min(180,rw*.4))glyphs.push(c);
   else if(w>30&&h>24&&tail>80&&left>x0+2&&right<x1-2)graphics.push(c);
   if(glyphs.length>20000)return {kind:'graphic',rows:0};
  }
  const rows=[];for(const c of glyphs.sort((a,b)=>(a.y+a.h/2)-(b.y+b.h/2))){const cy=c.y+c.h/2;let row=rows.find(r=>Math.abs(r.cy-cy)<Math.max(3,Math.min(r.h,c.h)*.65));if(!row){row={cy,x:c.x,y:c.y,right:c.x+c.w,bottom:c.y+c.h,h:c.h,count:0};rows.push(row);}row.x=Math.min(row.x,c.x);row.y=Math.min(row.y,c.y);row.right=Math.max(row.right,c.x+c.w);row.bottom=Math.max(row.bottom,c.y+c.h);row.h=row.bottom-row.y;row.count++;}
  const text=rows.filter(r=>r.count>=2&&r.right-r.x>=12).sort((a,b)=>a.y-b.y),groups=[];
  for(const row of text){let g=groups[groups.length-1];if(!g||row.y-g.bottom>Math.max(35,rh*.11,row.h*5)){g={rows:[],count:0,bottom:row.bottom};groups.push(g);}g.rows.push(row);g.count+=row.count;g.bottom=row.bottom;}
  if(!groups.length)return {kind:graphics.length?'graphic':'empty',rows:0};
  const kept=groups.filter(g=>!(g.rows.length===1&&g.count>=3&&g.count<=12&&g.rows[0].x>x0+rw*.8&&g.rows[0].y>y0+rh*.85)).flatMap(g=>g.rows);
  if(!kept.length)return {kind:graphics.length?'graphic':'empty',rows:0};
  let left=Math.min(...kept.map(r=>r.x)),top=Math.min(...kept.map(r=>r.y)),right=Math.max(...kept.map(r=>r.right)),bottom=Math.max(...kept.map(r=>r.bottom));
  for(const c of graphics){if(c.x>x0+rw*.8&&c.y>y0+rh*.8)continue;left=Math.min(left,c.x);right=Math.max(right,c.x+c.w);top=Math.min(top,c.y);bottom=Math.max(bottom,c.y+c.h);}
  const pad=12;left=Math.max(x0,left-pad);top=Math.max(y0,top-pad);right=Math.min(x1,right+pad);bottom=Math.min(y1,bottom+pad);
  return {kind:'text',rows:kept.length,crop:{x:left,y:top,w:right-left,h:bottom-top}};
 }
 const api={analyze};if(typeof module==='object'&&module.exports)module.exports=api;else root.StudyImageLayout=api;
})(typeof window==='object'?window:globalThis);
