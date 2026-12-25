<script setup>
import mark from '../../public/assets/tensor-lab-logo.svg?raw';
</script>

<template>
  <figure class="plot cubes" role="img" aria-label="Layered blue cubes form the Tensor Lab T.">
    <div class="mark" aria-hidden="true" v-html="mark"></div>
  </figure>
</template>

<style scoped>
.cubes { display: grid; place-items: center; max-width: 46rem; aspect-ratio: 640 / 330; overflow: hidden; }
.mark { width: 40%; }
.mark :deep(svg) { display: block; width: 100%; overflow: visible; }

@keyframes assemble {
  from { opacity: 0; transform: translate(var(--x), var(--y)); }
  to { opacity: 1; transform: translate(0, 0); }
}
@keyframes breeze {
  from { transform: translate(0, 0); }
  to { transform: translate(var(--dx), var(--dy)); }
}
@media (prefers-reduced-motion: no-preference) {
  .mark :deep(.arrive) {
    animation: assemble 1.55s cubic-bezier(.42, 0, .32, 1) var(--entry) backwards;
  }
  .mark :deep(.wave) {
    animation: breeze 2.4s cubic-bezier(.37, 0, .63, 1) var(--delay) infinite alternate;
  }
}
@media (max-width: 42.5em), (pointer: coarse) and (orientation: landscape) and (max-height: 30em) {
  .mark { width: 50%; }
}
</style>
