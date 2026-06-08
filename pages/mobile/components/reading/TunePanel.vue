<template>
  <view class="panel panel-tune zen">
    <view class="panel-inner">
      <view class="srow">
        <text class="label">Blur</text>
        <slider class="slider" :min="0" :max="26" :step="1" :value="blur" @changing="onBlur" @change="onBlur" />
        <text class="val">{{ blur }}</text>
      </view>
      <view class="srow">
        <text class="label">Noise</text>
        <slider class="slider" :min="0" :max="100" :step="1" :value="noiseValue" @changing="onNoise" @change="onNoise" />
        <text class="val">{{ noiseValue }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  blur: { type: Number, default: 10 },
  noise: { type: Number, default: 0 }
})

const emit = defineEmits(['update:blur', 'update:noise'])

const noiseValue = computed(() => Math.round((Number(props.noise) || 0) * 100))

const onBlur = (e) => {
  const v = Number(e.detail.value) || 0
  emit('update:blur', v)
}

const onNoise = (e) => {
  const v = Math.max(0, Math.min(100, Number(e.detail.value) || 0))
  emit('update:noise', v / 100)
}
</script>

<style scoped>
.srow{display:flex;align-items:center;justify-content:space-between;gap:10px;}
.label{
  width:54px;
  font-size:12px;
  letter-spacing:.12em;
  color:rgba(226,226,232,.55);
}
.slider{flex:1;opacity:.9;}
.val{
  width:44px;
  text-align:right;
  font-size:12px;
  letter-spacing:.08em;
  color:rgba(226,226,232,.55);
}
</style>
