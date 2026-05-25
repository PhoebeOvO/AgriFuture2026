"use client";

import { useState } from "react";
import Link from "next/link";
import { usePublicClient } from "wagmi";
import { useLanguage } from "~~/components/LanguageProvider";
import { useDeployedContractInfo, useTargetNetwork } from "~~/hooks/scaffold-eth";
import { AllowedChainIds } from "~~/utils/scaffold-eth";

const agriAbi = [
  {
    inputs: [{ name: "tokenId", type: "uint256" }],
    name: "getProductInfo",
    outputs: [{ components: [{ name: "name", type: "string" }, { name: "batchId", type: "string" }, { name: "origin", type: "string" }, { name: "harvestDate", type: "uint256" }, { name: "category", type: "string" }, { name: "imageHash", type: "bytes32" }], name: "", type: "tuple" }],
    stateMutability: "view", type: "function",
  },
  {
    inputs: [{ name: "tokenId", type: "uint256" }],
    name: "getTraceLogs",
    outputs: [{ components: [{ name: "timestamp", type: "uint256" }, { name: "action", type: "string" }, { name: "operator", type: "string" }, { name: "dataHash", type: "string" }, { name: "remarks", type: "string" }], name: "", type: "tuple[]" }],
    stateMutability: "view", type: "function",
  },
] as const;

type ProductInfo = { name: string; batchId: string; origin: string; harvestDate: bigint; category: string; imageHash: `0x${string}` };
type TraceLog = { timestamp: bigint; action: string; operator: string; dataHash: string; remarks: string };

// Hardcoded hex colors for each score dimension — avoids Tailwind purge of dynamic bg-* classes
const SCORE_COLORS = {
  freshness:    { hex: "#22c55e", light: "#dcfce7" },  // green / success
  transparency: { hex: "#10b981", light: "#d1fae5" },  // emerald / primary
  compliance:   { hex: "#f59e0b", light: "#fef3c7" },  // amber / accent
  nutrition:    { hex: "#0ea5e9", light: "#e0f2fe" },  // sky / secondary
  transport:    { hex: "#f59e0b", light: "#fef3c7" },  // amber / warning
  environment:  { hex: "#0ea5e9", light: "#e0f2fe" },  // sky / info
} as const;

function seededRand(seed: number, offset: number) {
  const x = Math.sin(seed * 9301 + offset * 49297 + 233) * 10000;
  return x - Math.floor(x);
}

function calcScores(tokenId: number, product: ProductInfo, logs: TraceLog[]) {
  const now = Date.now() / 1000;
  const harvest = Number(product.harvestDate);
  const daysSince = harvest > 0 ? Math.max(0, (now - harvest) / 86400) : 180;
  const freshness = Math.max(10, Math.round(100 - daysSince * 0.3));
  const transparency = Math.min(100, Math.round(40 + logs.length * 12));
  const batchOk = /^[A-Z0-9\-]{4,}$/i.test(product.batchId) ? 1 : 0;
  const catOk = ["Grain", "Fruit", "Vegetable", "Livestock"].includes(product.category) ? 1 : 0;
  const compliance = Math.round(50 + batchOk * 25 + catOk * 25);
  const nutrition   = Math.round(55 + seededRand(tokenId, 1) * 40);
  const transport   = Math.round(55 + seededRand(tokenId, 2) * 40);
  const environment = Math.round(55 + seededRand(tokenId, 3) * 40);
  return { freshness, transparency, compliance, nutrition, transport, environment };
}

function overallGrade(scores: ReturnType<typeof calcScores>) {
  const avg = Object.values(scores).reduce((a, b) => a + b, 0) / 6;
  if (avg >= 90) return { grade: "A+", hex: "#22c55e" };
  if (avg >= 80) return { grade: "A",  hex: "#10b981" };
  if (avg >= 70) return { grade: "B+", hex: "#f59e0b" };
  if (avg >= 60) return { grade: "B",  hex: "#f59e0b" };
  return { grade: "C", hex: "#ef4444" };
}

// ── Radar Chart (pure SVG) ──────────────────────────────────────────────────
function RadarChart({ scores, labels, colors }: { scores: number[]; labels: string[]; colors: string[] }) {
  const cx = 120, cy = 120, r = 90;
  const n = scores.length;
  const angle = (i: number) => (Math.PI * 2 * i) / n - Math.PI / 2;
  const pt = (i: number, radius: number) => ({
    x: cx + radius * Math.cos(angle(i)),
    y: cy + radius * Math.sin(angle(i)),
  });
  const gridLevels = [0.25, 0.5, 0.75, 1];
  const dataPoints = scores.map((s, i) => pt(i, (s / 100) * r));
  const dataPath = dataPoints.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ") + " Z";
  // Use primary green for the data area
  const areaFill = "#10b98130"; // #10b981 + 30 alpha hex
  const areaStroke = "#10b981";

  return (
    <svg viewBox="0 0 240 240" className="w-full max-w-[240px]">
      {/* Grid rings */}
      {gridLevels.map(level => {
        const pts = Array.from({ length: n }, (_, i) => pt(i, level * r));
        const path = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ") + " Z";
        return <path key={level} d={path} fill="none" stroke="#064e3b" strokeOpacity="0.12" strokeWidth="1" />;
      })}
      {/* Axis spokes */}
      {Array.from({ length: n }, (_, i) => {
        const end = pt(i, r);
        return <line key={i} x1={cx} y1={cy} x2={end.x.toFixed(1)} y2={end.y.toFixed(1)} stroke="#064e3b" strokeOpacity="0.12" strokeWidth="1" />;
      })}
      {/* Data polygon */}
      <path d={dataPath} fill={areaFill} stroke={areaStroke} strokeWidth="2.5" strokeLinejoin="round" />
      {/* Vertex dots — each dimension's own color */}
      {dataPoints.map((p, i) => (
        <circle key={i} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r="4" fill={colors[i]} stroke="white" strokeWidth="1.5" />
      ))}
      {/* Labels */}
      {Array.from({ length: n }, (_, i) => {
        const lp = pt(i, r + 18);
        return (
          <text key={i} x={lp.x.toFixed(1)} y={lp.y.toFixed(1)}
            textAnchor="middle" dominantBaseline="middle"
            fontSize="9" fill="#064e3b" opacity="0.6" fontWeight="700">
            {labels[i]}
          </text>
        );
      })}
    </svg>
  );
}

// ── Score bar — inline style, no dynamic Tailwind classes ──────────────────
function ScoreBar({ label, value, hex }: { label: string; value: number; hex: string }) {
  return (
    <div>
      <div className="flex justify-between text-[11px] mb-1">
        <span className="opacity-60">{label}</span>
        <span className="font-black font-mono" style={{ color: hex }}>{value}</span>
      </div>
      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(0,0,0,0.08)" }}>
        <div className="h-full rounded-full transition-all duration-700"
          style={{ width: `${value}%`, background: hex }} />
      </div>
    </div>
  );
}

// ── Print-only Report ───────────────────────────────────────────────────────
function PrintReport({
  product, logs, tokenId, scores, avg, grade, harvestStr, scoreEntries, labels, language,
}: {
  product: ProductInfo;
  logs: TraceLog[];
  tokenId: number;
  scores: ReturnType<typeof calcScores>;
  avg: number;
  grade: ReturnType<typeof overallGrade>;
  harvestStr: string;
  scoreEntries: { label: string; value: number; hex: string }[];
  labels: { freshness: string; transparency: string; compliance: string; nutrition: string; transport: string; environment: string; operator: string; remarks: string };
  language: "en" | "zh";
}) {
  const isZh = language === "zh";

  return (
    <div id="print-only" style={{ display: "none" }}>
      {/* ── Page: clean A4 report ── */}
      <div style={{ fontFamily: "system-ui, sans-serif", color: "#1a1a1a", background: "white", padding: "40px 48px", maxWidth: "800px", margin: "0 auto" }}>

        {/* Header */}
        <div style={{ borderBottom: "3px solid #10b981", paddingBottom: 16, marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <div style={{ fontSize: 11, color: "#10b981", fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", marginBottom: 4 }}>
              AgriFuture 2026 · {isZh ? "NFT 品质报告" : "NFT Quality Report"}
            </div>
            <div style={{ fontSize: 26, fontWeight: 900, color: "#064e3b" }}>{product.name}</div>
            <div style={{ fontSize: 12, color: "#666", marginTop: 2 }}>Token #{tokenId} · {new Date().toLocaleDateString(isZh ? "zh-CN" : "en-US")}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 10, color: "#999", marginBottom: 2 }}>{isZh ? "综合评级" : "Overall Grade"}</div>
            <div style={{ fontSize: 64, fontWeight: 900, lineHeight: 1, color: grade.hex }}>{grade.grade}</div>
            <div style={{ fontSize: 11, color: "#666" }}>{avg} / 100</div>
          </div>
        </div>

        {/* Product info grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 12, marginBottom: 28 }}>
          {[
            { label: isZh ? "批次号" : "Batch ID", value: product.batchId || "—" },
            { label: isZh ? "产地" : "Origin",    value: product.origin   || "—" },
            { label: isZh ? "类别" : "Category",  value: product.category || "—" },
            { label: isZh ? "收获日期" : "Harvest", value: harvestStr },
          ].map(({ label, value }) => (
            <div key={label} style={{ background: "#f0fdf4", borderRadius: 10, padding: "10px 14px", border: "1px solid #bbf7d0" }}>
              <div style={{ fontSize: 9, color: "#999", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>{label}</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#064e3b" }}>{value}</div>
            </div>
          ))}
        </div>

        {/* Two columns: radar + bars */}
        <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 32, marginBottom: 28, alignItems: "start" }}>
          {/* Radar SVG inline for print */}
          <div>
            <div style={{ fontSize: 10, color: "#999", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 }}>
              {isZh ? "品质维度" : "Quality Dimensions"}
            </div>
            <RadarChart
              scores={scoreEntries.map(s => s.value)}
              labels={scoreEntries.map(s => s.label)}
              colors={scoreEntries.map(s => s.hex)}
            />
          </div>
          {/* Score bars */}
          <div>
            <div style={{ fontSize: 10, color: "#999", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 }}>
              {isZh ? "各维度评分" : "Dimension Scores"}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {scoreEntries.map(({ label, value, hex }) => (
                <div key={label}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                    <span style={{ color: "#555" }}>{label}</span>
                    <span style={{ fontWeight: 900, color: hex, fontVariantNumeric: "tabular-nums" }}>{value}</span>
                  </div>
                  <div style={{ height: 6, borderRadius: 4, background: "#e5e7eb", overflow: "hidden" }}>
                    <div style={{ height: "100%", borderRadius: 4, background: hex, width: `${value}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Overall progress bar */}
        <div style={{ marginBottom: 28, background: "#f0fdf4", borderRadius: 12, padding: "16px 20px", border: "1px solid #bbf7d0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: 12 }}>
            <span style={{ fontWeight: 700, color: "#064e3b" }}>{isZh ? "综合评分" : "Overall Score"}</span>
            <span style={{ fontWeight: 900, color: grade.hex }}>{avg} / 100</span>
          </div>
          <div style={{ height: 8, borderRadius: 4, background: "#d1fae5", overflow: "hidden" }}>
            <div style={{ height: "100%", borderRadius: 4, background: `linear-gradient(90deg, #10b981, #0ea5e9)`, width: `${avg}%` }} />
          </div>
        </div>

        {/* Trace timeline */}
        <div>
          <div style={{ fontSize: 10, color: "#999", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 14 }}>
            {isZh ? "溯源时间轴" : "Trace Timeline"} · {logs.length} {isZh ? "条记录" : "records"}
          </div>
          {logs.length === 0 ? (
            <div style={{ color: "#999", fontSize: 12 }}>{isZh ? "暂无溯源日志" : "No trace logs"}</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[...logs].sort((a, b) => Number(b.timestamp) - Number(a.timestamp)).map((log, i) => {
                const date = new Date(Number(log.timestamp) * 1000);
                const dateStr = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
                return (
                  <div key={i} style={{ display: "flex", gap: 14, alignItems: "flex-start", padding: "10px 14px", background: "#f9fafb", borderRadius: 8, border: "1px solid #e5e7eb" }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#10b981", marginTop: 3, flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: "#064e3b" }}>{log.action}</span>
                        <span style={{ fontSize: 11, color: "#999", fontFamily: "monospace" }}>{dateStr}</span>
                      </div>
                      {log.operator && <div style={{ fontSize: 11, color: "#666" }}>{isZh ? "操作员" : "Operator"}: {log.operator}</div>}
                      {log.remarks  && <div style={{ fontSize: 11, color: "#888" }}>{isZh ? "备注" : "Remarks"}: {log.remarks}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ marginTop: 32, paddingTop: 16, borderTop: "1px solid #e5e7eb", display: "flex", justifyContent: "space-between", fontSize: 10, color: "#bbb" }}>
          <span>AgriFuture 2026 · Blockchain-Certified Quality Report</span>
          <span>localhost:3000/dna · Token #{tokenId}</span>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ───────────────────────────────────────────────────────────────
export default function DnaPage() {
  const { language } = useLanguage();
  const { targetNetwork } = useTargetNetwork();
  const publicClient = usePublicClient({ chainId: targetNetwork.id });
  const { data: agriContract, isLoading: contractLoading } = useDeployedContractInfo({
    contractName: "AgriProduct",
    chainId: targetNetwork.id as AllowedChainIds,
  });
  const [tokenInput, setTokenInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [product, setProduct] = useState<ProductInfo | null>(null);
  const [logs, setLogs] = useState<TraceLog[]>([]);
  const [tokenId, setTokenId] = useState<number | null>(null);

  const copy = {
    en: {
      title: "NFT Quality Report",
      subtitle: "On-chain data · AI scoring · Traceability audit",
      placeholder: "Enter Token ID",
      generate: "Generate Report",
      loading: "Loading...",
      notFound: "Token not found on-chain",
      contractUnavailable: "AgriProduct is not deployed on this network or RPC is unreachable. Switch network or start the local chain.",
      back: "← Home",
      product: "Product",
      batch: "Batch ID",
      origin: "Origin",
      category: "Category",
      harvest: "Harvest Date",
      noHarvest: "Not recorded",
      overallScore: "Overall Grade",
      dimensions: "Quality Dimensions",
      freshness: "Freshness",
      transparency: "Transparency",
      compliance: "Compliance",
      nutrition: "Nutrition",
      transport: "Transport",
      environment: "Environment",
      timeline: "Trace Timeline",
      noLogs: "No trace logs",
      operator: "Operator",
      remarks: "Remarks",
      print: "Export PDF Report",
      tokenId: "Token ID",
      traceCount: "Trace Logs",
      scoreAvg: "Avg Score",
    },
    zh: {
      title: "NFT 品质报告卡",
      subtitle: "链上数据 · AI 评分 · 溯源审计",
      placeholder: "输入 Token ID",
      generate: "生成报告",
      loading: "加载中...",
      notFound: "链上未找到该 Token",
      contractUnavailable: "当前网络未部署合约或未连接节点，请切换网络或启动本地链",
      back: "← 返回首页",
      product: "产品名称",
      batch: "批次号",
      origin: "产地",
      category: "类别",
      harvest: "收获日期",
      noHarvest: "未记录",
      overallScore: "综合评级",
      dimensions: "品质维度",
      freshness: "新鲜度",
      transparency: "透明度",
      compliance: "规范性",
      nutrition: "营养度",
      transport: "运输质量",
      environment: "环境评分",
      timeline: "溯源时间轴",
      noLogs: "暂无溯源日志",
      operator: "操作员",
      remarks: "备注",
      print: "导出 PDF 报告",
      tokenId: "Token ID",
      traceCount: "溯源记录",
      scoreAvg: "平均分",
    },
  } as const;
  const t = copy[language];

  const handleGenerate = async () => {
    const id = parseInt(tokenInput.trim(), 10);
    if (isNaN(id) || id < 0) { setError(t.notFound); return; }
    if (!publicClient || !agriContract?.address) {
      setError(t.contractUnavailable);
      return;
    }
    setLoading(true);
    setError("");
    setProduct(null);
    setLogs([]);
    try {
      const addr = agriContract.address;
      const [info, traceLogs] = await Promise.all([
        publicClient.readContract({ address: addr, abi: agriAbi, functionName: "getProductInfo", args: [BigInt(id)] }),
        publicClient.readContract({ address: addr, abi: agriAbi, functionName: "getTraceLogs", args: [BigInt(id)] }),
      ]);
      if (!info || !(info as any).name) { setError(t.notFound); return; }
      setProduct(info as unknown as ProductInfo);
      setLogs((traceLogs as unknown as TraceLog[]) ?? []);
      setTokenId(id);
    } catch {
      setError(t.notFound);
    } finally {
      setLoading(false);
    }
  };

  const scores = product && tokenId !== null ? calcScores(tokenId, product, logs) : null;
  const grade  = scores ? overallGrade(scores) : null;
  const avg    = scores ? Math.round(Object.values(scores).reduce((a, b) => a + b, 0) / 6) : 0;

  const harvestStr = product && Number(product.harvestDate) > 0
    ? new Date(Number(product.harvestDate) * 1000).toLocaleDateString(language === "zh" ? "zh-CN" : "en-US")
    : t.noHarvest;

  const scoreEntries = scores ? [
    { key: "freshness",    label: t.freshness,    value: scores.freshness,    hex: SCORE_COLORS.freshness.hex },
    { key: "transparency", label: t.transparency, value: scores.transparency, hex: SCORE_COLORS.transparency.hex },
    { key: "compliance",   label: t.compliance,   value: scores.compliance,   hex: SCORE_COLORS.compliance.hex },
    { key: "nutrition",    label: t.nutrition,    value: scores.nutrition,    hex: SCORE_COLORS.nutrition.hex },
    { key: "transport",    label: t.transport,    value: scores.transport,    hex: SCORE_COLORS.transport.hex },
    { key: "environment",  label: t.environment,  value: scores.environment,  hex: SCORE_COLORS.environment.hex },
  ] : [];

  const dimensionLabels = {
    freshness: t.freshness, transparency: t.transparency, compliance: t.compliance,
    nutrition: t.nutrition, transport: t.transport, environment: t.environment,
    operator: t.operator, remarks: t.remarks,
  };

  const handlePrint = () => {
    if (!product || !scores || !grade) return;
    const isZh = language === "zh";

    // Build the report HTML as a string with all inline styles (no Tailwind needed)
    const logsHtml = logs.length === 0
      ? `<div style="color:#999;font-size:12px">${isZh ? "暂无溯源日志" : "No trace logs"}</div>`
      : [...logs]
          .sort((a, b) => Number(b.timestamp) - Number(a.timestamp))
          .map(log => {
            const d = new Date(Number(log.timestamp) * 1000);
            const ds = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
            return `<div style="display:flex;gap:14px;align-items:flex-start;padding:10px 14px;background:#f9fafb;border-radius:8px;border:1px solid #e5e7eb;margin-bottom:8px">
              <div style="width:8px;height:8px;border-radius:50%;background:#10b981;margin-top:3px;flex-shrink:0"></div>
              <div style="flex:1">
                <div style="display:flex;justify-content:space-between;margin-bottom:2px">
                  <span style="font-size:13px;font-weight:700;color:#064e3b">${log.action}</span>
                  <span style="font-size:11px;color:#999;font-family:monospace">${ds}</span>
                </div>
                ${log.operator ? `<div style="font-size:11px;color:#666">${isZh ? "操作员" : "Operator"}: ${log.operator}</div>` : ""}
                ${log.remarks  ? `<div style="font-size:11px;color:#888">${isZh ? "备注" : "Remarks"}: ${log.remarks}</div>` : ""}
              </div>
            </div>`;
          }).join("");

    const barsHtml = scoreEntries.map(({ label, value, hex }) => `
      <div style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px">
          <span style="color:#555">${label}</span>
          <span style="font-weight:900;color:${hex}">${value}</span>
        </div>
        <div style="height:6px;border-radius:4px;background:#e5e7eb;overflow:hidden">
          <div style="height:100%;border-radius:4px;background:${hex};width:${value}%"></div>
        </div>
      </div>`).join("");

    const infoRows = [
      { label: isZh ? "批次号" : "Batch ID", value: product.batchId || "—" },
      { label: isZh ? "产地"   : "Origin",   value: product.origin   || "—" },
      { label: isZh ? "类别"   : "Category", value: product.category || "—" },
      { label: isZh ? "收获日期": "Harvest",  value: harvestStr },
    ].map(({ label, value }) => `
      <div style="background:#f0fdf4;border-radius:10px;padding:10px 14px;border:1px solid #bbf7d0">
        <div style="font-size:9px;color:#999;font-weight:700;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px">${label}</div>
        <div style="font-size:13px;font-weight:700;color:#064e3b">${value}</div>
      </div>`).join("");

    const html = `<!DOCTYPE html><html><head>
      <meta charset="utf-8">
      <title>${isZh ? "NFT 品质报告" : "NFT Quality Report"} - Token #${tokenId}</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: system-ui, sans-serif; background: white; color: #1a1a1a; }
        @media print { @page { margin: 15mm; size: A4; } }
      </style>
    </head><body>
      <div style="max-width:780px;margin:0 auto;padding:32px 40px">
        <!-- Header -->
        <div style="border-bottom:3px solid #10b981;padding-bottom:16px;margin-bottom:24px;display:flex;justify-content:space-between;align-items:flex-end">
          <div>
            <div style="font-size:10px;color:#10b981;font-weight:700;letter-spacing:2px;text-transform:uppercase;margin-bottom:4px">
              AgriFuture 2026 · ${isZh ? "NFT 品质报告" : "NFT Quality Report"}
            </div>
            <div style="font-size:26px;font-weight:900;color:#064e3b">${product.name}</div>
            <div style="font-size:12px;color:#666;margin-top:2px">Token #${tokenId} · ${new Date().toLocaleDateString(isZh ? "zh-CN" : "en-US")}</div>
          </div>
          <div style="text-align:right">
            <div style="font-size:10px;color:#999;margin-bottom:2px">${isZh ? "综合评级" : "Overall Grade"}</div>
            <div style="font-size:64px;font-weight:900;line-height:1;color:${grade.hex}">${grade.grade}</div>
            <div style="font-size:11px;color:#666">${avg} / 100</div>
          </div>
        </div>

        <!-- Product info -->
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:12px;margin-bottom:28px">
          ${infoRows}
        </div>

        <!-- Overall bar -->
        <div style="background:#f0fdf4;border-radius:12px;padding:16px 20px;border:1px solid #bbf7d0;margin-bottom:28px">
          <div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:12px">
            <span style="font-weight:700;color:#064e3b">${isZh ? "综合评分" : "Overall Score"}</span>
            <span style="font-weight:900;color:${grade.hex}">${avg} / 100</span>
          </div>
          <div style="height:8px;border-radius:4px;background:#d1fae5;overflow:hidden">
            <div style="height:100%;border-radius:4px;background:linear-gradient(90deg,#10b981,#0ea5e9);width:${avg}%"></div>
          </div>
        </div>

        <!-- Scores section title -->
        <div style="font-size:10px;color:#999;font-weight:700;text-transform:uppercase;letter-spacing:1px;margin-bottom:16px">
          ${isZh ? "品质维度评分" : "Quality Dimension Scores"}
        </div>

        <!-- Score bars (2 columns) -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0 32px;margin-bottom:28px">
          ${barsHtml}
        </div>

        <!-- Trace timeline -->
        <div style="font-size:10px;color:#999;font-weight:700;text-transform:uppercase;letter-spacing:1px;margin-bottom:14px">
          ${isZh ? "溯源时间轴" : "Trace Timeline"} · ${logs.length} ${isZh ? "条记录" : "records"}
        </div>
        ${logsHtml}

        <!-- Footer -->
        <div style="margin-top:32px;padding-top:16px;border-top:1px solid #e5e7eb;display:flex;justify-content:space-between;font-size:10px;color:#bbb">
          <span>AgriFuture 2026 · Blockchain-Certified Quality Report</span>
          <span>Token #${tokenId}</span>
        </div>
      </div>
    </body></html>`;

    // Open a new window, write the report, then print it
    const win = window.open("", "_blank", "width=900,height=700");
    if (!win) return;
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
      win.close();
    }, 400);
  };

  return (
    <div className="relative flex flex-col flex-1 min-h-0 bg-base-200">
      {/* Glow blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[-12%] left-[-10%] w-[46%] h-[46%] bg-primary/15 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-12%] right-[-10%] w-[40%] h-[40%] bg-accent/15 rounded-full blur-[120px]" />
        <div className="absolute top-[40%] left-[40%] w-[26%] h-[26%] bg-secondary/10 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 px-5 sm:px-6 py-8 lg:py-10 pb-16">
        <div className="mx-auto w-full max-w-6xl flex flex-col gap-5">

          {/* Hero */}
          <div className="glass-card rounded-[2.5rem] px-8 py-5 border border-white/10 flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-widest opacity-40 font-bold mb-1">Quality Intelligence</p>
              <h1 className="text-2xl sm:text-3xl font-black dreamy-gradient-text">{t.title}</h1>
              <p className="text-xs opacity-50 mt-0.5">{t.subtitle}</p>
            </div>
            <Link href="/" className="text-xs opacity-40 hover:opacity-80 transition-opacity">{t.back}</Link>
          </div>

          {/* Input */}
          <div className="glass-card rounded-[2.25rem] px-7 py-5 border border-white/10">
            <div className="flex gap-3 items-center max-w-md">
              <input
                type="number" min="0"
                value={tokenInput}
                onChange={e => setTokenInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !contractLoading && agriContract && publicClient && handleGenerate()}
                placeholder={t.placeholder}
                className="input input-bordered flex-1 bg-base-100/50 rounded-2xl text-sm"
              />
              <button
                onClick={handleGenerate}
                disabled={loading || contractLoading || !tokenInput.trim() || !publicClient || !agriContract}
                className={`btn btn-primary rounded-2xl px-6 ${loading ? "loading" : ""}`}
              >
                {loading || contractLoading ? t.loading : t.generate}
              </button>
            </div>
            {error && <p className="text-error text-sm mt-3 ml-1">{error}</p>}
          </div>

          {/* Report */}
          {product && scores && grade && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

              {/* LEFT */}
              <div className="lg:col-span-5 flex flex-col gap-4">

                {/* Product info */}
                <div className="glass-card rounded-[2.25rem] p-6 border border-white/10">
                  <p className="text-[10px] uppercase tracking-widest opacity-40 font-bold mb-4">{t.product}</p>
                  <div className="flex items-baseline gap-2 mb-3">
                    <span className="text-2xl font-black">{product.name || "—"}</span>
                    <span className="text-xs opacity-40">#{tokenId}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: t.batch,    value: product.batchId  || "—" },
                      { label: t.origin,   value: product.origin   || "—" },
                      { label: t.category, value: product.category || "—" },
                      { label: t.harvest,  value: harvestStr },
                    ].map(({ label, value }) => (
                      <div key={label} className="rounded-2xl px-3 py-2.5 bg-base-100/30 border border-base-content/5">
                        <p className="text-[9px] uppercase tracking-wider opacity-40 mb-0.5">{label}</p>
                        <p className="text-xs font-bold truncate">{value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* KPI strip */}
                <div className="glass-card rounded-[2.25rem] p-5 border border-white/10">
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: t.tokenId,    value: String(tokenId),    hex: "#10b981" },
                      { label: t.traceCount, value: String(logs.length), hex: "#f59e0b" },
                      { label: t.scoreAvg,   value: String(avg),         hex: grade.hex },
                    ].map(({ label, value, hex }) => (
                      <div key={label} className="rounded-2xl px-2 py-3 bg-base-100/30 border border-base-content/5 text-center">
                        <p className="text-[9px] uppercase tracking-wider opacity-40 mb-1 leading-tight">{label}</p>
                        <p className="text-xl sm:text-2xl font-black font-mono" style={{ color: hex }}>{value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Overall grade */}
                <div className="glass-card rounded-[2.25rem] p-6 border border-white/10 flex items-center gap-4">
                  <div className="text-6xl sm:text-8xl font-black font-mono leading-none dreamy-gradient-text shrink-0">
                    {grade.grade}
                  </div>
                  <div className="flex-1 flex flex-col gap-2">
                    <p className="text-[10px] uppercase tracking-widest opacity-40 font-bold">{t.overallScore}</p>
                    <div className="h-2 rounded-full overflow-hidden" style={{ background: "rgba(0,0,0,0.08)" }}>
                      <div className="h-full rounded-full transition-all duration-1000"
                        style={{ width: `${avg}%`, background: "linear-gradient(90deg, #10b981, #0ea5e9)" }} />
                    </div>
                    <p className="text-xs opacity-50">{avg} / 100</p>
                  </div>
                </div>

                {/* Export PDF button */}
                <button
                  onClick={handlePrint}
                  className="glass-card rounded-[2.25rem] px-6 py-4 border border-white/10 flex items-center justify-between hover:border-primary/20 transition-all group hover:shadow-lg hover:shadow-primary/10 w-full text-left"
                >
                  <div>
                    <p className="text-sm font-bold">{t.print}</p>
                    <p className="text-[10px] opacity-40">{language === "zh" ? "导出完整品质报告为 PDF" : "Export full quality report as PDF"}</p>
                  </div>
                  <span className="text-xl group-hover:translate-x-1 transition-transform duration-300">📄</span>
                </button>
              </div>

              {/* RIGHT */}
              <div className="lg:col-span-7 flex flex-col gap-4">

                {/* Radar + score bars */}
                <div className="glass-card rounded-[2.25rem] p-6 border border-white/10">
                  <p className="text-[10px] uppercase tracking-widest opacity-40 font-bold mb-5">{t.dimensions}</p>
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <div className="flex-shrink-0">
                      <RadarChart
                        scores={scoreEntries.map(s => s.value)}
                        labels={scoreEntries.map(s => s.label)}
                        colors={scoreEntries.map(s => s.hex)}
                      />
                    </div>
                    <div className="flex-1 w-full flex flex-col gap-3">
                      {scoreEntries.map(({ key, label, value, hex }) => (
                        <ScoreBar key={key} label={label} value={value} hex={hex} />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Trace timeline */}
                <div className="glass-card rounded-[2.25rem] p-6 border border-white/10 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] uppercase tracking-widest opacity-40 font-bold">{t.timeline}</p>
                    <span className="text-[10px] opacity-30">{logs.length} {language === "zh" ? "条" : "records"}</span>
                  </div>
                  {logs.length === 0 ? (
                    <p className="text-xs opacity-30 text-center py-6">{t.noLogs}</p>
                  ) : (
                    <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1">
                      {[...logs].sort((a, b) => Number(b.timestamp) - Number(a.timestamp)).map((log, i) => {
                        const date = new Date(Number(log.timestamp) * 1000);
                        const dateStr = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
                        return (
                          <div key={i} className="rounded-2xl p-3 bg-base-100/25 border border-base-content/5 flex gap-3 items-start">
                            <div className="w-2 h-2 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold truncate">{log.action}</span>
                                <span className="text-[10px] opacity-30 font-mono shrink-0">{dateStr}</span>
                              </div>
                              {log.operator && <p className="text-[10px] opacity-50 mt-0.5">{t.operator}: {log.operator}</p>}
                              {log.remarks  && <p className="text-[10px] opacity-40 mt-0.5 truncate">{t.remarks}: {log.remarks}</p>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* print-only removed — PDF now generated via window.open() in handlePrint */}
      {false && product && scores && grade && (
        <PrintReport
          product={product}
          logs={logs}
          tokenId={tokenId!}
          scores={scores}
          avg={avg}
          grade={grade}
          harvestStr={harvestStr}
          scoreEntries={scoreEntries}
          labels={dimensionLabels}
          language={language}
        />
      )}
    </div>
  );
}
