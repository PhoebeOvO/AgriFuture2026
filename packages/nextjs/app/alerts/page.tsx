"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "~~/components/LanguageProvider";
import { AlertEntry } from "../disease/_components/alertStorage";

function getSeverity(entry: AlertEntry): "critical" | "warning" | "normal" {
  const name = (entry.disease ?? "").toLowerCase();
  if (name.includes("normal") || name.includes("healthy") || name.includes("健康")) return "normal";
  if (entry.confidence >= 88) return "critical";
  if (entry.confidence >= 65) return "warning";
  return "normal";
}

function sourceLabel(source: string, lang: string) {
  const map: Record<string, { en: string; zh: string }> = {
    paddy:     { en: "Paddy",     zh: "水稻" },
    sugarcane: { en: "Sugarcane", zh: "甘蔗" },
    general:   { en: "General",   zh: "通用" },
  };
  return lang === "zh" ? (map[source]?.zh ?? source) : (map[source]?.en ?? source);
}

function PieChart({ data }: { data: { label: string; count: number; color: string }[] }) {
  const total = data.reduce((s, d) => s + d.count, 0);
  if (total === 0) return (
    <div className="w-36 h-36 rounded-full bg-base-100/20 border border-base-content/5 flex items-center justify-center">
      <span className="text-xs opacity-30">—</span>
    </div>
  );
  let cum = 0;
  const segs = data.map(d => {
    const pct = d.count / total;
    const s = cum; cum += pct;
    return { ...d, start: s, end: cum };
  });
  const grad = segs.map(s =>
    `${s.color} ${(s.start * 360).toFixed(1)}deg ${(s.end * 360).toFixed(1)}deg`
  ).join(", ");
  return (
    <div className="relative w-36 h-36">
      <div className="w-36 h-36 rounded-full shadow-inner" style={{ background: `conic-gradient(${grad})` }} />
      <div className="absolute inset-[25%] rounded-full bg-base-200 backdrop-blur-sm flex flex-col items-center justify-center">
        <span className="text-lg font-black leading-none">{total}</span>
        <span className="text-[9px] opacity-40 uppercase tracking-wider">total</span>
      </div>
    </div>
  );
}

// Animated confidence bar
function ConfBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="flex items-center gap-2 flex-1 min-w-0">
      <div className="flex-1 h-1.5 rounded-full bg-base-content/10 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${Math.min(value, 100)}%` }}
        />
      </div>
      <span className="text-[11px] font-black font-mono w-10 text-right">{value.toFixed(1)}%</span>
    </div>
  );
}

const SEV_CONFIG = {
  critical: {
    bar: "bg-error",
    confBar: "bg-gradient-to-r from-error/60 to-error",
    text: "text-error",
    badge: "bg-error/15 text-error border border-error/30",
    glow: "shadow-error/20",
    icon: "🔴",
    borderLeft: "border-l-error",
  },
  warning: {
    bar: "bg-warning",
    confBar: "bg-gradient-to-r from-warning/60 to-warning",
    text: "text-warning",
    badge: "bg-warning/15 text-warning border border-warning/30",
    glow: "shadow-warning/20",
    icon: "🟡",
    borderLeft: "border-l-warning",
  },
  normal: {
    bar: "bg-success",
    confBar: "bg-gradient-to-r from-success/60 to-success",
    text: "text-success",
    badge: "bg-success/15 text-success border border-success/30",
    glow: "",
    icon: "🟢",
    borderLeft: "border-l-success",
  },
};

export default function AlertsPage() {
  const { language } = useLanguage();
  const [alerts, setAlerts] = useState<AlertEntry[]>([]);
  const [mounted, setMounted] = useState(false);
  const [filter, setFilter] = useState<"all" | "critical" | "warning" | "normal">("all");

  const copy = {
    en: {
      title: "AI Alert Center",
      subtitle: "Disease diagnosis intelligence hub",
      back: "← Home",
      critical: "Critical", warning: "Warning", normal: "Normal", all: "All",
      noAlerts: "No diagnosis records yet.",
      noAlertsDesc: "Run an AI diagnosis to populate this dashboard.",
      godiagnose: "Start Diagnosis →",
      resolved: "Resolved", unresolved: "Pending",
      markResolved: "Resolve", markUnresolved: "Undo",
      clearAll: "Clear all",
      confidence: "Confidence", source: "Source",
      statsTitle: "Overview",
      totalDx: "Diagnoses", diseasesFound: "Diseases",
      resolvedCount: "Resolved", warningCount: "Warnings",
      distribution: "Severity Split",
      timeline: "Alert Timeline",
      newDiag: "New Diagnosis",
    },
    zh: {
      title: "AI 预警中心",
      subtitle: "病害诊断智能汇总中心",
      back: "← 返回首页",
      critical: "严重", warning: "警告", normal: "正常", all: "全部",
      noAlerts: "暂无诊断记录。",
      noAlertsDesc: "请先前往 AI 诊断，结果将自动汇聚至此。",
      godiagnose: "前往诊断 →",
      resolved: "已处理", unresolved: "待处理",
      markResolved: "标记处理", markUnresolved: "撤销",
      clearAll: "清空记录",
      confidence: "置信度", source: "来源",
      statsTitle: "总览",
      totalDx: "总诊断", diseasesFound: "检出病害",
      resolvedCount: "已处理", warningCount: "警告",
      distribution: "严重度分布",
      timeline: "告警时间线",
      newDiag: "前往诊断",
    },
  } as const;
  const t = copy[language];

  useEffect(() => {
    setMounted(true);
    try {
      const raw = localStorage.getItem("agri_alerts");
      if (raw) setAlerts(JSON.parse(raw));
    } catch { /* ignore */ }
  }, []);

  const save = (updated: AlertEntry[]) => {
    setAlerts(updated);
    try { localStorage.setItem("agri_alerts", JSON.stringify(updated)); } catch { /* ignore */ }
  };
  const toggleResolved = (id: string) => save(alerts.map(a => a.id === id ? { ...a, resolved: !a.resolved } : a));
  const clearAll = () => save([]);

  const critical = alerts.filter(a => getSeverity(a) === "critical");
  const warning  = alerts.filter(a => getSeverity(a) === "warning");
  const normal   = alerts.filter(a => getSeverity(a) === "normal");
  const diseases = alerts.filter(a => getSeverity(a) !== "normal");
  const resolvedCount = alerts.filter(a => a.resolved).length;

  const filtered = filter === "all" ? alerts
    : alerts.filter(a => getSeverity(a) === filter);
  const sorted = [...filtered].sort((a, b) => b.timestamp - a.timestamp);

  const pieData = [
    { label: t.critical, count: critical.length, color: "oklch(var(--er))" },
    { label: t.warning,  count: warning.length,  color: "oklch(var(--wa))" },
    { label: t.normal,   count: normal.length,   color: "oklch(var(--su))" },
  ].filter(d => d.count > 0);

  if (!mounted) return null;

  return (
    <div className="relative flex flex-col flex-1 min-h-0 bg-base-200">
      {/* Glow blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[-12%] left-[-10%] w-[46%] h-[46%] bg-error/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-12%] right-[-10%] w-[40%] h-[40%] bg-warning/10 rounded-full blur-[120px]" />
        <div className="absolute top-[40%] left-[40%] w-[26%] h-[26%] bg-primary/10 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 px-5 sm:px-6 py-8 lg:py-10">
        <div className="mx-auto w-full max-w-6xl flex flex-col gap-5">

          {/* ── Hero ── */}
          <div className="glass-card rounded-[2.5rem] px-8 py-5 border border-white/10 flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-widest opacity-40 font-bold mb-1">AI Intelligence</p>
              <h1 className="text-2xl sm:text-3xl font-black dreamy-gradient-text">{t.title}</h1>
              <p className="text-xs opacity-50 mt-0.5">{t.subtitle}</p>
            </div>
            <div className="flex items-center gap-3">
              {alerts.length > 0 && (
                <button onClick={clearAll}
                  className="text-[11px] px-3 py-1.5 rounded-xl border border-base-content/10 opacity-40 hover:opacity-70 hover:border-error/30 hover:text-error transition-all">
                  {t.clearAll}
                </button>
              )}
              <Link href="/" className="text-xs opacity-40 hover:opacity-80 transition-opacity">{t.back}</Link>
            </div>
          </div>

          {/* ── Status bar ── */}
          <div className="glass-card rounded-[2.25rem] px-7 py-4 border border-white/10">
            <div className="flex flex-wrap items-center gap-4 sm:gap-8">
              {[
                { key: "critical" as const, label: t.critical, count: critical.length, dot: "bg-error", ping: critical.length > 0 },
                { key: "warning"  as const, label: t.warning,  count: warning.length,  dot: "bg-warning", ping: false },
                { key: "normal"   as const, label: t.normal,   count: normal.length,   dot: "bg-success", ping: false },
              ].map(({ key, label, count, dot, ping }) => (
                <button key={key}
                  onClick={() => setFilter(f => f === key ? "all" : key)}
                  className={`flex items-center gap-2.5 transition-all ${filter === key ? "opacity-100 scale-105" : "opacity-60 hover:opacity-90"}`}
                >
                  <span className="relative flex h-3 w-3">
                    {ping && <span className={`absolute inline-flex h-full w-full rounded-full ${dot} opacity-60 animate-ping`} />}
                    <span className={`relative inline-flex rounded-full h-3 w-3 ${dot}`} />
                  </span>
                  <span className="text-xs font-semibold">{label}</span>
                  <span className={`text-2xl font-black font-mono ${SEV_CONFIG[key].text}`}>{count}</span>
                </button>
              ))}
              <button onClick={() => setFilter("all")}
                className={`text-xs px-3 py-1 rounded-full border transition-all sm:ml-auto ${filter === "all" ? "border-primary/40 text-primary bg-primary/10" : "border-base-content/10 opacity-40 hover:opacity-70"}`}>
                {t.all} ({alerts.length})
              </button>
            </div>
          </div>

          {alerts.length === 0 ? (
            /* ── Empty state ── */
            <div className="glass-card rounded-[2.25rem] p-14 border border-white/10 flex flex-col items-center gap-5 text-center">
              <div className="text-7xl">🩺</div>
              <div>
                <h2 className="text-xl font-black mb-2">{t.noAlerts}</h2>
                <p className="text-sm opacity-50 max-w-xs">{t.noAlertsDesc}</p>
              </div>
              <Link href="/disease" className="btn btn-primary rounded-full px-8 mt-1">{t.godiagnose}</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

              {/* ── LEFT: Timeline ── */}
              <div className="lg:col-span-7 glass-card rounded-[2.25rem] p-6 border border-white/10 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] uppercase tracking-widest opacity-40 font-bold">{t.timeline}</p>
                  <span className="text-[10px] opacity-30">{sorted.length} {language === "zh" ? "条" : "records"}</span>
                </div>

                <div className="flex flex-col gap-2.5 max-h-[420px] sm:max-h-[580px] overflow-y-auto pr-1 scrollbar-thin">
                  {sorted.length === 0 ? (
                    <p className="text-xs opacity-30 text-center py-8">{language === "zh" ? "当前筛选无结果" : "No records match this filter"}</p>
                  ) : sorted.map((entry, idx) => {
                    const sev = getSeverity(entry);
                    const cfg = SEV_CONFIG[sev];
                    const date = new Date(entry.timestamp);
                    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

                    return (
                      <div
                        key={entry.id}
                        className={`
                          relative rounded-2xl p-4 border-l-4 border border-base-content/5 transition-all duration-300
                          ${cfg.borderLeft}
                          ${entry.resolved ? "opacity-40 bg-base-100/10" : `bg-base-100/25 shadow-lg ${cfg.glow}`}
                        `}
                        style={{ animationDelay: `${idx * 40}ms` }}
                      >
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <div className="flex items-center gap-2 flex-wrap min-w-0">
                            <span className="text-xs">{cfg.icon}</span>
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${cfg.badge}`}>{t[sev]}</span>
                            <span className="text-sm font-bold truncate max-w-[200px]">{entry.disease}</span>
                          </div>
                          <span className="text-[10px] opacity-30 font-mono shrink-0">{dateStr}</span>
                        </div>

                        <ConfBar value={entry.confidence} color={cfg.confBar} />

                        <div className="flex items-center justify-between mt-2.5">
                          <div className="flex items-center gap-2 text-[10px] opacity-40">
                            <span>{t.source}: {sourceLabel(entry.source ?? "", language)}</span>
                            <span>·</span>
                            <span className={`px-1.5 py-0.5 rounded-full ${entry.resolved ? "bg-success/20 text-success opacity-100" : "bg-warning/20 text-warning opacity-100"}`}>
                              {entry.resolved ? `✓ ${t.resolved}` : `● ${t.unresolved}`}
                            </span>
                          </div>
                          <button
                            onClick={() => toggleResolved(entry.id)}
                            className={`text-[10px] px-2.5 py-1 rounded-lg border transition-all hover:scale-105 ${
                              entry.resolved
                                ? "border-base-content/10 opacity-40 hover:opacity-70"
                                : "border-primary/30 text-primary bg-primary/5 hover:bg-primary/10"
                            }`}
                          >
                            {entry.resolved ? t.markUnresolved : t.markResolved}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ── RIGHT: Stats ── */}
              <div className="lg:col-span-5 flex flex-col gap-4">

                {/* KPI grid */}
                <div className="glass-card rounded-[2.25rem] p-6 border border-white/10">
                  <p className="text-[10px] uppercase tracking-widest opacity-40 font-bold mb-4">{t.statsTitle}</p>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: t.totalDx,      value: alerts.length,  color: "text-primary",  bg: "bg-primary/10" },
                      { label: t.diseasesFound, value: diseases.length, color: "text-error",   bg: "bg-error/10" },
                      { label: t.resolvedCount, value: resolvedCount,  color: "text-success",  bg: "bg-success/10" },
                      { label: t.warningCount,  value: warning.length, color: "text-warning",  bg: "bg-warning/10" },
                    ].map(({ label, value, color, bg }) => (
                      <div key={label} className={`rounded-2xl px-4 py-3.5 ${bg} border border-base-content/5`}>
                        <p className="text-[10px] opacity-50 mb-1">{label}</p>
                        <p className={`text-3xl font-black font-mono ${color}`}>{value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Pie chart */}
                <div className="glass-card rounded-[2.25rem] p-6 border border-white/10">
                  <p className="text-[10px] uppercase tracking-widest opacity-40 font-bold mb-5">{t.distribution}</p>
                  <div className="flex items-center gap-7">
                    <PieChart data={pieData} />
                    <div className="flex flex-col gap-3 flex-1">
                      {[
                        { label: t.critical, count: critical.length, color: "bg-error",   pct: alerts.length ? critical.length / alerts.length * 100 : 0 },
                        { label: t.warning,  count: warning.length,  color: "bg-warning", pct: alerts.length ? warning.length / alerts.length * 100 : 0 },
                        { label: t.normal,   count: normal.length,   color: "bg-success", pct: alerts.length ? normal.length / alerts.length * 100 : 0 },
                      ].map(({ label, count, color, pct }) => (
                        <div key={label}>
                          <div className="flex items-center justify-between text-[11px] mb-1">
                            <div className="flex items-center gap-1.5">
                              <span className={`w-2 h-2 rounded-full ${color}`} />
                              <span className="opacity-60">{label}</span>
                            </div>
                            <span className="font-black">{count}</span>
                          </div>
                          <div className="h-1 rounded-full bg-base-content/10 overflow-hidden">
                            <div className={`h-full rounded-full ${color} transition-all duration-700`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* CTA */}
                <Link href="/disease"
                  className="glass-card rounded-[2.25rem] px-6 py-4 border border-white/10 flex items-center justify-between hover:border-primary/20 transition-all group hover:shadow-lg hover:shadow-primary/10">
                  <div>
                    <p className="text-sm font-bold">{t.newDiag}</p>
                    <p className="text-[10px] opacity-40">{language === "zh" ? "生成新的诊断记录" : "Generate new diagnosis record"}</p>
                  </div>
                  <span className="text-2xl group-hover:translate-x-1.5 transition-transform duration-300">→</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
