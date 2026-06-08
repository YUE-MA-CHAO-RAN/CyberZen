<template>
  <view class="zen-ui cursor-pointer select-none" @click="$emit('toggle')">
    <svg width="32" height="32" viewBox="0 0 36 36">
      <path d="M18 2.6 a 15.4 15.4 0 0 1 0 30.8 a 15.4 15.4 0 0 1 0 -30.8" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="2"></path>
      <path
        d="M18 2.6 a 15.4 15.4 0 0 1 0 30.8 a 15.4 15.4 0 0 1 0 -30.8"
        fill="none"
        stroke="rgba(0,219,233,0.8)"
        stroke-width="2"
        stroke-dasharray="0 100"
        stroke-linecap="round"
        :stroke-dasharray="dash"
      ></path>
    </svg>
  </view>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  progress: { type: Number, required: true }
})

defineEmits(['toggle'])

const dash = computed(() => {
  const pct = Math.round(Math.min(1, Math.max(0, props.progress)) * 100)
  return `${pct} ${100 - pct}`
})
</script>

