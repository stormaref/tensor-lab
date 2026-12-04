export function smooth(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

function polygon(path, points) {
  path.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) path.lineTo(...points[i]);
  path.closePath();
}

// Each slice is a prism cut from the folded T. Paint all the prisms in one
// path per ink so the renderer covers shared edges exactly once as gaps close.
export function drawSlices(ctx, t, colors) {
  const count = 44;
  const width = .5;
  const depth = 6;
  const revealed = smooth((t - .025) / .34) * (count + 1);
  const silhouette = new Path2D();
  const frontAndTop = new Path2D();
  const tops = new Path2D();

  ctx.save();
  ctx.scale(8, 8);
  ctx.translate(-16, -16);
  const alpha = ctx.globalAlpha;
  for (let i = 0; i < count; i++) {
    const fromRight = count - 1 - i;
    const entry = smooth(revealed - fromRight);
    if (entry === 0) continue;
    const x = 2 + i * width;
    const closure = smooth((t - .22 - .23 * fromRight / (count - 1)) / .27);
    const right = 24 - (24 - x - width) * (1 + .72 * (1 - closure));
    const left = right - width * (.12 + .88 * closure);
    const bottom = x >= 10 && x < 18 ? 28 : 16;
    const frontLeft = [left, 10], backLeft = [left + depth, 4];
    const frontRight = [right, 10], backRight = [right + depth, 4];
    polygon(silhouette, [frontLeft, backLeft, backRight, [right + depth, bottom - depth],
      [right, bottom], [left, bottom]]);
    polygon(frontAndTop, [frontLeft, backLeft, backRight, frontRight, [right, bottom], [left, bottom]]);
    polygon(tops, [frontLeft, backLeft, backRight, frontRight]);

    if (closure < 1) {
      const cut = new Path2D();
      polygon(cut, [frontRight, backRight, [right + depth, bottom - depth], [right, bottom]]);
      ctx.globalAlpha = alpha * entry * (1 - closure);
      ctx.strokeStyle = colors.faces[1];
      ctx.lineWidth = .13;
      ctx.stroke(cut);
      ctx.globalAlpha *= 1 - smooth((revealed - fromRight - 1) / 2);
      ctx.strokeStyle = colors.secondary;
      ctx.stroke(cut);
    }
  }

  ctx.globalAlpha = alpha * smooth((t - .12) / .36);
  ctx.fillStyle = colors.faces[2];
  ctx.fill(silhouette);
  ctx.fillStyle = colors.faces[0];
  ctx.fill(frontAndTop);
  ctx.fillStyle = colors.faces[1];
  ctx.fill(tops);
  ctx.restore();
}
