<template>
  <view class="wrap">
    <view class="ic">
      <FlowIcon name="auto_awesome" :size="24" color="#00dbe9" />
    </view>
    <text class="t1">还没有导入图书</text>
    <text class="t2">右上角导入 TXT，目录会自动生成并持久化</text>
  </view>
</template>

<script setup>
import FlowIcon from '../../../index/components/FlowIcon.vue'
</script>

<style scoped>
.wrap{
  margin-top:24px;
  padding:22px 18px;
  border-radius:18px;
  background:rgba(226,226,232,.05);
  border:1px solid rgba(219,252,255,.10);
  backdrop-filter: blur(14px);
  display:flex;
  flex-direction:column;
  gap:8px;
  align-items:flex-start;
}
.ic{
  width:44px;
  height:44px;
  border-radius:14px;
  background:rgba(0,219,233,.08);
  display:flex;
  align-items:center;
  justify-content:center;
}
.t1{
  color:#e2e2e8;
  font-size:14px;
  letter-spacing:.06em;
}
.t2{
  color:rgba(226,226,232,.55);
  font-size:12px;
  line-height:1.5;
}
</style>
