// Same surface and camera as assets/landscape.webp, in its 960 × 680 image coordinates.
function objective(x, y) {
  const peak = 1.72 * Math.exp(-1.75 * ((x - .52) ** 2 + (y + .48) ** 2));
  const ridge = .92 * Math.exp(-1.6 * ((x + 1.25) ** 2 + (y - .48) ** 2));
  const valley = .77 * Math.exp(-2.1 * ((x + .15) ** 2 + (y - .73) ** 2));
  return peak + ridge - valley + .22 * Math.cos(1.35 * x - y);
}

function traceDescent(start) {
  const path = [start];
  const delta = .0001;
  for (let step = 0; step < 160; step++) {
    const { x, y } = path.at(-1);
    const dx = (objective(x + delta, y) - objective(x - delta, y)) / (2 * delta);
    const dy = (objective(x, y + delta) - objective(x, y - delta)) / (2 * delta);
    const next = {
      x: Math.max(-2.25, Math.min(2.25, x - .11 * dx)),
      y: Math.max(-1.8, Math.min(1.8, y - .11 * dy))
    };
    if (Math.hypot(next.x - x, next.y - y) < .001) break;
    path.push(next);
  }
  return path;
}

// Cache the geometry and material colors. Only the camera changes during a drag.
function createLandscapeView(paint) {
  const grid = [];
  const faces = [];
  for (let j = 0; j <= 78; j++) {
    const row = [];
    for (let i = 0; i <= 70; i++) {
      const x = (i / 70 - .5) * 4.5, y = (j / 78 - .5) * 3.6;
      row.push({ x, y, z: objective(x, y) });
    }
    grid.push(row);
  }
  for (let j = 0; j < 78; j++) {
    for (let i = 0; i < 70; i++) {
      const a = grid[j][i], b = grid[j][i+1];
      const tone = Math.max(0, Math.min(1, .36 + a.z * .27 + (a.z - b.z) * 1.8));
      const color = (lo, hi) => 'rgb(' + lo.map((v,k) => Math.round(v + (hi[k]-v)*tone)).join(',') + ')';
      faces.push({ a, b, c: grid[j+1][i+1], d: grid[j+1][i], meridian: i % 5 === 0,
        fill: color([221,185,160],[255,228,196]), ink: color([86,58,47],[187,78,38]) });
    }
  }
  // Slice the mesh for the opening line drawing. Each point's projected position
  // is updated in place so the line drawing and shaded surface use the same camera.
  const curves = grid.filter((row, i) => i % 3 === 0);
  let cos, sin, scale, originX, originY;

  function isVisible(x, y, z) {
    // Along a ray toward the camera, screen coordinates stay constant:
    // ground depth increases by d and height increases by d * .51 / .95.
    // Sample at less than half a mesh cell to catch narrow foreground ridges.
    const stride = .02;
    for (let d = stride; ; d += stride) {
      const rayX = x + d * sin, rayY = y + d * cos;
      if (Math.abs(rayX) > 2.25 || Math.abs(rayY) > 1.8) return true;
      if (objective(rayX, rayY) > z + d * (.51 / .95) + .003) return false;
    }
  }

  function project({ x, y }) {
    const depth = x * sin + y * cos;
    const z = objective(x, y);
    return { x: originX + scale * (x * cos - y * sin),
      y: originY + scale * (depth * .51 - z * .95), visible: isVisible(x, y, z) };
  }
  function rotate(degrees) {
    const angle = .55 + degrees * Math.PI / 180;
    cos = Math.cos(angle);
    sin = Math.sin(angle);
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (const row of grid) {
      for (const p of row) {
        p.depth = p.x * sin + p.y * cos;
        p.u = p.x * cos - p.y * sin;
        p.v = p.depth * .51 - p.z * .95;
        left = Math.min(left,p.u); right = Math.max(right,p.u);
        top = Math.min(top,p.v); bottom = Math.max(bottom,p.v);
      }
    }
    scale = Math.min(856 / (right-left),558 / (bottom-top));
    originX = 480 - scale * (right+left) / 2;
    originY = 340 - scale * (bottom+top) / 2;
    for (const row of grid) {
      for (const p of row) {
        p.u = originX + scale * p.u;
        p.v = originY + scale * p.v;
      }
    }
    if (degrees === 0) return; // The bundled poster already contains this view.
    paint.clearRect(0,0,960,680);
    faces.sort((a,b) => a.a.depth - b.a.depth);
    for (const { a,b,c,d,fill,ink,meridian } of faces) {
      paint.beginPath();
      paint.moveTo(a.u,a.v); paint.lineTo(b.u,b.v);
      paint.lineTo(c.u,c.v); paint.lineTo(d.u,d.v); paint.closePath();
      paint.fillStyle = fill; paint.fill();
      paint.lineWidth = .8; paint.strokeStyle = fill; paint.stroke();
      paint.beginPath(); paint.moveTo(a.u,a.v); paint.lineTo(b.u,b.v);
      if (meridian) { paint.moveTo(a.u,a.v); paint.lineTo(d.u,d.v); }
      paint.lineWidth = 1.15; paint.strokeStyle = ink; paint.stroke();
    }
  }
  rotate(0);
  return { curves, project, rotate };
}

function drawCurves(ctx, curves, progress, ink) {
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.7;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [row, points] of curves.entries()) {
    // Neighboring strokes start slightly later, so the mesh builds from back to front.
    const fraction = Math.min(1, (progress - .65 * row / (curves.length - 1)) / .35);
    if (fraction <= 0) break;
    const position = fraction * (points.length - 1);
    const end = Math.floor(position);
    ctx.moveTo(points[0].u, points[0].v);
    for (let i = 1; i <= end; i++) ctx.lineTo(points[i].u, points[i].v);
    if (end + 1 < points.length) {
      const a = points[end], b = points[end + 1];
      const t = position - end;
      ctx.lineTo(a.u + t * (b.u - a.u), a.v + t * (b.v - a.v));
    }
  }
  ctx.stroke();
}

function sampleTrail(path) {
  const samples = [{ ...path[0], step: 0 }];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    const count = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / .008);
    for (let j = 1; j <= count; j++) {
      const t = j / count;
      samples.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y), step: i - 1 + t });
    }
  }
  return samples;
}

export function enableSurface(canvas, mesh, poster, replay) {
  const ctx = canvas.getContext('2d');
  const paint = mesh.getContext('2d');
  if (!ctx || !paint) return;

  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const view = createLandscapeView(paint);
  let pathColor = getComputedStyle(canvas).color;
  let wireColor = getComputedStyle(mesh).color;
  let rotation = 0;
  let renderedRotation = 0;
  const traceTime = 1900;
  const shadingTime = 450;
  const descentStart = traceTime + shadingTime;
  const highPeak = { x: .53, y: -.24 };
  const path = traceDescent(highPeak);
  const samples = sampleTrail(path);
  let projected = path.map(view.project);
  let trail = samples.map(view.project);
  const arrival = [descentStart];
  for (let i = 1; i < projected.length; i++) {
    const previous = projected[i - 1];
    const distance = Math.hypot(projected[i].x - previous.x, projected[i].y - previous.y);
    arrival.push(arrival[i - 1] + 45 + distance * 10);
  }
  const duration = arrival.at(-1);
  let elapsed = preference.matches ? duration : 0;
  let visible = true;
  let frame = null;
  let previousTime = null;

  function render() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    ctx.setTransform(pixelWidth / 960, 0, 0, pixelHeight / 680, 0, 0);
    ctx.clearRect(0, 0, 960, 680);
    const shading = Math.max(0, Math.min(1, (elapsed - traceTime) / shadingTime));
    if (renderedRotation !== rotation) {
      view.rotate(rotation);
      projected = path.map(view.project);
      trail = samples.map(view.project);
      renderedRotation = rotation;
    }
    poster.style.opacity = rotation === 0 ? String(shading) : '0';
    mesh.hidden = rotation === 0 || shading === 0;
    mesh.style.opacity = String(shading);
    if (elapsed < descentStart) {
      ctx.save();
      ctx.globalAlpha = 1 - shading;
      drawCurves(ctx, view.curves, Math.min(1, elapsed / traceTime), wireColor);
      ctx.restore();
      return;
    }
    let step = 0;
    while (step + 1 < path.length && arrival[step + 1] <= elapsed) step++;
    const from = path[step];
    const to = path[step + 1] || from;
    const t = step + 1 < path.length ? (elapsed - arrival[step]) / (arrival[step + 1] - arrival[step]) : 0;
    const position = { x: from.x + t * (to.x - from.x), y: from.y + t * (to.y - from.y) };
    const marker = view.project(position);

    // The pale underlay separates the trajectory from intersecting mesh lines.
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    // A new subpath after each hidden span prevents bridging across a ridge.
    let penDown = false;
    for (let i = 0; i < samples.length && samples[i].step <= step + t; i++) {
      const point = trail[i];
      if (point.visible) {
        if (penDown) ctx.lineTo(point.x, point.y);
        else ctx.moveTo(point.x, point.y);
      }
      penDown = point.visible;
    }
    if (penDown && marker.visible) ctx.lineTo(marker.x, marker.y);
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(255,254,245,.88)';
    ctx.stroke();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = pathColor;
    ctx.stroke();
    for (let i = 0; i <= step; i++) {
      if (!projected[i].visible) continue;
      ctx.beginPath();
      ctx.arc(projected[i].x, projected[i].y, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = pathColor;
      ctx.fill();
    }
    if (!marker.visible) return;
    ctx.beginPath();
    ctx.arc(marker.x, marker.y, 8, 0, Math.PI * 2);
    ctx.fillStyle = pathColor;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fffdf2';
    ctx.stroke();
  }

  function tick(now) {
    frame = null;
    if (previousTime !== null) elapsed = Math.min(duration, elapsed + now - previousTime);
    previousTime = now;
    render();
    if (elapsed < duration) frame = requestAnimationFrame(tick);
    else updatePlayback();
  }

  function updatePlayback() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    previousTime = null;
    replay.hidden = elapsed < duration;
    if (elapsed < duration && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function turn(degrees) {
    rotation = Math.max(-180, Math.min(180, degrees));
    canvas.setAttribute('aria-valuenow', String(Math.round(rotation)));
    canvas.setAttribute('aria-valuetext', Math.round(rotation) + ' degrees');
    if (frame === null) frame = requestAnimationFrame(tick);
  }
  let drag = null;
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, rotation };
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('dragging');
  }, options);
  canvas.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    turn(drag.rotation + (event.clientX - drag.x) * 360 / canvas.clientWidth);
  }, options);
  canvas.addEventListener('lostpointercapture', () => {
    drag = null;
    canvas.classList.remove('dragging');
  }, options);
  canvas.addEventListener('keydown', event => {
    let degrees;
    switch (event.key) {
      case 'ArrowRight': case 'ArrowUp': degrees = rotation + 10; break;
      case 'ArrowLeft': case 'ArrowDown': degrees = rotation - 10; break;
      case 'Home': degrees = -180; break;
      case 'End': degrees = 180; break;
      default: return;
    }
    event.preventDefault();
    turn(degrees);
  }, options);
  replay.addEventListener('click', () => {
    if (document.activeElement === replay) canvas.focus({ preventScroll: true });
    elapsed = 0;
    render();
    updatePlayback();
  }, options);
  preference.addEventListener('change', () => {
    if (preference.matches) {
      elapsed = duration;
      render();
    }
    updatePlayback();
  }, options);
  document.addEventListener('visibilitychange', updatePlayback, options);
  canvas.hidden = false;
  render();
  updatePlayback();
  const size = new ResizeObserver(render);
  size.observe(canvas.parentElement);
  const palette = new MutationObserver(() => {
    pathColor = getComputedStyle(canvas).color;
    wireColor = getComputedStyle(mesh).color;
    render();
  });
  palette.observe(document.documentElement, { attributes: true, attributeFilter: ['data-scheme','data-preview'] });
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updatePlayback();
  });
  intersection.observe(canvas.parentElement);
  return () => {
    listeners.abort();
    size.disconnect();
    palette.disconnect();
    intersection.disconnect();
    if (frame !== null) cancelAnimationFrame(frame);
  };
}
