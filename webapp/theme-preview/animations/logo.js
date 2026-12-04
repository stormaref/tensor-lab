// The three exposed surfaces of the folded T, in the logo's 32-unit coordinate system.
const surfaces = [
  [[2,10],[24,10],[24,16],[18,16],[18,28],[10,28],[10,16],[2,16]],
  [[2,10],[8,4],[30,4],[24,10]],
  [[24,10],[30,4],[30,10],[24,16]],
  [[18,16],[24,16],[24,22],[18,28]]
];
const facet = [0,1,2,2];

export function smooth(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

function outline(ctx, points) {
  ctx.beginPath();
  points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath();
}

export function impossible(ctx, t, colors) {
  const arrival = 1 - smooth((t - .08) / .39);
  const departure = smooth((t - .67) / .28);
  const offsets = [[116,46,-.55], [184,-68,.62], [225,24,1.2]];
  ctx.scale(7.6,7.6);
  surfaces.forEach((points,i) => {
    const face = facet[i];
    const [dx,dy,angle] = offsets[face];
    ctx.save();
    ctx.translate((dx * arrival - dx * departure * .7) / 7.6, dy * (arrival - departure) / 7.6);
    ctx.rotate(angle * (arrival + departure));
    ctx.translate(-16,-16);
    outline(ctx, points);
    ctx.fillStyle = colors.faces[face];
    ctx.fill();
    ctx.restore();
  });
}

function inside(x,y,points) {
  let contained = false;
  for (let i=0, j=points.length-1; i<points.length; j=i++) {
    const [ax,ay]=points[i], [bx,by]=points[j];
    if ((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) contained = !contained;
  }
  return contained;
}

const particles = [];
for (let row=0; row<32; row++) {
  for (let col=0; col<36; col++) {
    const x=col*.85 + (row%2)*.425, y=row*.9;
    const i=surfaces.findIndex(points => inside(x,y,points));
    if (i<0) continue;
    particles.push({x:(x-16)*8, y:(y-16)*8, face:facet[i], seed:(col*73+row*151)%397/397});
  }
}

export function swarm(ctx,t,colors) {
  function position(p,time) {
    const u=Math.max(0,time-.04-p.seed*.09);
    const residual=Math.exp(-u*7.8)*Math.cos(u*12);
    const curl=1-smooth(u/.54) + smooth((time-.72)/.27);
    const angle=p.seed*31+time*6;
    return [p.x+residual*(180+p.seed*120)+curl*86*Math.cos(angle),
      p.y+curl*(60+60*p.seed)*Math.sin(angle*1.38)];
  }
  for (const p of particles) {
    const [x,y]=position(p,t);
    const [oldX,oldY]=position(p,Math.max(0,t-.02));
    ctx.strokeStyle=ctx.fillStyle=colors.faces[p.face];
    ctx.lineWidth=1.1;
    ctx.beginPath(); ctx.moveTo(oldX,oldY); ctx.lineTo(x,y); ctx.stroke();
    ctx.beginPath(); ctx.arc(x,y,1.6+.85*p.seed,0,Math.PI*2); ctx.fill();
  }
}

export function slices(ctx,t,colors) {
  const count=45, scan=smooth((t-.06)/.59)*(count+2);
  // A cross-section through the bar is shallow; through the stem it is taller.
  for(let i=0;i<count;i++){
    const x=-106+i*4.8, distance=scan-(count-1-i);
    if(distance<0) continue;
    const depth=46, top=-65, bottom=Math.abs(x)<39 ? 94 : -18;
    const spread=1+ .40*(1-smooth((t-.34)/.28))+.30*smooth((t-.72)/.23);
    ctx.save();
    ctx.translate(x*spread-18,0);
    outline(ctx,[[0,top],[depth*.79,top-depth*.72],[depth*.79,bottom-depth*.72],[0,bottom]]);
    const cutting=distance<2.7;
    ctx.fillStyle=cutting ? colors.secondary : colors.faces[0];
    ctx.globalAlpha*=cutting ? .62 : .18;
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(x*spread-18,0);
    outline(ctx,[[0,top],[depth*.79,top-depth*.72],[depth*.79,bottom-depth*.72],[0,bottom]]);
    ctx.strokeStyle=cutting ? colors.secondary : colors.faces[1];
    ctx.lineWidth=cutting ? 2.4 : 1.3; ctx.stroke();
    ctx.restore();
  }
}
