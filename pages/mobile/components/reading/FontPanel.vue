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

<style scoped>
.fontseg{
  display:flex;
  align-items:stretch;
  gap:8px;
  padding:8px;
  border-radius:14px;
  background:rgba(255,255,255,.04);
  border:1px solid rgba(255,255,255,.08);
}
.fontbtn{
  flex:1;
  appearance:none;border:0;
  padding:10px 10px;
  border-radius:12px;
  background:transparent;
  color:rgba(226,226,232,.78);
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  gap:4px;
}
.fontbtn::after{display:none}
.fontbtn.active{
  background:rgba(0,219,233,.16);
  color:rgba(226,226,232,.95);
}
.fontbtn .cn{
  font-size:12px;
  letter-spacing:.10em;
  line-height:1;
}
.fontbtn .en{
  font-size:9px;
  letter-spacing:.18em;
  text-transform:uppercase;
  color:rgba(226,226,232,.45);
  line-height:1;
}
.fontbtn.active .en{color:rgba(226,226,232,.72);}
</style>
