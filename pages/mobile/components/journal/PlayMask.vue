<template>
  <view v-if="open" class="playmask">
    <button class="playbtn" @click="$emit('play')">Play</button>
  </view>
</template>

<script setup>
defineProps({
  open: { type: Boolean, default: false }
})

defineEmits(['play'])
</script>

