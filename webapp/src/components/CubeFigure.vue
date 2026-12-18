<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
// This project-owned SVG also supplies the static header and footer mark.
import mark from '../../public/assets/tensor-lab-logo.svg?raw';

const artwork = ref(null);
const animations = [];
let motion;

function assemble(cube, layer, arrival) {
  const pose = cube.transform.baseVal.consolidate().matrix;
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
  // SVG painter order runs from the farthest plane to the front of the T.
  const planes = artwork.value.querySelectorAll('g[id^="Layer-"]');
  for (const [order, plane] of planes.entries()) {
    const cubes = plane.querySelectorAll('use');
    const depth = planes.length - 1 - order;
    for (const [index, cube] of cubes.entries()) {
      const stagger = .04 * index / Math.max(1, cubes.length - 1);
      const arrival = .01 + order * .19 + stagger;
      animations.push(assemble(cube, depth, arrival));
    }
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
  <figure class="plot cubes" role="img" aria-label="Pale blue cubes assemble from back to front, followed by the navy Tensor Lab T.">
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
