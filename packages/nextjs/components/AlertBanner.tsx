"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "~~/components/LanguageProvider";

interface AlertEntry {
  id: string;
  disease: string;
  confidence: number;
  timestamp: number;
  resolved?: boolean;
  source?: string;
}

function getSeverityColor(entry: AlertEntry) {
  const name = (entry.disease ?? "").toLowerCase();
  if (name.includes("normal") || name.includes("healthy") || name.includes("健康")) return "normal";
  if (entry.confidence >= 88) return "critical";
  return "warning";
}

export function AlertBanner() {
  const { language } = useLanguage();
  const [alerts, setAlerts] = useState<AlertEntry[]>([]);
  const [dismissed, setDismissed] = useState(false);

  const copy = {
    en: {
      prefix: "⚠ ALERTS",
      viewAll: "View All →",
      dismiss: "✕",
      disease: (name: string, conf: number) => `${name} · ${conf.toFixed(1)}%`,
    },
    zh: {
      prefix: "⚠ 告警",
      viewAll: "查看全部 →",
      dismiss: "✕",
      disease: (name: string, conf: number) => `${name} · ${conf.toFixed(1)}%`,
    },
  } as const;
  const t = copy[language];

  useEffect(() => {
    try {
      const raw = localStorage.getItem("agri_alerts");
      if (raw) {
        const parsed: AlertEntry[] = JSON.parse(raw);
        // Show ALL unresolved alerts (critical + warning + normal)
        const unread = parsed.filter(a => !a.resolved);
        setAlerts(unread);
      }
    } catch {
      // ignore
    }
  }, []);

  if (dismissed || alerts.length === 0) return null;

  // Determine banner color by worst severity present
  const hasCritical = alerts.some(a => getSeverityColor(a) === "critical");
  const hasWarning  = alerts.some(a => getSeverityColor(a) === "warning");
  const colorClass = hasCritical
    ? { bg: "bg-error/15 border-error/30", dot: "bg-error", text: "text-error", ticker: "text-error/80" }
    : hasWarning
      ? { bg: "bg-warning/15 border-warning/30", dot: "bg-warning", text: "text-warning", ticker: "text-warning/80" }
      : { bg: "bg-success/10 border-success/20", dot: "bg-success", text: "text-success", ticker: "text-success/70" };

  // Build scrolling text from ALL unresolved alerts
  const tickerText = alerts
    .map(a => t.disease(a.disease || "Unknown", a.confidence || 0))
    .join("   ·   ");

  return (
    <div className={`alert-banner relative z-40 w-full border-b flex items-center gap-3 px-4 py-2 overflow-hidden ${colorClass.bg}`}>
      {/* Left badge */}
      <div className={`flex-shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${colorClass.bg}`}>
        <span className="relative flex h-2 w-2 flex-shrink-0">
          <span className={`absolute inline-flex h-full w-full rounded-full ${colorClass.dot} opacity-70 animate-ping`} />
          <span className={`relative inline-flex rounded-full h-2 w-2 ${colorClass.dot}`} />
        </span>
        <span className={`text-[10px] font-black uppercase tracking-widest ${colorClass.text}`}>{t.prefix}</span>
        <span className={`text-[10px] font-bold ml-0.5 ${colorClass.text} opacity-70`}>({alerts.length})</span>
      </div>

      {/* Scrolling ticker — all unresolved alerts */}
      <div className="flex-1 overflow-hidden min-w-0">
        <div
          className={`whitespace-nowrap text-[11px] font-mono animate-[marquee_18s_linear_infinite] ${colorClass.ticker}`}
          style={{ display: "inline-block" }}
        >
          {tickerText}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;{tickerText}
        </div>
      </div>

      {/* Actions */}
      <div className="flex-shrink-0 flex items-center gap-2">
        <Link
          href="/alerts"
          className={`text-[11px] font-bold transition-colors whitespace-nowrap ${colorClass.text}`}
        >
          {t.viewAll}
        </Link>
        <button
          onClick={() => setDismissed(true)}
          className={`text-[11px] opacity-50 hover:opacity-80 transition-colors w-5 h-5 flex items-center justify-center rounded-full ${colorClass.text}`}
        >
          {t.dismiss}
        </button>
      </div>
    </div>
  );
}
