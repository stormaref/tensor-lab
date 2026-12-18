<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
// This project-owned SVG also supplies the static header and footer mark.
import mark from '../../public/assets/tensor-lab-logo.svg?raw';

const artwork = ref(null);
const animations = [];
let motion;

function assemble(cube) {
  const layer = Number(cube.parentElement.id.slice(-1));
  const pose = cube.transform.baseVal.consolidate().matrix;
  const isNavy = pose.a > .5;
  // Stack the navy stem from its foot, then build the crossbar outward.
  // The smaller cubes follow in a wave through the three depth planes.
  const arrival = isNavy
    ? .035 + (403 - pose.f) / 2200 + Math.abs(pose.e - 170) / 2350
    : .28 + layer * .046 + (505 - pose.e) / 4750 + (pose.f + 130) / 8700;
  const travel = 160 + layer * 32 + (505 - pose.e) * .17;
  const lift = 75 + pose.a * 105 + layer * 9;
  // Move a parent group so the SVG's original position, scale and shading
  // remain the source of truth for each brick's final pose.
  const carrier = document.createElementNS(cube.namespaceURI, 'g');
  cube.before(carrier);
  carrier.append(cube);
  const start = `translate(${travel}px, ${-lift}px)`;
  const seated = 'translate(0px, 0px)';
  return carrier.animate([
    { offset: 0, opacity: 0, transform: start },
    { offset: arrival, opacity: 0, transform: start, easing: 'ease-out' },
    { offset: arrival + .09, opacity: 1, transform: 'translate(0px, -24px)', easing: 'ease-in' },
    { offset: arrival + .14, opacity: 1, transform: seated },
    { offset: .76 + arrival * .18, opacity: 1, transform: seated, easing: 'ease-in' },
    { offset: .88 + arrival * .18, opacity: 0, transform: 'translate(-155px, 24px)' },
    { offset: 1, opacity: 0, transform: 'translate(-155px, 24px)' }
  ], { duration: 10000, iterations: Infinity });
}

function syncMotion() {
  for (const animation of animations) {
    if (motion.matches) animation.cancel();
    else animation.play();
  }
}

onMounted(() => {
  motion = matchMedia('(prefers-reduced-motion: reduce)');
  for (const cube of artwork.value.querySelectorAll('g[id^="Layer-"] > use')) {
    animations.push(assemble(cube));
  }
  syncMotion();
  motion.addEventListener('change', syncMotion);
});
onUnmounted(() => {
  motion.removeEventListener('change', syncMotion);
  animations.forEach(animation => animation.cancel());
});
</script>

<template>
  <figure class="plot cubes" role="img" aria-label="Navy cubes stack into a T as smaller blue cubes settle behind them.">
    <div ref="artwork" class="mark" aria-hidden="true" v-html="mark"></div>
  </figure>
</template>

<style scoped>
.cubes { display: grid; place-items: center; max-width: 46rem; aspect-ratio: 640 / 330; overflow: hidden; }
.mark { width: 40%; }
.mark :deep(svg) { display: block; width: 100%; overflow: visible; }
@media (max-width: 42.5em), (pointer: coarse) and (orientation: landscape) and (max-height: 30em) {
  .mark { width: 50%; }
}
</style>
