<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
// This project-owned SVG also supplies the static header and footer mark.
import mark from '../../public/assets/tensor-lab-logo.svg?raw';

const artwork = ref(null);
const entrance = [];
const gusts = [];
let motion;
const glide = 'cubic-bezier(.42, 0, .32, 1)';

function assemble(cube, layer, arrival) {
  const pose = cube.transform.baseVal.consolidate().matrix;
  const travel = 120 + layer * 24 + (505 - pose.e) * .13;
  const lift = 56 + pose.a * 78 + layer * 7;
  // Move a parent group so the SVG's original position, scale and shading
  // remain the source of truth for each brick's final pose.
  const carrier = document.createElementNS(cube.namespaceURI, 'g');
  cube.before(carrier);
  carrier.append(cube);
  const start = `translate(${travel}px, ${-lift}px)`;
  const seated = 'translate(0px, 0px)';
  return carrier.animate([
    { opacity: 0, transform: start },
    { opacity: 1, transform: seated }
  ], { delay: arrival * 12000, duration: 1680, easing: glide, fill: 'backwards' });
}

function startGusts(rest) {
  const planes = artwork.value.querySelectorAll('g[id^="Layer-"]');
  for (const [order, plane] of planes.entries()) {
    const distance = 18 - order * 3;
    for (const cube of plane.querySelectorAll('use')) {
      const { e: x, f: y } = cube.transform.baseVal.consolidate().matrix;
      // The breeze crosses each plane from upper right to lower left.
      const delay = rest + order * 340 + (505 - x) * 1.2 + (y + 130) * .6;
      // Animate translate separately from the logo's SVG position and scale.
      gusts.push(cube.animate([
        { translate: '0px 0px' },
        { translate: `${-distance}px ${-distance / 4}px` }
      ], {
        delay, duration: 2400, direction: 'alternate', iterations: Infinity,
        easing: 'cubic-bezier(.37, 0, .63, 1)'
      }));
    }
  }
}

function stopMotion() {
  for (const animation of [...entrance, ...gusts]) animation.cancel();
  entrance.length = gusts.length = 0;
}

function syncMotion() {
  stopMotion();
  if (!motion.matches) startGusts(1200);
}

onMounted(() => {
  motion = matchMedia('(prefers-reduced-motion: reduce)');
  motion.addEventListener('change', syncMotion);
  if (motion.matches) return;
  // SVG painter order runs from the farthest plane to the front of the T.
  const planes = artwork.value.querySelectorAll('g[id^="Layer-"]');
  for (const [order, plane] of planes.entries()) {
    const cubes = plane.querySelectorAll('use');
    const depth = planes.length - 1 - order;
    for (const [index, cube] of cubes.entries()) {
      const stagger = .04 * index / Math.max(1, cubes.length - 1);
      const arrival = .01 + order * .19 + stagger;
      entrance.push(assemble(cube, depth, arrival));
    }
  }
  // The final front cube lands at 9.12 seconds. Hold the mark before the first breeze.
  startGusts(10400);
});
onUnmounted(() => {
  motion.removeEventListener('change', syncMotion);
  stopMotion();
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
