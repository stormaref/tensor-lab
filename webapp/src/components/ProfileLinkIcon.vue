<script setup>
defineProps({ icon: { type: String, required: true } });
</script>

<template>
  <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
    <g v-if="icon === 'scholar'">
      <path d="m12 1 12 9-12 9L0 10Z" />
      <circle cx="12" cy="16.5" r="6.5" stroke="var(--paper)" stroke-width="1.25" />
    </g>
    <path v-else-if="icon === 'linkedin'" fill-rule="evenodd"
      d="M3 1h18a2 2 0 0 1 2 2v18a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2Zm2.5 8.5v10h3v-10Zm1.5-5a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5Zm4 5v10h3v-5.4c0-2.9 3.5-3.1 3.5 0v5.4h3v-6.3c0-4.7-4.5-5-6.5-2.6V9.5Z" />
    <path v-else-if="icon === 'orcid'" fill-rule="evenodd"
      d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22ZM6.6 6a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Zm-.85 3.4v8.5h1.7V9.4ZM10 6.5v11.4h3.6c7.8 0 7.8-11.4 0-11.4Zm1.8 1.7h1.7c5.5 0 5.5 8 0 8h-1.7Z" />
    <g v-else-if="icon === 'dblp'">
      <path d="m9 1 11 5-4 8L5 9Z" />
      <path d="m5 10 11 5-3.5 8-11-5Z" opacity=".7" />
    </g>
    <g v-else fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
      <template v-if="icon === 'website'">
        <circle cx="12" cy="12" r="9.5" /><ellipse cx="12" cy="12" rx="4" ry="9.5" /><path d="M3 12h18" />
      </template>
      <template v-else-if="icon === 'email'">
        <rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="m3.5 6.5 8.5 7 8.5-7" />
      </template>
      <path v-else d="m9 15 6-6m-5-2 2-2a4 4 0 0 1 6 6l-2 2m-2 4-2 2a4 4 0 0 1-6-6l2-2" />
    </g>
  </svg>
</template>
