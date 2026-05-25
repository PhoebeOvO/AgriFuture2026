<script setup>
import { getMap, initMap } from '@/utils/mainMap2.js'
import { fetchMockData } from '@/utils/mock.js'
import GLlayer from '#/gl-layers/lib/index.mjs'
import * as THREE from 'three'
import CropLayer from '@/components/map/cropLayer.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as dat from 'dat.gui'
import AgricultureDetail from './data/AgricultureDetail.vue'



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

// 图层管理是否收起
const isLayerListCollapsed = ref(true)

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

const allLayers = ref([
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
])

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

const clockText = ref('')
let clockTimer = null

function updateClock() {
  const now = new Date()
  const date = now.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
  const time = now.toLocaleTimeString('zh-CN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
  const weekday = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][now.getDay()]
  clockText.value = `${date} ${time} ${weekday}`
}


onMounted(async () => {
  updateClock()
  clockTimer = window.setInterval(updateClock, 1000)
  await init()
  // await getPointsData()
  await initLayers()
  animateFn()
  // initGUI()
})

onBeforeUnmount(() => {
  if (clockTimer) {
    window.clearInterval(clockTimer)
    clockTimer = null
  }
})

var wxLayer

// 初始化地图
async function init() {
  const map = await initMap({
    viewMode: '3D',
    dom: container.value,
    showBuildingBlock: false,
    center: SETTING.center,
    zoom: 15.5,
    pitch: 42.0,
    rotation: 4.9,
    mapStyle: 'amap://styles/light',
    skyColor: '#c8edff',
    zooms: [10, 20] // 允许缩放的范围，避免无限放大或缩小
  })

  // 限制拖拽范围，防止飞出农场区域
  const bounds = map.getBounds();
  if (bounds) {
    // 稍微扩大一点农场中心范围作为限制
    const farmCenter = new AMap.LngLat(SETTING.center[0], SETTING.center[1]);
    // 允许在中心点周围约 2km 范围内移动
    const limitBounds = new AMap.Bounds(
      [SETTING.center[0] - 0.05, SETTING.center[1] - 0.05],
      [SETTING.center[0] + 0.05, SETTING.center[1] + 0.05]
    );
    map.setLimitBounds(limitBounds);
  }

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

  layer.on('tick', (e) => {
    if (isFirstView) {
      map.setCenter(e.lnglat)
      map.setRotation(e.rotation)
    }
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
 * 初始化建筑图层
 */
async function initBuildingLayer() {
  const map = getMap()

  const layer = new TilesLayer({
    id: 'buildingLayer',
    title: '村居建筑图层',
    alone: SETTING.alone,
    map,
    center: [113.531905, 22.737473], //重新调校后的中心
    zooms: [4, 30],
    interact: false,
    // tilesURL: 'http://localhost:9003/model/twQ1mVSwQ/tileset.0.json', // 村居 Cesiumlab
    tilesURL: './static/3dtiles/all/tileset.0.json', // 村居 工程内
    // altitude: 5,
    needShadow: true
  })
  layerManger.add(layer)

  layer.on('complete', ({ scene, renderer }) => {
    // 调整模型的亮度
    const aLight = new THREE.AmbientLight(0xffffff, 0.5)
    scene.add(aLight)

    const {
      lightPositionX,
      lightPositionY,
      lightPositionZ,
      cameraNear,
      caremaFar,
      cameraLeft,
      cameraRight,
      cameraTop,
      cameraBottom,
      mapSize,
      planeMaterialOpacity,
      intetity
    } = guiCtrl;

    // 平行光,增加投影
    var dLight = new THREE.DirectionalLight(0xffffff, intetity);
    dLight.position.set(lightPositionX, lightPositionY, lightPositionZ);
    dLight.castShadow = true; // 开启阴影投射
    dLight.shadow.mapSize.width = mapSize; // 增加阴影分辨率
    dLight.shadow.mapSize.height = mapSize;
    dLight.shadow.camera.near = cameraNear;
    dLight.shadow.camera.far = caremaFar;
    dLight.shadow.camera.left = cameraLeft;
    dLight.shadow.camera.right = cameraRight;
    dLight.shadow.camera.top = cameraTop;
    dLight.shadow.camera.bottom = cameraBottom;
    dLight.shadow.bias = -0.0001; // 负值将阴影稍微向外偏移
    scene.add(dLight);
    directionalLight = dLight
    // const helper = new THREE.DirectionalLightHelper(dLight, 500);
    // scene.add(helper);

    // 立方体阴影
    // const geometry = new THREE.BoxGeometry( 100, 100, 100 ); 
    // const material = new THREE.MeshStandardMaterial( {color: 0xffffff} ); 
    // const cube = new THREE.Mesh( geometry, material );  
    // cube.castShadow = true; // 启用阴影投射
    // cube.receiveShadow = true; // 接收阴影 
    // cube.position.z = 50;
    // scene.add( cube );

    // 平面阴影
    const geometry1 = new THREE.PlaneGeometry(5000, 5000);
    const material1 = new THREE.ShadowMaterial({ opacity: 1.0 })
    // const material1 = new THREE.MeshStandardMaterial({
    //   color:0xfcfcfc,
    // });

    const plane = new THREE.Mesh(geometry1, material1);
    plane.position.z = 0;
    plane.receiveShadow = true;
    scene.add(plane);

  })

}


/**
 * 切换图层的显示隐藏状态
 * @param layerId {String} 图层名称
 */
function toggleLayer(layerId) {
  // 更新 allLayers 的状态
  const layerInfo = allLayers.value.find(l => l.id === layerId)
  if (layerInfo) {
    layerInfo.visible = !layerInfo.visible
  }

  switch (layerId) {
    case 'wx':
      const fn = wxLayer.getVisible() ? 'hide' : 'show'
      wxLayer[fn]()
      break;
    default:
      const layer = layerManger.findLayerById(layerId)
      if (layer) {
        const isVisible = (layer.visible ?? layer.getVisible())
        const fn = isVisible ? 'hide' : 'show'
        layer[fn]()
      }
      break;
  }
}

const isInvadeRunning = ref(false)
const isDroneRunning = ref(false)

const invadeStatusText = ref('')

/**
 * 切换边缘图层的告警状态
 */
async function toggleInvade() {

  const map = getMap()
  const borderLayer = layerManger.findLayerById('borderLayer')  

  isInvadeMode = !isInvadeMode
  isInvadeRunning.value = isInvadeMode

  // 入侵检测范围
  let ring = []
  // 入侵者路径
  let invadePath

  // 当前步数
  let invadeStep = 0
  
  if (isInvadeMode) { 
    const borderPath =  await fetchMockData('border.geojson')
    ring = borderPath.features[0].geometry.coordinates[0]
    await initInvade()

    invadeClock = setInterval(() => {
      // 更新目标位置
      const pos = invadePath[invadeStep]
      invadeStep = (invadeStep + 1) % invadePath.length
      invadeMarker.setPosition(pos)
      
      // 判断为入侵，边界墙修改颜色
      const isInside = isInRing(pos, ring)
      const color = isInside ? '#ff0000' : '#3dfcfc'
      
      if(isInside) {
        invadeStatusText.value = '检测到不明物体越界！'
      } else {
        invadeStatusText.value = '正在监控边界安全...'
      }

      if(borderLayer._color !== color){
        borderLayer.setColor(color)
      }
      
    }, 1000)

  } else {
    clearInvade()
    borderLayer.setColor('#3dfcfc')
    invadeStatusText.value = ''
  }

  // 创建
  async function initInvade(){
    // 路径
    const {features} = await fetchMockData('invade-path.geojson')
    invadePath = features[0].geometry.coordinates[0]
    // 目标
    invadeMarker = new AMap.Marker({
      content: `<div class="invade-marker-wrap">
                  <div class="invade-pulse"></div>
                  <img style="width:40px;position:relative;z-index:2;" src="./static/icons/ico-invade.png">
                </div>`,
      anchor: 'bottom-center',
      offset: new AMap.Pixel(0, 0)
    })
    map.add(invadeMarker)   
    // 自动平移到入侵发生地
    map.panTo(invadePath[0])
  }

  // 销毁
  function clearInvade(){
    clearInterval(invadeClock)
    invadeClock = null
    
    if (invadeMarker) {
      map.remove(invadeMarker)
      invadeMarker = null  
    }
  }

  // 检测是否在范围内
  function isInRing (pos, ring){
    const res = AMap.GeometryUtil.isPointInRing(pos, ring)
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
  
  if (targetValue) {
    map.setPitch(60, false)
    map.setZoom(18, false)
  } else {
    map.setPitch(42, false)
    map.setZoom(15.5, false)
  }

  isFirstView = targetValue
  isDroneRunning.value = isFirstView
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
  const map = getMap()
  map.setZoomAndCenter(15.5, SETTING.center, false)
  map.setPitch(42, false)
  map.setRotation(4.9, false)
}

const currentTopic = ref('')
const isDetailVisible = ref(false)

// 切换专题
function switchTopic(name) {
  if (currentTopic.value === name) {
    // 再次点击同一个按钮，收起详细信息
    isDetailVisible.value = false
    currentTopic.value = ''
    return
  }

  currentTopic.value = name
  isDetailVisible.value = true
  
  // 专题包含哪些图层id
  const { layers, label } = SETTING.topicMap[name]

  console.log(layers)

  allLayers.value.forEach((item) => {
    const { id } = item
    const layer = layerManger.findLayerById(id)
    if (!layer) {
      console.log(`${id} 不存在`)
      return
    }
    if (layers.includes(id)) {
      item.visible = true
      layer.show()
      animateLayer(layer)
    } else {
      item.visible = false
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
  <div ref="container" class="container"></div>

  <div class="dashboard-shell">
    <div class="top-title">智慧农业大数据展示</div>
    <div class="time-panel">
      <span class="time-label">实时数据</span>
      <span class="time-value">{{ clockText }}</span>
    </div>
    <a class="back-link" href="http://localhost:3000/farm-center">返回</a>

    <aside class="side-panel side-panel-left">
      <!-- 农业监控总览 -->
      <section class="panel-card">
        <div class="panel-title">农业监控总览</div>
        <div class="hero-card-body">
          <div class="hero-ring">
            <div class="hero-ring-inner">
              <strong>18</strong>
              <span>巡检正常</span>
            </div>
          </div>
          <div class="hero-metrics">
            <div class="metric-row"><span>设备在线率</span><strong>96%</strong></div>
            <div class="metric-row"><span>风险预警数</span><strong class="accent-warn">03</strong></div>
            <div class="metric-row"><span>无人机状态</span><strong class="accent-good">巡航中</strong></div>
            <div class="metric-row"><span>土壤健康度</span><strong>89%</strong></div>
          </div>
        </div>
      </section>

      <!-- 安全巡检趋势 -->
      <section class="panel-card">
        <div class="panel-title">安全巡检趋势</div>
        <div class="trend-chart">
          <div class="trend-fill trend-fill-a"></div>
          <div class="trend-fill trend-fill-b"></div>
          <div class="trend-grid"></div>
        </div>
        <div class="chart-xaxis">
          <span>周一</span><span>周三</span><span>周五</span><span>周日</span>
        </div>
      </section>

      <!-- 重点区域作业统计 -->
      <section class="panel-card">
        <div class="panel-title">重点区域作业统计</div>
        <div class="bar-chart">
          <div class="bar-group" v-for="item in ['A区','B区','C区','D区','E区']" :key="item">
            <div class="bar-stack">
              <span class="bar bar-blue" :style="{ height: '65%' }"></span>
              <span class="bar bar-green" :style="{ height: '35%' }"></span>
            </div>
            <label>{{ item }}</label>
          </div>
        </div>
      </section>
    </aside>

    <aside class="side-panel side-panel-right">
      <!-- 农业产值分析 -->
      <section class="panel-card">
        <div class="panel-title">农业产值分析</div>
        <div class="analysis-list">
          <div class="analysis-row" v-for="item in [['园区总产值','950 万元'],['种植面积','430 亩'],['作业效率','87%'],['投入产出比','1 : 3.6'],['设备利用率','91%']]" :key="item[0]">
            <span>{{ item[0] }}</span>
            <strong>{{ item[1] }}</strong>
          </div>
        </div>
        <div class="mini-donut-wrap">
          <div class="mini-donut"><div class="mini-donut-inner">增收<br />12%</div></div>
          <div class="mini-legend">
            <div><span class="dot dot-blue"></span> 智能灌溉</div>
            <div><span class="dot dot-cyan"></span> 精准施肥</div>
            <div><span class="dot dot-green"></span> 无人机巡航</div>
          </div>
        </div>
      </section>

      <!-- 产量统计图 -->
      <section class="panel-card">
        <div class="panel-title">产量统计图</div>
        <div class="line-chart">
          <div class="line-chart-curve"></div>
          <div class="line-chart-grid"></div>
        </div>
        <div class="chart-xaxis small">
          <span>04/10</span><span>04/12</span><span>04/14</span><span>04/16</span>
        </div>
      </section>

      <!-- 实时告警信息 -->
      <section class="panel-card warning-card">
        <div class="panel-title">实时告警信息</div>
        <div class="warning-list">
          <div class="warning-item" v-for="item in ['东南角围栏出现越界告警，建议立即核查。','2 号泵站水压偏低，请安排检修。']" :key="item">
            <span class="warning-icon">!</span>
            <p>{{ item }}</p>
          </div>
        </div>
      </section>
    </aside>

    <!-- 中心放大详细信息面板 -->
    <Transition name="fade-scale">
      <div class="center-detail-overlay" v-if="isDetailVisible">
        <AgricultureDetail :topic="currentTopic" @close="switchTopic(currentTopic)" />
      </div>
    </Transition>
  </div>

  <div class="tool tool-pill">
    <div class="btn" @click="gotoCenter()">回到中心</div>
    <div class="btn" :class="{ active: isInvadeRunning }" @click="toggleInvade()">越界告警</div>
    <div class="btn" :class="{ active: isDroneRunning }" @click="toggleDronView()">无人机巡航</div>
  </div>
  <div class="layers-list" :class="{ collapsed: isLayerListCollapsed }">
    <div class="layers-list-h" @click="isLayerListCollapsed = !isLayerListCollapsed">
      <span>图层管理</span>
      <span class="fold-icon">{{ isLayerListCollapsed ? '展开' : '收起' }}</span>
    </div>
    <div class="layers-list-b" v-show="!isLayerListCollapsed">
      <ul>
        <li v-for="(item, index) in allLayers" :key="index" @click="toggleLayer(item.id)" :class="{ active: item.visible }">
          <span class="checkbox-icon"></span>
          {{ item.name }}
        </li>
      </ul>
    </div>
  </div>
  <div class="topic-list topic-list-pill">
    <div v-for="(item, key) in SETTING.topicMap" :key="key" class="item" :class="{ active: currentTopic === key }" @click="switchTopic(key)">{{ item.label }}</div>
  </div>

  <!-- HUD 覆盖层 -->
  <div class="hud-overlay" v-if="isDroneRunning">
    <div class="drone-scope"></div>
    <div class="drone-info">
      <div class="hud-row"><span>ALT:</span> 50m</div>
      <div class="hud-row"><span>SPD:</span> 50km/h</div>
      <div class="hud-row"><span>GPS:</span> 113.53, 22.73</div>
    </div>
    <div class="drone-corner tl"></div>
    <div class="drone-corner tr"></div>
    <div class="drone-corner bl"></div>
    <div class="drone-corner br"></div>
    <div class="rec-dot">REC</div>
  </div>

  <div class="invasion-alert" v-if="invadeStatusText">
    <div class="alert-icon">⚠️</div>
    <div class="alert-text">{{ invadeStatusText }}</div>
  </div>

  <div class="mask"></div>
</template>

<script>
// 兼容一些老旧代码可能的全局引用
export default {
  name: 'Dashboard'
}
</script>

<style lang="scss" type="text/scss" scoped>
.container {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  background-color: #000;
}

.dashboard-shell {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.top-title {
  position: absolute;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1000;
  padding: 8px 22px;
  color: #e8fbff;
  font-size: 24px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-shadow: 0 0 14px rgba(34, 222, 255, 0.45);
  background: linear-gradient(180deg, rgba(7, 40, 94, 0.88), rgba(6, 18, 56, 0.52));
  border: 1px solid rgba(73, 197, 255, 0.35);
  clip-path: polygon(4% 0, 96% 0, 100% 50%, 96% 100%, 4% 100%, 0 50%);
}

.back-link {
  position: absolute;
  top: 20px;
  right: 20px;
  z-index: 1001;
  padding: 0.65em 1.1em;
  color: #eefcff;
  text-decoration: none;
  font-weight: 700;
  letter-spacing: 0.02em;
  border: 1px solid #05c5f5;
  background: rgba(6, 28, 151, 0.78);
  box-shadow: 0 0 18px rgba(5, 197, 245, 0.18);
  backdrop-filter: blur(8px);
  transition: all .25s ease-in-out;
  pointer-events: auto;

  &:hover {
    background: rgba(8, 36, 192, 0.92);
    transform: translateY(-2px);
  }
}

.time-panel {
  position: absolute;
  top: 18px;
  right: 110px;
  z-index: 1001;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 42px;
  padding: 0 16px;
  color: #dff8ff;
  border: 1px solid rgba(86, 200, 255, 0.35);
  background: linear-gradient(180deg, rgba(6, 28, 88, 0.82), rgba(6, 18, 52, 0.68));
  box-shadow: inset 0 0 0 1px rgba(107, 222, 255, 0.08), 0 0 16px rgba(0, 174, 255, 0.16);
  clip-path: polygon(4% 0, 100% 0, 96% 100%, 0 100%);
}

.time-label {
  font-size: 12px;
  color: rgba(195, 241, 255, 0.72);
}

.time-value {
  font-size: 13px;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: 0.03em;
}

.side-panel {
  position: absolute;
  top: 74px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 290px;
  z-index: 950;
  pointer-events: auto;
}

.side-panel-left {
  left: 18px;
}

.side-panel-right {
  right: 18px;
}

.panel-card {
  padding: 14px 16px 16px;
  color: #dff8ff;
  border: 1px solid rgba(77, 193, 255, 0.28);
  background: linear-gradient(180deg, rgba(6, 24, 78, 0.82), rgba(5, 13, 42, 0.64));
  box-shadow: inset 0 0 0 1px rgba(107, 222, 255, 0.06), 0 14px 30px rgba(1, 8, 30, 0.22);
  backdrop-filter: blur(10px);
}

.panel-title {
  margin-bottom: 12px;
  color: #f3fbff;
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 0.04em;
}

.hero-card-body {
  display: flex;
  align-items: center;
  gap: 14px;
}

.hero-ring {
  width: 112px;
  height: 112px;
  border-radius: 50%;
  background: conic-gradient(#35e6ff 0 68%, #6fff8d 68% 88%, rgba(255,255,255,0.08) 88% 100%);
  padding: 10px;
  flex: none;
}

.hero-ring-inner {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, rgba(15, 129, 186, 0.32), rgba(4, 13, 42, 0.96));
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  strong {
    font-size: 34px;
    font-weight: 900;
    color: #fff7a8;
    line-height: 1;
  }

  span {
    margin-top: 4px;
    font-size: 12px;
    color: #bdeeff;
  }
}

.hero-metrics {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.metric-row,
.analysis-row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 13px;

  span {
    color: rgba(219, 245, 255, 0.72);
  }

  strong {
    color: #fff;
    font-weight: 700;
  }
}

.accent-warn {
  color: #ffb454 !important;
}

.accent-good {
  color: #66f4a4 !important;
}

.trend-chart,
.line-chart {
  position: relative;
  height: 120px;
  overflow: hidden;
  border: 1px solid rgba(82, 190, 255, 0.16);
  background: linear-gradient(180deg, rgba(2, 14, 36, 0.56), rgba(8, 24, 66, 0.28));
}

.trend-grid,
.line-chart-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px);
  background-size: 100% 25%, 20% 100%;
}

.trend-fill {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
}

.trend-fill-a {
  height: 72%;
  clip-path: polygon(0 100%, 0 70%, 15% 58%, 32% 66%, 48% 30%, 64% 48%, 82% 22%, 100% 36%, 100% 100%);
  background: rgba(37, 212, 255, 0.24);
}

.trend-fill-b {
  height: 58%;
  clip-path: polygon(0 100%, 0 78%, 16% 68%, 35% 52%, 52% 64%, 72% 40%, 100% 60%, 100% 100%);
  background: rgba(111, 255, 141, 0.18);
}

.chart-xaxis {
  margin-top: 8px;
  display: flex;
  justify-content: space-between;
  color: rgba(215, 242, 255, 0.62);
  font-size: 11px;
}

.chart-xaxis.small {
  font-size: 10px;
}

.bar-chart {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  height: 140px;
  gap: 10px;
}

.bar-chart-compact {
  height: 132px;
  padding-top: 6px;

  .bar-stack {
    height: 98px;
    width: 24px;
  }

  .bar-blue {
    height: 44%;
  }

  .bar-green {
    height: 30%;
  }
}

.bar-group {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;

  label {
    color: rgba(223, 248, 255, 0.72);
    font-size: 11px;
  }
}

.bar-stack {
  height: 112px;
  width: 28px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 4px;
}

.bar {
  display: block;
  width: 100%;
  border-radius: 4px 4px 0 0;
}

.bar-blue {
  height: 52%;
  background: linear-gradient(180deg, #40c8ff, #1b59ff);
}

.bar-green {
  height: 34%;
  background: linear-gradient(180deg, #6fff8d, #1ca95c);
}

.analysis-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 14px;
}

.mini-donut-wrap {
  display: flex;
  align-items: center;
  gap: 14px;
}

.mini-donut {
  width: 104px;
  height: 104px;
  border-radius: 50%;
  background: conic-gradient(#2dd7ff 0 44%, #3b7bff 44% 73%, #5cff9f 73% 100%);
  padding: 11px;
}

.mini-donut-inner {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: rgba(5, 16, 45, 0.96);
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-size: 14px;
  font-weight: 800;
  line-height: 1.4;
  color: #effcff;
}

.mini-legend {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 12px;
  color: rgba(223, 248, 255, 0.76);
}

.dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-right: 6px;
}

.dot-blue { background: #3b7bff; }
.dot-cyan { background: #2dd7ff; }
.dot-green { background: #5cff9f; }

.line-chart-curve {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(255, 198, 87, 0.2), rgba(255, 198, 87, 0));
  clip-path: polygon(0 100%, 0 76%, 16% 70%, 28% 58%, 43% 44%, 58% 40%, 74% 53%, 88% 61%, 100% 78%, 100% 100%);
}

.warning-card {
  min-height: 180px;
}

.warning-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.warning-item {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 10px 12px;
  border: 1px solid rgba(255, 122, 89, 0.18);
  background: rgba(73, 15, 22, 0.34);

  p {
    color: rgba(255, 233, 231, 0.92);
    font-size: 12px;
    line-height: 1.55;
  }
}

.warning-icon {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #ff5a4d;
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  flex: none;
}

.mask {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(transparent 40%, rgb(1, 18, 38));
}

.tool {
  position: absolute;
  bottom: 2em;
  left: 50%;
  width: 50%;
  text-align: center;
  transform: translate(-50%, 0);
  z-index: 1000;

  .btn {
    display: inline-block;
    margin: 0 .2em;
    padding: 0.3em .6em;
    background: rgba(6, 28, 151, 0.8);
    border: 1px solid #05c5f5;
    cursor: pointer;
    color: #eefcff;
    transition: all .4s ease-in-out;
    pointer-events: auto;

    &:hover {
      background: rgba(8, 36, 192, 0.9);
      transform: translateY(4px);
    }
  }
}

.tool-pill {
  bottom: 24px;
  width: auto;
  min-width: 420px;
  padding: 12px 18px;
  border: 1px solid rgba(84, 193, 255, 0.35);
  background: linear-gradient(180deg, rgba(5, 27, 88, 0.78), rgba(4, 18, 58, 0.74));
  box-shadow: 0 0 20px rgba(18, 137, 255, 0.18), inset 0 0 0 1px rgba(122, 225, 255, 0.06);
  backdrop-filter: blur(10px);
  border-radius: 999px;

  .btn {
    min-width: 106px;
    margin: 0 8px;
    padding: 0.6em 1.2em;
    border-radius: 999px;
    background: linear-gradient(180deg, rgba(47, 156, 255, 0.95), rgba(24, 84, 215, 0.95));
    border: 1px solid rgba(139, 227, 255, 0.55);
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.12), 0 0 10px rgba(31, 154, 255, 0.2);
    font-weight: bold;
    color: #fff;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);

    &.active {
      background: linear-gradient(180deg, rgba(255, 122, 89, 0.95), rgba(215, 68, 24, 0.95));
      border-color: rgba(255, 184, 144, 0.55);
      box-shadow: 0 0 15px rgba(255, 122, 89, 0.4);
    }

    &:hover {
      background: linear-gradient(180deg, rgba(72, 179, 255, 1), rgba(30, 103, 235, 1));
      transform: translateY(-2px);
    }
  }
}

.layers-list {
  position: absolute;
  top: 100px;
  right: 20px;
  z-index: 999;
  background: rgba(4, 16, 58, 0.85);
  pointer-events: auto;
  border: 1px solid rgba(84, 193, 255, 0.25);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
  border-radius: 4px;
  overflow: hidden;
  backdrop-filter: blur(15px);

  &-h {
    padding: 12px 18px;
    color: #fff;
    font-weight: 800;
    font-size: 14px;
    letter-spacing: 1px;
    background: linear-gradient(90deg, rgba(6, 28, 88, 0.95), rgba(6, 18, 52, 0.8));
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    cursor: pointer;
    display: flex;
    justify-content: space-between;
    align-items: center;
    user-select: none;

    &:hover {
      background: linear-gradient(90deg, rgba(8, 36, 192, 0.95), rgba(6, 28, 88, 0.95));
    }

    .fold-icon {
      font-size: 10px;
      padding: 2px 8px;
      background: rgba(0, 212, 255, 0.15);
      border: 1px solid rgba(0, 212, 255, 0.3);
      border-radius: 2px;
      color: #00d4ff;
      font-family: monospace;
    }
  }

  &-b {
    max-height: 400px;
    overflow-y: auto;
    
    &::-webkit-scrollbar { width: 4px; }
    &::-webkit-scrollbar-thumb { background: rgba(0, 212, 255, 0.2); border-radius: 2px; }

    ul {
      padding: 8px 0;
    }

    li {
      padding: 10px 20px;
      color: rgba(255, 255, 255, 0.6);
      font-size: 13px;
      cursor: pointer;
      display: flex;
      align-items: center;
      transition: all 0.3s;
      border-left: 2px solid transparent;

      &:hover {
        background-color: rgba(0, 212, 255, 0.08);
        color: #fff;
        border-left-color: rgba(0, 212, 255, 0.4);
      }

      &.active {
        color: #00ff88;
        background-color: rgba(0, 255, 136, 0.05);
        border-left-color: #00ff88;
        
        .checkbox-icon {
          background-color: rgba(0, 255, 136, 0.2);
          border-color: #00ff88;
          box-shadow: 0 0 8px rgba(0, 255, 136, 0.3);
          
          &::after {
            content: '';
            position: absolute;
            left: 4px;
            top: 1px;
            width: 4px;
            height: 7px;
            border: solid #00ff88;
            border-width: 0 2px 2px 0;
            transform: rotate(45deg);
          }
        }
      }

      .checkbox-icon {
        width: 14px;
        height: 14px;
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 2px;
        margin-right: 12px;
        position: relative;
        flex-shrink: 0;
        transition: all 0.3s;
      }
    }
  }
}

.topic-list {
  display: flex;
  flex-direction: row;
  position: absolute;
  bottom: 5em;
  left: 50%;
  transform: translateX(-50%);
  background-color: blue;
  color: #fff;
  text-align: center;
  width: 200px;
  z-index: 1000;
  pointer-events: auto;

  .item {
    padding: .4em;
    flex: 1;
    cursor: pointer;
    font-weight: bold;
  }

  .item:hover {
    background-color: #16e242;
  }
}

.topic-list-pill {
  bottom: 74px;
  width: auto;
  padding: 8px;
  background: rgba(6, 18, 58, 0.4);
  gap: 10px;
  border-radius: 999px;
  border: 1px solid rgba(84, 193, 255, 0.2);

  .item {
    min-width: 88px;
    padding: 0.55em 1.15em;
    border-radius: 999px;
    background: linear-gradient(180deg, rgba(30, 121, 221, 0.96), rgba(18, 68, 183, 0.96));
    border: 1px solid rgba(108, 216, 255, 0.4);
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 0 10px rgba(18, 119, 255, 0.18);
    transition: all 0.3s;

    &.active {
      background: linear-gradient(180deg, rgba(92, 225, 130, 0.96), rgba(28, 169, 92, 0.96));
      border-color: rgba(144, 255, 175, 0.5);
      box-shadow: 0 0 15px rgba(92, 225, 130, 0.4);
    }
  }

  .item:hover {
    background: linear-gradient(180deg, rgba(59, 157, 255, 1), rgba(29, 91, 229, 1));
    transform: translateY(-2px);
  }
}

.hud-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 900;
  border: 40px solid rgba(0, 0, 0, 0.3);
  box-sizing: border-box;

  .drone-scope {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 300px;
    height: 300px;
    border: 1px solid rgba(0, 255, 0, 0.3);
    border-radius: 50%;
    
    &::before, &::after {
      content: '';
      position: absolute;
      background: rgba(0, 255, 0, 0.5);
    }
    &::before { top: 50%; left: -20px; right: -20px; height: 1px; }
    &::after { left: 50%; top: -20px; bottom: -20px; width: 1px; }
  }

  .drone-info {
    position: absolute;
    top: 60px;
    left: 60px;
    font-family: monospace;
    color: #00ff00;
    text-shadow: 0 0 5px #00ff00;
    font-size: 18px;
  }

  .drone-corner {
    position: absolute;
    width: 40px;
    height: 40px;
    border: 2px solid #00ff00;
    
    &.tl { top: 20px; left: 20px; border-right: 0; border-bottom: 0; }
    &.tr { top: 20px; right: 20px; border-left: 0; border-bottom: 0; }
    &.bl { bottom: 20px; left: 20px; border-right: 0; border-top: 0; }
    &.br { bottom: 20px; right: 20px; border-left: 0; border-top: 0; }
  }

  .rec-dot {
    position: absolute;
    top: 60px;
    right: 60px;
    color: #ff0000;
    font-weight: bold;
    display: flex;
    align-items: center;
    gap: 8px;
    
    &::before {
      content: '';
      width: 12px;
      height: 12px;
      background: #ff0000;
      border-radius: 50%;
      animation: blink 1s infinite;
    }
  }
}

.invasion-alert {
  position: absolute;
  top: 100px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1001;
  background: rgba(255, 0, 0, 0.8);
  color: #fff;
  padding: 12px 30px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  gap: 15px;
  font-weight: bold;
  font-size: 20px;
  box-shadow: 0 0 20px rgba(255, 0, 0, 0.5);
  animation: slideDown 0.5s ease-out;

  .alert-icon {
    font-size: 24px;
    animation: shake 0.5s infinite;
  }
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}

@keyframes shake {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.2); }
}

@keyframes slideDown {
  from { transform: translate(-50%, -50px); opacity: 0; }
  to { transform: translate(-50%, 0); opacity: 1; }
}

/* 越界标记动画 */
.invade-marker-wrap {
  position: relative;
  width: 40px;
  height: 40px;
}

.invade-pulse {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 20px;
  height: 20px;
  background: rgba(255, 0, 0, 0.6);
  border-radius: 50%;
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0% { width: 20px; height: 20px; opacity: 1; }
  100% { width: 80px; height: 80px; opacity: 0; }
}

.center-detail-overlay {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -55%);
  z-index: 1000;
  width: 800px;
  height: 500px;
  pointer-events: auto;
}

/* 动画效果 */
.fade-scale-enter-active,
.fade-scale-leave-active {
  transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.fade-scale-enter-from,
.fade-scale-leave-to {
  opacity: 0;
  transform: translate(-50%, -45%) scale(0.8);
}

@media (max-width: 1400px) {
  .side-panel {
    width: 250px;
  }
}

@media (max-width: 1180px) {
  .side-panel {
    display: none;
  }

  .tool {
    width: 80%;
  }

  .time-panel {
    right: 20px;
    top: 70px;
  }
}
</style>
<style lang="scss" type="text/scss">
.amap-info-window {
  width: 180px;
  background: rgba(6, 28, 88, 0.9);
  border: 1px solid rgba(0, 212, 255, 0.4);
  border-radius: 4px;
  padding: 12px 15px;
  box-shadow: 0 0 20px rgba(0, 0, 0, 0.5), inset 0 0 10px rgba(0, 212, 255, 0.1);
  position: relative;
  font-size: 13px;
  color: #fff;
  backdrop-filter: blur(10px);

  p {
    line-height: 1.8em;
    margin: 4px 0;
    display: flex;
    justify-content: space-between;
    border-bottom: 1px dashed rgba(255, 255, 255, 0.1);
    
    &:last-child { border-bottom: none; }
    
    &::before {
      content: '>';
      color: #00d4ff;
      margin-right: 8px;
      font-weight: bold;
    }
  }
}
</style>