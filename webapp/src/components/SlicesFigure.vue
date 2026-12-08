<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import { drawSlices, smooth } from '../features/slices.js';

const canvas = ref(null);
const duration = 10000;
let elapsed = 0;
let frame, previous, resize, visibility, preference, ctx, colors;
let onScreen = true;

function draw() {
  if (!ctx) return;
  const el = canvas.value;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const width = Math.round(el.clientWidth * ratio);
  const height = Math.round(el.clientHeight * ratio);
  if (!width || !height) return;
  if (el.width !== width || el.height !== height) {
    el.width = width;
    el.height = height;
  }
  ctx.setTransform(width / 640, 0, 0, height / 330, 0, 0);
  ctx.clearRect(0, 0, 640, 330);
  const t = (elapsed % duration) / duration;
  const exit = smooth((t - .85) / .15);
  ctx.save();
  ctx.translate(320 + 90 * (1 - smooth(t / .24)) - 134 * exit, 165);
  ctx.globalAlpha = smooth(t / .09) * (1 - exit);
  drawSlices(ctx, t, colors);
  ctx.restore();
}

function tick(now) {
  if (previous !== undefined) elapsed += now - previous;
  previous = now;
  draw();
  frame = requestAnimationFrame(tick);
}

function sync() {
  cancelAnimationFrame(frame);
  previous = undefined;
  if (!preference.matches && onScreen && !document.hidden) frame = requestAnimationFrame(tick);
}

function setMotion() {
  elapsed = duration * (preference.matches ? .75 : .09);
  draw();
  sync();
}

onMounted(() => {
  ctx = canvas.value.getContext('2d');
  const css = getComputedStyle(canvas.value);
  const token = name => css.getPropertyValue(name).trim();
  colors = { faces: ['--logo-face', '--logo-top', '--logo-edge'].map(token), secondary: token('--slice-highlight') };
  preference = matchMedia('(prefers-reduced-motion: reduce)');
  setMotion();
  resize = new ResizeObserver(draw);
  resize.observe(canvas.value);
  visibility = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    sync();
  });
  visibility.observe(canvas.value);
  document.addEventListener('visibilitychange', sync);
  preference.addEventListener('change', setMotion);
});

onUnmounted(() => {
  cancelAnimationFrame(frame);
  resize.disconnect();
  visibility.disconnect();
  document.removeEventListener('visibilitychange', sync);
  preference.removeEventListener('change', setMotion);
});
</script>

<template>
  <figure class="plot slices">
    <canvas ref="canvas" width="640" height="330" role="img" aria-label="Cross-sections converge into the folded Tensor Lab logo."></canvas>
  </figure>
</template>

<style scoped>
.slices { max-width: 46rem; }
canvas { display: block; width: 100%; height: auto; aspect-ratio: 640 / 330; }
@media (max-width: 42.5em), (pointer: coarse) and (orientation: landscape) and (max-height: 30em) {
  .slices { overflow: hidden; }
  canvas { width: 125%; margin-inline: -12.5%; }
}
</style>
