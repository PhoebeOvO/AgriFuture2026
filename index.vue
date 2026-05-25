<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { getMap, initMap } from '@/utils/mainMap2.js'
import { fetchMockData } from '@/utils/mock.js'
import GLlayer from '#/gl-layers/lib/index.mjs'
import * as THREE from 'three'
import CropLayer from '@/components/map/cropLayer.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as dat from 'dat.gui'

// 导入图表组件
// import ProductionChart from '@/components/charts/ProductionChart.vue'
// import EnvironmentChart from '@/components/charts/EnvironmentChart.vue'
// import DeviceStatusChart from '@/components/charts/DeviceStatusChart.vue'
// import RealTimePanel from '@/components/charts/RealTimePanel.vue'
// import CropDistributionChart from '@/components/charts/CropDistributionChart.vue'
// import AlertPanel from '@/components/charts/AlertPanel.vue'
import AgriculturePanel01 from './data/components/AgriculturePanel01.vue'
import AgriculturePanel02 from './data/components/AgriculturePanel02.vue' 
import AgriculturePanel03 from './data/components/AgriculturePanel03.vue'
import AgriculturePanel04 from './data/components/AgriculturePanel04.vue'
import AgriculturePanel05 from './data/components/AgriculturePanel05.vue'
import AgriculturePanel06 from './data/components/AgriculturePanel06.vue'

const {
  PolygonLayer,
  FlowlineLayer,
  BorderLayer,
  DrivingLayer,
  TilesLayer,
  LayerManager
} = GLlayer

// 高德可视化类
let loca

// 容器
const container = ref(null)

// 当前时间
const currentTime = ref('')

// 可视化大屏显示状态
const showDashboard = ref(true)

// 图层面板显示状态
const showLayerPanel = ref(false)

// 切换图层面板显示
const toggleLayerPanel = () => {
  showLayerPanel.value = !showLayerPanel.value
}

// 更新时间
const updateTime = () => {
  const now = new Date()
  currentTime.value = now.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    weekday: 'long'
  })
}

// 切换可视化大屏显示
const toggleDashboard = () => {
  showDashboard.value = !showDashboard.value
}

// 获取图层图标
const getLayerIcon = (layerId) => {
  const iconMap = {
    'terrain': '🗻',
    'building': '🏢',
    'vegetation': '🌱',
    'water': '💧',
    'road': '🛣️',
    'farm': '🚜',
    'drone': '🚁',
    'sensor': '📡'
  }
  return iconMap[layerId] || '📍'
}

// 新增控制按钮状态
const controlButtonStates = ref({
  backToCenter: false,
  boundaryAlert: false,
  dronePatrol: false
})

// 切换控制按钮状态
const toggleControlButton = (buttonKey) => {
  controlButtonStates.value[buttonKey] = !controlButtonStates.value[buttonKey]
  
  // 根据按钮执行相应功能
  switch(buttonKey) {
    case 'backToCenter':
      if (controlButtonStates.value[buttonKey]) {
        gotoCenter()
      }
      break
    case 'boundaryAlert':
      toggleInvade()
      break
    case 'dronePatrol':
      toggleDronView()
      // 触发自定义事件通知视频组件
      const event = new CustomEvent('dronePatrolStateChange', {
        detail: {
          dronePatrol: controlButtonStates.value[buttonKey]
        }
      })
      window.dispatchEvent(event)
      break
  }
}

// 获取主题图标
const getTopicIcon = (topicKey) => {
  const iconMap = {
    'product': '🌾',
    'security': '🛡️', 
    'value': '💰'
  }
  return iconMap[topicKey] || '📊'
}



// 时间更新定时器
let timeInterval = null

// 天气相关响应式变量
const currentDate = ref('')
const currentDay = ref('')
const weather = ref('')
const weatherBroadcast = ref('')

// 天气定时器
let weatherTimer = null

// 天气播报数据
const weatherReports = [
  '今日天气晴朗，适宜农作物生长，建议加强田间管理',
  '预计明日有小雨，请注意农田排水，防止积水影响作物',
  '本周气温适中，湿度较高，注意病虫害防治',
  '未来三天晴好天气，是施肥和除草的好时机',
  '气象预警：明日可能有大风，请加固农业设施'
]

let currentReportIndex = 0

// 更新天气播报
const updateWeatherBroadcast = () => {
  weatherBroadcast.value = weatherReports[currentReportIndex]
  currentReportIndex = (currentReportIndex + 1) % weatherReports.length
}

// 更新天气信息
const updateWeatherInfo = () => {
  const weatherConditions = [
    '晴 25°C',
    '多云 23°C', 
    '小雨 20°C',
    '阴 22°C',
    '晴转多云 24°C',
    '雷阵雨 21°C'
  ]
  const randomIndex = Math.floor(Math.random() * weatherConditions.length)
  weather.value = weatherConditions[randomIndex]
}

// 图层管理
const layerManger = new LayerManager()

// 是否检测到有人试图越界
let isInvadeMode = false
let invadeClock = null
// 入侵者标记
let invadeMarker


// 是否第一人称
let isFirstView = false

// 无人机动画混合器
let mixer

let directionalLight
let gui
var guiCtrl = {
  lightPositionX: 1000,
  lightPositionY: 1000,
  lightPositionZ: 1600,
  cameraNear: 0,
  caremaFar: 20000,
  cameraLeft: -5000,
  cameraRight: 5000,
  cameraTop: 5000,
  cameraBottom: -5000,
  mapSize: 1024, // 1024
  planeMaterialOpacity: 0.5,
  intetity: 2.5,
  mixerPlaySpeed: 5
};

const allLayers = [
  { id: 'borderLayer', name: '区域边界', visible: true },
  { id: 'farmLayer', name: '农田', visible: true },
  { id: 'poolLayer', name: '鱼塘', visible: true },
  { id: 'waterLayer', name: '水域', visible: true },
  { id: 'buildingLayer', name: '村居', visible: true },
  { id: 'dronLayer', name: '无人机', visible: true },
  { id: 'dronPathLayer', name: '无人机轨迹', visible: true },
  { id: 'cropLayer', name: '农产品识别', visible: true },
  { id: 'riskLayer', name: '灾害预测', visible: false },
  { id: 'producationLayer', name: '年产量预测', visible: false },
  { id: 'serverLayer', name: '服务点', visible: false },
]

const SETTING = {
  center: [113.532936, 22.738711],
  alone: false,
  topicMap: {
    product: {
      label: '生产', //作物识别、农田灾害预测、水质检测
      layers: ['farmLayer', 'poolLayer', 'waterLayer', 'buildingLayer', 'riskLayer', 'cropLayer']
    },
    security: {
      label: '安全', //入侵检测、无人机巡航
      layers: ['borderLayer', 'waterLayer', 'buildingLayer', 'dronLayer', 'dronPathLayer', 'serverLayer']
    },
    value: {
      label: '经济', //产值预测
      layers: ['farmLayer', 'poolLayer', 'cropLayer', 'producationLayer']
    }
  }
}

// 地图数据提示浮窗
var normalMarker

onMounted(async () => {
  await init()
  // await getPointsData()
  await initLayers()
  animateFn()
  switchTopic('product')
  // initGUI()
  
  // 初始化时间显示
  updateTime()
  timeInterval = setInterval(updateTime, 1000)
  
  // 初始化天气信息
  const now = new Date()
  currentDate.value = now.toLocaleDateString('zh-CN')
  const days = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  currentDay.value = days[now.getDay()]
  
  // 初始化天气播报和天气信息
  updateWeatherBroadcast()
  updateWeatherInfo()
  
  // 设置天气播报定时器（每10秒更新一次）
  weatherTimer = setInterval(() => {
    updateWeatherBroadcast()
    updateWeatherInfo() // 同时更新天气信息
  }, 10000)
})

// 组件卸载时清理定时器
onUnmounted(() => {
  if (timeInterval) {
    clearInterval(timeInterval)
  }
  if (weatherTimer) {
    clearInterval(weatherTimer)
  }
})

var wxLayer

// 初始化地图
async function init() {
  // 区域掩模
  // const borderData = await getBoundaryData()
  const map = await initMap({
    viewMode: '3D',
    dom: container.value,
    showBuildingBlock: false,
    center: SETTING.center,
    zoom: 15.5,
    pitch: 42.0,
    rotation: 4.9,
    mapStyle: 'amap://styles/light',
    skyColor: '#c8edff'
  })

  // 添加卫星地图
  const satelliteLayer = new AMap.TileLayer.Satellite();

  map.add([satelliteLayer]);
  // 给底图添加css滤镜
  // document.querySelector('.amap-layer').style = 'filter:brightness(0.5) saturate(0.3) grayscale(0.5);'
  map.on('zoomend', (e) => {
    console.log(map.getZoom())
  })
  map.on('click', (e) => {
    const { lng, lat } = e.lnglat
    console.log([lng, lat])

    // 设置图层中心
    // const layer = layerManger.findLayerById('buildingLayer')
    // layer.setCenter([lng, lat])

    // 显示点击坐标
    // const marker = new AMap.Marker({
    //   map: getMap(),
    //   position: [lng, lat],
    //   label: {
    //     content: `[${lng},${lat}]`,
    //     direction: 'top'
    //   }
    // })
    if (normalMarker) {
      map.remove(normalMarker)
    }
  })

  loca = new Loca.Container({
    map,
  });

  normalMarker = new AMap.Marker({
    offset: [70, -15],
    zooms: [1, 22]
  });

  document.addEventListener('keydown', function (event) {
    var keyCode = event.keyCode;
    // 判断是否按下了数字键1、2、3
    if (keyCode === 49) { 
      switchTopic('product')
    } else if (keyCode === 50) {
      switchTopic('security')
    } else if (keyCode === 51) {
      switchTopic('value')
    }
  });
}

window.getMapView = function () {
  const center = mainMap.getCenter()
  const zoom = mainMap.getZoom()
  const pitch = mainMap.getPitch()
  const rotation = mainMap.getRotation()

  const res = {
    center,
    zoom,
    pitch,
    rotation
  }
  console.log(res)
  return res
}
window.setMapView = function ({ center, zoom, pitch, rotation }) {
  mainMap.setCenter(center)
  mainMap.setZoom(zoom)
  mainMap.setPitch(pitch)
  mainMap.setRotation(rotation)
}

async function initLayers() {
  // initWxLayer()
  await initBorderLayer()
  await initFarmLayer()
  await initPoolLayer()
  await initWaterLayer()
  await initBuildingLayer()
  await initDroneLayer()
  await initCropLayer()
  await initRiskLayer()
  await initProducationLayer()
  await initServePOILayer()
}
function initWxLayer() {
  const map = getMap()
  var wms = new AMap.TileLayer({
    // tileUrl: 'http://www.google.cn/maps/vt?lyrs=s@189&gl=cn&x=[x]&y=[y]&z=[z]',//google X
    tileUrl: 'https://gwxc.shipxy.com/tile.g?z=[z]&x=[x]&y=[y]', //shipInfo
    // tileUrl: 'https://mt1.google.com/vt/lyrs=h&x=[x]&y=[y]&z=[z]', //google 84 
    // tileUrl: 'http://gac-geo.googlecnapps.cn/maps/vt?lyrs=s&gl=CN&x={x}&y={y}&z={z}', //google cgj02 X
    zooms: [4, 22]
  });

  wms.setMap(map);

  wxLayer = wms
}

async function initServePOILayer() {
  const map = getMap()
  const data = await fetchMockData('serverpoi.geojson')

  const geo = new Loca.GeoJSONSource({ data });

  var labelsLayer = new Loca.LabelsLayer({
    zooms: [10, 20],
  })
  labelsLayer.setSource(geo);
  labelsLayer.setStyle({
    icon: {
      type: 'image',
      image: `./static/icons/server_poi.png`,
      size: [48, 75],
      anchor: 'center',
    },
    text: {
      // 每项配置都可使用回调函数来动态配置
      content: (index, feat) => {
        return feat.properties.name;
      },
      style: {
        fontSize: 12,
        fontWeight: 'normal',
        fillColor: '#5CDE8E',
        strokeColor: '#000',
        strokeWidth: 2,
      },
      direction: 'bottom',
    },
    extData: (index, feat) => {
      return feat.properties;
    }
  });
  loca.add(labelsLayer)

  labelsLayer.id = 'serverLayer'
  layerManger.add(labelsLayer)

  labelsLayer.on('complete', () => {
    var labelMarkers = labelsLayer.getLabelsLayer().getAllOverlays();
    for (let marker of labelMarkers) {
      marker.on('mouseover', (e) => {
        var position = e.data.data && e.data.data.position;
        const { name, area, department, manager, contact } = marker.getExtData()
        if (position) {
          normalMarker.setContent(
            `<div class="amap-info-window">
              <p>名称：${name} </p>
              <p>部门${department} </p>
              <p>面积：${area} 平方米</p>
              <p>负责人：${manager}</p>
              <p>电话：${contact}</p>
            </div>`,
          );
          normalMarker.setOffset(new AMap.Pixel(90, -40))
          normalMarker.setPosition(position);
          map.add(normalMarker);
        }
      });
      marker.on('mouseout', () => {
        map.remove(normalMarker);
      });
      marker.on('click', () => {
        const { view } = marker.getExtData()
        if (view) {
          setMapView(view)
        }
      })
    }
  });

}

/**
 * 初始化区域边界图层
 */
async function initBorderLayer() {
  const map = getMap()
  const data = await fetchMockData('border.geojson')

  const layer = new BorderLayer({
    id: 'borderLayer',
    alone: SETTING.alone,
    map,
    wallColor: '#3dfcfc', // 33ffe0
    wallHeight: 100,
    data,
    speed: 0.3,
    animate: true,
    zooms: [11, 22],
    altitude: 0
  })

  layerManger.add(layer)
}

/**
 * 初始化农田图层
 */
async function initFarmLayer() {
  const map = getMap()
  const data = await fetchMockData('farm.geojson')
  console.log(data)

  data.features.forEach(item => {
    const { used } = item.properties
    item.properties.color = used == 1 ? "#33a02c" : (used == 0 ? "#b2df8a" : "#ceb89e")
  })

  const layer = new PolygonLayer({
    id: 'farmLayer',
    alone: SETTING.alone,
    map,
    data,
    lineWidth: 0,
    opacity: 0.4,
    interact: true,
    zIndex: 100,
    altitude: 2
  })
  layerManger.add(layer)

}
/**
 * 初始化池塘图层
 */
async function initPoolLayer() {
  const map = getMap()
  const data = await fetchMockData('pool.geojson')
  console.log(data)

  const layer = new PolygonLayer({
    id: 'poolLayer',
    alone: SETTING.alone,
    map,
    data,
    lineWidth: 0,
    opacity: 0.4,
    interact: true,
    zIndex: 100,
    altitude: 2
  })
  layerManger.add(layer)

  // data.features.forEach((item) => {
  //   const { geometry, properties } = item
  //   const { used } = properties

  //   // debugger
  //   let polygon = new AMap.Polygon({
  //     path: geometry.coordinates[0][0],
  //     fillColor: used == 1 ? "#19bbf1" : (used == 0 ? "#c4e9fb" : "#988c48"),
  //     strokeOpacity: 1,
  //     fillOpacity: 0.7,
  //     strokeColor: "#fff",
  //     strokeWeight: 2,
  //     strokeOpacity: 0.2,
  //     strokeStyle: 'solid'
  //   });
  //   map.add(polygon)

  // });

}

/**
 * 添加水域图层
 */
async function initWaterLayer() {
  const map = getMap()
  const data = await fetchMockData('water.geojson')
  const layer = new GLlayer.WaterLayer({
    id: 'waterLayer',
    map,
    data,
    alone: SETTING.alone,
    zooms: [16, 22],
    animate: true,
    waterColor: '#CFEACD',
    altitude: -5
  })
  layerManger.add(layer)
}

/**
 * 初始化无人机巡航图层
 */
async function initDroneLayer() {
  const map = getMap()
  const data = await fetchMockData('dronWander2.geojson')
  const NPC = await getDroneModel()

  const layer = new DrivingLayer({
    id: 'dronLayer',
    map,
    zooms: [4, 30],
    path: data,
    altitude: 50,
    speed: 50.0,
    NPC,
    interact: true
  })
  layer.on('complete', ({ scene }) => {

    // 调整模型的亮度
    const aLight = new THREE.AmbientLight(0xffffff, 3.5)
    scene.add(aLight)

    layer.resume()
  })
  layerManger.add(layer)

  // 移动路径图层
  const dronPathLayer = new FlowlineLayer({
    id: 'dronPathLayer',
    map,
    zooms: [16, 22],
    data,
    speed: 0.5,
    lineWidth: 10,
    altitude: 50
  })
  // dronPathLayer.on('complete', ({ scene }) => {
  //   dronPathLayer.hide()
  // })
  layerManger.add(dronPathLayer)
}

function animateFn() {
  requestAnimationFrame(animateFn);
  if (mixer) {
    // 无人机旋转动画
    mixer.update(0.01); //必须加上参数才有动画    
  }
}

/**
 * 作物类型图层
 */
async function initCropLayer() {
  const map = getMap()
  const data1 = await fetchMockData('crop.geojson')
  const data2 = await fetchMockData('poolCenter.geojson')
  data1.features = data1.features.concat(data2.features)

  const layer = new CropLayer({
    id: 'cropLayer',
    data: data1,
    zooms: [16, 22],
    zIndex: 200,
    map
  })

  layer.on('mouseover', (e) => {
    const { crop, style } = e.data
    normalMarker.setPosition(e.data.lnglat);
    normalMarker.setOffset(new AMap.Pixel(90, -10))

    let content = ''
    if (style <= 4) {
      //农作物
      content = `<div class="amap-info-window">
        <p>作物: ${crop}</p>
        <p>识别匹配度: ${parseInt(Math.random() * 20) + 80}%</p>
        <p>产量预计: ${parseInt(Math.random() * 30) + 20}吨</p>
      </div>`
    } else {
      //水产品
      content = `<div class="amap-info-window">
        <p>作物: ${crop}</p>
        <p>产量预计: ${parseInt(Math.random() * 20) + 10}吨</p>
      </div>`
    }

    normalMarker.setContent(content)
    normalMarker.setMap(map)
  })
  layer.on('mouseout', (e) => {
    map.remove(normalMarker);
  })

  layerManger.add(layer)
}

/**
 * 灾害风险检测图层
 */
async function initRiskLayer() {
  const map = getMap()
  const data = await fetchMockData('fertility.geojson')
  const geo = new Loca.GeoJSONSource({ data })

  const heatmap = new Loca.HeatMapLayer({
    zIndex: 10,
    opacity: 1,
    visible: false,
    zooms: [2, 22],
  });

  heatmap.setSource(geo, {
    id: 'riskLayer',
    radius: 150,
    unit: 'meter',
    height: 300,
    gradient: {
      1: '#FF4C2F',
      0.8: '#FAA53F',
      0.6: '#FFF100',
      0.5: '#7DF675',
      0.4: '#5CE182',
      0.2: '#29CF6F',
    },
    value: function (index, feature) {
      return feature.properties.weight ?? 0;
    },
    min: 0,
    max: 100,
    visible: true
  });
  loca.add(heatmap);

  map.on('click', function (e) {
    const feat = heatmap.queryFeature(e.pixel.toArray());
    if (feat) {
      normalMarker.setAnchor('bottom-center')
      normalMarker.setOffset(new AMap.Pixel(0, -40))
      normalMarker.setPosition(feat.lnglat)
      normalMarker.setContent(`<div style="margin-bottom: 15px; border:1px solid #fff; 
         border-radius: 4px;color: #fff; width: 150px;
         text-align: center;">风险值: ${feat.value ?? 0}</div>`)
    }
  });

  heatmap.id = 'riskLayer'
  layerManger.add(heatmap)
}

/**
 * 产量预测图层
 */
async function initProducationLayer() {
  const data = await fetchMockData('productation.geojson')
  const geo = new Loca.GeoJSONSource({ data })
  const map = getMap()

  const hLayer = new Loca.HexagonLayer({
    zIndex: 220,
    opacity: 0.9,
    visible: false,
    zooms: [2, 22]
  });
  hLayer.setSource(geo);

  var colors = [
    '#e0422f',
    '#fdb96a',
    '#d5ed88',
    '#5ab760',
    '#006837',
    '#4c99c6',
  ].reverse()
  hLayer.setStyle({
    unit: 'px',
    radius: 20,
    gap: 0,
    altitude: 0,
    visible: false,
    height: function (index, feature) {
      var weight = feature.coordinates[0].properties.value ?? 0
      return weight * 2
    },
    topColor: function (index, feature) {
      var ranks = feature.coordinates[0].properties.value ?? 0
      return ranks < 10 ?
        colors[0] : ranks < 30 ?
          colors[1] : ranks < 60 ?
            colors[2] : ranks < 80 ?
              colors[3] : ranks < 90 ?
                colors[4] : colors[5];
    },
    sideTopColor: function (index, feature) {
      var ranks = feature.coordinates[0].properties.value ?? 0
      return ranks < 10 ?
        colors[0] : ranks < 30 ?
          colors[1] : ranks < 60 ?
            colors[2] : ranks < 80 ?
              colors[3] : ranks < 90 ?
                colors[4] : colors[5];
    },
    sideBottomColor: function (index, feature) {
      var ranks = feature.coordinates[0].properties.value ?? 0
      return ranks < 10 ?
        colors[0] : ranks < 30 ?
          colors[1] : ranks < 60 ?
            colors[2] : ranks < 80 ?
              colors[3] : ranks < 90 ?
                colors[4] : colors[5];
    }
  })

  loca.add(hLayer);

  hLayer.id = 'producationLayer'
  layerManger.add(hLayer)
}

// 加载无人机
function getDroneModel() {
  return new Promise((resolve) => {

    const loader = new GLTFLoader()
    loader.load('./static/model/drone/drone1.glb', (gltf) => {

      const model = gltf.scene.children[0]
      const size = 10.0
      model.scale.set(size, size, size)

      // 动画
      mixer = new THREE.AnimationMixer(gltf.scene);
      const action = mixer.clipAction(gltf.animations[0])
      action.setEffectiveTimeScale(guiCtrl.mixerPlaySpeed);
      action.play();

      resolve(model)
    })

  })
}




/**
 * 切换图层的显示隐藏状态
 * @param layerId {String} 图层名称
 */
function toggleLayer(layerId) {
  switch (layerId) {
    case 'wx':
      const fn = wxLayer.getVisible() ? 'hide' : 'show'
      wxLayer[fn]()
      break;
    default:
      const layer = layerManger.findLayerById(layerId)
      if (layer) {
        const fn = (layer.visible ?? layer.getVisible()) ? 'hide' : 'show'
        layer[fn]()
      }
      break;
  }
}

/**
 * 切换边缘图层的告警状态
 */
async function toggleInvade() {

  const map = getMap()
  const borderLayer = layerManger.findLayerById('borderLayer')  

  isInvadeMode = !isInvadeMode

  // 入侵检测范围
  let ring = []
  // 入侵者路径
  let invadePath

  // 当前步数
  let invadeStep = 0
  
  if (isInvadeMode) { 
    const borderPath =  await fetchMockData('border.geojson')
    ring = borderPath.features[0].geometry.coordinates[0]
    initInvade()

    invadeClock = setInterval(() => {
      // 更新目标位置
      const pos = invadePath[invadeStep]
      invadeStep = (invadeStep + 1) % invadePath.length
      invadeMarker.setPosition(pos)
      
      // 判断为入侵，边界墙修改颜色
      const color = isInRing(pos, ring) ? '#ff0000' : '#3dfcfc'
      if(borderLayer._color !== color){
        borderLayer.setColor(color)
      }
      
    }, 1000)

  } else {
    clearInvade()
    borderLayer.setColor('#3dfcfc')
  }

  // 创建
  async function initInvade(){
    // 路径
    const {features} = await fetchMockData('invade-path.geojson')
    invadePath = features[0].geometry.coordinates[0]
    // 目标
    invadeMarker = new AMap.Marker({
      content: `<img style="width:30px;" src="./static/icons/ico-invade.png">`,
      anchor: 'bottom-center',
      offset: new AMap.Pixel(-15, -20)
    })
    map.add(invadeMarker)   
  }

  // 销毁
  function clearInvade(){
    clearInterval(invadeClock)
    invadeClock = null
    
    map.remove(invadeMarker)
    invadeMarker = null  
  }

  // 检测是否在范围内
  function isInRing (pos, ring){
    const res = AMap.GeometryUtil.isPointInRing(pos, ring)
    console.log('is in ring ', res)
    return res
  }
}

/**
 * 切换无人机第一人称状态
 */
function toggleDronView() {
  const map = getMap()
  const dronLayer = layerManger.findLayerById('dronLayer')
  const dronPathLayer = layerManger.findLayerById('dronPathLayer')
  const targetValue = isFirstView ? false : true

  if (dronLayer) {
    // 镜头跟随
    dronLayer.setCameraFollow(targetValue)
  }
  if (dronPathLayer) {
    // 显示路径
    dronPathLayer[targetValue ? 'show' : 'hide']()
  }
  map.setZoom(targetValue ? 17.5 : 15, false)

  isFirstView = targetValue
}

// 调节参数
function initGUI() {
  gui = new dat.GUI();
  var lightFolder = gui.addFolder("Directional Light");
  var shadowFolder = gui.addFolder("Shadow Camera");
  var otherFolder = gui.addFolder("Other Setting");

  // 控制光源位置
  lightFolder
    .add(directionalLight.position, "x", 0, 10000)
    .name("Position X");
  lightFolder
    .add(directionalLight.position, "y", 0, 10000)
    .name("Position Y");
  lightFolder
    .add(directionalLight.position, "z", 0, 10000)
    .name("Position Z");
  lightFolder.add(directionalLight, "intensity", 0, 3).name("Intensity");

  // 控制阴影相机参数
  shadowFolder
    .add(directionalLight.shadow.camera, "near", 0, 1)
    .step(0.01)
    .onChange(function (value) {
      directionalLight.shadow.camera.near = value;
      directionalLight.shadow.camera.updateProjectionMatrix();
    });
  shadowFolder
    .add(directionalLight.shadow.camera, "far", 10000, 1000000)
    .step(10)
    .onChange(function (value) {
      directionalLight.shadow.camera.far = value;
      directionalLight.shadow.camera.updateProjectionMatrix();
    });
  shadowFolder
    .add(directionalLight.shadow.camera, "left", -5000, 5000)
    .step(1)
    .onChange(function (value) {
      directionalLight.shadow.camera.left = value;
      directionalLight.shadow.camera.updateProjectionMatrix();
    });
  shadowFolder
    .add(directionalLight.shadow.camera, "right", -5000, 5000)
    .step(1)
    .onChange(function (value) {
      directionalLight.shadow.camera.right = value;
      directionalLight.shadow.camera.updateProjectionMatrix();
    });
  shadowFolder
    .add(directionalLight.shadow.camera, "top", -5000, 5000)
    .step(1)
    .onChange(function (value) {
      directionalLight.shadow.camera.top = value;
      directionalLight.shadow.camera.updateProjectionMatrix();
    });
  shadowFolder
    .add(directionalLight.shadow.camera, "bottom", -5000, 5000)
    .step(1)
    .onChange(function (value) {
      directionalLight.shadow.camera.bottom = value;
      directionalLight.shadow.camera.updateProjectionMatrix();
    });

  otherFolder
    .add(guiCtrl, "mapSize", 2, 2048)
    .step(1)
    .onChange(function (value) {
      directionalLight.shadow.mapSize.width = value;
      directionalLight.shadow.mapSize.height = value;
    });
  otherFolder
    .add(guiCtrl, "mixerPlaySpeed", 0, 10)
    .step(0.1)
    .onChange(function (value) {
      const action = mixer._actions[0]
      action.setEffectiveTimeScale(value);
    });

  lightFolder.open();
  shadowFolder.open();
  otherFolder.open();
}

// 回到中心
function gotoCenter() {
  getMap().setCenter(SETTING.center)
}

// 切换专题
function switchTopic(name) {
  // 专题包含哪些图层id
  const { layers, label } = SETTING.topicMap[name]

  console.log(layers)

  allLayers.forEach(({ name, id }) => {
    const layer = layerManger.findLayerById(id)
    if (!layer) {
      console.log(`${id} 不存在`)
      return
    }
    if (layers.includes(layer.id)) {
      layer.show()
      animateLayer(layer)
    } else {
      layer.hide()
    }
  })
}

/**
 * 给图层的显示增加动画效果
 */
function animateLayer(layer) {
  switch (layer.id) {
    case 'riskLayer':
      layer.addAnimate({
        key: 'height',
        value: [0, 1],
        duration: 2000,
        easing: 'BackOut',
      });
      layer.addAnimate({
        key: 'radius',
        value: [0, 1],
        duration: 2000,
        easing: 'BackOut',
        transform: 1000,
        random: true,
        delay: 5000,
      });
      break;
    case 'producationLayer':
      layer.addAnimate({
        key: 'height',
        value: [0, 1],
        duration: 500,
        easing: 'Linear',
        transform: 500,
        random: true,
        delay: 5 * 1000,
      });
      break;
    default:
      break;
  }
}

</script>

<template>
  <!-- 地图容器 -->
  <div ref="container" class="map-container"></div>
  
  <div class="agriculture-header">
    <div class="header-middle">
      <div class="cn"> 农瞳判官—农作物病虫害智能监测系统</div>
      <div class="en">AgriEye Judge — Intelligent Crop Pest and Disease Monitoring System</div>
    </div>
    <div class="header-left">
      <i class="fas fa-cloud-sun"></i>
      <div class="message">
        <div class="message-content">
          {{ weatherBroadcast }}
        </div>
      </div>
    </div>
    <div class="header-right">
      <span>{{ currentDate }}</span>
      <span>{{ currentTime }}</span>
      <span>{{ currentDay }}</span>
      <span>{{ weather }}</span>
    </div>
  </div>

    <!-- 左侧面板 -->
    <div class="left-panel">
      <div class="panel-section">
        <!-- <div class="chart-panel"> -->
        <!-- <div class="chart-content"> -->
        <AgriculturePanel04 title="设备状态监控" />
        <!-- </div> -->
        <!-- </div> -->
      </div>
      <div class="panel-section">
        <!-- <div class="chart-panel"> -->
          <!-- <div class="panel-header">
            <span class="panel-icon">📈</span>
            <span class="panel-title">产量统计</span>
            <div class="panel-indicator"></div>
          </div> -->
          <!-- <div class="chart-content"> -->
            <AgriculturePanel02 title="产量统计" />
          <!-- </div> -->
        <!-- </div> -->
      </div>
      <div class="panel-section">
        <!-- <div class="chart-panel"> -->
          <!-- <div class="panel-header"> -->
            <!-- <span class="panel-icon">🌱</span> -->
            <!-- <span class="panel-title">作物分布</span> -->
            <!-- <div class="panel-indicator"></div> -->
          <!-- </div> -->
          <!-- <div class="chart-content"> -->
            <AgriculturePanel03 title="环境监测数据" />
          <!-- </div> -->
        <!-- </div> -->
      </div>
    </div>

    <!-- 右侧面板 -->
    <div class="right-panel">
      <div class="panel-section">
        <div class="chart-panel">
          <!-- <div class="panel-header"> -->
            <!-- <span class="panel-icon">🌡️</span> -->
            <!-- <span class="panel-title">环境监测</span> -->
            <div class="panel-indicator"></div>
          <!-- </div> -->
          <!-- <div class="chart-content"> -->
            <!-- <EnvironmentChart title="" /> -->
            <AgriculturePanel01 title="农作物监测统计" />
          <!-- </div> -->
        </div>
      </div>
      <div class="panel-section">
        <div class="chart-panel">
          <!-- <div class="panel-header">
            <span class="panel-icon">⚙️</span>
            <span class="panel-title">设备状态</span>
            <div class="panel-indicator"></div>
          </div> -->
          <!-- <div class="chart-content"> -->
            <AgriculturePanel05 title="实时视频监控" />
          <!-- </div> -->
        </div>
      </div>
      <div class="panel-section">
        <div class="chart-panel">
          <!-- <div class="panel-header">
            <span class="panel-icon">⚠️</span>
            <span class="panel-title">系统预警</span>
            <div class="panel-indicator warning"></div>
          </div> -->
          <!-- <div class="chart-content"> -->
            <AgriculturePanel06 title="预警信息" />
          <!-- </div> -->
        </div>
      </div>
    </div>
    
  <!-- 底部控制面板 -->
  <div class="bottom-controls">
    <!-- 所有按钮居中显示 -->
    <div class="topic-list">
      <div class="item control-item" 
           :class="{ active: controlButtonStates.backToCenter }"
           @click="toggleControlButton('backToCenter')">
        <span class="topic-icon">🏠</span>
        回到中心
      </div>
      <div class="item control-item" 
           :class="{ active: controlButtonStates.boundaryAlert }"
           @click="toggleControlButton('boundaryAlert')">
        <span class="topic-icon">⚠️</span>
        越界告警
      </div>
      <div class="item control-item" 
           :class="{ active: controlButtonStates.dronePatrol }"
           @click="toggleControlButton('dronePatrol')">
        <span class="topic-icon">🚁</span>
        无人机巡航
      </div>

      <div v-for="(item, key) in SETTING.topicMap" :key="key" class="item" @click="switchTopic(key)">
        <span class="topic-icon">{{ getTopicIcon(key) }}</span>
        {{ item.label }}
      </div>
    </div>
  </div>
  
  <!-- 右侧控制面板 (只在大屏隐藏时显示) -->
  <!-- <div class="right-control-panel" v-show="!showDashboard">
    <div class="control-section">
      <h3 class="section-title">🎛️ 控制中心</h3>
      <div class="control-btn" @click="gotoCenter()">🏠 回到中心</div>
      <div class="control-btn" @click="toggleInvade()">⚠️ 越界告警</div>
      <div class="control-btn" @click="toggleDronView()">🚁 无人机巡航</div>
    </div>
    
    <div class="control-section">
      <h3 class="section-title">🗂️ 图层管理</h3>
      <div class="layers-list">
        <div class="layer-item" v-for="(item, index) in allLayers" :key="index" @click="toggleLayer(item.id)">
          <span class="layer-icon">{{ getLayerIcon(item.id) }}</span>
          <span class="layer-name">{{ item.name }}</span>
          <span class="layer-status" :class="{ active: item.visible }">{{ item.visible ? '✓' : '✗' }}</span>
        </div>
      </div>
    </div>
  </div> -->
</template>

<style lang="scss" scoped>
.map-container {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 1;
}

@mixin font-color() {
  background: linear-gradient(0deg, #b9cfff 0%, #fff 99%);
  background-clip: text;
  -webkit-text-fill-color: transparent;
}
@keyframes text-roll {
  0% {
    transform: translateX(100%);
  }
  5% {
    transform: translateX(100%);
  }
  95% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(-100%);
  }
}
@keyframes light-go {
  from {
    left: 500px;
  }
  to {
    left: 1100px;
    opacity: 0;
  }
}
.agriculture-header {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 80px;
  z-index: 10;
  background-image: url(../../src/assets/data/title_bg.png);
  background-color: #01172D;
  background-repeat: no-repeat;
  background-position: center top;
  background-size: 100% 100%;
  &::after {
    position: absolute;
    bottom: -55px;
    left: 500px;
    width: 100%;
    width: 500px;
    height: 100px;
    content: '';
    background-image: url(../../src/assets/data/light_bg.png);
    background-repeat: no-repeat;
    background-size: contain;
    animation: light-go 3s ease-in-out infinite forwards;
  }
  .header-middle {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    overflow-x: hidden;
    font-family: DouYu;
    color: #fff;
    .cn {
      font-size: 30px;
      @include font-color;
    }
    .en {
      position: relative;
      font-size: 10px;
      @include font-color;
    }
  }
  .header-left {
    position: absolute;
    top: 20px;
    left: 30px;
    display: flex;
    grid-gap: 6px;
    align-items: center;
    font-size: 18px;
    color: #fff;
    .message {
      width: 400px;
      overflow: hidden;
      font-size: 16px;
      position: relative;
      .message-content {
        white-space: nowrap;
        display: inline-block;
        animation: text-roll 15s linear infinite;
        @include font-color;
        /* 确保文本从容器右侧开始滚动 */
        transform: translateX(100%);
      }
    }
  }
  .header-right {
    position: absolute;
    top: 20px;
    right: 30px;
    display: flex;
    grid-gap: 20px;
    font-size: 12px;
    color: #fff;
    span {
      position: relative;
      display: flex;
      align-items: center;
      text-shadow: 0 3px 2px #84a8f663;
      @include font-color;
      &:not(:last-child)::after {
        position: absolute;
        right: -10px;
        width: 2px;
        height: 10px;
        content: '';
        background-color: #fff;
        opacity: 0.2;
      }
    }
  }
}
</style>

<style lang="scss" type="text/scss" scoped>
// 3D地图容器
.container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #020c1b 0%, #041836 50%, #07224a 100%);
  overflow: hidden;
  
  // 添加科技感网格背景
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-image: 
      linear-gradient(rgba(0, 183, 255, 0.1) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0, 183, 255, 0.1) 1px, transparent 1px);
    background-size: 50px 50px;
    background-position: center center;
    opacity: 0.2;
    z-index: 0;
  }
  
  // 添加光晕效果
  &::after {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: 100%;
    height: 100%;
    background: radial-gradient(circle at center, rgba(0, 183, 255, 0.1) 0%, transparent 70%);
    transform: translate(-50%, -50%);
    pointer-events: none;
    z-index: 0;
  }
}



// 底部控制面板
.bottom-controls {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 20px;
  z-index: 1001;
  pointer-events: auto;
}

// 右侧控制面板
.right-control-panel {
  position: fixed;
  top: 80px;
  right: 20px;
  width: 280px;
  max-height: calc(100vh - 120px);
  background: linear-gradient(135deg, 
    rgba(2, 12, 27, 0.9) 0%, 
    rgba(4, 24, 54, 0.9) 100%);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(0, 183, 255, 0.3);
  border-radius: 12px;
  padding: 20px;
  z-index: 1000;
  overflow-y: auto;
  box-shadow: 
    0 8px 32px rgba(0, 0, 0, 0.4),
    0 0 20px rgba(0, 183, 255, 0.2);
  animation: slideInRight 0.3s ease-out;
}

@keyframes slideInRight {
  from {
    transform: translateX(100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

.control-section {
  margin-bottom: 24px;
  
  &:last-child {
    margin-bottom: 0;
  }
}

.section-title {
  color: rgba(0, 183, 255, 0.9);
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(0, 183, 255, 0.2);
  display: flex;
  align-items: center;
  gap: 8px;
}

.layers-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.layer-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  background: rgba(0, 183, 255, 0.1);
  border: 1px solid rgba(0, 183, 255, 0.2);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:hover {
    background: rgba(0, 183, 255, 0.2);
    border-color: rgba(0, 183, 255, 0.4);
    transform: translateX(2px);
  }
}

.layer-icon {
  font-size: 14px;
  margin-right: 8px;
}

.layer-name {
  flex: 1;
  color: rgba(255, 255, 255, 0.9);
  font-size: 12px;
  font-weight: 500;
}

.layer-status {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  
  &.active {
    color: #00ff88;
  }
}

.control-btn {
  background: linear-gradient(135deg, 
    rgba(2, 12, 27, 0.8) 0%, 
    rgba(4, 24, 54, 0.8) 100%);
  backdrop-filter: blur(15px);
  -webkit-backdrop-filter: blur(15px);
  border: 1px solid rgba(0, 183, 255, 0.3);
  border-radius: 8px;
  padding: 10px 14px;
  color: rgba(255, 255, 255, 0.9);
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.5px;
  box-shadow: 
    0 2px 8px rgba(0, 0, 0, 0.3),
    0 0 10px rgba(0, 183, 255, 0.2);
  transition: all 0.3s ease;
  white-space: nowrap;
  position: relative;
  overflow: hidden;
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, 
      transparent, 
      rgba(0, 183, 255, 0.2), 
      transparent);
    transition: all 0.5s ease;
  }
}

.control-btn:hover {
  background: linear-gradient(135deg, 
    rgba(0, 183, 255, 0.2) 0%, 
    rgba(0, 119, 255, 0.2) 100%);
  border-color: rgba(0, 183, 255, 0.6);
  transform: translateY(-2px);
  box-shadow: 
    0 4px 12px rgba(0, 0, 0, 0.4),
    0 0 15px rgba(0, 183, 255, 0.4);
  
  &::before {
    left: 100%;
  }
}

// 图层管理下拉面板
.layers-dropdown {
  position: relative;
}

.layers-panel {
  position: absolute;
  bottom: 100%;
  left: 0;
  margin-bottom: 10px;
  background: linear-gradient(135deg, 
    rgba(2, 12, 27, 0.9) 0%, 
    rgba(4, 24, 54, 0.9) 100%);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(0, 183, 255, 0.3);
  border-radius: 10px;
  box-shadow: 
    0 8px 32px rgba(0, 0, 0, 0.4),
    0 0 15px rgba(0, 183, 255, 0.2);
  padding: 12px;
  min-width: 200px;
  max-height: 300px;
  overflow-y: auto;
  
  &::-webkit-scrollbar {
    width: 4px;
  }
  
  &::-webkit-scrollbar-track {
    background: rgba(13, 41, 62, 0.3);
    border-radius: 2px;
  }
  
  &::-webkit-scrollbar-thumb {
    background: rgba(0, 183, 255, 0.6);
    border-radius: 2px;
  }
  
  // 添加网格背景
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-image: 
      linear-gradient(rgba(0, 183, 255, 0.1) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0, 183, 255, 0.1) 1px, transparent 1px);
    background-size: 20px 20px;
    background-position: center center;
    opacity: 0.2;
    z-index: -1;
    border-radius: 10px;
  }
}

.layer-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  color: rgba(255, 255, 255, 0.8);
  cursor: pointer;
  border-radius: 6px;
  transition: all 0.3s ease;
  font-size: 12px;
  position: relative;
  margin-bottom: 4px;
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 0;
    height: 100%;
    background: linear-gradient(90deg, 
      rgba(0, 183, 255, 0.2) 0%, 
      transparent 100%);
    transition: width 0.3s ease;
    border-radius: 6px;
    z-index: -1;
  }
}

.layer-item:hover {
  background: rgba(0, 183, 255, 0.1);
  color: rgba(255, 255, 255, 1);
  transform: translateX(2px);
  
  &::before {
    width: 100%;
  }
}

.layer-icon {
  font-size: 14px;
}

// 可视化大屏覆盖层
.dashboard-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1000;
  padding: 20px;
  box-sizing: border-box;
}

// 主标题样式
.main-header {
  position: relative;
  width: 100%;
  height: 80px;
  background: linear-gradient(135deg, 
    rgba(2, 12, 27, 0.85) 0%, 
    rgba(4, 24, 54, 0.85) 50%, 
    rgba(7, 34, 74, 0.85) 100%);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(0, 183, 255, 0.3);
  border-radius: 16px;
  box-shadow: 
    0 8px 32px rgba(0, 0, 0, 0.4),
    inset 0 1px 0 rgba(0, 183, 255, 0.1),
    0 0 15px rgba(0, 183, 255, 0.2);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 30px;
  margin-bottom: 20px;
  pointer-events: auto;
  overflow: hidden;
  
  // 顶部发光边框
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 2px;
    background: linear-gradient(90deg, 
      transparent 0%, 
      rgba(0, 183, 255, 0.8) 50%, 
      transparent 100%);
    animation: panelGlowHorizontal 4s ease-in-out infinite;
  }
  
  // 科技感网格背景
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-image: 
      linear-gradient(rgba(0, 183, 255, 0.1) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0, 183, 255, 0.1) 1px, transparent 1px);
    background-size: 20px 20px;
    background-position: center center;
    opacity: 0.2;
    z-index: 0;
  }
}

@keyframes shimmer {
  0%, 100% { opacity: 0; }
  50% { opacity: 1; }
}

.header-left {
  display: flex;
  align-items: center;
  z-index: 1;
}

.logo-container {
  display: flex;
  align-items: center;
  gap: 15px;
}

.logo-icon {
  font-size: 40px;
  filter: drop-shadow(0 0 15px rgba(0, 183, 255, 0.8));
  animation: floatAnimation 3s ease-in-out infinite;
  position: relative;
  z-index: 1;
  
  &::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: 50px;
    height: 50px;
    background: radial-gradient(circle, rgba(0, 183, 255, 0.4) 0%, transparent 70%);
    border-radius: 50%;
    transform: translate(-50%, -50%);
    z-index: -1;
    animation: pulseGlow 2s ease-in-out infinite;
  }
}

.logo-text {
  display: flex;
  flex-direction: column;
  position: relative;
  z-index: 1;
}

.main-title {
  font-size: 32px;
  font-weight: 700;
  background: linear-gradient(135deg, #00b7ff, #0077ff, #00d2ff);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 0;
  text-shadow: 0 0 20px rgba(0, 183, 255, 0.5);
  letter-spacing: 1px;
  position: relative;
  
  &::after {
    content: '';
    position: absolute;
    bottom: 0;
    left: 0;
    width: 100%;
    height: 2px;
    background: linear-gradient(90deg, transparent, rgba(0, 183, 255, 0.8), transparent);
    transform: scaleX(0.7);
    transform-origin: center;
  }
}

.subtitle {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
  font-weight: 500;
  margin-top: 2px;
  letter-spacing: 1px;
  position: relative;
  padding-left: 10px;
  
  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    width: 4px;
    height: 4px;
    background: #00b7ff;
    border-radius: 50%;
    transform: translateY(-50%);
    box-shadow: 0 0 8px rgba(0, 183, 255, 0.8);
  }
}

.header-center {
  flex: 1;
  display: flex;
  justify-content: center;
  z-index: 1;
}

.status-indicators {
  display: flex;
  gap: 30px;
  align-items: center;
}

.status-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: linear-gradient(135deg, 
    rgba(2, 12, 27, 0.7) 0%, 
    rgba(4, 24, 54, 0.7) 100%);
  border: 1px solid rgba(0, 183, 255, 0.3);
  border-radius: 10px;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, 
      transparent, 
      rgba(0, 183, 255, 0.2), 
      transparent);
    transition: all 0.5s ease;
  }
  
  &:hover {
    background: rgba(0, 183, 255, 0.1);
    border-color: rgba(0, 183, 255, 0.5);
    transform: translateY(-2px);
    box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
    
    &::before {
      left: 100%;
    }
  }
}

.status-icon {
  font-size: 16px;
  filter: drop-shadow(0 0 5px rgba(0, 183, 255, 0.8));
  animation: floatAnimation 3s ease-in-out infinite;
}

.status-text {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.9);
  font-weight: 500;
  letter-spacing: 0.5px;
  position: relative;
  
  &::after {
    content: '';
    position: absolute;
    bottom: -2px;
    left: 0;
    width: 100%;
    height: 1px;
    background: linear-gradient(90deg, rgba(0, 183, 255, 0.8), transparent);
    transform: scaleX(0);
    transform-origin: left;
    transition: transform 0.3s ease;
  }
}

.status-item:hover .status-text::after {
  transform: scaleX(1);
}

.header-right {
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 15px;
  min-width: 300px;
  justify-content: flex-end;
}

.current-time {
  background: linear-gradient(135deg, rgba(0, 183, 255, 0.15), rgba(0, 119, 255, 0.15));
  border: 1px solid rgba(0, 183, 255, 0.4);
  border-radius: 12px;
  padding: 12px 24px;
  color: rgba(255, 255, 255, 0.95);
  font-size: 14px;
  text-align: center;
  font-weight: 600;
  letter-spacing: 1px;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  box-shadow: 
    0 4px 15px rgba(0, 0, 0, 0.2),
    0 0 10px rgba(0, 183, 255, 0.3);
  text-shadow: 0 0 5px rgba(0, 183, 255, 0.5);
  position: relative;
  overflow: hidden;
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-image: 
      linear-gradient(rgba(0, 183, 255, 0.1) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0, 183, 255, 0.1) 1px, transparent 1px);
    background-size: 10px 10px;
    background-position: center center;
    opacity: 0.3;
    z-index: -1;
  }
  
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, 
      transparent, 
      rgba(0, 183, 255, 0.2), 
      transparent);
    animation: panelGlowHorizontal 4s ease-in-out infinite;
  }
}

// 固定的大屏切换按钮容器
.dashboard-toggle-fixed {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 2000;
  display: flex;
  align-items: center;
  gap: 15px;
  pointer-events: auto;
}

// 内联大屏切换按钮
.dashboard-toggle-inline {
  position: relative;
}

.toggle-icon {
  font-size: 16px;
}

.toggle-text {
  white-space: nowrap;
}

.toggle-btn-inline {
  backdrop-filter: blur(15px);
  -webkit-backdrop-filter: blur(15px);
  border-radius: 10px;
  padding: 12px 16px;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-weight: 600;
  font-size: 13px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  white-space: nowrap;
  position: relative;
  overflow: hidden;
  min-width: 120px;
  
  &::before {
    content: '';
    position: absolute;
    top: -50%;
    left: -50%;
    width: 200%;
    height: 200%;
    opacity: 0;
    transition: opacity 0.3s ease;
  }
  
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, 
      transparent, 
      rgba(255, 255, 255, 0.2), 
      transparent);
    transition: all 0.5s ease;
  }
}



// 隐藏大屏状态（显示大屏按钮）
.dashboard-toggle-fixed .toggle-btn-inline {
  background: linear-gradient(135deg, rgba(0, 183, 255, 0.8), rgba(0, 119, 255, 0.8));
  border: 2px solid rgba(0, 183, 255, 0.3);
  box-shadow: 
    0 4px 16px rgba(0, 0, 0, 0.3),
    0 0 20px rgba(0, 183, 255, 0.3);
    
  &::before {
    background: radial-gradient(circle, rgba(0, 183, 255, 0.3) 0%, transparent 70%);
  }
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 
      0 6px 20px rgba(0, 0, 0, 0.4),
      0 0 30px rgba(0, 183, 255, 0.5);
    border-color: rgba(0, 183, 255, 0.6);
    
    &::before {
      opacity: 1;
    }
    
    &::after {
      left: 100%;
    }
  }
}

// 当大屏显示时的橙色样式
.dashboard-toggle-fixed.dashboard-showing .toggle-btn-inline {
  background: linear-gradient(135deg, rgba(255, 83, 0, 0.8), rgba(255, 119, 0, 0.8));
  border: 2px solid rgba(255, 83, 0, 0.3);
  box-shadow: 
    0 4px 16px rgba(0, 0, 0, 0.3),
    0 0 20px rgba(255, 83, 0, 0.3);
    
  &::before {
    background: radial-gradient(circle, rgba(255, 83, 0, 0.3) 0%, transparent 70%);
  }
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 
      0 6px 20px rgba(0, 0, 0, 0.4),
      0 0 30px rgba(255, 83, 0, 0.5);
    border-color: rgba(255, 83, 0, 0.6);
    
    &::before {
      opacity: 1;
    }
    
    &::after {
      left: 100%;
    }
  }
}

// 左右面板布局
.left-panel, .right-panel {
  position: fixed;
  width: 400px;
  height: calc(100vh - 110px);
  z-index: 1000;
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 10px 0px;
  // overflow-y: auto;
  
  &::-webkit-scrollbar {
    width: 4px;
  }
  
  &::-webkit-scrollbar-track {
    background: rgba(13, 41, 62, 0.3);
    border-radius: 2px;
  }
  
  &::-webkit-scrollbar-thumb {
    background: rgba(0, 183, 255, 0.6);
    border-radius: 2px;
  }
  
  // // 添加玻璃态效果
  // backdrop-filter: blur(10px);
  // -webkit-backdrop-filter: blur(10px);
}

.left-panel {
  left: 0;
}

.right-panel {
  right: 0;
}

.panel-section {
  margin-bottom: 10px;
}

// 图表面板样式
.chart-panel {
  width: 100%;
  background: linear-gradient(135deg, 
    rgba(2, 12, 27, 0.8) 0%, 
    rgba(4, 24, 54, 0.8) 50%, 
    rgba(7, 34, 74, 0.8) 100%);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(0, 183, 255, 0.3);
  border-radius: 12px;
  box-shadow: 
    0 8px 32px rgba(0, 0, 0, 0.4),
    inset 0 1px 0 rgba(0, 183, 255, 0.1),
    0 0 15px rgba(0, 183, 255, 0.2);
  overflow: hidden;
  position: relative;
  transition: all 0.3s ease;
  
  &:hover {
    transform: translateY(-3px);
    box-shadow: 
      0 12px 40px rgba(0, 0, 0, 0.5),
      inset 0 1px 0 rgba(0, 183, 255, 0.2),
      0 0 20px rgba(0, 183, 255, 0.3);
  }
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 2px;
    background: linear-gradient(90deg, 
      transparent 0%, 
      rgba(0, 183, 255, 0.8) 50%, 
      transparent 100%);
    pointer-events: none;
    animation: panelGlowHorizontal 4s ease-in-out infinite;
  }
  
  &::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 2px;
    background: linear-gradient(180deg, 
      transparent 0%, 
      rgba(0, 183, 255, 0.8) 50%, 
      transparent 100%);
    pointer-events: none;
    animation: panelGlowVertical 4s ease-in-out infinite;
    animation-delay: 2s;
  }
}

@keyframes panelGlowHorizontal {
  0%, 100% { opacity: 0; transform: translateX(-100%); }
  50% { opacity: 1; transform: translateX(100%); }
}

@keyframes panelGlowVertical {
  0%, 100% { opacity: 0; transform: translateY(-100%); }
  50% { opacity: 1; transform: translateY(100%); }
}

@keyframes floatAnimation {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-5px); }
}

@keyframes pulseGlow {
  0%, 100% { box-shadow: 0 0 5px rgba(0, 183, 255, 0.5); }
  50% { box-shadow: 0 0 20px rgba(0, 183, 255, 0.8); }
}

@keyframes rotateData {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.panel-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 20px;
  background: linear-gradient(90deg, 
    rgba(0, 183, 255, 0.15) 0%, 
    rgba(0, 183, 255, 0.05) 100%);
  border-bottom: 1px solid rgba(0, 183, 255, 0.3);
  position: relative;
  z-index: 1;
  
  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 4px;
    background: rgba(0, 183, 255, 0.8);
    box-shadow: 0 0 10px rgba(0, 183, 255, 0.8);
  }
}

.panel-icon {
  font-size: 18px;
  filter: drop-shadow(0 0 8px rgba(0, 183, 255, 0.8));
  animation: floatAnimation 3s ease-in-out infinite;
}

.panel-title {
  font-size: 16px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.95);
  text-shadow: 0 0 10px rgba(0, 183, 255, 0.5);
  letter-spacing: 1px;
  position: relative;
  
  &::after {
    content: '';
    position: absolute;
    bottom: -4px;
    left: 0;
    width: 100%;
    height: 1px;
    background: linear-gradient(90deg, 
      rgba(0, 183, 255, 0.8) 0%, 
      transparent 100%);
    transform-origin: left;
    transform: scaleX(0.3);
    transition: transform 0.3s ease;
  }
}

.chart-panel:hover .panel-title::after {
  transform: scaleX(1);
}

.panel-indicator {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #00b7ff;
  box-shadow: 0 0 10px rgba(0, 183, 255, 0.8);
  margin-left: auto;
  position: relative;
  animation: pulseGlow 2s ease-in-out infinite;
  
  &::before {
    content: '';
    position: absolute;
    top: -4px;
    left: -4px;
    right: -4px;
    bottom: -4px;
    border-radius: 50%;
    border: 1px solid rgba(0, 183, 255, 0.4);
    animation: rotateData 4s linear infinite;
  }
  
  &.warning {
    background: #ff4757;
    box-shadow: 0 0 10px rgba(255, 71, 87, 0.8);
    
    &::before {
      border-color: rgba(255, 71, 87, 0.4);
    }
  }
}

.chart-content {
  height: 300px;
  position: relative;
  z-index: 1;
  padding: 15px 10px 10px 10px;
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: radial-gradient(circle at 50% 50%, 
      rgba(0, 183, 255, 0.05) 0%, 
      transparent 70%);
    pointer-events: none;
    z-index: -1;
  }
  
  // 添加网格背景
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-image: 
      linear-gradient(rgba(0, 183, 255, 0.1) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0, 183, 255, 0.1) 1px, transparent 1px);
    background-size: 20px 20px;
    background-position: center center;
    opacity: 0.3;
    pointer-events: none;
    z-index: -1;
  }
}



// 右侧控制区域
.right-control-area {
  position: fixed;
  right: 20px;
  top: 20px;
  width: 240px;
  height: calc(100vh - 40px);
  display: flex; 
  flex-direction: column;
  gap: 20px;
  z-index: 2000;
  padding: 20px;
  background: linear-gradient(135deg, rgba(33, 33, 33, 0.95), rgba(66, 66, 66, 0.95));
  backdrop-filter: blur(20px);
  border: 1px solid rgba(76, 175, 80, 0.3);
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  overflow-y: auto;
}

// 控制工具栏
.tool {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;

  .btn {
    padding: 12px 16px;
    background: linear-gradient(135deg, rgba(76, 175, 80, 0.1), rgba(139, 195, 74, 0.1));
    border: 1px solid rgba(76, 175, 80, 0.3);
    border-radius: 10px;
    color: rgba(255, 255, 255, 0.9);
    cursor: pointer;
    text-align: center;
    font-size: 13px;
    font-weight: 600;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    backdrop-filter: blur(10px);
    white-space: nowrap;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    width: 100%;

    &:hover {
      background: linear-gradient(135deg, rgba(76, 175, 80, 0.3), rgba(139, 195, 74, 0.3));
      border-color: rgba(76, 175, 80, 0.6);
      color: #fff;
      box-shadow: 0 4px 15px rgba(76, 175, 80, 0.4);
      transform: translateY(-1px);
    }
  }
}

// 图层管理面板
.layers-list {
  background: linear-gradient(135deg, rgba(33, 33, 33, 0.95), rgba(66, 66, 66, 0.95));
  border: 1px solid rgba(76, 175, 80, 0.3);
  border-radius: 16px;
  backdrop-filter: blur(20px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  width: 100%;

  &:hover {
    border-color: rgba(76, 175, 80, 0.6);
    box-shadow: 0 12px 40px rgba(76, 175, 80, 0.2);
  }

  &-h {
    padding: 14px 16px;
    background: linear-gradient(135deg, rgba(76, 175, 80, 0.9), rgba(139, 195, 74, 0.9));
    color: white;
    font-weight: 700;
    font-size: 13px;
    text-align: center;
    text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }

  &-b {
    padding: 6px 0;
    
    li {
      padding: 10px 16px;
      color: rgba(255, 255, 255, 0.9);
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      border-left: 3px solid transparent;
      display: flex;
      align-items: center;
      gap: 8px;

      &:hover {
        background: linear-gradient(135deg, rgba(76, 175, 80, 0.2), rgba(139, 195, 74, 0.2));
        border-left-color: rgba(76, 175, 80, 0.8);
        color: #fff;
        transform: translateX(4px);
        box-shadow: inset 0 0 20px rgba(76, 175, 80, 0.1);
      }
    }
  }

  &.dashboard-hidden {
    right: 380px;
  }
}

// 主题切换面板
.topic-list {
  position: fixed;
  bottom: 30px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 12px;
  z-index: 1300;
  background: rgba(0, 150, 255, 0.15);
  padding: 15px 20px;
  border-radius: 25px;
  border: 1px solid #0096ff;
  backdrop-filter: blur(20px);
  box-shadow: 0 0 30px rgba(0, 150, 255, 0.1), 0 8px 32px rgba(0, 0, 0, 0.4);

  .item {
    padding: 12px 10px;
    background: rgba(0, 150, 255, 0.2);
    border: 1px solid #0096ff;
    border-radius: 20px;
    cursor: pointer;
    color: rgba(255, 255, 255, 0.9);
    font-size: 12px;
    font-weight: 600;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    backdrop-filter: blur(10px);
    min-width: 90px;
    text-align: center;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;

    &:hover {
      background: rgba(0, 150, 255, 0.4);
      border-color: #00ccff;
      color: #fff;
      transform: translateY(-3px);
      box-shadow: 0 0 25px rgba(0, 204, 255, 0.6), 0 6px 25px rgba(0, 150, 255, 0.4);
    }
    
    &.control-item {
      background: rgba(0, 150, 255, 0.1);
      border: 1px solid rgba(0, 150, 255, 0.4);
      opacity: 0.8;
      
      &:hover {
        background: rgba(0, 150, 255, 0.25);
        border-color: #0096ff;
        opacity: 1;
        box-shadow: 0 0 15px rgba(0, 150, 255, 0.4);
      }
      
      &.active {
        background: rgba(0, 150, 255, 0.35);
        border-color: #00ccff;
        opacity: 1;
        box-shadow: 0 0 25px rgba(0, 204, 255, 0.7), inset 0 0 10px rgba(0, 150, 255, 0.3);
        
        &:hover {
          background: rgba(0, 150, 255, 0.45);
          box-shadow: 0 0 30px rgba(0, 204, 255, 0.8), inset 0 0 15px rgba(0, 150, 255, 0.4);
        }
      }
    }
  }
}

// 响应式设计
@media (max-width: 1600px) {
  .dashboard-overlay {
    padding: 15px;
  }
  
  .main-header {
    height: 70px;
    padding: 0 25px;
  }
  
  .main-title {
    font-size: 28px;
  }
  
  .logo-icon {
    font-size: 35px;
  }
  
  .status-indicators {
    gap: 20px;
  }
  
  .left-panel, .right-panel {
    width: 280px;
    top: 105px;
  }
  
  .right-control-area {
    width: 200px;
  }
}

@media (max-width: 1400px) {
  .dashboard-overlay {
    padding: 12px;
  }
  
  .main-header {
    height: 65px;
    padding: 0 20px;
  }
  
  .main-title {
    font-size: 26px;
  }
  
  .logo-icon {
    font-size: 32px;
  }
  
  .status-indicators {
    gap: 15px;
  }
  
  .status-item {
    padding: 6px 12px;
  }
  
  .status-text {
    font-size: 11px;
  }
  
  .left-panel, .right-panel {
    width: 260px;
    top: 87px;
    padding: 0 12px;
  }
  
  .chart-panel {
    height: 260px;
  }
  
  .right-control-area {
    width: 180px;
    padding: 12px;
  }
}

@media (max-width: 1200px) {
  .dashboard-overlay {
    padding: 10px;
  }
  
  .main-header {
    height: 60px;
    padding: 0 15px;
  }
  
  .main-title {
    font-size: 24px;
  }
  
  .logo-icon {
    font-size: 28px;
  }
  
  .subtitle {
    font-size: 12px;
  }
  
  .status-indicators {
    gap: 12px;
  }
  
  .status-item {
    padding: 5px 10px;
  }
  
  .status-text {
    font-size: 10px;
  }
  
  .current-time {
    font-size: 12px;
    padding: 8px 15px;
  }
  
  .left-panel, .right-panel {
    width: 240px;
    top: 80px;
    padding: 0 10px;
    gap: 12px;
  }
  
  .chart-panel {
    height: 240px;
  }
  
  .panel-header {
    padding: 12px 15px;
  }
  
  .panel-title {
    font-size: 14px;
  }
  
  .right-control-area {
    width: 160px;
    padding: 10px;
  }
}

@media (max-width: 1024px) {
  .dashboard-overlay {
    padding: 8px;
  }
  
  .main-header {
    height: 55px;
    padding: 0 12px;
  }
  
  .main-title {
    font-size: 22px;
  }
  
  .logo-icon {
    font-size: 26px;
  }
  
  .logo-container {
    gap: 10px;
  }
  
  .status-indicators {
    gap: 8px;
  }
  
  .status-item {
    padding: 4px 8px;
  }
  
  .status-text {
    font-size: 9px;
  }
  
  .current-time {
    font-size: 11px;
    padding: 6px 20px;
  }
  
  .left-panel, .right-panel {
    width: 220px;
    top: 73px;
    padding: 0 8px;
    gap: 10px;
  }
  
  .chart-panel {
    height: 220px;
  }
  
  .panel-header {
    padding: 10px 12px;
  }
  
  .panel-title {
    font-size: 13px;
  }
  
  .panel-icon {
    font-size: 16px;
  }
  
  .chart-content {
    padding: 0;
  }
  
  .right-control-area {
    width: 140px;
    padding: 8px;
    gap: 12px;
  }
}

@media (max-width: 768px) {
  .dashboard-overlay {
    padding: 5px;
  }
  
  .main-header {
    height: 50px;
    padding: 0 10 px;
    margin-bottom: 10px;
  }
  
  .header-center {
    display: none; // 隐藏中间状态指示器
  }
  
  .main-title {
    font-size: 20px;
  }
  
  .logo-icon {
    font-size: 24px;
  }
  
  .subtitle {
    font-size: 10px;
  }
  
  .current-time {
    font-size: 10px;
    padding: 5px 10px;
  }
  
  .left-panel {
    left: -200px;
    transition: left 0.3s ease;
    
    &.mobile-show {
      left: 0;
    }
  }
  
  .right-panel {
    right: -200px;
    transition: right 0.3s ease;
    
    &.mobile-show {
      right: 0;
    }
  }
  
  .left-panel, .right-panel {
    width: 200px;
    top: 65px;
    padding: 0 8px;
    gap: 8px;
    background: rgba(15, 32, 39, 0.98);
    backdrop-filter: blur(20px);
  }
  
  .chart-panel {
    height: 180px;
  }
  
  .panel-header {
    padding: 8px 10px;
  }
  
  .panel-title {
    font-size: 12px;
  }
  
  .panel-icon {
    font-size: 14px;
  }
  
  .chart-content {
    padding: 8px;
  }
  
  .right-control-area {
    position: fixed;
    top: 60px;
    right: 5px;
    width: 120px;
    padding: 6px;
    gap: 8px;
    
    .toggle-btn {
      padding: 8px 10px;
      font-size: 10px;
    }
    
    .tool .btn {
      padding: 6px 8px;
      font-size: 9px;
    }
    
    .layers-list {
      &-h {
        padding: 8px 10px;
        font-size: 10px;
      }
      
      &-b li {
        padding: 6px 10px;
        font-size: 9px;
      }
    }
  }
  
  .topic-list {
    bottom: 10px;
    padding: 10px 15px;
    
    .item {
      padding: 8px 12px;
      font-size: 11px;
      min-width: 60px;
    }
  }
}
</style>
<style lang="scss" type="text/scss">
.amap-info-window {
  width: 150px;
  background: #fff;
  border-radius: 3px;
  padding: 3px 7px;
  box-shadow: 0 2px 6px 0 rgba(114, 124, 245, .5);
  position: relative;
  font-size: 12px;

  p {
    line-height: 1.6em;
  }
}
</style>