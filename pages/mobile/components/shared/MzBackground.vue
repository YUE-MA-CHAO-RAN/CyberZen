<template>
  <view class="mz-bg">
    <view class="mz-bg-grad"></view>
    <image class="mz-bg-img" :src="resolvedSrc" mode="aspectFill" />
  </view>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  src: { type: String, default: '/static/image/首页图片.png' }
})

const resolvedSrc = computed(() => {
  try {
    return encodeURI(props.src)
  } catch (_) {
    return props.src
  }
})
</script>

<style scoped>
.mz-bg{
  position:fixed;
  inset:0;
  z-index:0;
  pointer-events:none;
}
.mz-bg-grad{
  position:absolute;
  inset:0;
  background:linear-gradient(135deg, rgba(17,19,24,.95), rgba(30,32,36,.86), rgba(17,19,24,.98));
}
.mz-bg-img{
  position:absolute;
  inset:0;
  width:100%;
  height:100%;
  opacity:.18;
  filter: blur(16px) grayscale(100%);
}
</style>
