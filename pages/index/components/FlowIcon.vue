<template>
  <!-- #ifdef H5 -->
  <svg
    class="fs-icon"
    :style="{ width: `${size}px`, height: `${size}px`, ...(color ? { color } : {}) }"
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
  size: { type: Number, default: 20 },
  color: { type: String, default: '' }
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
      return 'M21 7v12q0 .825-.587 1.413T19 21H5q-.825 0-1.412-.587T3 19V5q0-.825.588-1.412T5 3h12zm-6.875 10.125Q15 16.25 15 15t-.875-2.125T12 12t-2.125.875T9 15t.875 2.125T12 18t2.125-.875M6 10h9V6H6z'
    case 'spark':
      return 'M12 2l1.8 5.3L19 9l-5.2 1.7L12 16l-1.8-5.3L5 9l5.2-1.7L12 2zm7 7l.9 2.6L22 12l-2.1.7L19 15l-.9-2.3L16 12l2.1-.7L19 9z'
    case 'wind':
      return 'M4 9h9a2 2 0 1 0-1.9-2.6h2.1A4 4 0 1 1 13 11H4V9zm0 4h13a2.5 2.5 0 1 0-2.4-3.3h2.1A4.5 4.5 0 1 1 17 15H4v-2zm0 4h7a2 2 0 1 0-1.9-2.6h2.1A4 4 0 1 1 11 19H4v-2z'
    case 'calm':
      return 'M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8zm-4-7h8v2H8v-2z'
    case 'journal':
      return 'M5 4h10a2 2 0 0 1 2 2v4.6l-1.6 1.6V6H5v14h10.2l1.8-1.8V20a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm2 4h6v2H7V8zm0 4h5v2H7v-2zm10.7 0.3 2 2-6.2 6.2H11.5v-2.0l6.2-6.2zm-6.2 6.9v.9h.9l5.4-5.4-.9-.9-5.4 5.4z'
    case 'book':
      return 'M4 5a3 3 0 0 1 3-3h13v18H7a3 3 0 0 0-3 3V5zm3-1a1 1 0 0 0-1 1v14.2A4.8 4.8 0 0 1 7 19h11V4H7z'
    case 'dots':
      return 'M6.5 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm7 0a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zm7 0a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z'
    case 'air':
      return 'M11.5 20q-1.25 0-2.125-.875T8.5 17h2q0 .425.288.713T11.5 18t.713-.288T12.5 17t-.288-.712T11.5 16H2v-2h9.5q1.25 0 2.125.875T14.5 17t-.875 2.125T11.5 20M2 10V8h13.5q.65 0 1.075-.425T17 6.5t-.425-1.075T15.5 5t-1.075.425T14 6.5h-2q0-1.475 1.013-2.488T15.5 3t2.488 1.013T19 6.5t-1.012 2.488T15.5 10zm16.5 8v-2q.65 0 1.075-.425T20 14.5t-.425-1.075T18.5 13H2v-2h16.5q1.475 0 2.488 1.013T22 14.5t-1.012 2.488T18.5 18'
    case 'nest_eco_leaf':
      return 'M4.3 19.7q-.275-.275-.275-.7t.275-.7l1.375-1.375q-.8-1.025-1.237-2.275T4 12q0-3.35 2.325-5.675T12 4h8v8q0 3.35-2.325 5.675T12 20q-1.4 0-2.637-.437T7.1 18.325L5.7 19.7q-.275.275-.7.275t-.7-.275m4.05-4.05q.275.325.7.312t.725-.312l3.925-3.925q.3-.3.3-.713t-.3-.712q-.275-.275-.7-.275t-.7.275l-3.95 3.95q-.275.275-.275.688t.275.712'
    case 'edit_note':
      return 'M4 14v-2h7v2zm0-4V8h11v2zm0-4V4h11v2zm9 14v-3.075l5.525-5.5q.225-.225.5-.325t.55-.1q.3 0 .575.113t.5.337l.925.925q.2.225.313.5t.112.55t-.1.563t-.325.512l-5.5 5.5zm6.575-5.6l.925-.975l-.925-.925l-.95.95z'
    case 'menu_book':
      return 'M14 9.9V8.2q.825-.35 1.688-.525T17.5 7.5q.65 0 1.275.1T20 7.85v1.6q-.6-.225-1.213-.337T17.5 9q-.95 0-1.825.238T14 9.9m0 5.5v-1.7q.825-.35 1.688-.525T17.5 13q.65 0 1.275.1t1.225.25v1.6q-.6-.225-1.213-.338T17.5 14.5q-.95 0-1.825.225T14 15.4m0-2.75v-1.7q.825-.35 1.688-.525t1.812-.175q.65 0 1.275.1T20 10.6v1.6q-.6-.225-1.213-.338T17.5 11.75q-.95 0-1.825.238T14 12.65m-1 4.4q1.1-.525 2.213-.788T17.5 16q.9 0 1.763.15T21 16.6V6.7q-.825-.35-1.713-.525T17.5 6q-1.175 0-2.325.3T13 7.2zM12 20q-1.2-.95-2.6-1.475T6.5 18q-1.05 0-2.062.275T2.5 19.05q-.525.275-1.012-.025T1 18.15V6.1q0-.275.138-.525T1.55 5.2q1.175-.575 2.413-.888T6.5 4q1.45 0 2.838.375T12 5.5q1.275-.75 2.663-1.125T17.5 4q1.3 0 2.538.313t2.412.887q.275.125.413.375T23 6.1v12.05q0 .575-.487.875t-1.013.025q-.925-.5-1.937-.775T17.5 18q-1.5 0-2.9.525T12 20'
    case 'arrow_forward':
      return 'M16.175 13H4v-2h12.175l-5.6-5.6L12 4l8 8l-8 8l-1.425-1.4z'
    case 'menu':
      return 'M3 6h18v2H3V6zm0 5h14v2H3v-2zm0 5h18v2H3v-2z'
    case 'auto_awesome':
      return 'm19 9l-1.25-2.75L15 5l2.75-1.25L19 1l1.25 2.75L23 5l-2.75 1.25L19 9Zm0 14l-1.25-2.75L15 19l2.75-1.25L19 15l1.25 2.75L23 19l-2.75 1.25L19 23ZM9 20l-2.5-5.5L1 12l5.5-2.5L9 4l2.5 5.5L17 12l-5.5 2.5L9 20Z'
    case 'trash':
      return 'M9 3h6l1 2h5v2H3V5h5l1-2zm1 6h2v9h-2V9zm4 0h2v9h-2V9zM6 9h2v9H6V9z'
    case 'close':
      return 'M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7 2.9 18.3 9.2 12 2.9 5.7 4.3 4.3l6.3 6.3 6.3-6.3 1.4 1.4z'
    case 'shield':
      return 'M12 2 4 5v6c0 5.3 3.4 10.1 8 11.9 4.6-1.8 8-6.6 8-11.9V5l-8-3zm0 18.6C8.7 19.1 6 15.1 6 11.2V6.4L12 4.2l6 2.2v4.8c0 3.9-2.7 7.9-6 9.4z'
    case 'cloud':
      return 'M19 18H6.3C3.9 18 2 16.1 2 13.7c0-2.1 1.4-3.8 3.4-4.2C6.3 6.9 8.5 5 11.2 5c2.9 0 5.3 2.2 5.6 5.1H17c2.2 0 4 1.8 4 4s-1.8 4-4 4z'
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
  const fill = props.color || 'white'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="${fill}" d="${d.value}"/></svg>`
  const b64 = toBase64(svg)
  if (!b64) return ''
  return `data:image/svg+xml;base64,${b64}`
})
</script>
