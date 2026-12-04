import { smooth } from './logo.js';

export function boundary(ctx,t,colors) {
  const twist=4.9*(1-smooth((t-.16)/.51));
  function point(x,y) {
    const radius=Math.hypot(x,y);
    const angle=twist*(1-smooth(radius/152));
    return [1.42*(x*Math.cos(angle)-y*Math.sin(angle)), x*Math.sin(angle)+y*Math.cos(angle)];
  }
  function line(f) {
    ctx.beginPath();
    for(let j=-120;j<=120;j+=3){
      const [x,y]=f(j);
      if(j===-120) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.stroke();
  }
  ctx.save(); ctx.globalAlpha*=.24; ctx.strokeStyle=colors.ink; ctx.lineWidth=.8;
  for(let i=-120;i<=120;i+=20) {
    line(j=>point(i,j)); line(j=>point(j,i));
  }
  ctx.restore();
  for(let row=-7;row<=7;row++){
    for(let col=-7;col<=7;col++){
      if(col===0 || Math.hypot(row,col)>7.8) continue;
      const [x,y]=point(col*14+3*Math.cos(row*col),row*14+3*Math.sin(row+col));
      ctx.fillStyle=col<0?colors.accent:colors.secondary;
      ctx.beginPath(); ctx.arc(x,y,3.1,0,2*Math.PI); ctx.fill();
    }
  }
  ctx.save(); ctx.setLineDash([4,5]); ctx.strokeStyle=colors.ink; ctx.lineWidth=1.7;
  line(j=>point(0,j)); ctx.restore();
}
