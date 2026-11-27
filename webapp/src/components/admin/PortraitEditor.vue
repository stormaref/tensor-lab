<script setup>
import { computed, ref, watch } from 'vue';
import AppTextField from '../ui/AppTextField.vue';
import AppButton from '../ui/AppButton.vue';

const props = defineProps({ run: { type: Function, required: true } });
const photo = defineModel({ type: String, default: '' });
const uploaded = computed(() => /^(data:image\/jpeg;base64,|\/api\/people\/)/.test(photo.value));
const url = computed({
  get: () => uploaded.value ? '' : photo.value,
  set: value => { photo.value = value.trim(); }
});
const failed = ref(false);
watch(photo, () => { failed.value = false; });
const preview = computed(() => {
  const value = photo.value;
  if (!value || failed.value) return '/assets/default-avatar.webp';
  if (uploaded.value || /^https:\/\//i.test(value)) return value;
  if (/^\/?assets\/[\w.-]+$/.test(value)) return '/' + value.replace(/^\//, '');
  return '/assets/default-avatar.webp';
});

async function choose(event) {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  await props.run(async () => {
    if (!['image/jpeg','image/png','image/webp'].includes(file.type)) throw Error('Choose a JPEG, PNG, or WebP image.');
    let image;
    try { image = await createImageBitmap(file); } catch { throw Error('This image could not be opened. Choose another photo.'); }
    try {
      const canvas = document.createElement('canvas');
      const side = Math.min(image.width, image.height);
      canvas.width = canvas.height = Math.min(320, side);
      const context = canvas.getContext('2d');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
      photo.value = canvas.toDataURL('image/jpeg', 0.85);
    } finally { image.close(); }
  });
}
</script>

<template>
  <div class="portrait-editor">
    <div class="links">
      <div class="portrait"><img :src="preview" alt="Profile photo preview" @error="failed = true"></div>
      <label class="file-label">Upload photo<input type="file" accept="image/jpeg,image/png,image/webp" @change="choose"></label>
      <AppButton v-if="photo" @click="photo = ''">Remove photo</AppButton>
    </div>
    <AppTextField label="Portrait URL" v-model="url" maxlength="1800" placeholder="https://…" />
    <p v-if="failed" role="status">This photo could not be displayed. Check the image URL or upload a file.</p>
  </div>
</template>
