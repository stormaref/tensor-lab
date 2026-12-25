<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import mark from '../../public/assets/tensor-lab-logo.svg?raw';

const artwork = ref(null);
const animations = [];
let reducedMotion;

function stop() {
  for (const animation of animations.splice(0)) animation.cancel();
}

function play() {
  stop();
  if (reducedMotion.matches) return;
  for (const cube of artwork.value.querySelectorAll('g[data-layer]')) {
    const layer = Number(cube.dataset.layer);
    const { x, y } = cube.querySelector('polygon').points.getItem(0);
    // Stagger the cubes within each layer from upper right to lower left.
    const phase = (218 - x) / 185 * 0.65 + (y - 38) / 170 * 0.35;
    const travel = 46 - 5 * layer;
    const lift = -25 + 3 * layer;
    const drift = 4.6 - 0.7 * layer;
    animations.push(cube.animate([
      { opacity: 0, transform: `translate(${travel}px, ${lift}px)` },
      { opacity: 1, transform: 'translate(0, 0)' }
    ], {
      delay: 120 + 1450 * layer + 680 * phase,
      duration: 1550, easing: 'cubic-bezier(.42, 0, .32, 1)', fill: 'backwards'
    }));
    animations.push(cube.animate([
      { transform: 'translate(0, 0)' },
      { transform: `translate(${-drift}px, ${-drift * 0.28}px)` }
    ], {
      delay: 7050 + 350 * layer + 1150 * phase,
      duration: 2400, easing: 'cubic-bezier(.37, 0, .63, 1)',
      iterations: Infinity, direction: 'alternate'
    }));
  }
}

onMounted(() => {
  reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotion.addEventListener('change', play);
  play();
});
onUnmounted(() => {
  reducedMotion.removeEventListener('change', play);
  stop();
});
</script>

<template>
  <figure class="plot cubes" role="img" aria-label="Layered blue cubes form the Tensor Lab T.">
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
