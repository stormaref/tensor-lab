<script setup>
// Each row is one model's binary predictions for the same eight examples.
const predictions = ['AABAABBA', 'AABBABBA', 'AABAABBA', 'AABBABBA'];
</script>

<template>
  <figure class="plot agreement">
    <svg viewBox="0 0 350 190" role="img" aria-labelledby="agreement-title agreement-description">
      <title id="agreement-title">Model agreement</title>
      <desc id="agreement-description">Four models classify eight examples. Circles and diamonds represent two classes. The models agree on seven examples and split evenly on the fourth.</desc>
      <rect class="split-column" x="141" y="8" width="31" height="145" rx="12" />
      <g v-for="(row, index) in predictions" :key="index" :transform="'translate(0,' + (32 + index * 33) + ')'">
        <text x="3" y="4">M{{ index + 1 }}</text>
        <g v-for="(vote, column) in row" :key="column" :transform="'translate(' + (42 + column * 38) + ',0)'">
          <circle v-if="vote === 'A'" r="8" class="class-a" />
          <path v-else d="M0 -10 10 0 0 10 -10 0Z" class="class-b" />
        </g>
      </g>
      <path class="leader" d="M157 154v17h12" />
      <text x="175" y="175">Split prediction</text>
    </svg>
    <figcaption>Model agreement</figcaption>
  </figure>
</template>

<style scoped>
.agreement { max-width: 39rem; }
svg { display: block; width: 100%; height: auto; }
text { fill: var(--muted); font: 10px var(--mono); }
.class-a { fill: var(--accent); }
.class-b { fill: none; stroke: var(--secondary); stroke-width: 2.8; }
.split-column { fill: color-mix(in srgb, var(--secondary) 14%, transparent); }
.leader { fill: none; stroke: var(--muted); }
@media (max-width: 42.5em) {
  text, .leader { display: none; }
}
</style>
