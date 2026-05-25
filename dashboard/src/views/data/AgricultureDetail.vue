<template>
  <div class="agriculture-detail-container" :class="topicTheme">
    <!-- 背景装饰层 -->
    <div class="glass-overlay"></div>
    <div class="grid-bg"></div>
    <div class="corner-accent tl"></div>
    <div class="corner-accent tr"></div>
    <div class="corner-accent bl"></div>
    <div class="corner-accent br"></div>
    
    <div class="detail-header">
      <div class="header-left">
        <div class="icon-wrap">
          <div class="icon-bg-rotate"></div>
          <span class="icon">{{ themeIcon }}</span>
        </div>
        <div class="title-info">
          <h2>{{ themeTitle }}</h2>
          <div class="subtitle-wrap">
            <span class="dot-blink"></span>
            <span class="subtitle">REAL-TIME ANALYTICS ENGINE v4.0</span>
          </div>
        </div>
      </div>
      <div class="header-right">
        <div class="status-badge">
          <span class="pulse"></span>
          CONNECTED
        </div>
        <div class="close-btn" @click="$emit('close')">
          <svg viewBox="0 0 1024 1024" width="20" height="20"><path fill="currentColor" d="M512 452.48L772.48 192l59.52 59.52-260.48 260.48 260.48 260.48-59.52 59.52L512 571.52 251.52 832l-59.52-59.52 260.48-260.48-260.48-260.48 59.52-59.52L512 452.48z"></path></svg>
        </div>
      </div>
    </div>

    <div class="detail-body">
      <!-- 左侧指标栏 -->
      <div class="side-metrics">
        <div class="metric-card" v-for="(item, idx) in detailData" :key="idx" :style="{'--delay': idx * 0.1 + 's'}">
          <div class="card-inner">
            <div class="label-row">
              <span class="label">{{ item.label }}</span>
              <span class="trend" v-if="item.trend">{{ item.trend }}</span>
            </div>
            <div class="value-row">
              <span class="num">{{ item.value }}</span>
              <span class="unit">{{ item.unit }}</span>
            </div>
            <div class="mini-progress">
              <div class="bar" :style="{ width: item.percent + '%', background: item.color }"></div>
              <div class="glow" :style="{ width: item.percent + '%', background: item.color }"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧图表区 -->
      <div class="chart-container-wrap">
        <div class="chart-header">
          <div class="title-main">
            <i class="dec-line"></i>
            {{ chartTitle }}
          </div>
          <div class="data-sync">
            LAST SYNC: {{ currentTime }}
          </div>
        </div>
        <div class="chart-content">
          <div ref="detailChartRef" class="echart-box"></div>
        </div>
        <div class="chart-footer-dec">
          <div class="dec-dots"><span></span><span></span><span></span></div>
          <div class="dec-text">0x4F2A // SECURE_LINK</div>
        </div>
      </div>
    </div>

    <div class="detail-footer">
      <div class="scan-bar"></div>
      <div class="footer-left">
        <span class="tech-tag">AGRI-TWIN</span>
        <span class="divider">|</span>
        <span class="loc">AREA_07_ZHEJIANG</span>
      </div>
      <div class="footer-right">
        ENCRYPTED_STREAM_256BIT
      </div>
    </div>
    
    <!-- 全局扫描线效果 -->
    <div class="global-scanline"></div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, computed, watch, nextTick } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  topic: String
})

defineEmits(['close'])

const detailChartRef = ref(null)
let detailChartInstance = null
const currentTime = ref(new Date().toLocaleTimeString())

const topicTheme = computed(() => {
  if (props.topic === 'security') return 'theme-security'
  if (props.topic === 'value') return 'theme-economy'
  return 'theme-production'
})

const themeIcon = computed(() => {
  if (props.topic === 'security') return '🛡️'
  if (props.topic === 'value') return '💰'
  return '🌾'
})

const themeTitle = computed(() => {
  if (props.topic === 'security') return '安全防护系统'
  if (props.topic === 'value') return '经济价值评估'
  return '智能生产监控'
})

const chartTitle = computed(() => {
  if (props.topic === 'security') return '实时安全威胁扫描'
  if (props.topic === 'value') return '收益增长预测曲线'
  return '地块产量综合分析'
})

const detailData = computed(() => {
  if (props.topic === 'security') {
    return [
      { label: '周界防护', value: 'Lv.4', unit: '', percent: 80, color: '#ff7a59', trend: 'STABLE' },
      { label: 'AI识别率', value: '98.5', unit: '%', percent: 98, color: '#ff7a59', trend: '+0.2%' },
      { label: '预警时效', value: '0.8', unit: 's', percent: 90, color: '#ff7a59', trend: '-0.1s' },
      { label: '设备状态', value: '96', unit: '%', percent: 96, color: '#ff7a59', trend: 'GOOD' }
    ]
  }
  if (props.topic === 'value') {
    return [
      { label: '年产值', value: '1,250', unit: 'W', percent: 85, color: '#ffd700', trend: '+12%' },
      { label: '毛利率', value: '42.5', unit: '%', percent: 75, color: '#ffd700', trend: 'UP' },
      { label: '投资回报', value: '3.9', unit: 'x', percent: 80, color: '#ffd700', trend: 'FAST' },
      { label: '资产评分', value: '92', unit: 'pt', percent: 92, color: '#ffd700', trend: 'A+' }
    ]
  }
  return [
    { label: '成熟度', value: '72', unit: '%', percent: 72, color: '#00d4ff', trend: 'NEAR' },
    { label: '土壤肥力', value: '8.5', unit: 'pt', percent: 85, color: '#00d4ff', trend: 'HIGH' },
    { label: '水分储备', value: '90', unit: '%', percent: 90, color: '#00d4ff', trend: 'OPT' },
    { label: '病虫害率', value: '1.2', unit: '%', percent: 12, color: '#00d4ff', trend: 'LOW' }
  ]
})

const initDetailChart = () => {
  if (!detailChartRef.value) return
  if (detailChartInstance) detailChartInstance.dispose()

  detailChartInstance = echarts.init(detailChartRef.value)
  
  let option = {
    backgroundColor: 'transparent',
    tooltip: { 
      trigger: 'axis', 
      backgroundColor: 'rgba(0,10,20,0.9)', 
      borderColor: 'rgba(0,212,255,0.4)',
      borderWidth: 1,
      textStyle: { color: '#fff', fontSize: 12 }
    },
    grid: { left: '4%', right: '4%', top: '15%', bottom: '10%', containLabel: true }
  }

  if (props.topic === 'security') {
    option = {
      ...option,
      radar: {
        indicator: [
          { name: '入侵', max: 100 }, { name: '故障', max: 100 }, { name: '火警', max: 100 }, { name: '停靠', max: 100 }, { name: '网络', max: 100 }
        ],
        splitArea: { show: false },
        axisLine: { lineStyle: { color: 'rgba(255, 122, 89, 0.2)' } },
        splitLine: { lineStyle: { color: 'rgba(255, 122, 89, 0.1)' } }
      },
      series: [{
        type: 'radar',
        data: [{
          value: [20, 15, 5, 10, 8],
          areaStyle: { color: 'rgba(255, 122, 89, 0.2)' },
          lineStyle: { color: '#ff7a59', width: 2 },
          symbol: 'none'
        }]
      }]
    }
  } else if (props.topic === 'value') {
    option = {
      ...option,
      xAxis: { type: 'category', data: ['2023', '2024', '2025', '2026'], axisLabel: { color: 'rgba(255,255,255,0.4)' } },
      yAxis: { type: 'value', axisLabel: { color: 'rgba(255,255,255,0.4)' }, splitLine: { lineStyle: { color: 'rgba(255,255,255,0.03)' } } },
      series: [{ 
        data: [420, 680, 950, 1250], type: 'line', smooth: true, symbol: 'circle', symbolSize: 6,
        itemStyle: { color: '#ffd700' }, lineStyle: { width: 2 },
        areaStyle: { 
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(255, 215, 0, 0.2)' }, { offset: 1, color: 'rgba(255, 215, 0, 0)' }
          ]) 
        } 
      }]
    }
  } else {
    option = {
      ...option,
      xAxis: { type: 'category', data: ['A区', 'B区', 'C区', 'D区', 'E区'], axisLabel: { color: 'rgba(255,255,255,0.4)' } },
      yAxis: { type: 'value', axisLabel: { color: 'rgba(255,255,255,0.4)' }, splitLine: { lineStyle: { color: 'rgba(255,255,255,0.03)' } } },
      series: [{ 
        data: [88, 92, 85, 96, 78], type: 'bar', barWidth: '35%',
        itemStyle: { 
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#00d4ff' }, { offset: 1, color: '#0055ff' }
          ]),
          borderRadius: [2, 2, 0, 0]
        } 
      }]
    }
  }
  
  detailChartInstance.setOption(option)
}

watch(() => props.topic, () => {
  nextTick(initDetailChart)
})

onMounted(() => {
  nextTick(initDetailChart)
  window.addEventListener('resize', () => detailChartInstance?.resize())
  const timer = setInterval(() => currentTime.value = new Date().toLocaleTimeString(), 1000)
  onBeforeUnmount(() => clearInterval(timer))
})

onBeforeUnmount(() => {
  detailChartInstance?.dispose()
})
</script>

<style lang="scss" scoped>
.agriculture-detail-container {
  width: 100%; height: 100%; 
  background: rgba(4, 10, 26, 0.92);
  border: 1px solid rgba(0, 212, 255, 0.2);
  border-radius: 4px;
  position: relative;
  display: flex; flex-direction: column;
  backdrop-filter: blur(25px);
  box-shadow: 0 0 60px rgba(0,0,0,0.6);
  overflow: hidden;
  font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;

  &.theme-security { 
    border-color: rgba(255, 122, 89, 0.3); 
    .corner-accent { background: #ff7a59; }
    .icon-wrap { background: rgba(255, 122, 89, 0.15); border-color: #ff7a59; }
    .status-badge { color: #ff7a59; border-color: rgba(255,122,89,0.3); .pulse { background: #ff7a59; } }
    .title-main { color: #ff7a59; .dec-line { background: #ff7a59; } }
  }
  &.theme-economy { 
    border-color: rgba(255, 215, 0, 0.3); 
    .corner-accent { background: #ffd700; }
    .icon-wrap { background: rgba(255, 215, 0, 0.15); border-color: #ffd700; }
    .status-badge { color: #ffd700; border-color: rgba(255,215,0,0.3); .pulse { background: #ffd700; } }
    .title-main { color: #ffd700; .dec-line { background: #ffd700; } }
  }
}

.grid-bg {
  position: absolute; inset: 0;
  background-image: radial-gradient(rgba(0, 212, 255, 0.05) 1px, transparent 1px);
  background-size: 20px 20px;
  pointer-events: none;
}

.glass-overlay {
  position: absolute; inset: 0;
  background: linear-gradient(160deg, rgba(255,255,255,0.02) 0%, transparent 40%, rgba(255,255,255,0.02) 100%);
  pointer-events: none;
}

/* 角标装饰 */
.corner-accent {
  position: absolute; width: 10px; height: 10px; background: #00d4ff;
  &.tl { top: 0; left: 0; clip-path: polygon(0 0, 100% 0, 100% 20%, 20% 20%, 20% 100%, 0 100%); }
  &.tr { top: 0; right: 0; clip-path: polygon(0 0, 100% 0, 100% 100%, 80% 100%, 80% 20%, 0 20%); }
  &.bl { bottom: 0; left: 0; clip-path: polygon(0 0, 20% 0, 20% 80%, 100% 80%, 100% 100%, 0 100%); }
  &.br { bottom: 0; right: 0; clip-path: polygon(80% 0, 100% 0, 100% 100%, 0 100%, 0 80%, 80% 80%); }
}

.detail-header {
  height: 90px; padding: 0 35px;
  display: flex; justify-content: space-between; align-items: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  position: relative; z-index: 1;

  .header-left {
    display: flex; align-items: center; gap: 24px;
    .icon-wrap {
      position: relative; width: 52px; height: 52px; border: 1px solid #00d4ff;
      display: flex; align-items: center; justify-content: center; font-size: 26px; border-radius: 50%;
      .icon-bg-rotate {
        position: absolute; inset: -4px; border: 1px dashed rgba(0, 212, 255, 0.3);
        border-radius: 50%; animation: rotate 10s linear infinite;
      }
    }
    .title-info {
      h2 { margin: 0; font-size: 24px; color: #fff; font-weight: 800; letter-spacing: 1px; }
      .subtitle-wrap {
        display: flex; align-items: center; gap: 8px; margin-top: 4px;
        .dot-blink { width: 6px; height: 6px; background: #00ff88; border-radius: 50%; animation: blink 1s infinite; }
        .subtitle { font-size: 10px; color: rgba(255,255,255,0.4); font-family: monospace; letter-spacing: 1px; }
      }
    }
  }

  .header-right {
    display: flex; align-items: center; gap: 20px;
    .status-badge {
      padding: 4px 12px; border: 1px solid rgba(0,255,136,0.3); border-radius: 20px;
      font-size: 10px; color: #00ff88; font-weight: bold; display: flex; align-items: center; gap: 8px;
      .pulse { width: 6px; height: 6px; border-radius: 50%; background: #00ff88; box-shadow: 0 0 10px #00ff88; animation: pulse-glow 2s infinite; }
    }
    .close-btn {
      width: 32px; height: 32px; display: flex; align-items: center; justify-content: center;
      color: rgba(255,255,255,0.3); cursor: pointer; transition: all 0.3s;
      &:hover { color: #fff; transform: scale(1.1); }
    }
  }
}

.detail-body {
  flex: 1; padding: 35px; display: grid; grid-template-columns: 260px 1fr; gap: 50px;
  position: relative; z-index: 1;
}

.side-metrics {
  display: flex; flex-direction: column; gap: 20px;
  .metric-card {
    opacity: 0; animation: slideInLeft 0.5s forwards var(--delay);
    .card-inner {
      background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.05);
      padding: 15px 18px; border-radius: 4px;
      .label-row {
        display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;
        .label { color: rgba(255,255,255,0.5); font-size: 13px; font-weight: 600; }
        .trend { font-size: 10px; font-family: monospace; color: #00ff88; opacity: 0.8; }
      }
      .value-row {
        display: flex; align-items: baseline; gap: 6px; margin-bottom: 12px;
        .num { font-size: 28px; font-weight: 800; color: #fff; line-height: 1; }
        .unit { font-size: 12px; color: rgba(255,255,255,0.3); }
      }
      .mini-progress {
        position: relative; height: 2px; background: rgba(255,255,255,0.05);
        .bar { position: absolute; height: 100%; transition: width 1.5s cubic-bezier(0.34, 1.56, 0.64, 1); z-index: 1; }
        .glow { position: absolute; height: 100%; filter: blur(3px); opacity: 0.5; }
      }
    }
  }
}

.chart-container-wrap {
  display: flex; flex-direction: column; opacity: 0; animation: fadeIn 0.8s forwards 0.3s;
  .chart-header {
    display: flex; justify-content: space-between; align-items: center; margin-bottom: 25px;
    .title-main {
      font-size: 16px; font-weight: 800; color: #00d4ff; display: flex; align-items: center; gap: 12px;
      .dec-line { width: 4px; height: 16px; background: #00d4ff; border-radius: 2px; }
    }
    .data-sync { font-size: 10px; color: rgba(255,255,255,0.2); font-family: monospace; letter-spacing: 1px; }
  }
  .chart-content {
    flex: 1; background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.03);
    border-radius: 4px; padding: 10px;
    .echart-box { width: 100%; height: 100%; min-height: 280px; }
  }
  .chart-footer-dec {
    display: flex; justify-content: space-between; align-items: center; margin-top: 15px;
    .dec-dots {
      display: flex; gap: 6px;
      span { width: 4px; height: 4px; background: rgba(255,255,255,0.1); border-radius: 50%; }
    }
    .dec-text { font-size: 9px; color: rgba(255,255,255,0.15); font-family: monospace; }
  }
}

.detail-footer {
  height: 50px; padding: 0 35px; display: flex; justify-content: space-between; align-items: center;
  position: relative; z-index: 1;
  .scan-bar {
    position: absolute; top: 0; left: 0; width: 100%; height: 1px;
    background: linear-gradient(90deg, transparent, rgba(0,212,255,0.3), transparent);
    animation: scan 4s linear infinite;
  }
  .footer-left {
    display: flex; align-items: center; gap: 12px; font-size: 10px; color: rgba(255,255,255,0.2); font-family: monospace;
    .tech-tag { color: rgba(0, 212, 255, 0.4); }
  }
  .footer-right { font-size: 9px; color: rgba(255,255,255,0.15); font-family: monospace; letter-spacing: 1px; }
}

@keyframes rotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
@keyframes pulse-glow { 0% { box-shadow: 0 0 0 0 rgba(0,255,136,0.4); } 70% { box-shadow: 0 0 0 10px rgba(0,255,136,0); } 100% { box-shadow: 0 0 0 0 rgba(0,255,136,0); } }
@keyframes slideInLeft { from { opacity: 0; transform: translateX(-30px); } to { opacity: 1; transform: translateX(0); } }
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes scan { 0% { transform: translateY(0); opacity: 0; } 50% { opacity: 1; } 100% { transform: translateY(50px); opacity: 0; } }

.global-scanline {
  position: absolute; inset: 0;
  background: linear-gradient(to bottom, transparent 50%, rgba(0, 212, 255, 0.02) 50%);
  background-size: 100% 4px;
  pointer-events: none;
  z-index: 10;
  opacity: 0.3;
}
</style>


