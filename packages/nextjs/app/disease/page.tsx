"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "~~/components/LanguageProvider";
import { ArrowRightIcon } from "@heroicons/react/24/outline";

export default function DiseaseHomePage() {
  const { language } = useLanguage();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return <div className="h-[calc(100vh-64px)] bg-base-200" />;
  const copy =
    language === "zh"
      ? {
          title: "作物病害智能识别中心",
          desc: "选择对应的识别引擎，上传作物叶片图片，即可获得高精度病害识别结果与专业防治建议。",
          generalTitle: "通用识别引擎",
          generalDesc: "适用于多种常见作物，快速识别病害类型。",
          paddyTitle: "水稻专用引擎",
          paddyDesc: "针对水稻常见病害进行深度优化，识别更精准。",
          sugarcaneTitle: "甘蔗/玉米识别",
          sugarcaneDesc: "专为甘蔗及玉米作物定制，有效识别各类斑点、锈病等。",
          start: "进入识别",
        }
      : {
          title: "Crop Disease AI Detection Center",
          desc: "Choose an engine, upload leaf images, and get high-accuracy disease detection with professional guidance.",
          generalTitle: "General Engine",
          generalDesc: "For a wide range of common crops and diseases.",
          paddyTitle: "Rice Engine",
          paddyDesc: "Optimized for common diseases affecting rice crops.",
          sugarcaneTitle: "Sugarcane/Corn Detection",
          sugarcaneDesc: "Customized for various spots, rusts, and blights on sugarcane and corn.",
          start: "Start Detection",
        };

  const models = [
    {
      href: "/disease/general",
      title: copy.generalTitle,
      desc: copy.generalDesc,
      img: "/static/disease/cover_general.jpg",
    },
    {
      href: "/disease/paddy",
      title: copy.paddyTitle,
      desc: copy.paddyDesc,
      img: "/static/disease/cover_rice.jpg",
    },
    {
      href: "/disease/sugarcane",
      title: copy.sugarcaneTitle,
      desc: copy.sugarcaneDesc,
      img: "/static/disease/cover_corn.jpg",
    },
  ];

  return (
    <div className="h-[calc(100vh-64px)] bg-base-200 p-4 md:p-6 relative overflow-hidden flex flex-col items-center justify-center">
      {/* 增强型背景装饰 */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-15%] left-[-15%] w-[60%] h-[60%] bg-primary/15 rounded-full blur-[140px] animate-pulse" />
        <div className="absolute bottom-[-15%] right-[-15%] w-[60%] h-[60%] bg-secondary/15 rounded-full blur-[140px] animate-pulse delay-1000" />
        {/* 科技感网格 */}
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
        {/* 装饰性漂浮粒子 */}
        <div className="absolute top-1/4 left-1/4 w-1 h-1 bg-primary rounded-full animate-ping opacity-20"></div>
        <div className="absolute top-1/2 right-1/3 w-1.5 h-1.5 bg-secondary rounded-full animate-ping opacity-20 delay-700"></div>
        <div className="absolute bottom-1/4 right-1/4 w-1 h-1 bg-accent rounded-full animate-ping opacity-20 delay-1000"></div>
      </div>

      <div className="relative z-10 w-full max-w-6xl flex flex-col items-center">
        <div className="text-center mb-6 md:mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-3 md:mb-4 rounded-full bg-base-100/50 border border-white/5 backdrop-blur-md shadow-inner">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
            <span className="text-[10px] font-black tracking-[0.3em] uppercase opacity-60">Smart Vision Terminal v2.0</span>
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black mb-2 md:mb-3 tracking-tighter leading-tight">
            作物病害<span className="text-primary italic">智能识别</span>
          </h1>
          <p className="text-sm md:text-base text-base-content/60 max-w-2xl mx-auto font-medium leading-relaxed px-4">
            选择对应的识别引擎，开启 AI 视界，全方位守护您的作物健康。
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-8 px-4 w-full">
          {models.map((model, i) => (
            <Link
              key={i}
              href={model.href}
              className="group block rounded-[2.5rem] glass-card border border-white/10 bg-base-100/20 p-4 md:p-5 shadow-xl hover:shadow-primary/30 transition-all duration-500 hover:-translate-y-2"
            >
              {/* 嵌入式图片卡片 - 动态自适应高度 */}
              <div className="relative h-40 sm:h-48 md:h-52 w-full rounded-[2rem] overflow-hidden mb-4 md:mb-6 shadow-2xl">
                <img
                  src={model.img}
                  alt={model.title}
                  className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "https://placehold.co/600x400/1a1b23/4d5162?text=Engine+Cover";
                  }}
                />
                {/* 动态扫描线 */}
                <div className="absolute inset-0 bg-gradient-to-b from-primary/40 to-transparent h-1 w-full top-[-10%] group-hover:animate-[scan_2s_linear_infinite] opacity-0 group-hover:opacity-100"></div>
                <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                
                {/* 左上角状态灯 */}
                <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1 rounded-full bg-black/40 backdrop-blur-md border border-white/10">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                  <span className="text-[8px] font-bold text-white uppercase tracking-widest">Live Engine</span>
                </div>
              </div>

              {/* 内容区 */}
              <div className="px-4 pb-4 relative">
                {/* 装饰代码行 */}
                <div className="absolute -top-3 right-4 text-[8px] font-mono opacity-10 group-hover:opacity-30 transition-opacity">
                  ID: AF-MODEL-0{i+1}
                </div>
                
                <h3 className="text-xl font-black mb-2 text-base-content group-hover:text-primary transition-colors duration-300">
                  {model.title}
                </h3>
                <p className="text-xs opacity-50 leading-relaxed mb-6 h-8 line-clamp-2 font-medium">
                  {model.desc}
                </p>
                
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary to-accent text-primary-content text-[10px] font-black uppercase tracking-widest shadow-lg shadow-primary/20 group-hover:shadow-primary/40 group-hover:scale-105 transition-all duration-300">
                    <span>{copy.start}</span>
                    <ArrowRightIcon className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                  <div className="text-[8px] font-mono opacity-20 group-hover:opacity-40 transition-opacity text-right">
                    VER: 2.4.0<br/>ACC: 98.2%
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* 底部装饰 - 恢复间距 */}
        <div className="mt-12 flex justify-center opacity-10">
          <div className="h-[1px] w-20 bg-gradient-to-r from-transparent via-base-content to-transparent"></div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes scan {
          0% { top: -10%; opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { top: 100%; opacity: 0; }
        }
      `}</style>
    </div>
  );
}
