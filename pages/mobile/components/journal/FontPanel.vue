<template>
  <view class="panel panel-font zen">
    <view class="panel-inner">
      <view class="fontseg" role="group" aria-label="Font">
        <button class="fontbtn" :class="font === 'hand' ? 'active' : ''" @click="$emit('setFont', 'hand')">
          <text class="cn">手写</text>
          <text class="en">HAND</text>
        </button>
        <button class="fontbtn" :class="font === 'serif' ? 'active' : ''" @click="$emit('setFont', 'serif')">
          <text class="cn">衬线</text>
          <text class="en">SERIF</text>
        </button>
        <button class="fontbtn" :class="font === 'sans' ? 'active' : ''" @click="$emit('setFont', 'sans')">
          <text class="cn">无衬线</text>
          <text class="en">SANS</text>
        </button>
      </view>
    </view>
  </view>
</template>

<script setup>
defineProps({
  font: { type: String, default: 'sans' }
})

defineEmits(['setFont'])
</script>

