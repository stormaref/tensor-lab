<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import { impossible, swarm, slices, smooth } from './animations/logo.js';
import { boundary } from './animations/boundary.js';
import { shortest } from './animations/path.js';

const demos = [
  {id:'impossible-t', name:'Impossible T', draw:impossible, still:.53, description:'Three separate planes rotate into the folded Tensor Lab mark.'},
  {id:'swarm', name:'A swarm learns the logo', draw:swarm, duration:10000, exitAt:.85, still:.75, description:'Particles spiral toward the shape of the lab logo and settle into its three solid faces.'},
  {id:'boundary', name:'Untwist the boundary', draw:boundary, still:.38, description:'Two spiraling classes of points unfold into two linearly separable groups.'},
  {id:'shortest-path', name:'Light finds the shortest path', draw:shortest, still:.77, description:'A pulse explores a maze from right to left and lights one shortest route.'},
  {id:'slices', name:'Through the slices', draw:slices, duration:10000, exitAt:.85, still:.75, description:'A scan passes through a three-dimensional T. Its cross-sections close into the solid lab logo.'}
];
const initial = new URLSearchParams(location.search).get('animation');
const active = ref(demos.find(demo=>demo.id===initial) || demos[0]);
const paused = ref(false);
const canvas = ref(null);
const duration = () => active.value.duration ?? 6800;
let ctx, colors, elapsed, frame, previous, size, theme, visibility, motion;
let onScreen = true;

function draw() {
  if(!ctx || !colors) return;
  const el=canvas.value;
  const ratio=Math.min(devicePixelRatio || 1,2);
  const width=Math.round(el.clientWidth*ratio),height=Math.round(el.clientHeight*ratio);
  if(!width || !height) return;
  if(el.width!==width || el.height!==height){ el.width=width; el.height=height; }
  ctx.setTransform(width/640,0,0,height/330,0,0); ctx.clearRect(0,0,640,330);
  const period = duration();
  const t=elapsed%period/period;
  const exitAt = active.value.exitAt ?? .72;
  const exit = smooth((t - exitAt) / (1 - exitAt));
  ctx.save();
  ctx.translate(320 + 90 * (1 - smooth(t / .24)) - 134 * exit, 165);
  ctx.globalAlpha = smooth(t / .09) * (1 - exit);
  active.value.draw(ctx,t,colors,Math.floor(elapsed/period));
  ctx.restore();
}
function refreshColors() {
  const css=getComputedStyle(canvas.value);
  const token=name=>css.getPropertyValue(name).trim();
  colors={ink:token('--ink'),accent:token('--accent'),secondary:token('--secondary'),
    faces:['--demo-face','--demo-top','--demo-edge'].map(token)};
  draw();
}
function tick(now) {
  if(previous!==undefined) elapsed+=now-previous;
  previous=now; draw(); frame=requestAnimationFrame(tick);
}
function sync() {
  cancelAnimationFrame(frame); previous=undefined;
  if(!paused.value && onScreen && !document.hidden) frame=requestAnimationFrame(tick);
}
function preference() {
  paused.value=motion.matches;
  elapsed=duration()*(paused.value?active.value.still:.09);
  draw(); sync();
}
function choose(event) {
  active.value=demos.find(demo=>demo.id===event.target.value);
  const url=new URL(location.href);
  url.searchParams.set('animation',active.value.id); history.replaceState(history.state,'',url);
  elapsed=duration()*(paused.value?active.value.still:.09);
  draw(); sync();
}
function toggle() { paused.value=!paused.value; sync(); }

onMounted(()=>{
  ctx=canvas.value.getContext('2d');
  motion=matchMedia('(prefers-reduced-motion: reduce)');
  preference(); refreshColors();
  size=new ResizeObserver(draw);size.observe(canvas.value);
  theme=new MutationObserver(refreshColors);
  theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-preview','data-scheme','style']});
  visibility=new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;sync();});
  visibility.observe(canvas.value);
  document.addEventListener('visibilitychange',sync); motion.addEventListener('change',preference);
});
onUnmounted(()=>{
  cancelAnimationFrame(frame);size.disconnect();theme.disconnect();visibility.disconnect();
  document.removeEventListener('visibilitychange',sync);motion.removeEventListener('change',preference);
});
</script>

<template>
  <figure class="plot hero-demos">
    <canvas ref="canvas" width="640" height="330" role="img" :aria-label="active.description"></canvas>
    <figcaption>
      <select aria-label="Hero animation" :value="active.id" @change="choose">
        <option v-for="demo in demos" :key="demo.id" :value="demo.id">{{ demo.name }}</option>
      </select>
      <button type="button" @click="toggle" :aria-label="paused ? 'Play animation' : 'Pause animation'">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path v-if="paused" d="M5 3l8 5-8 5z" /><path v-else d="M4 3h3v10H4zM9 3h3v10H9z" />
        </svg>
      </button>
    </figcaption>
  </figure>
</template>

<style scoped>
.hero-demos { max-width: 46rem; }
.hero-demos canvas { position: static; display: block; width:100%; height:auto; aspect-ratio:640/330; cursor:default; touch-action:auto; }
.hero-demos figcaption { flex-wrap:nowrap; gap:.25rem; }
select, button { color:var(--ink); background:var(--paper); border:1px solid var(--rule); font:inherit; border-radius:.4rem; min-height:1.9rem; }
select { min-width:0; max-width:100%; padding:0 .3rem; text-overflow:ellipsis; }
button { flex:none; width:1.9rem; display:grid; place-items:center; padding:.4rem; }
button svg { width:100%; fill:currentColor; }
</style>
