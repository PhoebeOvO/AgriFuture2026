"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  MapIcon, ChartBarIcon, QrCodeIcon, SparklesIcon,
  CubeTransparentIcon, GlobeAltIcon, ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import { useScaffoldReadContract } from "~~/hooks/scaffold-eth";
import { useCountUp } from "~~/hooks/useCountUp";
import { useLanguage } from "~~/components/LanguageProvider";

/* ── Animated stat card ── */
function StatCard({
  label, value, sub, color, delay = 0,
}: {
  label: string; value: number; sub: string; color: string; delay?: number;
}) {
  const displayed = useCountUp({ target: value, duration: 1600, delay });
  const fmt = displayed >= 1000
    ? displayed.toLocaleString()
    : displayed.toString().padStart(2, "0");

  return (
    <div className="rounded-3xl p-4 bg-base-100/35 border border-base-content/5 flex flex-col gap-1">
      <div className="text-xs opacity-60 font-medium">{label}</div>
      <div className={`text-3xl font-black font-mono tracking-tighter ${color}`}>{fmt}</div>
      <div className="text-[11px] opacity-50">{sub}</div>
    </div>
  );
}

/* ── Live dot ── */
function LiveDot({ color = "bg-success" }: { color?: string }) {
  return (
    <span className="relative flex h-2 w-2 flex-shrink-0">
      <span className={`absolute inline-flex h-full w-full rounded-full ${color} opacity-70 animate-ping`} />
      <span className={`relative inline-flex rounded-full h-2 w-2 ${color}`} />
    </span>
  );
}

export default function Home() {
  const { language } = useLanguage();

  const copy = {
    en: {
      badge: "Next Gen Agriculture",
      title: "AgriFuture 2026",
      subtitle: "Web3 + AIoT Smart Ecosystem",
      description:
        "Empowering farmers with blockchain transparency, AI-driven diagnostics, and real-time environmental monitoring for a sustainable future.",
      ctaPrimary: "Get Started",
      ctaSecondary: "Explore Market",
      ctaTertiary: "AI Diagnosis",
      modulesTitle: "Core Modules",
      modulesSubtitle: "Three pillars that connect data, trust, and intelligence.",
      module1Title: "IoT Monitoring",
      module1Desc: "Real-time temperature, humidity, and soil indicators with device connectivity.",
      module2Title: "AI Diagnosis",
      module2Desc: "Crop disease identification with computer vision and actionable suggestions.",
      module3Title: "Traceability",
      module3Desc: "Immutable lifecycle records on-chain from farm to table.",
      statusTitle: "System Status",
      statusSubtitle: "Live ecosystem metrics",
      live: "LIVE",
      sensors: "Sensors Online",
      drones: "Drones Active",
      aiAlerts: "AI Alerts",
      onChain: "On-Chain NFTs",
      uptime: "100% Uptime",
      patrolling: "Patrolling",
      riskLow: "Risk: Low",
      perHour: "+12 / hour",
      loading: "Loading…",
      quickLinks: "Quick Access",
      goVerify: "Verify Product",
      goSupply: "Supply Chain",
      goCert: "DNA Report",
      goCarbon: "Carbon Credits",
    },
    zh: {
      badge: "新一代智慧农业",
      title: "AgriFuture 2026",
      subtitle: "Web3 + AIoT 智慧生态系统",
      description: "用区块链的可信溯源、AI 智能诊断与实时环境监测，赋能农业可持续发展。",
      ctaPrimary: "开始使用",
      ctaSecondary: "进入市场",
      ctaTertiary: "AI 诊断",
      modulesTitle: "核心模块",
      modulesSubtitle: "以数据、可信与智能为三大支柱，串联农业全流程。",
      module1Title: "物联监测",
      module1Desc: "实时采集温度、湿度、土壤指标，并连接设备与告警。",
      module2Title: "AI 诊断",
      module2Desc: "通过视觉模型识别病害，并提供可执行的处理建议。",
      module3Title: "可信溯源",
      module3Desc: "从田间到餐桌，上链记录全生命周期，透明可追溯。",
      statusTitle: "系统状态",
      statusSubtitle: "实时生态指标",
      live: "实时",
      sensors: "在线传感器",
      drones: "活跃无人机",
      aiAlerts: "AI 告警",
      onChain: "链上 NFT 数",
      uptime: "100% 在线",
      patrolling: "巡航中",
      riskLow: "风险：低",
      perHour: "+12 / 小时",
      loading: "加载中…",
      quickLinks: "快速入口",
      goVerify: "产品溯源查询",
      goSupply: "供应链地图",
      goCert: "品质报告",
      goCarbon: "碳积分",
    },
  } as const;
  const t = copy[language];

  // Read real totalSupply from chain
  const { data: totalSupplyBig } = useScaffoldReadContract({
    contractName: "AgriProduct",
    functionName: "totalSupply",
  });
  const totalSupply = totalSupplyBig ? Number(totalSupplyBig) : 0;

  // Derived mock stats (stable relative to totalSupply)
  const traceLogs = totalSupply * 7 + 13;

  const quickLinks = [
    { href: "/traceability", label: t.goVerify, icon: <CubeTransparentIcon className="h-5 w-5" />, color: "text-primary" },
    { href: "/supply-chain", label: t.goSupply, icon: <GlobeAltIcon className="h-5 w-5" />, color: "text-secondary" },
    { href: "/dna", label: t.goCert, icon: <ShieldCheckIcon className="h-5 w-5" />, color: "text-accent" },
    { href: "/carbon", label: t.goCarbon, icon: <SparklesIcon className="h-5 w-5" />, color: "text-success" },
  ];

  return (
    <div className="relative flex flex-col flex-1 min-h-0 bg-base-200">
      {/* Glow blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[-12%] left-[-10%] w-[46%] h-[46%] bg-primary/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-12%] right-[-10%] w-[46%] h-[46%] bg-secondary/20 rounded-full blur-[120px]" />
        <div className="absolute top-[35%] left-[35%] w-[28%] h-[28%] bg-accent/10 rounded-full blur-[110px]" />
      </div>

      <div className="relative z-10 flex flex-col flex-1 min-h-0 px-5 sm:px-6 py-8 lg:py-10">
        <div className="mx-auto flex flex-col flex-1 min-h-0 w-full max-w-6xl gap-5">

          {/* ── Hero card ── */}
          <div className="glass-card rounded-[2.5rem] p-8 md:p-10 border border-white/10">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
              <div className="max-w-3xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-base-100/60 backdrop-blur-md border border-primary/20 text-[11px] font-bold text-primary uppercase tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-primary" />
                  {t.badge}
                </div>
                <h1 className="mt-5 leading-tight">
                  <span className="block text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight dreamy-gradient-text">{t.title}</span>
                  <span className="block mt-2 text-lg sm:text-xl lg:text-2xl font-light opacity-80 text-base-content/80 tracking-wide">
                    {t.subtitle}
                  </span>
                </h1>
                <p className="mt-4 text-sm sm:text-base lg:text-lg opacity-70 leading-relaxed font-light">{t.description}</p>
              </div>

              <div className="flex flex-wrap gap-3 justify-start lg:justify-end">
                <Link
                  href="/traceability"
                  className="btn btn-primary btn-md shadow-xl shadow-primary/30 hover:shadow-primary/50 transition-all duration-300 border-none bg-gradient-to-r from-primary to-secondary text-white rounded-full px-6"
                >
                  {t.ctaPrimary}
                  <SparklesIcon className="w-5 h-5 ml-2" />
                </Link>
                <Link
                  href="/marketplace"
                  className="btn btn-outline btn-md backdrop-blur-md hover:bg-base-content/10 hover:border-base-content/40 rounded-full px-6 border-base-content/20"
                >
                  {t.ctaSecondary}
                </Link>
                <Link href="/disease" className="btn btn-ghost btn-md rounded-full px-5 hover:bg-base-content/10">
                  {t.ctaTertiary}
                </Link>
              </div>
            </div>
          </div>

          {/* ── Middle row: modules + status ── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">

            {/* Core modules */}
            <div className="glass-card rounded-[2.25rem] p-7 md:p-9 border border-white/10 lg:col-span-8">
              <div className="flex items-end justify-between gap-6 mb-6">
                <div>
                  <h2 className="text-xl md:text-2xl font-bold">{t.modulesTitle}</h2>
                  <p className="opacity-60 mt-1 text-sm">{t.modulesSubtitle}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[
                  { icon: <ChartBarIcon className="h-6 w-6" />, color: "from-primary/20 to-primary/5 text-primary", title: t.module1Title, desc: t.module1Desc },
                  { icon: <MapIcon className="h-6 w-6" />, color: "from-secondary/20 to-secondary/5 text-secondary", title: t.module2Title, desc: t.module2Desc },
                  { icon: <QrCodeIcon className="h-6 w-6" />, color: "from-accent/20 to-accent/5 text-accent", title: t.module3Title, desc: t.module3Desc },
                ].map(({ icon, color, title, desc }) => (
                  <div key={title} className="rounded-3xl p-5 bg-base-100/35 border border-base-content/5 hover:border-primary/15 transition-colors">
                    <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${color} flex items-center justify-center mb-4 shadow-inner`}>
                      {icon}
                    </div>
                    <h3 className="text-base font-bold mb-2">{title}</h3>
                    <p className="opacity-70 leading-relaxed text-sm">{desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Status / KPI */}
            <div className="glass-card rounded-[2.25rem] p-7 md:p-9 border border-white/10 relative overflow-hidden lg:col-span-4">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5 pointer-events-none" />

              <div className="relative flex items-start justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-xl md:text-2xl font-bold flex items-center gap-3">
                    <LiveDot />
                    {t.statusTitle}
                  </h2>
                  <p className="opacity-50 pl-5 text-sm">{t.statusSubtitle}</p>
                </div>
                <div className="px-3 py-1 rounded-full bg-base-100/60 border border-base-content/10 text-[11px] font-mono opacity-70">
                  {t.live}
                </div>
              </div>

              <div className="relative grid grid-cols-2 gap-3">
                <StatCard label={t.sensors} value={24} sub={t.uptime} color="text-success" delay={0} />
                <StatCard label={t.drones} value={3} sub={t.patrolling} color="text-secondary" delay={150} />
                <StatCard label={t.aiAlerts} value={1} sub={t.riskLow} color="text-warning" delay={300} />
                <StatCard
                  label={t.onChain}
                  value={totalSupply}
                  sub={totalSupplyBig !== undefined ? t.perHour : t.loading}
                  color={totalSupplyBig !== undefined ? "text-success" : "text-primary"}
                  delay={450}
                />
              </div>
            </div>
          </div>

          {/* ── Quick access row ── */}
          <div className="glass-card rounded-[2.25rem] p-6 border border-white/10">
            <p className="text-[10px] uppercase tracking-widest opacity-40 font-bold mb-4">{t.quickLinks}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {quickLinks.map(({ href, label, icon, color }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center gap-3 rounded-2xl px-4 py-3 bg-base-100/30 border border-base-content/5 hover:border-primary/20 hover:bg-base-100/50 transition-all group"
                >
                  <span className={`${color} group-hover:scale-110 transition-transform`}>{icon}</span>
                  <span className="text-sm font-semibold">{label}</span>
                </Link>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
