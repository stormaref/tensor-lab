<script setup>
// This project-owned SVG also supplies the static header and footer mark.
import mark from '../../public/assets/tensor-lab-logo.svg?raw';
</script>

<template>
  <figure class="plot cubes" role="img" aria-label="Four layers of cubes assemble into the Tensor Lab T.">
    <div class="mark" aria-hidden="true" v-html="mark"></div>
  </figure>
</template>

<style scoped>
.cubes { display: grid; place-items: center; max-width: 46rem; aspect-ratio: 640 / 330; overflow: hidden; }
.mark { width: 40%; }
.mark :deep(svg) { display: block; width: 100%; overflow: visible; }
@media (max-width: 42.5em), (pointer: coarse) and (orientation: landscape) and (max-height: 30em) {
  .mark { width: 50%; }
}
@media (prefers-reduced-motion: no-preference) {
  .mark :deep(g[id^="Layer-"]) { animation: assemble 10s cubic-bezier(.35,0,.2,1) infinite both; }
  .mark :deep(#Layer-3) { --entry-x: 210px; --entry-y: -95px; }
  .mark :deep(#Layer-2) { --entry-x: 310px; --entry-y: -66px; animation-delay: .22s; }
  .mark :deep(#Layer-1) { --entry-x: 410px; --entry-y: -32px; animation-delay: .44s; }
  .mark :deep(#Layer-0) { --entry-x: 515px; --entry-y: 18px; animation-delay: .66s; }
}
@keyframes assemble {
  0% { opacity: 0; transform: translate(var(--entry-x), var(--entry-y)); }
  25% { opacity: 1; }
  60%, 79% { opacity: 1; transform: translate(0, 0); }
  98%, 100% { opacity: 0; transform: translate(-155px, 0); }
}
</style>
