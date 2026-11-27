<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue';

const props = defineProps({
  active: String,
  followLinks: Boolean
});
const line = ref(null);
let container;
let observer;
let events;
let frame;

function moveTo(item) {
  const el = line.value;
  if (!item?.getClientRects().length) {
    el.style.opacity = '0';
    return;
  }
  const label = item.querySelector('[data-tab-label]') || item;
  const bounds = label.getBoundingClientRect();
  const row = item.getBoundingClientRect();
  const parent = container.getBoundingClientRect();
  const x = bounds.left - parent.left - container.clientLeft + container.scrollLeft;
  const y = row.bottom - parent.top - container.clientTop + container.scrollTop - 2;
  el.style.transform = `translate(${x}px, ${y}px)`;
  el.style.width = bounds.width + 'px';
  el.style.opacity = '1';
}

function update() {
  if (!container) return;
  if (props.followLinks) {
    const link = container.querySelector('a:focus-visible') ||
      (matchMedia('(hover: hover)').matches && container.querySelector('a:hover'));
    if (link) {
      moveTo(link.hasAttribute('data-tab-id') ? link : null);
      return;
    }
  }
  const activeItem = Array.from(container.querySelectorAll('[data-tab-id]')).find(item => item.dataset.tabId === props.active);
  moveTo(activeItem);
}

function schedule() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(update);
}

onMounted(() => {
  container = line.value.parentElement;
  // Public pages load separate documents. Start from the previous page's link.
  const previous = props.followLinks && document.referrer ? new URL(document.referrer) : null;
  if (previous?.origin === location.origin && previous.pathname !== location.pathname) {
    const from = Array.from(container.querySelectorAll('a[data-tab-id]')).find(a => new URL(a.href).pathname === previous.pathname);
    if (from) {
      moveTo(from);
      line.value.getBoundingClientRect();
    }
  }
  events = new AbortController();
  if (props.followLinks) {
    for (const type of ['pointerover', 'pointerleave', 'focusin', 'focusout']) {
      container.addEventListener(type, schedule, { signal: events.signal });
    }
  }
  observer = new ResizeObserver(schedule);
  observer.observe(container);
  for (const item of container.querySelectorAll('[data-tab-id]')) observer.observe(item);
  schedule();
});
watch(() => props.active, schedule, { flush: 'post' });
onUnmounted(() => {
  events?.abort();
  observer?.disconnect();
  cancelAnimationFrame(frame);
});
</script>

<template><span ref="line" class="tab-indicator" aria-hidden="true"></span></template>
