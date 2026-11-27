<script setup>
defineOptions({ inheritAttrs: false });
defineProps({
  label: { type: String, required: true },
  type: { type: String, default: 'text' },
  multiline: Boolean
});

const [value, modifiers] = defineModel({ type: [String, Number] });

function normalize(event) {
  if (modifiers.trim) event.target.value = event.target.value.trim();
}
</script>

<template>
  <label>
    {{ label }}
    <textarea v-if="multiline" v-model="value" v-bind="$attrs" @change="normalize"></textarea>
    <input v-else v-model="value" :type="type" v-bind="$attrs" @change="normalize">
  </label>
</template>
