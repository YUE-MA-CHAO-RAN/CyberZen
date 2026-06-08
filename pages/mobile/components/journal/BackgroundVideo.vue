<template>
  <view class="bg">
    <video
      ref="vid"
      class="bg-video"
      :src="videoSrc"
      :muted="true"
      :autoplay="true"
      :loop="true"
      :controls="false"
      :show-center-play-btn="false"
      :show-fullscreen-btn="false"
      :show-mute-btn="false"
      :show-play-btn="false"
      :object-fit="'cover'"
      playsinline
      webkit-playsinline
    />
  </view>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  mode: { type: String, default: 'rain' },
  blur: { type: Number, default: 10 }
})

const emit = defineEmits(['needPlay'])

const vid = ref(null)
let boundUnlock = false

const videoSrc = computed(() => {
  const file = props.mode === 'rain' ? '窗外新雨.mp4' : '新雪.mp4'
  const rel = `static/video/${file}`
  try {
    if (typeof plus !== 'undefined' && plus.io && plus.io.convertLocalFileSystemURL) {
      return plus.io.convertLocalFileSystemURL(`_www/${rel}`)
    }
  } catch (_) {}
  return encodeURI(`/${rel}`)
})

const applyBlur = () => {
  const px = Math.max(0, Number(props.blur) || 0)
  try { document.documentElement.style.setProperty('--bg-blur', `${px}px`) } catch (_) {}
}

const bindUnlockOnce = () => {
  if (boundUnlock) return
  boundUnlock = true
  try {
    document.addEventListener('touchstart', () => { play(true) }, { passive: true, capture: true, once: true })
  } catch (_) {
    boundUnlock = false
  }
}

const play = async (fromUser = false) => {
  const el = vid.value
  if (!el || typeof el.play !== 'function') return
  try {
    const p = el.play()
    if (p && typeof p.catch === 'function') await p
  } catch (_) {
    if (!fromUser) bindUnlockOnce()
    else emit('needPlay')
  }
}

let onErr = null

onMounted(() => {
  applyBlur()
  const el = vid.value
  if (!el) return
  onErr = () => emit('needPlay')
  try { el.addEventListener('error', onErr) } catch (_) {}
  play()
})

onBeforeUnmount(() => {
  const el = vid.value
  if (!el || !onErr) return
  try { el.removeEventListener('error', onErr) } catch (_) {}
})

watch(() => props.blur, applyBlur)
watch(() => props.mode, () => { play() })

defineExpose({ play })
</script>
