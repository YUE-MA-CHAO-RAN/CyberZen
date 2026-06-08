<template>
  <view class="mz-env">
    <view class="mz-pill">
      <button class="mz-btn mz-btn-on" @click="noop" aria-label="雨">
        <FlowIcon name="rain" :size="20" color="#00dbe9" />
      </button>
      <button class="mz-btn" @click="noop" aria-label="雪">
        <FlowIcon name="snow" :size="20" color="#e2e2e8" />
      </button>
    </view>
  </view>
</template>

<script setup>
import FlowIcon from '../../../index/components/FlowIcon.vue'

const noop = () => {}
</script>

<style scoped>
.mz-env{
  margin-top:56px;
  display:flex;
  justify-content:center;
}
.mz-pill{
  display:flex;
  align-items:center;
  gap:18px;
  padding:6px 16px;
  border-radius:9999px;
  border:1px solid rgba(255,255,255,.05);
  background:rgba(255,255,255,.02);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}
.mz-btn{
  width:36px;
  height:36px;
  padding:0;
  border-radius:9999px;
  border:0;
  background:transparent;
  display:flex;
  align-items:center;
  justify-content:center;
  opacity:.20;
}
.mz-btn::after{display:none}
.mz-btn-on{
  opacity:1;
}
.mz-btn:active{
  opacity:1;
  transform:scale(.98);
}
</style>
