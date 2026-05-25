"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { 
  ArrowTopRightOnSquareIcon, 
  ChevronLeftIcon, 
  GlobeAltIcon, 
  SparklesIcon,
  CpuChipIcon,
  VideoCameraIcon,
  ShieldCheckIcon,
  ServerStackIcon
} from "@heroicons/react/24/outline";

const MONITOR_DASHBOARD_URL = process.env.NEXT_PUBLIC_MONITOR_DASHBOARD_URL || "http://localhost:5173";

export default function FarmCenterPage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return <div className="h-[calc(100vh-64px)] bg-base-200" />;

  return (
    <div className="relative flex flex-col h-[calc(100vh-64px)] bg-base-200 px-4 sm:px-6 lg:px-10 py-4 font-sans overflow-hidden">
      {/* 背景动态装饰 */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[-18%] left-[-10%] w-[55%] h-[55%] bg-primary/12 rounded-full blur-[160px]" />
        <div className="absolute bottom-[-18%] right-[-10%] w-[55%] h-[55%] bg-secondary/12 rounded-full blur-[160px]" />
        <div className="absolute top-[38%] left-[30%] w-[38%] h-[38%] bg-accent/6 rounded-full blur-[130px]" />
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
      </div>

      <div className="relative z-10 mx-auto flex flex-col items-center justify-center w-full max-w-screen-2xl h-full gap-6 md:gap-8 overflow-y-auto pr-1 custom-scrollbar">
        {/* 返回链接 */}
        <div className="absolute top-0 left-0">
          <Link
            href="/traceability"
            className="flex items-center gap-2 text-sm font-medium opacity-60 hover:opacity-100 transition-all hover:-translate-x-1"
          >
            <ChevronLeftIcon className="w-4 h-4" />
            返回溯源中心
          </Link>
        </div>

        {/* 顶部标题区 - 保持合适尺寸，稍微缩小下边距 */}
        <div className="shrink-0 text-center animate-[fadeIn_0.8s_ease-out_forwards]">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-3 rounded-full bg-primary/10 border border-primary/20 text-[10px] font-bold text-primary uppercase tracking-wider shadow-sm backdrop-blur-md">
            <SparklesIcon className="w-3 h-3 animate-pulse" />
            农场数字孪生 · 实时监控系统
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-base-content mb-2">
            数据监控<span className="text-primary italic">指挥中心</span>
          </h1>
          <p className="text-sm md:text-base font-medium text-base-content/60 max-w-xl mx-auto leading-relaxed">
            集成多维传感器数据，实现对农场环境、设备与安全的全方位感知。
          </p>
        </div>

        {/* 核心入口卡片 - 保持合适尺寸，微调内间距 */}
        <div className="relative group animate-[fadeIn_0.8s_ease-out_0.2s_forwards] opacity-0 w-full max-w-3xl">
          <div className="glass-card rounded-[2.5rem] border border-white/10 bg-base-100/45 backdrop-blur-xl p-6 sm:p-8 shadow-2xl shadow-primary/10 flex flex-col items-center transition-all duration-500 hover:shadow-primary/20">
            
            <div className="grid grid-cols-2 md:grid-cols-4 w-full gap-4 mb-6 md:mb-8">
              {[
                { icon: CpuChipIcon, label: "IoT 节点", val: "128", unit: "个" },
                { icon: VideoCameraIcon, label: "实时视觉", val: "16", unit: "路" },
                { icon: ShieldCheckIcon, label: "安全等级", val: "S-Tier", unit: "" },
                { icon: ServerStackIcon, label: "同步延迟", val: "24", unit: "ms" }
              ].map((stat, i) => (
                <div key={i} className="flex flex-col items-center p-3 rounded-xl bg-base-200/40 border border-white/5">
                  <stat.icon className="w-4 h-4 text-primary/60 mb-1.5" />
                  <span className="text-[9px] font-bold opacity-40 uppercase tracking-tighter mb-0.5">{stat.label}</span>
                  <div className="flex items-baseline gap-0.5">
                    <span className="text-base font-black text-base-content">{stat.val}</span>
                    <span className="text-[9px] font-bold opacity-30">{stat.unit}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="relative mb-6">
              <div className="absolute -inset-4 bg-primary/15 rounded-full blur-2xl animate-pulse"></div>
              <div className="relative w-24 h-28 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-content shadow-xl shadow-primary/30 group-hover:scale-110 transition-transform duration-500">
                <GlobeAltIcon className="w-12 h-12 animate-[spin_12s_linear_infinite]" />
              </div>
            </div>

            <div className="text-center space-y-4">
              <a
                href={MONITOR_DASHBOARD_URL}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary btn-md md:btn-lg rounded-xl border-none bg-gradient-to-r from-primary to-accent text-primary-content font-extrabold tracking-wide px-10 shadow-lg shadow-primary/25 hover:shadow-primary/45 transition-all h-14 group/btn"
              >
                <span className="flex items-center gap-3">
                  启动实时监控大屏
                  <ArrowTopRightOnSquareIcon className="w-5 h-5 group-hover/btn:translate-x-1 group-hover/btn:-translate-y-1 transition-transform" />
                </span>
              </a>
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                  <span className="text-[9px] font-bold tracking-[0.2em] opacity-50 uppercase">
                    Terminal Engine Ready
                  </span>
                </div>
                <span className="text-[8px] font-mono opacity-20">SYSTEM_NODE_ID: {mounted ? "AF-2026-X1" : "..."}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 底部功能亮点装饰 - 恢复间距 */}
        <div className="flex flex-wrap justify-center gap-x-10 gap-y-2 max-w-3xl animate-[fadeIn_0.8s_ease-out_0.4s_forwards] opacity-0">
          {[
            { t: "3D Digital Twin", d: "全场景建模" },
            { t: "AI Vision", d: "边缘计算" },
            { t: "Smart Decision", d: "智能决策" }
          ].map((item, i) => (
            <div key={i} className="flex flex-col items-center text-center">
              <span className="text-[10px] font-black tracking-widest text-primary/80 uppercase">{item.t}</span>
              <span className="text-[9px] font-medium opacity-40">{item.d}</span>
            </div>
          ))}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}} />
    </div>
  );
}
