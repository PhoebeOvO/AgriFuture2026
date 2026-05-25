"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePublicClient } from "wagmi";
import { useLanguage } from "~~/components/LanguageProvider";
import { useCountUp } from "~~/hooks/useCountUp";
import { useDeployedContractInfo, useTargetNetwork } from "~~/hooks/scaffold-eth";
import { AllowedChainIds } from "~~/utils/scaffold-eth";

const agriAbi = [
  {
    inputs: [],
    name: "totalSupply",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view", type: "function",
  },
  {
    inputs: [{ name: "index", type: "uint256" }],
    name: "tokenByIndex",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view", type: "function",
  },
  {
    inputs: [{ name: "tokenId", type: "uint256" }],
    name: "ownerOf",
    outputs: [{ name: "", type: "address" }],
    stateMutability: "view", type: "function",
  },
  {
    inputs: [{ name: "tokenId", type: "uint256" }],
    name: "getTraceLogs",
    outputs: [{ components: [{ name: "timestamp", type: "uint256" }, { name: "action", type: "string" }, { name: "operator", type: "string" }, { name: "dataHash", type: "string" }, { name: "remarks", type: "string" }], name: "", type: "tuple[]" }],
    stateMutability: "view", type: "function",
  },
] as const;

// Points: 100 per NFT minted + 20 per trace log
const PTS_MINT  = 100;
const PTS_TRACE = 20;

interface WalletStat {
  address: string;
  mintCount: number;
  traceCount: number;
  points: number;
}

// SVG line chart — 7-day cumulative points trend
function LineChart({ data, color }: { data: number[]; color: string }) {
  if (data.length < 2) return null;
  const w = 360, h = 80, pad = 8;
  const max = Math.max(...data, 1);
  const xs = data.map((_, i) => pad + (i / (data.length - 1)) * (w - pad * 2));
  const ys = data.map(v => h - pad - ((v / max) * (h - pad * 2)));
  const area = `M${xs[0]},${h - pad} ` + xs.map((x, i) => `L${x.toFixed(1)},${ys[i].toFixed(1)}`).join(" ") + ` L${xs[xs.length-1]},${h - pad} Z`;
  const line = xs.map((x, i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" preserveAspectRatio="none">
      <path d={area} fill={color} opacity="0.12" />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {xs.map((x, i) => (
        <circle key={i} cx={x.toFixed(1)} cy={ys[i].toFixed(1)} r="3" fill={color} />
      ))}
    </svg>
  );
}

// Rank medal
function Medal({ rank }: { rank: number }) {
  if (rank === 1) return <span className="text-xl">🥇</span>;
  if (rank === 2) return <span className="text-xl">🥈</span>;
  if (rank === 3) return <span className="text-xl">🥉</span>;
  return <span className="text-sm font-black opacity-40 w-6 text-center inline-block">{rank}</span>;
}

function shortAddr(addr: string) {
  return addr.slice(0, 6) + "…" + addr.slice(-4);
}

export default function CarbonPage() {
  const { language } = useLanguage();
  const { targetNetwork } = useTargetNetwork();
  const publicClient = usePublicClient({ chainId: targetNetwork.id });
  const { data: agriContract, isLoading: contractLoading } = useDeployedContractInfo({
    contractName: "AgriProduct",
    chainId: targetNetwork.id as AllowedChainIds,
  });
  const [stats, setStats]           = useState<WalletStat[]>([]);
  const [loading, setLoading]       = useState(true);
  const [totalMints, setTotalMints] = useState(0);
  const [totalLogs, setTotalLogs]   = useState(0);
  const [redeemOpen, setRedeemOpen] = useState(false);

  const copy = {
    en: {
      title: "Carbon Credit System",
      subtitle: "Every on-chain trace is proof of carbon neutrality",
      back: "← Home",
      loading: "Loading on-chain data...",
      myPoints: "Network Points",
      totalNFT: "Total NFTs",
      totalLogs: "Trace Logs",
      totalPts: "Total Credits",
      leaderboard: "Carbon Leaderboard",
      leaderboardSub: "Top contributors ranked by carbon credits",
      address: "Wallet",
      mints: "Mints",
      traces: "Logs",
      points: "Credits",
      trend: "7-Day Trend",
      trendSub: "Cumulative credits over time",
      redeem: "Redeem Agricultural Subsidy",
      redeemDesc: "Convert credits for farming support",
      redeemTitle: "Coming Soon",
      redeemBody: "Subsidy redemption will launch in the next phase. Stay tuned!",
      redeemClose: "Got it",
      mintPts: "NFT Minted",
      tracePts: "Trace Logs",
      how: "How Points Work",
      howMint: "× 100 pts per NFT minted",
      howTrace: "× 20 pts per trace log added",
      noData: "No on-chain data yet. Mint an NFT to get started.",
      goTraceability: "Go to Traceability",
    },
    zh: {
      title: "碳积分体系",
      subtitle: "每一笔链上溯源，都是碳中和的证明",
      back: "← 返回首页",
      loading: "正在加载链上数据...",
      myPoints: "全网积分",
      totalNFT: "总 NFT 数",
      totalLogs: "溯源记录",
      totalPts: "总积分",
      leaderboard: "碳贡献排行榜",
      leaderboardSub: "按碳积分排名的贡献者",
      address: "钱包地址",
      mints: "铸造数",
      traces: "溯源数",
      points: "积分",
      trend: "7 日趋势",
      trendSub: "积分随 Token 累计增长曲线",
      redeem: "兑换农资补贴",
      redeemDesc: "使用碳积分兑换农业支持资金",
      redeemTitle: "敬请期待",
      redeemBody: "积分兑换功能将在下一阶段上线，敬请期待！",
      redeemClose: "知道了",
      mintPts: "铸造 NFT",
      tracePts: "添加溯源",
      how: "积分规则",
      howMint: "× 每铸造 1 个 NFT = 100 积分",
      howTrace: "× 每添加 1 条溯源记录 = 20 积分",
      noData: "暂无链上数据，铸造 NFT 即可开始累积积分。",
      goTraceability: "前往溯源",
    },
  } as const;
  const t = copy[language];

  useEffect(() => {
    if (contractLoading) return;
    let cancelled = false;
    (async () => {
      if (!publicClient || !agriContract?.address) {
        if (!cancelled) {
          setStats([]);
          setTotalMints(0);
          setTotalLogs(0);
          setLoading(false);
        }
        return;
      }
      setLoading(true);
      try {
        const addr = agriContract.address;
        const total = Number(await publicClient.readContract({ address: addr, abi: agriAbi, functionName: "totalSupply" }));
        if (cancelled) return;

        if (total === 0) {
          setStats([]);
          setTotalMints(0);
          setTotalLogs(0);
          return;
        }

        // Fetch all tokenIds
        const tokenIds = await Promise.all(
          Array.from({ length: total }, (_, i) =>
            publicClient.readContract({ address: addr, abi: agriAbi, functionName: "tokenByIndex", args: [BigInt(i)] })
          )
        );

        // Fetch owner + trace logs for each token
        const details = await Promise.all(
          tokenIds.map(async (tokenId) => {
            const [owner, logs] = await Promise.all([
              publicClient.readContract({ address: addr, abi: agriAbi, functionName: "ownerOf", args: [tokenId] }),
              publicClient.readContract({ address: addr, abi: agriAbi, functionName: "getTraceLogs", args: [tokenId] }),
            ]);
            return { owner: owner as string, logCount: (logs as any[]).length };
          })
        );
        if (cancelled) return;

        // Aggregate by wallet
        const walletMap = new Map<string, { mintCount: number; traceCount: number }>();
        let totalLogCount = 0;
        details.forEach(({ owner, logCount }) => {
          const prev = walletMap.get(owner) ?? { mintCount: 0, traceCount: 0 };
          walletMap.set(owner, { mintCount: prev.mintCount + 1, traceCount: prev.traceCount + logCount });
          totalLogCount += logCount;
        });

        const walletStats: WalletStat[] = Array.from(walletMap.entries())
          .map(([address, { mintCount, traceCount }]) => ({
            address,
            mintCount,
            traceCount,
            points: mintCount * PTS_MINT + traceCount * PTS_TRACE,
          }))
          .sort((a, b) => b.points - a.points);

        setStats(walletStats);
        setTotalMints(total);
        setTotalLogs(totalLogCount);
      } catch (e) {
        console.error(e);
        if (!cancelled) {
          setStats([]);
          setTotalMints(0);
          setTotalLogs(0);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [publicClient, agriContract?.address, contractLoading]);

  const totalPoints = useMemo(() => stats.reduce((s, w) => s + w.points, 0), [stats]);

  // 7-day cumulative trend: simulate points accumulating across tokenIds (tokenId ≈ time proxy)
  const trendData = useMemo(() => {
    if (totalMints === 0) return [];
    const step = Math.max(1, Math.ceil(totalMints / 7));
    const points: number[] = [];
    let cum = 0;
    for (let i = 0; i < totalMints; i++) {
      cum += PTS_MINT + PTS_TRACE; // approximate: 1 mint + 1 log each
      if ((i + 1) % step === 0 || i === totalMints - 1) points.push(cum);
    }
    return points.slice(-7);
  }, [totalMints]);

  // Animated counters
  const animMints  = useCountUp({ target: totalMints,  duration: 1400, delay: 100 });
  const animLogs   = useCountUp({ target: totalLogs,   duration: 1600, delay: 200 });
  const animPoints = useCountUp({ target: totalPoints, duration: 2000, delay: 300 });

  return (
    <div className="relative flex flex-col flex-1 min-h-0 bg-base-200">
      {/* Glow blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[-12%] left-[-10%] w-[46%] h-[46%] bg-accent/15 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-12%] right-[-10%] w-[40%] h-[40%] bg-success/15 rounded-full blur-[120px]" />
        <div className="absolute top-[40%] left-[40%] w-[26%] h-[26%] bg-primary/10 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 px-5 sm:px-6 py-8 lg:py-10 pb-16">
        <div className="mx-auto w-full max-w-6xl flex flex-col gap-5">

          {/* Hero */}
          <div className="glass-card rounded-[2.5rem] px-8 py-5 border border-white/10 flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-widest opacity-40 font-bold mb-1">🌿 Green Agriculture · Carbon Neutral</p>
              <h1 className="text-2xl sm:text-3xl font-black dreamy-gradient-text">{t.title}</h1>
              <p className="text-xs opacity-50 mt-0.5">{t.subtitle}</p>
            </div>
            <Link href="/" className="text-xs opacity-40 hover:opacity-80 transition-opacity">{t.back}</Link>
          </div>

          {/* KPI strip */}
          <div className="glass-card rounded-[2.25rem] px-5 py-5 border border-white/10">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { label: t.totalNFT,  value: animMints,  hex: "#10b981", icon: "🌾" },
                { label: t.totalLogs, value: animLogs,   hex: "#0ea5e9", icon: "📋" },
                { label: t.totalPts,  value: animPoints, hex: "#f59e0b", icon: "🌱" },
              ].map(({ label, value, hex, icon }) => (
                <div key={label} className="rounded-2xl px-4 py-3 bg-base-100/30 border border-base-content/5 flex items-center gap-3">
                  <span className="text-2xl">{icon}</span>
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-wider opacity-40 mb-0.5">{label}</p>
                    <p className="text-2xl font-black font-mono truncate" style={{ color: hex }}>
                      {value.toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {loading || contractLoading ? (
            <div className="glass-card rounded-[2.25rem] p-16 border border-white/10 flex flex-col items-center gap-4">
              <span className="loading loading-spinner loading-lg text-primary" />
              <p className="text-sm opacity-40">{t.loading}</p>
            </div>
          ) : totalMints === 0 ? (
            <div className="glass-card rounded-[2.25rem] p-14 border border-white/10 flex flex-col items-center gap-5 text-center">
              <div className="text-7xl">🌱</div>
              <p className="text-sm opacity-50 max-w-xs">{t.noData}</p>
              <Link href="/traceability" className="btn btn-primary rounded-full px-8">{t.goTraceability}</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

              {/* LEFT: Leaderboard */}
              <div className="lg:col-span-7 glass-card rounded-[2.25rem] p-6 border border-white/10 flex flex-col gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-widest opacity-40 font-bold">{t.leaderboard}</p>
                  <p className="text-[11px] opacity-30 mt-0.5">{t.leaderboardSub}</p>
                </div>

                {/* Table header */}
                <div className="grid grid-cols-[auto_1fr_auto_auto_auto] gap-3 px-3 text-[9px] uppercase tracking-widest opacity-30 font-bold">
                  <span>#</span>
                  <span>{t.address}</span>
                  <span className="text-right">{t.mints}</span>
                  <span className="text-right">{t.traces}</span>
                  <span className="text-right">{t.points}</span>
                </div>

                <div className="flex flex-col gap-2 max-h-[480px] overflow-y-auto pr-1">
                  {stats.map((w, i) => {
                    const pct = totalPoints > 0 ? w.points / totalPoints : 0;
                    return (
                      <div key={w.address}
                        className={`rounded-2xl px-3 py-3 border border-base-content/5 transition-all ${i < 3 ? "bg-base-100/40 shadow-sm" : "bg-base-100/15"}`}
                      >
                        <div className="grid grid-cols-[auto_1fr_auto_auto_auto] gap-3 items-center mb-2">
                          <Medal rank={i + 1} />
                          <span className="text-xs font-mono opacity-70 truncate">{shortAddr(w.address)}</span>
                          <span className="text-xs font-bold text-right" style={{ color: "#10b981" }}>{w.mintCount}</span>
                          <span className="text-xs font-bold text-right" style={{ color: "#0ea5e9" }}>{w.traceCount}</span>
                          <span className="text-sm font-black text-right" style={{ color: "#f59e0b" }}>{w.points.toLocaleString()}</span>
                        </div>
                        {/* Progress bar */}
                        <div className="h-1 rounded-full overflow-hidden" style={{ background: "rgba(0,0,0,0.08)" }}>
                          <div className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${pct * 100}%`, background: i === 0 ? "#f59e0b" : i === 1 ? "#9ca3af" : i === 2 ? "#cd7f32" : "#10b981" }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* RIGHT */}
              <div className="lg:col-span-5 flex flex-col gap-4">

                {/* Trend chart */}
                <div className="glass-card rounded-[2.25rem] p-6 border border-white/10">
                  <p className="text-[10px] uppercase tracking-widest opacity-40 font-bold mb-1">{t.trend}</p>
                  <p className="text-[11px] opacity-30 mb-4">{t.trendSub}</p>
                  <div className="h-20 w-full">
                    <LineChart data={trendData} color="#f59e0b" />
                  </div>
                  <div className="flex justify-between text-[10px] opacity-30 mt-2">
                    <span>{language === "zh" ? "早期" : "Early"}</span>
                    <span>{language === "zh" ? "最新" : "Latest"}</span>
                  </div>
                </div>

                {/* How points work */}
                <div className="glass-card rounded-[2.25rem] p-6 border border-white/10">
                  <p className="text-[10px] uppercase tracking-widest opacity-40 font-bold mb-4">{t.how}</p>
                  <div className="flex flex-col gap-3">
                    {[
                      { icon: "🌾", label: t.mintPts, rule: t.howMint, hex: "#10b981", pts: PTS_MINT, count: totalMints },
                      { icon: "📋", label: t.tracePts, rule: t.howTrace, hex: "#0ea5e9", pts: PTS_TRACE, count: totalLogs },
                    ].map(({ icon, label, rule, hex, pts, count }) => (
                      <div key={label} className="rounded-2xl px-4 py-3 bg-base-100/30 border border-base-content/5">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className="text-base">{icon}</span>
                            <span className="text-xs font-semibold">{label}</span>
                          </div>
                          <span className="text-lg font-black font-mono" style={{ color: hex }}>
                            {(count * pts).toLocaleString()} pts
                          </span>
                        </div>
                        <p className="text-[10px] opacity-40 ml-6">{rule}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Redeem button */}
                <button
                  onClick={() => setRedeemOpen(true)}
                  className="glass-card rounded-[2.25rem] px-6 py-5 border border-white/10 flex items-center justify-between hover:border-accent/30 hover:shadow-lg hover:shadow-accent/10 transition-all group w-full text-left"
                >
                  <div>
                    <p className="text-sm font-bold">{t.redeem}</p>
                    <p className="text-[10px] opacity-40 mt-0.5">{t.redeemDesc}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">🎁</span>
                    <span className="text-xl group-hover:translate-x-1 transition-transform duration-300">→</span>
                  </div>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Redeem Modal */}
      {redeemOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setRedeemOpen(false)}>
          <div
            className="glass-card rounded-[2.5rem] p-10 border border-white/10 max-w-sm w-full mx-4 flex flex-col items-center gap-5 text-center shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="text-6xl">🌿</div>
            <div>
              <h2 className="text-xl font-black mb-2 dreamy-gradient-text">{t.redeemTitle}</h2>
              <p className="text-sm opacity-60">{t.redeemBody}</p>
            </div>
            <button onClick={() => setRedeemOpen(false)} className="btn btn-primary rounded-full px-8">{t.redeemClose}</button>
          </div>
        </div>
      )}
    </div>
  );
}
