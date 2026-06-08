<template>
  <view class="mz-prof">
    <view class="mz-ring-wrap">
      <view class="mz-ring">
        <view class="mz-ring-dot"></view>
      </view>
    </view>
    <text class="mz-name">宁静旅者</text>
    <text class="mz-slogan">在数字的喧嚣中，寻找那一抹呼吸的缝隙</text>
  </view>
</template>

<style scoped>
.mz-prof{
  display:flex;
  flex-direction:column;
  align-items:center;
  text-align:center;
  margin-bottom:52px;
}
.mz-ring-wrap{
  margin-bottom:20px;
}
.mz-ring{
  width:56px;
  height:56px;
  border-radius:9999px;
  border:1px solid rgba(0,219,233,.30);
  box-shadow:0 0 20px rgba(0,219,233,.10);
  display:flex;
  align-items:center;
  justify-content:center;
}
.mz-ring-dot{
  width:7px;
  height:7px;
  border-radius:9999px;
  background:#00dbe9;
  opacity:.95;
  animation:mz-pulse 1.25s ease-in-out infinite;
}
@keyframes mz-pulse{
  0%{ transform:scale(.92); opacity:.55; }
  50%{ transform:scale(1.08); opacity:1; }
  100%{ transform:scale(.92); opacity:.55; }
}
.mz-name{
  font-size:24px;
  letter-spacing:.18em;
  font-weight:300;
  color:#00dbe9;
  margin-bottom:8px;
}
.mz-slogan{
  font-size:14px;
  color:#b9cacb;
  opacity:.40;
  font-style:italic;
  line-height:1.6;
}
</style>
