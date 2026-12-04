<script setup>
import AppButton from './ui/AppButton.vue';
import { onMounted, onUnmounted, ref } from 'vue';
import { enableSurface } from '../features/landscape.js';

const canvas = ref(null);
const mesh = ref(null);
const poster = ref(null);
const replay = ref(null);
let stop;

onMounted(() => {
  stop = enableSurface(canvas.value, mesh.value, poster.value, replay.value.element);
});
onUnmounted(() => stop?.());
</script>

<template>
  <figure class="plot">
    <svg class="plot-palette" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <filter id="landscape-palette" color-interpolation-filters="sRGB">
          <feColorMatrix in="SourceGraphic" type="luminanceToAlpha" result="tone"/>
          <feFlood class="plot-shadow" result="shadow"/>
          <feFlood class="plot-highlight"/>
          <feComposite in2="tone" operator="in"/>
          <feComposite in2="shadow" operator="over"/>
          <feComposite in2="SourceAlpha" operator="in"/>
        </filter>
      </defs>
    </svg>
    <div class="plot-stage">
    <img id="landscape" ref="poster" src="/assets/landscape.webp" width="960" height="680" alt="Contour lines trace two peaks and a valley in a mathematical objective surface.">
    <canvas ref="mesh" class="plot-mesh" width="960" height="680" aria-hidden="true" hidden></canvas>
    <canvas id="surface" ref="canvas" tabindex="0" role="slider" aria-label="Landscape rotation" aria-valuemin="-180" aria-valuemax="180" aria-valuenow="0" aria-valuetext="0 degrees" title="Drag horizontally or use the arrow keys to rotate" hidden></canvas>
    <AppButton id="replay" ref="replay" class="plot-replay" type="button" aria-controls="surface" aria-label="Replay animation" title="Replay animation" hidden>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M4 5v5h5M4.6 9a8 8 0 1 1-.3 5"/>
      </svg>
    </AppButton>
    </div>
    <figcaption><span>Optimization landscape</span><span class="plot-hint">Drag to rotate</span></figcaption>
  </figure>
</template>
