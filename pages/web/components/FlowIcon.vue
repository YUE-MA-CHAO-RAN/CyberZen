<template>
  <!-- #ifdef H5 -->
  <svg
    class="fs-icon"
    :style="{ width: `${size}px`, height: `${size}px` }"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path :d="d" fill="currentColor"></path>
  </svg>
  <!-- #endif -->

  <!-- #ifndef H5 -->
  <image class="fs-icon" :style="{ width: `${size}px`, height: `${size}px` }" :src="src" mode="scaleToFill"></image>
  <!-- #endif -->
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  name: { type: String, required: true },
  size: { type: Number, default: 20 }
})

const d = computed(() => {
  switch (props.name) {
    case 'rain':
      return 'M12 2c-3 4-6 7-6 11a6 6 0 0 0 12 0c0-4-3-7-6-11zm0 18a4 4 0 0 1-4-4c0-2.6 2-5 4-7.7C14 11 16 13.4 16 16a4 4 0 0 1-4 4z'
    case 'snow':
      return 'M11 2h2v3.1l2.2-1.3 1 1.8-2.7 1.6 2.7 1.6-1 1.8L13 9.9V13l3 1.7V17l-3-1.7v3.1h-2v-3.1L8 17v-2.3l3-1.7V9.9L6.8 12.3l-1-1.8L8.5 8.9 5.8 7.3l1-1.8L11 5.1V2zm1 18a2 2 0 1 0 0 .001z'
    case 'tune':
      return 'M3 17h6v2H3v-2zm0-6h10v2H3v-2zm0-6h14v2H3V5zm14 6h4v2h-4v-2zm-4 6h8v2h-8v-2z'
    case 'save':
      return 'M17 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7l-4-4zm2 16H5V5h11.2L19 7.8V19zm-7-1a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm-5-9V6h8v3H7z'
    case 'spark':
      return 'M12 2l1.8 5.3L19 9l-5.2 1.7L12 16l-1.8-5.3L5 9l5.2-1.7L12 2zm7 7l.9 2.6L22 12l-2.1.7L19 15l-.9-2.3L16 12l2.1-.7L19 9z'
    case 'trash':
      return 'M9 3h6l1 2h5v2H3V5h5l1-2zm1 6h2v9h-2V9zm4 0h2v9h-2V9zM6 9h2v9H6V9z'
    case 'close':
      return 'M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7 4.3 4.3l6.3 6.3 6.3-6.3 1.4 1.4z'
    default:
      return 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 14h-2v-2h2v2zm0-4h-2V6h2v6z'
  }
})

const toBase64 = (text) => {
  const bin = unescape(encodeURIComponent(text))
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  if (typeof uni !== 'undefined' && typeof uni.arrayBufferToBase64 === 'function') return uni.arrayBufferToBase64(bytes.buffer)
  if (typeof btoa === 'function') return btoa(bin)
  return ''
}

const src = computed(() => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="white" d="${d.value}"/></svg>`
  const b64 = toBase64(svg)
  if (!b64) return ''
  return `data:image/svg+xml;base64,${b64}`
})
</script>

