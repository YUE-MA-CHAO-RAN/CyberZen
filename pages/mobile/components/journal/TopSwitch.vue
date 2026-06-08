<template>
  <view class="top">
    <view class="pill zen">
      <button class="btn" :class="mode === 'rain' ? 'active' : ''" @click="$emit('setMode', 'rain')">Rain</button>
      <view class="divi"></view>
      <button class="btn" :class="mode !== 'rain' ? 'active' : ''" @click="$emit('setMode', 'star')">Star</button>
    </view>
  </view>
</template>

<script setup>
defineProps({
  mode: { type: String, default: 'rain' }
})

defineEmits(['setMode'])
</script>

