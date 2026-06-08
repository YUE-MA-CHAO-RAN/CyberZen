<template>
  <BackgroundVideo ref="inner" :mode="mode" :blur="blur" @needPlay="$emit('needPlay')" />
</template>

<script setup>
import { ref } from 'vue'
import BackgroundVideo from '../journal/BackgroundVideo.vue'

defineProps({
  mode: { type: String, default: 'rain' },
  blur: { type: Number, default: 10 }
})

defineEmits(['needPlay'])

const inner = ref(null)

defineExpose({
  play: () => inner.value?.play?.()
})
</script>
