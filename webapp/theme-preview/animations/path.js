import { smooth } from './logo.js';

const cols=21, rows=11, step=21;
const source=5*cols+cols-1, target=5*cols;
const xy=id=>[(id%cols-(cols-1)/2)*step,(Math.floor(id/cols)-(rows-1)/2)*step];

function makeField(variant) {
  const blocked=new Set();
  for(let x=4;x<cols-1;x+=5) {
    const gate=((x+variant)%3)*3+1;
    for(let y=1;y<rows-1;y++) if(Math.abs(gate-y)>1) blocked.add(y*cols+x);
  }
  const distance=new Map([[source,0]]), parent=new Map(), queue=[source], edges=[];
  for(let k=0;k<queue.length;k++) {
    const id=queue[k], x=id%cols, y=Math.floor(id/cols);
    for(const [dx,dy] of [[-1,0],[0,-1],[0,1],[1,0]]){
      const nx=x+dx, ny=y+dy, next=ny*cols+nx;
      if(nx<0||nx>=cols||ny<0||ny>=rows||blocked.has(next)) continue;
      if(!distance.has(next)) {
        distance.set(next,distance.get(id)+1);
        parent.set(next,id); queue.push(next);
      }
      if(distance.get(next)===distance.get(id)+1) edges.push([id,next]);
    }
  }
  const route=[];
  for(let id=target;id!==undefined;id=parent.get(id)) route.push(id);
  return {blocked,distance,edges,route:route.reverse()};
}
const fields=[0,1,2].map(makeField);

export function shortest(ctx,t,colors,cycle) {
  const {blocked,distance,edges,route}=fields[cycle%fields.length];
  const travel=smooth((t-.06)/.54)*distance.get(target);
  ctx.save(); ctx.fillStyle=colors.ink; ctx.globalAlpha*=.16;
  for(const id of blocked) {
    const [x,y]=xy(id); ctx.fillRect(x-7,y-9,14,18);
  }
  ctx.restore();
  ctx.lineCap='round';
  for(const [from,to] of edges) {
    const age=travel-distance.get(from);
    if(age<=0) continue;
    const [x,y]=xy(from),[u,v]=xy(to), part=Math.min(1,age);
    ctx.save(); ctx.strokeStyle=colors.accent; ctx.lineWidth=age<2?2.8:1.1;
    ctx.globalAlpha*=age<2?.84:.22;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(u-x)*part,y+(v-y)*part);ctx.stroke();
    ctx.restore();
  }
  const reveal=smooth((t-.59)/.16);
  if(reveal>0) {
    ctx.save();ctx.globalAlpha*=reveal;ctx.strokeStyle=colors.secondary;ctx.lineWidth=3.8;
    ctx.beginPath();
    route.forEach((id,i)=>{const [x,y]=xy(id); if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y);});
    ctx.stroke();ctx.restore();
  }
  for(const id of [source,target]) {
    const [x,y]=xy(id);
    ctx.strokeStyle=id===target && reveal>0 ? colors.secondary : colors.accent;
    ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.stroke();
  }
}
