"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { usePublicClient } from "wagmi";
import { useLanguage } from "~~/components/LanguageProvider";
import { useTargetNetwork } from "~~/hooks/scaffold-eth/useTargetNetwork";
import { getAgriProductAddress } from "~~/utils/agriProductAddress";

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

const catIcon: Record<string, string> = { Grain: "🌾", Fruit: "🍎", Vegetable: "🥦", Livestock: "🐄" };
const actionDot: Record<string, string> = { Creation: "bg-primary", Sowing: "bg-success", Fertilizing: "bg-accent", "Pest Control": "bg-warning", Harvest: "bg-secondary" };

export default function VerifyPage() {
  const { tokenId } = useParams<{ tokenId: string }>();
  const { language } = useLanguage();
  const { targetNetwork } = useTargetNetwork();
  const publicClient = usePublicClient({ chainId: targetNetwork.id });
  const [product, setProduct] = useState<ProductInfo | null>(null);
  const [logs, setLogs] = useState<TraceLog[]>([]);
  const [image, setImage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pageUrl, setPageUrl] = useState("");
  const [copied, setCopied] = useState(false);

  const copy = {
    en: {
      certified: "✓ BLOCKCHAIN CERTIFIED", certifiedSub: "Immutable lifecycle record on-chain",
      back: "← Back", productInfo: "Product Information", batchId: "Batch ID", origin: "Origin",
      category: "Category", harvest: "Harvest Date", timeline: "Traceability Timeline",
      timelineSub: "records on-chain", noLogs: "No trace logs recorded yet.",
      operator: "Operator", remarks: "Remarks", viewProof: "View Proof →",
      scanTitle: "Scan to Verify", scanSub: "Open this page on any device",
      chainInfo: "On-Chain Data", tokenIdLabel: "Token ID",
      imageHash: "Image Hash (SHA-256)", noHash: "No hash recorded",
      explorer: "Block Explorer →", copyHash: "Copy", copied: "Copied!",
      notFound: "Product Not Found", notFoundSub: "does not exist on-chain", notFoundBtn: "Back to Traceability",
    },
    zh: {
      certified: "✓ 区块链认证", certifiedSub: "产品全生命周期已上链，不可篡改",
      back: "← 返回", productInfo: "产品信息", batchId: "批次号", origin: "产地",
      category: "类别", harvest: "收获日期", timeline: "溯源时间轴",
      timelineSub: "条链上记录", noLogs: "暂无溯源日志。",
      operator: "操作员", remarks: "备注", viewProof: "查看证明 →",
      scanTitle: "扫码验真", scanSub: "任意设备扫码即可访问本页",
      chainInfo: "链上数据", tokenIdLabel: "Token ID",
      imageHash: "图片哈希（SHA-256）", noHash: "未记录",
      explorer: "区块浏览器 →", copyHash: "复制", copied: "已复制！",
      notFound: "未找到产品", notFoundSub: "不存在于链上", notFoundBtn: "返回溯源页",
    },
  } as const;
  const t = copy[language];

  useEffect(() => { setPageUrl(window.location.href); }, []);

  useEffect(() => {
    if (!tokenId || !publicClient) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    setProduct(null);
    (async () => {
      try {
        const addr = getAgriProductAddress(targetNetwork.id);
        if (!addr) throw new Error("Contract not deployed on this network");
        const [info, traceLogs] = await Promise.all([
          publicClient.readContract({ address: addr, abi: agriAbi, functionName: "getProductInfo", args: [BigInt(tokenId)] }),
          publicClient.readContract({ address: addr, abi: agriAbi, functionName: "getTraceLogs", args: [BigInt(tokenId)] }),
        ]);
        if (cancelled) return;
        setProduct(info as ProductInfo);
        setLogs(traceLogs as TraceLog[]);
        const meta = await fetch(`/api/nft/metadata/${tokenId}?chainId=${targetNetwork.id}`)
          .then(r => (r.ok ? r.json() : {}))
          .catch(() => ({}));
        if (!cancelled && meta.image) setImage(meta.image);
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tokenId, publicClient, targetNetwork.id]);

  const copyHash = () => { navigator.clipboard.writeText(product?.imageHash || ""); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  const isZeroHash = (h: string) => /^0x0+$/.test(h);
  const locale = language === "zh" ? "zh-CN" : "en-US";

  if (loading) return (
    <div className="flex flex-1 items-center justify-center bg-base-200">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[-12%] left-[-10%] w-[46%] h-[46%] bg-primary/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-12%] right-[-10%] w-[46%] h-[46%] bg-secondary/20 rounded-full blur-[120px]" />
      </div>
      <div className="relative z-10 flex flex-col items-center gap-3">
        <span className="loading loading-spinner loading-lg text-primary" />
        <p className="text-xs opacity-40 font-mono">Loading token #{tokenId}…</p>
      </div>
    </div>
  );

  if (error || !product) return (
    <div className="flex flex-1 items-center justify-center bg-base-200 px-6">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-error/5 rounded-full blur-[160px]" />
      </div>
      <div className="glass-card rounded-[2.5rem] p-10 text-center relative z-10 max-w-sm w-full border border-white/10">
        <div className="text-5xl mb-4">🔍</div>
        <h2 className="text-xl font-black text-error mb-2">{t.notFound}</h2>
        <p className="opacity-50 text-sm mb-6">Token #{tokenId} {t.notFoundSub}</p>
        <Link href="/traceability" className="btn btn-primary rounded-full px-8">{t.notFoundBtn}</Link>
      </div>
    </div>
  );

  const hasHash = product.imageHash && !isZeroHash(product.imageHash);
  const shortHash = hasHash ? product.imageHash.slice(0, 14) + "…" + product.imageHash.slice(-10) : null;

  return (
    <div className="relative flex flex-col flex-1 min-h-0 bg-base-200">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[-12%] left-[-10%] w-[46%] h-[46%] bg-primary/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-12%] right-[-10%] w-[46%] h-[46%] bg-secondary/20 rounded-full blur-[120px]" />
        <div className="absolute top-[35%] left-[35%] w-[28%] h-[28%] bg-accent/10 rounded-full blur-[110px]" />
      </div>

      <div className="relative z-10 px-5 sm:px-6 py-8 lg:py-10">
        <div className="mx-auto w-full max-w-6xl flex flex-col gap-5">

          {/* ── TOP HERO: image + info + QR all in one card ── */}
          <div className="glass-card rounded-[2.5rem] border border-white/10 overflow-hidden">
            {/* Certified strip */}
            <div className="flex items-center gap-3 px-7 py-2.5 bg-success/10 border-b border-success/15">
              <span className="relative flex h-2 w-2 flex-shrink-0">
                <span className="absolute inline-flex h-full w-full rounded-full bg-success opacity-70 animate-ping" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
              </span>
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-success">{t.certified}</span>
              <span className="hidden sm:block text-[10px] opacity-40 ml-1">— {t.certifiedSub}</span>
              <Link href="/traceability" className="ml-auto text-[11px] opacity-50 hover:opacity-100 transition-opacity">{t.back}</Link>
            </div>

            {/* 3-col hero body */}
            <div className="grid grid-cols-1 md:grid-cols-[auto_1fr_auto] gap-0 divide-y md:divide-y-0 md:divide-x divide-base-content/5">

              {/* Image */}
              <div className="w-full md:w-52 h-52 flex-shrink-0 overflow-hidden bg-base-100/20 flex items-center justify-center">
                {image
                  ? <img src={image} alt={product.name} className="w-full h-full object-cover" />
                  : <span className="text-7xl">{catIcon[product.category] || "🌿"}</span>
                }
              </div>

              {/* Product meta */}
              <div className="p-7 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-[10px] opacity-40 uppercase tracking-widest mb-1 font-medium">{t.productInfo}</p>
                  <h1 className="text-3xl sm:text-4xl font-black tracking-tight dreamy-gradient-text leading-tight">
                    {product.name || `Product #${tokenId}`}
                  </h1>
                  <p className="opacity-40 text-xs font-mono mt-1">Token #{tokenId} · AgriProduct (AGRI)</p>
                </div>

                {/* 2×2 info pills */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { label: t.batchId, value: product.batchId, color: "text-base-content" },
                    { label: t.origin, value: product.origin, color: "text-secondary" },
                    { label: t.category, value: `${catIcon[product.category] || ""} ${product.category}`, color: "text-accent" },
                    { label: t.harvest, value: product.harvestDate ? new Date(Number(product.harvestDate) * 1000).toLocaleDateString(locale) : "—", color: "text-base-content" },
                  ].map(({ label, value, color }) => (
                    <div key={label} className="rounded-2xl px-3 py-2.5 bg-base-100/30 border border-base-content/5">
                      <p className="text-[9px] uppercase tracking-wider opacity-40 mb-0.5">{label}</p>
                      <p className={`text-xs font-bold ${color} truncate`}>{value || "—"}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* QR side panel */}
              <div className="flex flex-col items-center justify-center gap-3 px-7 py-6 bg-base-100/10">
                <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">{t.scanTitle}</p>
                <div className="p-2.5 rounded-xl bg-white shadow-lg shadow-primary/10 ring-2 ring-primary/20">
                  <QRCodeSVG value={pageUrl || `http://localhost:3000/verify/${tokenId}`} size={120} fgColor="#064e3b" />
                </div>
                <p className="text-[9px] opacity-30 font-mono text-center max-w-[130px] break-all leading-relaxed">{t.scanSub}</p>
              </div>
            </div>
          </div>

          {/* ── BOTTOM ROW: timeline + chain info ── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

            {/* Timeline */}
            <div className="lg:col-span-8 glass-card rounded-[2.25rem] p-7 border border-white/10">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-lg font-bold">{t.timeline}</h2>
                  <p className="text-[10px] opacity-40 mt-0.5 font-mono">{logs.length} {t.timelineSub}</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-[10px] font-bold text-primary">
                  {logs.length} logs
                </span>
              </div>

              {logs.length === 0
                ? <p className="text-sm opacity-30 text-center py-8">{t.noLogs}</p>
                : (
                  <div>
                    {logs.map((log, i) => (
                      <div key={i} className="flex gap-3 group">
                        <div className="flex flex-col items-center pt-1.5">
                          <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${actionDot[log.action] || "bg-base-content/30"} ring-[3px] ring-primary/10`} />
                          {i < logs.length - 1 && <div className="w-px flex-1 mt-1.5 bg-base-content/8" />}
                        </div>
                        <div className={`flex-1 ${i < logs.length - 1 ? "pb-5" : ""}`}>
                          <div className="flex items-center gap-2 flex-wrap mb-1.5">
                            <span className="text-sm font-black text-primary">{log.action}</span>
                            <span className="text-[10px] opacity-35 font-mono">{new Date(Number(log.timestamp) * 1000).toLocaleString(locale)}</span>
                          </div>
                          <div className="rounded-xl p-3 bg-base-100/25 border border-base-content/5 group-hover:border-primary/10 transition-colors">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-xs">
                              {log.operator && (
                                <div className="flex gap-2">
                                  <span className="opacity-40 w-12 flex-shrink-0">{t.operator}</span>
                                  <span className="font-mono font-semibold truncate">{log.operator}</span>
                                </div>
                              )}
                              {log.remarks && (
                                <div className="flex gap-2">
                                  <span className="opacity-40 w-12 flex-shrink-0">{t.remarks}</span>
                                  <span className="opacity-70">{log.remarks}</span>
                                </div>
                              )}
                            </div>
                            {log.dataHash && (
                              <a href={`https://ipfs.io/ipfs/${log.dataHash}`} target="_blank" rel="noreferrer"
                                className="text-[10px] text-secondary hover:text-accent transition-colors mt-1.5 inline-block">
                                {t.viewProof}
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              }
            </div>

            {/* Chain info */}
            <div className="lg:col-span-4 glass-card rounded-[2.25rem] p-7 border border-white/10 flex flex-col gap-4">
              <h2 className="text-lg font-bold">{t.chainInfo}</h2>

              {/* Token ID big display */}
              <div className="rounded-2xl p-5 bg-base-100/30 border border-base-content/5 flex items-center justify-between">
                <div>
                  <p className="text-[9px] opacity-40 uppercase tracking-widest mb-1">{t.tokenIdLabel}</p>
                  <p className="text-3xl sm:text-5xl font-black font-mono text-primary tracking-tighter leading-none">#{tokenId}</p>
                </div>
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/10 flex items-center justify-center text-2xl">
                  {catIcon[product.category] || "🌿"}
                </div>
              </div>

              {/* Hash */}
              <div className="rounded-2xl p-4 bg-base-100/30 border border-base-content/5 flex-1">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[9px] opacity-40 uppercase tracking-widest">{t.imageHash}</p>
                  {hasHash && (
                    <button onClick={copyHash}
                      className="text-[9px] px-2 py-0.5 rounded-full border border-base-content/10 hover:border-primary/30 hover:text-primary transition-all">
                      {copied ? t.copied : t.copyHash}
                    </button>
                  )}
                </div>
                {shortHash
                  ? <p className="text-[11px] font-mono opacity-55 break-all leading-relaxed">{shortHash}</p>
                  : <p className="text-xs opacity-25 italic">{t.noHash}</p>
                }
              </div>

              {/* Network */}
              <div className="rounded-2xl px-4 py-3 bg-base-100/20 border border-base-content/5 flex items-center gap-3">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-success opacity-60 animate-ping" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
                </span>
                <div>
                  <p className="text-[9px] opacity-40 uppercase tracking-widest">Network</p>
                  <p className="text-xs font-bold font-mono">
                    {targetNetwork.name} · #{targetNetwork.id}
                  </p>
                </div>
              </div>

              <Link href="/blockexplorer"
                className="btn btn-sm rounded-full border border-base-content/15 hover:border-primary/50 hover:text-primary hover:bg-primary/5 transition-all text-xs">
                {t.explorer}
              </Link>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
