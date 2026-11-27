import { check } from './validation.js';

export async function readBody(message, limit) {
  const withinLimit = size => check(size <= limit, 'The document exceeds the size limit.', 413);
  withinLimit(Number(message.headers.get('content-length') || 0));
  if (!message.body) return '';
  const reader = message.body.getReader();
  const decoder = new TextDecoder();
  let total = 0, text = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) {
        await reader.cancel();
        withinLimit(total);
      }
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}
