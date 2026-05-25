"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePublicClient } from "wagmi";
import { useLanguage } from "~~/components/LanguageProvider";
import { useDeployedContractInfo, useTargetNetwork } from "~~/hooks/scaffold-eth";
import { AllowedChainIds } from "~~/utils/scaffold-eth";

const agriAbi = [
  { inputs: [], name: "totalSupply", outputs: [{ name: "", type: "uint256" }], stateMutability: "view", type: "function" },
  { inputs: [{ name: "index", type: "uint256" }], name: "tokenByIndex", outputs: [{ name: "", type: "uint256" }], stateMutability: "view", type: "function" },
  { inputs: [{ name: "tokenId", type: "uint256" }], name: "getProductInfo", outputs: [{ components: [{ name: "name", type: "string" }, { name: "batchId", type: "string" }, { name: "origin", type: "string" }, { name: "harvestDate", type: "uint256" }, { name: "category", type: "string" }, { name: "imageHash", type: "bytes32" }], name: "", type: "tuple" }], stateMutability: "view", type: "function" },
] as const;

// Province coordinates on the SVG map (viewBox 0 0 1000 900)
const PROVINCE_COORDS: Record<string, { x: number; y: number; label: string }> = {
  "Heilongjiang": { x: 780, y: 115, label: "黑龙江" },
  "Jilin":        { x: 755, y: 165, label: "吉林" },
  "Liaoning":     { x: 730, y: 210, label: "辽宁" },
  "Beijing":      { x: 640, y: 230, label: "北京" },
  "Tianjin":      { x: 655, y: 248, label: "天津" },
  "Hebei":        { x: 620, y: 255, label: "河北" },
  "Shanxi":       { x: 580, y: 270, label: "山西" },
  "Shandong":     { x: 670, y: 295, label: "山东" },
  "Henan":        { x: 610, y: 330, label: "河南" },
  "Shaanxi":      { x: 545, y: 320, label: "陕西" },
  "Gansu":        { x: 440, y: 290, label: "甘肃" },
  "Ningxia":      { x: 510, y: 285, label: "宁夏" },
  "Qinghai":      { x: 370, y: 330, label: "青海" },
  "Xinjiang":     { x: 210, y: 240, label: "新疆" },
  "Tibet":        { x: 280, y: 420, label: "西藏" },
  "Sichuan":      { x: 480, y: 390, label: "四川" },
  "Chongqing":    { x: 540, y: 400, label: "重庆" },
  "Hubei":        { x: 610, y: 370, label: "湖北" },
  "Hunan":        { x: 600, y: 420, label: "湖南" },
  "Jiangxi":      { x: 650, y: 430, label: "江西" },
  "Anhui":        { x: 660, y: 355, label: "安徽" },
  "Jiangsu":      { x: 690, y: 330, label: "江苏" },
  "Shanghai":     { x: 720, y: 345, label: "上海" },
  "Zhejiang":     { x: 700, y: 390, label: "浙江" },
  "Fujian":       { x: 680, y: 450, label: "福建" },
  "Guangdong":    { x: 630, y: 500, label: "广东" },
  "Guangxi":      { x: 565, y: 490, label: "广西" },
  "Yunnan":       { x: 460, y: 470, label: "云南" },
  "Guizhou":      { x: 520, y: 440, label: "贵州" },
  "Hainan":       { x: 610, y: 555, label: "海南" },
  "Inner Mongolia": { x: 580, y: 175, label: "内蒙古" },
  "Xizang":       { x: 280, y: 420, label: "西藏" },
};

// Destination cities (mock distribution hubs)
const DEST_CITIES = [
  { x: 720, y: 345, label: "上海" },
  { x: 640, y: 230, label: "北京" },
  { x: 630, y: 500, label: "广州" },
  { x: 480, y: 390, label: "成都" },
  { x: 610, y: 370, label: "武汉" },
  { x: 690, y: 330, label: "南京" },
];

// City → province key mapping for common cities users might type
const CITY_TO_PROVINCE: Record<string, string> = {
  // 黑龙江
  "哈尔滨": "Heilongjiang", "齐齐哈尔": "Heilongjiang", "牡丹江": "Heilongjiang", "佳木斯": "Heilongjiang",
  "五常": "Heilongjiang",
  "Harbin": "Heilongjiang",
  // 吉林
  "长春": "Jilin", "吉林市": "Jilin", "延吉": "Jilin", "Changchun": "Jilin",
  // 辽宁
  "沈阳": "Liaoning", "大连": "Liaoning", "鞍山": "Liaoning", "Shenyang": "Liaoning", "Dalian": "Liaoning",
  // 北京
  "北京": "Beijing", "Beijing": "Beijing",
  // 天津
  "天津": "Tianjin", "Tianjin": "Tianjin",
  // 河北
  "石家庄": "Hebei", "保定": "Hebei", "唐山": "Hebei", "张家口": "Hebei", "Shijiazhuang": "Hebei",
  // 山西
  "太原": "Shanxi", "大同": "Shanxi", "Taiyuan": "Shanxi",
  // 山东
  "济南": "Shandong", "青岛": "Shandong", "烟台": "Shandong", "潍坊": "Shandong", "临沂": "Shandong",
  "Jinan": "Shandong", "Qingdao": "Shandong",
  // 河南
  "郑州": "Henan", "洛阳": "Henan", "开封": "Henan", "南阳": "Henan", "Zhengzhou": "Henan",
  // 陕西
  "西安": "Shaanxi", "咸阳": "Shaanxi", "宝鸡": "Shaanxi", "Xi'an": "Shaanxi", "Xian": "Shaanxi",
  // 甘肃
  "兰州": "Gansu", "天水": "Gansu", "Lanzhou": "Gansu",
  // 新疆
  "乌鲁木齐": "Xinjiang", "喀什": "Xinjiang", "吐鲁番": "Xinjiang", "Urumqi": "Xinjiang",
  // 西藏
  "拉萨": "Tibet", "Lhasa": "Tibet",
  // 四川
  "成都": "Sichuan", "绵阳": "Sichuan", "德阳": "Sichuan", "宜宾": "Sichuan", "Chengdu": "Sichuan",
  // 重庆
  "重庆": "Chongqing", "Chongqing": "Chongqing",
  // 湖北
  "武汉": "Hubei", "宜昌": "Hubei", "襄阳": "Hubei", "Wuhan": "Hubei",
  // 湖南
  "长沙": "Hunan", "株洲": "Hunan", "衡阳": "Hunan", "Changsha": "Hunan",
  // 江西
  "南昌": "Jiangxi", "赣州": "Jiangxi", "Nanchang": "Jiangxi",
  // 安徽
  "合肥": "Anhui", "芜湖": "Anhui", "Hefei": "Anhui",
  // 江苏
  "南京": "Jiangsu", "苏州": "Jiangsu", "无锡": "Jiangsu", "徐州": "Jiangsu", "Nanjing": "Jiangsu", "Suzhou": "Jiangsu",
  // 上海
  "上海": "Shanghai", "Shanghai": "Shanghai",
  // 浙江
  "杭州": "Zhejiang", "宁波": "Zhejiang", "温州": "Zhejiang", "Hangzhou": "Zhejiang",
  // 福建
  "福州": "Fujian", "厦门": "Fujian", "泉州": "Fujian", "Fuzhou": "Fujian", "Xiamen": "Fujian",
  // 广东
  "广州": "Guangdong", "深圳": "Guangdong", "东莞": "Guangdong", "佛山": "Guangdong",
  "Guangzhou": "Guangdong", "Shenzhen": "Guangdong",
  // 广西
  "南宁": "Guangxi", "桂林": "Guangxi", "Nanning": "Guangxi",
  // 云南
  "昆明": "Yunnan", "大理": "Yunnan", "丽江": "Yunnan", "Kunming": "Yunnan",
  // 贵州
  "贵阳": "Guizhou", "遵义": "Guizhou", "Guiyang": "Guizhou",
  // 海南
  "海口": "Hainan", "三亚": "Hainan", "Haikou": "Hainan", "Sanya": "Hainan",
  // 内蒙古
  "呼和浩特": "Inner Mongolia", "包头": "Inner Mongolia", "Hohhot": "Inner Mongolia",
  // 宁夏
  "银川": "Ningxia", "Yinchuan": "Ningxia",
  // 青海
  "西宁": "Qinghai", "Xining": "Qinghai",
};

function matchProvince(origin: string): { x: number; y: number; label: string } | null {
  if (!origin) return null;
  const o = origin.trim();

  // 1. Direct city lookup
  for (const [city, provKey] of Object.entries(CITY_TO_PROVINCE)) {
    if (o.includes(city)) return PROVINCE_COORDS[provKey] ?? null;
  }

  // 2. Province name / key match
  const key = Object.keys(PROVINCE_COORDS).find(k =>
    o.toLowerCase().includes(k.toLowerCase()) ||
    (PROVINCE_COORDS[k].label && o.includes(PROVINCE_COORDS[k].label))
  );
  return key ? PROVINCE_COORDS[key] : null;
}

type ProductInfo = { name: string; batchId: string; origin: string; harvestDate: bigint; category: string; imageHash: `0x${string}` };
type OriginNode = { coord: { x: number; y: number; label: string }; products: { id: number; name: string; origin: string; category: string }[] };

// Simple seeded random for stable mock data
function seededRand(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

// SVG China map outline (simplified path)
const CHINA_PATH = "M210,180 L240,160 L290,155 L340,140 L400,130 L460,120 L520,115 L580,118 L630,112 L680,108 L730,115 L780,110 L820,120 L840,145 L830,170 L810,185 L790,200 L770,220 L750,240 L730,255 L710,265 L700,280 L690,295 L700,315 L710,330 L720,345 L715,365 L700,385 L690,400 L680,420 L670,440 L660,460 L650,480 L640,500 L625,515 L610,530 L600,550 L590,560 L570,555 L550,545 L530,535 L510,520 L490,510 L470,500 L450,490 L430,480 L410,470 L390,460 L370,450 L350,440 L330,430 L310,420 L290,415 L270,420 L250,430 L240,445 L235,460 L240,475 L250,485 L260,490 L270,480 L280,465 L290,455 L300,450 L310,455 L315,465 L310,475 L300,480 L290,478 L280,472 L270,468 L260,470 L255,480 L260,492 L270,498 L280,495 L290,488 L300,485 L310,488 L318,496 L320,508 L315,518 L305,522 L295,518 L285,510 L278,502 L272,498 L265,500 L260,510 L262,522 L270,530 L280,535 L290,532 L300,525 L308,520 L315,522 L320,530 L318,542 L310,550 L300,555 L290,552 L282,545 L276,538 L270,535 L262,538 L258,548 L262,558 L270,564 L280,566 L290,562 L298,555 L305,552 L312,555 L318,564 L320,575 L315,584 L305,588 L295,585 L287,578 L280,572 L272,570 L265,574 L262,584 L266,594 L274,600 L284,602 L294,598 L302,590 L308,585 L315,588 L320,598 L318,610 L310,618 L300,622 L290,618 L282,610 L276,604 L270,602 L264,606 L262,616 L266,626 L274,632 L284,634 L294,630 L302,622 L308,618 L315,622 L320,632 L318,644 L310,652 L300,656 L290,652 L282,644 L276,638 L270,636 L264,640 L262,650 L266,660 L274,666 L284,668 L294,664 L302,656 L308,652 L315,656 L320,666 L318,678 L310,686 L300,690 L290,686 L282,678 L276,672 L270,670 L264,674 L262,684 L266,694 L274,700 L284,702 L294,698 L302,690 L308,686 L315,690 L320,700 L318,712 L310,720 L300,724 L290,720 L282,712 L276,706 L270,704 L264,708 L262,718 L266,728 L274,734 L284,736 L294,732 L302,724 L308,720 L315,724 L320,734 L318,746 L310,754 L300,758 L290,754 L282,746 L276,740 L270,738 L264,742 L262,752 L266,762 L274,768 L284,770 L294,766 L302,758 L308,754 L315,758 L320,768 L318,780 L310,788 L300,792 L290,788 L282,780 L276,774 L270,772 L264,776 L262,786 L266,796 L274,802 L284,804 L294,800 L302,792 L308,788 L315,792 L320,802 L318,814 L310,822 L300,826 L290,822 L282,814 L276,808 L270,806 L264,810 L262,820 L266,830 L274,836 L284,838 L294,834 L302,826 L308,822 L315,826 L320,836 L318,848 L310,856 L300,860 L290,856 L282,848 L276,842 L270,840 L264,844 L262,854 L266,864 L274,870 L284,872 L294,868 L302,860 L308,856 L315,860 L320,870 L318,882 L310,890 L300,894 L290,890 L282,882 L276,876 L270,874 L264,878 L262,888 L266,898 L274,900";

export default function SupplyChainPage() {
  const { language } = useLanguage();
  const { targetNetwork } = useTargetNetwork();
  const publicClient = usePublicClient({ chainId: targetNetwork.id });
  const { data: agriContract, isLoading: contractLoading } = useDeployedContractInfo({
    contractName: "AgriProduct",
    chainId: targetNetwork.id as AllowedChainIds,
  });
  const [products, setProducts] = useState<{ id: number; info: ProductInfo }[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<OriginNode | null>(null);
  const [popupPos, setPopupPos] = useState<{ x: number; y: number } | null>(null);
  const [hoveredDest, setHoveredDest] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const copy = {
    en: {
      title: "Supply Chain Map",
      subtitle: "Real-time product origin & distribution visualization",
      hero: "Agricultural Supply Chain",
      heroSub: "From farm to table — on-chain transparency",
      kpiTitle: "Network Stats",
      inTransit: "Products On-Chain",
      provinces: "Origin Provinces",
      destCities: "Distribution Hubs",
      todayNew: "Trace Logs",
      recentTitle: "Recent Products",
      noProducts: "No products on-chain yet.",
      clickHint: "Click an origin node to view products",
      selectedTitle: "Products from",
      close: "✕ Close",
      category: "Category",
      batch: "Batch",
      loading: "Loading chain data…",
      back: "← Back",
    },
    zh: {
      title: "供应链地图",
      subtitle: "实时产品产地与流通可视化",
      hero: "农产品供应链",
      heroSub: "从田间到餐桌 — 链上全程透明",
      kpiTitle: "网络统计",
      inTransit: "链上产品数",
      provinces: "产地省份数",
      destCities: "流通枢纽",
      todayNew: "溯源日志",
      recentTitle: "最近产品",
      noProducts: "链上暂无产品。",
      clickHint: "点击产地节点查看产品",
      selectedTitle: "来自",
      close: "✕ 关闭",
      category: "类别",
      batch: "批次",
      loading: "加载链上数据…",
      back: "← 返回",
    },
  } as const;
  const t = copy[language];

  const unknownOriginCoord = useMemo(
    () => ({ x: 490, y: 390, label: language === "zh" ? "其他产地" : "Other" }),
    [language],
  );

  useEffect(() => {
    if (contractLoading) return;
    let cancelled = false;
    (async () => {
      if (!publicClient || !agriContract?.address) {
        if (!cancelled) {
          setProducts([]);
          setLoading(false);
        }
        return;
      }
      if (!cancelled) setLoading(true);
      try {
        const addr = agriContract.address;
        const total = await publicClient.readContract({ address: addr, abi: agriAbi, functionName: "totalSupply" });
        const count = Number(total);
        if (count === 0) {
          if (!cancelled) setProducts([]);
          return;
        }
        const ids = await Promise.all(
          Array.from({ length: count }, (_, i) =>
            publicClient.readContract({ address: addr, abi: agriAbi, functionName: "tokenByIndex", args: [BigInt(i)] }),
          ),
        );
        const infos = await Promise.all(
          ids.map(id => publicClient.readContract({ address: addr, abi: agriAbi, functionName: "getProductInfo", args: [id] })),
        );
        if (!cancelled) setProducts(ids.map((id, i) => ({ id: Number(id), info: infos[i] as ProductInfo })));
      } catch {
        if (!cancelled) setProducts([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [publicClient, agriContract?.address, contractLoading]);

  // Group products by matched province (or “其他” when origin text does not map to the SVG)
  const originNodes = useMemo<OriginNode[]>(() => {
    const map = new Map<string, OriginNode>();
    for (const { id, info } of products) {
      const raw = (info.origin || "").trim();
      const coord = raw ? matchProvince(raw) ?? unknownOriginCoord : unknownOriginCoord;
      const key = `${coord.x},${coord.y},${coord.label}`;
      if (!map.has(key)) map.set(key, { coord, products: [] });
      map.get(key)!.products.push({ id, name: info.name, origin: info.origin, category: info.category });
    }
    return Array.from(map.values());
  }, [products, unknownOriginCoord]);

  // Mock stats
  const rand = seededRand(products.length + 42);
  const traceLogs = products.length * 7 + Math.floor(rand() * 20);
  const destCount = Math.min(DEST_CITIES.length, Math.max(2, Math.floor(products.length * 0.8)));
  const usedDests = DEST_CITIES.slice(0, destCount);

  // Flow lines: each origin → random 1-3 dest cities
  const flowLines = useMemo(() => {
    const lines: { x1: number; y1: number; x2: number; y2: number; delay: number }[] = [];
    originNodes.forEach((node, ni) => {
      const r = seededRand(ni * 31 + 7);
      const numDests = Math.min(usedDests.length, 1 + Math.floor(r() * 2));
      for (let d = 0; d < numDests; d++) {
        const destIdx = Math.floor(r() * usedDests.length);
        lines.push({
          x1: node.coord.x, y1: node.coord.y,
          x2: usedDests[destIdx].x, y2: usedDests[destIdx].y,
          delay: (ni * 0.3 + d * 0.15) % 2,
        });
      }
    });
    // Add mock lines if no real data
    if (lines.length === 0) {
      const mockOrigins = [
        PROVINCE_COORDS["Heilongjiang"],
        PROVINCE_COORDS["Shandong"],
        PROVINCE_COORDS["Sichuan"],
        PROVINCE_COORDS["Guangdong"],
        PROVINCE_COORDS["Xinjiang"],
      ];
      mockOrigins.forEach((o, i) => {
        if (!o) return;
        const dest = DEST_CITIES[i % DEST_CITIES.length];
        lines.push({ x1: o.x, y1: o.y, x2: dest.x, y2: dest.y, delay: i * 0.4 });
      });
    }
    return lines;
  }, [originNodes, usedDests]);

  const displayOrigins = originNodes.length > 0
    ? originNodes
    : [
        { coord: PROVINCE_COORDS["Heilongjiang"]!, products: [] },
        { coord: PROVINCE_COORDS["Shandong"]!, products: [] },
        { coord: PROVINCE_COORDS["Sichuan"]!, products: [] },
        { coord: PROVINCE_COORDS["Guangdong"]!, products: [] },
        { coord: PROVINCE_COORDS["Xinjiang"]!, products: [] },
      ];

  const recentProducts = products.slice(-5).reverse();

  return (
    <div className="relative flex flex-col flex-1 min-h-0 bg-base-200">
      {/* Glow blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[-12%] left-[-10%] w-[46%] h-[46%] bg-primary/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-12%] right-[-10%] w-[46%] h-[46%] bg-secondary/20 rounded-full blur-[120px]" />
        <div className="absolute top-[35%] left-[35%] w-[28%] h-[28%] bg-accent/10 rounded-full blur-[110px]" />
      </div>

      <div className="relative z-10 px-5 sm:px-6 py-8 lg:py-10">
        <div className="mx-auto w-full max-w-7xl flex flex-col gap-5">

          {/* Hero strip */}
          <div className="glass-card rounded-[2.5rem] px-8 py-5 border border-white/10 flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-widest opacity-40 font-bold mb-1">{t.title}</p>
              <h1 className="text-2xl sm:text-3xl font-black dreamy-gradient-text">{t.hero}</h1>
              <p className="text-xs opacity-50 mt-0.5">{t.heroSub}</p>
            </div>
            <Link href="/" className="text-xs opacity-40 hover:opacity-80 transition-opacity shrink-0">{t.back}</Link>
          </div>

          {/* Main grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

            {/* LEFT: KPI + recent */}
            <div className="lg:col-span-3 flex flex-col gap-4">
              <div className="glass-card rounded-[2.25rem] p-6 border border-white/10">
                <p className="text-[10px] uppercase tracking-widest opacity-40 font-bold mb-4">{t.kpiTitle}</p>
                <div className="flex flex-col gap-3">
                  {[
                    { label: t.inTransit, value: loading || contractLoading ? "…" : String(products.length), color: "text-primary" },
                    { label: t.provinces, value: loading || contractLoading ? "…" : String(displayOrigins.length), color: "text-secondary" },
                    { label: t.destCities, value: String(destCount), color: "text-accent" },
                    { label: t.todayNew, value: loading || contractLoading ? "…" : String(traceLogs), color: "text-success" },
                  ].map(({ label, value, color }) => (
                    <div key={label} className="rounded-2xl px-4 py-3 bg-base-100/30 border border-base-content/5 flex items-center justify-between">
                      <span className="text-xs opacity-60">{label}</span>
                      <span className={`text-xl font-black font-mono ${color}`}>{value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-card rounded-[2.25rem] p-6 border border-white/10 flex-1">
                <p className="text-[10px] uppercase tracking-widest opacity-40 font-bold mb-4">{t.recentTitle}</p>
                {loading || contractLoading
                  ? <p className="text-xs opacity-30 text-center py-4">{t.loading}</p>
                  : recentProducts.length === 0
                    ? <p className="text-xs opacity-30 text-center py-4">{t.noProducts}</p>
                    : recentProducts.map(({ id, info }) => (
                      <div key={id} className="flex items-center gap-3 py-2 border-b border-base-content/5 last:border-0">
                        <div className="w-7 h-7 rounded-xl bg-primary/10 flex items-center justify-center text-xs font-black text-primary">#{id}</div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{info.name || `Product #${id}`}</p>
                          <p className="text-[10px] opacity-40 truncate">{info.origin}</p>
                        </div>
                      </div>
                    ))
                }
              </div>
            </div>

            {/* RIGHT: Map */}
            <div className="lg:col-span-9 glass-card rounded-[2.25rem] p-5 border border-white/10 relative overflow-hidden" style={{ minHeight: 320 }}>
              <p className="text-[10px] uppercase tracking-widest opacity-40 font-bold mb-3">{t.clickHint}</p>

              <svg
                ref={svgRef}
                viewBox="100 80 780 620"
                className="w-full h-full"
                style={{ minHeight: 280 }}
              >
                <defs>
                  <radialGradient id="nodeGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="destGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="var(--color-secondary)" stopOpacity="0.5" />
                    <stop offset="100%" stopColor="var(--color-secondary)" stopOpacity="0" />
                  </radialGradient>
                  <filter id="glow">
                    <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                    <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
                  </filter>
                  <marker id="arrow" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
                    <path d="M0,0 L0,6 L6,3 z" fill="var(--color-secondary)" opacity="0.5" />
                  </marker>
                </defs>

                {/* Map background grid */}
                {Array.from({ length: 8 }, (_, i) => (
                  <line key={`h${i}`} x1="100" y1={80 + i * 80} x2="880" y2={80 + i * 80} stroke="currentColor" strokeOpacity="0.04" strokeWidth="1" />
                ))}
                {Array.from({ length: 10 }, (_, i) => (
                  <line key={`v${i}`} x1={100 + i * 80} y1="80" x2={100 + i * 80} y2="700" stroke="currentColor" strokeOpacity="0.04" strokeWidth="1" />
                ))}

                {/* China border outline (simplified ellipse) */}
                <ellipse cx="490" cy="390" rx="310" ry="260" fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="1.5" strokeDasharray="6 4" />

                {/* Flow lines with animation */}
                {flowLines.map((line, i) => {
                  const len = Math.sqrt((line.x2 - line.x1) ** 2 + (line.y2 - line.y1) ** 2);
                  return (
                    <g key={i}>
                      {/* Base line */}
                      <line
                        x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2}
                        stroke="var(--color-secondary)" strokeOpacity="0.15" strokeWidth="1"
                      />
                      {/* Animated dash */}
                      <line
                        x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2}
                        stroke="var(--color-secondary)" strokeOpacity="0.7" strokeWidth="1.5"
                        strokeDasharray={`${len * 0.15} ${len * 0.85}`}
                        strokeLinecap="round"
                      >
                        <animate
                          attributeName="stroke-dashoffset"
                          from={len} to={-len}
                          dur="2.5s" begin={`${line.delay}s`}
                          repeatCount="indefinite"
                        />
                      </line>
                    </g>
                  );
                })}

                {/* Destination city nodes */}
                {usedDests.map((dest, i) => (
                  <g key={`dest-${i}`}
                    onMouseEnter={() => setHoveredDest(i)}
                    onMouseLeave={() => setHoveredDest(null)}
                    style={{ cursor: "pointer" }}
                  >
                    <circle cx={dest.x} cy={dest.y} r="18" fill="url(#destGlow)" />
                    <circle cx={dest.x} cy={dest.y} r="5" fill="var(--color-secondary)" opacity="0.9" filter="url(#glow)">
                      <animate attributeName="r" values="5;7;5" dur="2s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
                      <animate attributeName="opacity" values="0.9;0.5;0.9" dur="2s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
                    </circle>
                    <circle cx={dest.x} cy={dest.y} r="10" fill="none" stroke="var(--color-secondary)" strokeOpacity="0.3" strokeWidth="1">
                      <animate attributeName="r" values="10;16;10" dur="2s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
                      <animate attributeName="opacity" values="0.3;0;0.3" dur="2s" begin={`${i * 0.3}s`} repeatCount="indefinite" />
                    </circle>
                    {hoveredDest === i && (
                      <text x={dest.x} y={dest.y - 14} textAnchor="middle" fontSize="9" fill="var(--color-secondary)" opacity="0.9">{dest.label}</text>
                    )}
                  </g>
                ))}

                {/* Origin nodes */}
                {displayOrigins.map((node, i) => (
                  <g key={`origin-${i}`}
                    onClick={() => {
                      if (node.products.length === 0) return;
                      // Convert SVG viewBox coords to percentage within the SVG element
                      if (svgRef.current) {
                        const vb = { x: 100, y: 80, w: 780, h: 620 }; // matches viewBox
                        const pctX = (node.coord.x - vb.x) / vb.w;
                        const pctY = (node.coord.y - vb.y) / vb.h;
                        setPopupPos({ x: pctX, y: pctY });
                      }
                      setSelected(node);
                    }}
                    style={{ cursor: node.products.length > 0 ? "pointer" : "default" }}
                  >
                    <circle cx={node.coord.x} cy={node.coord.y} r="22" fill="url(#nodeGlow)" />
                    <circle
                      cx={node.coord.x} cy={node.coord.y}
                      r={6 + Math.min(node.products.length * 1.5, 8)}
                      fill="var(--color-primary)" opacity="0.9"
                      filter="url(#glow)"
                    />
                    <text x={node.coord.x} y={node.coord.y + 18} textAnchor="middle" fontSize="9" fill="currentColor" opacity="0.6">
                      {node.coord.label}
                    </text>
                    {node.products.length > 0 && (
                      <text x={node.coord.x} y={node.coord.y + 4} textAnchor="middle" fontSize="8" fill="var(--color-primary-content)" fontWeight="bold">
                        {node.products.length}
                      </text>
                    )}
                  </g>
                ))}
              </svg>

              {/* Selected node popup — positioned near the clicked node */}
              {selected && popupPos && (
                <div
                  className="absolute glass-card rounded-2xl p-4 border border-primary/20 shadow-2xl z-20"
                  style={{
                    left: `${Math.min(Math.max(popupPos.x * 100, 2), 55)}%`,
                    top: `${Math.min(Math.max(popupPos.y * 100 - 2, 4), 55)}%`,
                    width: "min(220px, 85%)",
                    maxWidth: "220px",
                    // flip horizontally when too close to right edge
                    transform: popupPos.x > 0.65 ? "translateX(-100%)" : "translateX(0)",
                  }}
                >
                  {/* Arrow pointing down toward node */}
                  <div
                    className="absolute w-3 h-3 bg-base-100/80 border-b border-r border-primary/20 rotate-45"
                    style={{
                      bottom: "-7px",
                      left: popupPos.x > 0.65 ? "auto" : "18px",
                      right: popupPos.x > 0.65 ? "18px" : "auto",
                    }}
                  />
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs font-bold text-primary">{t.selectedTitle} {selected.coord.label}</p>
                    <button
                      onClick={() => { setSelected(null); setPopupPos(null); }}
                      className="text-[10px] opacity-40 hover:opacity-80 ml-2 shrink-0"
                    >{t.close}</button>
                  </div>
                  <div className="flex flex-col gap-2 max-h-44 overflow-y-auto">
                    {selected.products.map(p => (
                      <Link key={p.id} href={`/verify/${p.id}`}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 bg-base-100/30 hover:bg-primary/10 transition-colors">
                        <span className="text-[10px] font-black text-primary w-6">#{p.id}</span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">{p.name}</p>
                          <p className="text-[9px] opacity-40">{p.category}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
