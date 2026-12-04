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

// Match the point targets and cross-sections to the exact same logo outline.
function paintSolidLogo(ctx, colors, opacity) {
  if (opacity <= 0) return;
  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.scale(8, 8);
  ctx.translate(-16, -16);
  surfaces.forEach((points, index) => {
    outline(ctx, points);
    ctx.fillStyle = colors.faces[facet[index]];
    ctx.fill();
  });
  ctx.restore();
}

function particlePosition(p, time) {
  const age = Math.max(0, time - .04 - p.seed * .09);
  const loose = 1 - smooth(age / .54);
  const drift = Math.exp(-age * 7.8) * Math.cos(age * 12);
  const angle = p.seed * 31 + time * 6;
  return [
    p.x + drift * (180 + p.seed * 120) + loose * 86 * Math.cos(angle),
    p.y + loose * (60 + 60 * p.seed) * Math.sin(angle * 1.38)
  ];
}

export function swarm(ctx, t, colors) {
  const solid = smooth((t - .42) / .30);
  paintSolidLogo(ctx, colors, solid);
  if (solid === 1) return;
  ctx.save();
  ctx.globalAlpha *= 1 - solid;
  for (const p of particles) {
    const [x, y] = particlePosition(p, t);
    const [oldX, oldY] = particlePosition(p, Math.max(0, t - .02));
    ctx.strokeStyle = ctx.fillStyle = colors.faces[p.face];
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(oldX, oldY);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + .85 * p.seed + solid, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function slices(ctx, t, colors) {
  const count = 45;
  const scan = smooth((t - .05) / .45) * (count + 2);
  const solid = smooth((t - .44) / .28);
  paintSolidLogo(ctx, colors, solid);
  if (solid === 1) return;

  ctx.save();
  ctx.globalAlpha *= 1 - solid;
  ctx.scale(8, 8);
  // Extrude the logo's front face six units up and to the right.
  for (let i = 0; i < count; i++) {
    const distance = scan - i;
    if (distance < 0) break;
    const x = 24 - 22 * i / (count - 1);
    const bottom = x >= 10 && x <= 18 ? 28 : 16;
    const spread = 1 + .46 * (1 - smooth((t - .19) / .4));
    const plane = [[0, 10], [6, 4], [6, bottom - 6], [0, bottom]];
    const cutting = distance < 2.7;
    ctx.save();
    ctx.translate((x - 16) * spread, -16);
    outline(ctx, plane);
    ctx.fillStyle = cutting ? colors.secondary : colors.faces[0];
    ctx.save();
    ctx.globalAlpha *= cutting ? .62 : .16;
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = cutting ? colors.secondary : colors.faces[1];
    ctx.lineWidth = cutting ? .29 : .14;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
