# AgriFuture 2026 — 新功能发布说明

> 发布日期：2026-04-14  
> 基础版本：scaffold-eth 2 + Next.js 15 + TailwindCSS 4 + DaisyUI 5  
> 本次新增：6 个全新页面 / 模块，10+ 个新组件，3 个工具 Hook

---

## 一览：新增页面与功能

| 页面 | 路由 | 核心能力 |
|------|------|---------|
| 产品公共溯源查询 | `/verify/[tokenId]` | 无钱包扫码验真，QR 码分享 |
| 首页 Dashboard | `/`（改造） | 真实链上数据、数字滚动动画、全局告警横幅 |
| 产品流向地图 | `/supply-chain` | SVG 中国地图、动态流光连线、省份节点弹框 |
| AI 预警中心 | `/alerts` | 病害告警聚合、置信度可视化、严重等级筛选 |
| NFT 品质报告卡 | `/dna` | 六维雷达图评分、PDF 导出、溯源时间轴 |
| 碳积分体系 | `/carbon` | 链上积分聚合、贡献者排行榜、趋势折线图 |

---

## 详细说明

### 1. 产品公共溯源查询页 `/verify/[tokenId]`

**功能**：任何人无需连接钱包，直接通过 URL 或扫码访问产品溯源信息，实现「消费者端验真」。

**新增内容**：
- `app/verify/[tokenId]/page.tsx` — 完整溯源展示页
- 3 列 Hero 区（产品图 | 基本信息 + 4 个属性 pill | QR 码）
- 底部 12 列栅格（溯源时间轴 8/12 + 链上数据 4/12）
- `createPublicClient` 无钱包直读链上数据
- `QRCodeSVG` 生成当前页面分享二维码
- `NFTCard.tsx` 新增「查看溯源」跳转按钮
- `Header.tsx` 新增 供应链 / 预警中心 / 品质报告 / 碳积分 四个导航项

---

### 2. 首页 Dashboard 强化 `/`

**功能**：首页从静态展示升级为数据驱动的运营仪表盘，真实读取链上数据，展示全局系统状态。

**新增内容**：
- `hooks/useCountUp.ts` — `requestAnimationFrame` + easeOut 数字滚动 Hook
- `components/AlertBanner.tsx` — 全局顶部告警横幅，CSS marquee 跑马灯，颜色随最高严重等级变化
- `app/page.tsx` 重写 — `StatCard` 组件 + `LiveDot` 动态绿点 + 4 个模块快速入口卡片
- `styles/globals.css` 新增 `@keyframes marquee`
- `ScaffoldEthAppWithProviders.tsx` 插入 `<AlertBanner />`
- 真实读取 `AgriProduct.totalSupply()` 展示链上产品数

---

### 3. 产品全球流向地图 `/supply-chain`

**功能**：可视化展示所有链上 NFT 的产地分布和货物流向，点击省份节点查看该省产品列表。

**新增内容**：
- `app/supply-chain/page.tsx` — 单文件页面
- `PROVINCE_COORDS`：覆盖全国 31 个省 / 直辖市的 SVG 坐标表
- `CITY_TO_PROVINCE`：80+ 主要城市中英文映射表，解决用户填写城市名无法显示的问题
- SVG 椭圆地图：网格背景 + 发光节点 + `<animate>` 流光连线动画
- 6 个目的地枢纽（上海、北京、广州、成都、武汉、南京）流向连线
- 节点弹框：SVG 坐标转 CSS 百分比定位，自动边界保护 + 靠右时水平翻转
- 左侧 KPI 面板：链上产品数、覆盖省份数、枢纽数、溯源日志总数

---

### 4. AI 预警中心 `/alerts`

**功能**：将所有历史 AI 病害诊断结果聚合展示为运营控制台，告警可标记处理，数据持续积累。

**新增内容**：
- `app/disease/_components/alertStorage.ts` — `AlertEntry` 接口 + `appendAlert()` 工具函数，写入 localStorage `agri_alerts`，最多保留 50 条
- 三个诊断页（`paddy` / `sugarcane` / `general`）加入 `onResult` 回调，诊断成功后自动写入告警
- `app/alerts/page.tsx` — 高密度运营控制台 UI
  - 置信度进度条（`ConfBar`）动画
  - CSS `conic-gradient` 饼图（`PieChart`）
  - 告警时间线：左侧颜色竖线 + 严重等级 badge + 标记已处理
  - 可点击筛选按钮（全部 / 严重 / 警告 / 正常）
  - 右侧：4 格 KPI + 饼图 + 进度条 + CTA 链接
- 告警分级：置信度 ≥ 88% → 严重；≥ 65% → 警告；其余 → 正常

---

### 5. NFT 品质报告卡 `/dna`

**功能**：输入 Token ID 从链上读取数据，生成六维可视化品质报告，支持导出为 PDF。

**新增内容**：
- `app/dna/page.tsx` — 单文件页面
- **六维评分算法**（确定性，同 tokenId 结果稳定）：
  - 新鲜度：基于 `harvestDate` 距今天数线性衰减
  - 透明度：基于溯源日志数量（40 + logs×12，上限 100）
  - 规范性：批次号格式 + 类别合法性各 25 分
  - 营养度 / 运输质量 / 环境评分：tokenId 种子确定性生成
- **纯 SVG 六维雷达图**：六边形网格 + 数据多边形 + 彩色顶点圆点
- 综合评级 A+ / A / B+ / B / C，大字 `dreamy-gradient-text`
- 六个维度进度条，全内联 hex 颜色（绕开 Tailwind purge 问题）
- **PDF 导出**：`window.open()` 新窗口写入完整 HTML 字符串（全内联 style），自动 `win.print()`，包含产品信息、评分条、时间轴、页眉页脚

---

### 6. 碳积分体系 `/carbon`

**功能**：遍历全链上 NFT，按钱包地址聚合积分，展示贡献者排行榜和趋势折线图。

**新增内容**：
- `app/carbon/page.tsx` — 单文件页面
- 链上读取：`totalSupply()` → `tokenByIndex(i)` 批量 → `ownerOf()` + `getTraceLogs()` 并行
- 积分规则：铸造 1 NFT = 100 pts；添加 1 条溯源 = 20 pts
- 排行榜：按积分降序，🥇🥈🥉 勋章，彩色进度条（金/银/铜/绿）
- **SVG 趋势折线图**：以 tokenId 为时间代理的 7 段累积积分曲线，面积 + 折线 + 顶点
- KPI 动画：复用 `useCountUp` Hook，三格依次延迟 100 / 200 / 300 ms 滚动
- 积分来源明细卡：铸造贡献 / 溯源贡献各自总积分
- 「兑换农资补贴」弹出 Modal「敬请期待」

---

## 新增文件清单

```
packages/nextjs/
├── app/
│   ├── verify/[tokenId]/page.tsx      ← P1 溯源查询
│   ├── supply-chain/page.tsx          ← P3 流向地图
│   ├── alerts/page.tsx                ← P4 预警中心
│   ├── disease/_components/
│   │   └── alertStorage.ts            ← P4 告警存储工具
│   ├── dna/page.tsx                   ← P5 品质报告卡
│   └── carbon/page.tsx                ← P6 碳积分体系
├── components/
│   └── AlertBanner.tsx                ← P2 全局告警横幅
├── hooks/
│   └── useCountUp.ts                  ← P2 数字滚动 Hook
└── styles/
    └── globals.css                    ← 新增 marquee / radar / print 样式
```

**修改的现有文件**：
- `app/page.tsx` — 首页重写（P2）
- `components/Header.tsx` — 新增 4 个导航项
- `components/NFTCard.tsx` — 新增「查看溯源」按钮
- `components/ScaffoldEthAppWithProviders.tsx` — 插入 AlertBanner
- `app/disease/paddy/page.tsx` — 新增 onResult 写入告警
- `app/disease/sugarcane/page.tsx` — 新增 onResult 写入告警
- `app/disease/general/page.tsx` — 新增 onResult 写入告警
- `app/disease/_components/DiseasePredictor.tsx` — 新增 onResult 回调 prop

---

## 技术亮点

| 技术点 | 应用场景 |
|--------|---------|
| `createPublicClient` 无钱包读链 | `/verify`、`/supply-chain`、`/dna`、`/carbon` |
| 纯 SVG 数据可视化（无图表库） | 雷达图、折线图、饼图、地图 |
| `requestAnimationFrame` 数字动画 | 首页 KPI、碳积分 KPI |
| CSS `conic-gradient` 饼图 | 告警严重等级分布 |
| SVG `<animate>` 流光动画 | 供应链地图连线 |
| localStorage 持久化 | AI 告警历史记录 |
| `window.open()` PDF 导出 | 品质报告卡 |
| 内联 hex 色值绕开 Tailwind purge | SVG 颜色、进度条颜色 |
| 双语模式 `const copy = {...} as const` | 全部 6 个新页面 |

---

## 已修复的关键 Bug

| Bug | 影响 | 修复方案 |
|-----|------|---------|
| Viem ABI `type:"array"` | 结构体数组解码失败 | 改为 `type:"tuple[]"` |
| 双语非响应式 `{...}[language]` | 语言切换无效 | 改为 `const copy; const t = copy[language]` |
| SVG attribute 不支持 `oklch()` | 雷达图黑色填充 | 改用内联 hex `#10b98130` |
| Tailwind 动态类名 purge | 进度条颜色丢失 | 改用 `style={{ background: hex }}` |
| `@media print body>* display:none` | PDF 空白页 | 改用 `window.open()` 独立窗口 |
| `.cmd` 脚本含中文注释 | GBK 乱码报错 | 改为纯 ASCII 英文注释 |
| numpy/tensorflow Python 3.13 不兼容 | Disease API 启动失败 | 升级至 `numpy>=2.0.0`、`tensorflow-cpu>=2.18.0` |
| SVG 弹框固定在角落 | 交互体验差 | viewBox 坐标转百分比 + 边界翻转保护 |
| DiseasePredictor `overflow-hidden` | 诊断后滚动锁死 | 移除 `overflow-hidden` |
| AlertBanner 只显示 warning | 告警信息丢失 | 展示所有未处理，颜色由最高等级决定 |

---

*AgriFuture 2026 · Smart Agriculture on Blockchain · 2026-04-14*
