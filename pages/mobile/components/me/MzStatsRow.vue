<template>
  <view class="mz-stats">
    <view class="mz-stat">
      <text class="mz-stat-label">已记录</text>
      <text class="mz-stat-value">128</text>
    </view>
    <view class="mz-stat">
      <text class="mz-stat-label">已阅读</text>
      <text class="mz-stat-value">42</text>
    </view>
    <view class="mz-stat">
      <text class="mz-stat-label">专注</text>
      <text class="mz-stat-value">3.2k</text>
    </view>
  </view>
</template>

<style scoped>
.mz-stats{
  display:flex;
  justify-content:space-around;
  padding:20px 0;
  margin-bottom:52px;
  border-top:1px solid rgba(255,255,255,.05);
  border-bottom:1px solid rgba(255,255,255,.05);
}
.mz-stat{
  display:flex;
  flex-direction:column;
  align-items:center;
  gap:6px;
}
.mz-stat-label{
  font-size:11px;
  letter-spacing:.1em;
  color:#b9cacb;
  opacity:.50;
}
.mz-stat-value{
  font-size:22px;
  font-weight:300;
  color:#dbfcff;
}
</style>
