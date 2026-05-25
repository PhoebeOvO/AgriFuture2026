"use client";

import { useMemo, useState } from "react";
import { DiseasePredictor, DiseasePredictResponse, DiseaseEngine } from "../_components/DiseasePredictor";
import { appendAlert } from "../_components/alertStorage";
import { useLanguage } from "~~/components/LanguageProvider";

export default function GeneralDiseasePage() {
  const { language } = useLanguage();
  const copy = useMemo(() => {
    if (language === "zh") {
      return {
        engineLabel: "通用识别引擎",
        engineRich: "带说明/用药",
        engineSimple: "仅类别",
        engineAI: "精准 AI 诊断 (推荐)",
        resultTitle: "识别结果",
        resultSimple: "简版",
        diseaseName: "病害名称",
        desc: "描述",
        prevent: "防治建议",
        supplement: "用药/补充信息",
        diseaseImage: "病害参考图片",
        supplementImage: "药品参考图片",
        predictionLabel: "预测类别",
        confidenceLabel: "置信度",
        symptomsLabel: "症状",
        impactLabel: "影响",
        top3: "Top 3 参考",
        exampleTitle: "识别示例参考",
        exampleDesc: "您可以参考以下常见病害图谱进行对比",
        pageTitle: "通用作物病害识别",
        pageDesc: "上传作物图片，调用通用模型识别病害；可选择返回病害说明与用药信息。",
        cropLabel: "作物类型 (可选)",
        cropAuto: "自动识别",
        cropTomato: "番茄",
        cropRice: "水稻",
        cropCorn: "玉米/甘蔗",
        cropIdentified: "识别作物",
      };
    }
    return {
      engineLabel: "General Engine",
      engineRich: "With guidance",
      engineSimple: "Label only",
      engineAI: "Advanced AI (Pro)",
      resultTitle: "Result",
      resultSimple: "Simple",
      diseaseName: "Disease",
      desc: "Description",
      prevent: "Guidance",
      supplement: "Supplement",
      diseaseImage: "Disease image",
      supplementImage: "Supplement image",
      predictionLabel: "Prediction",
      confidenceLabel: "Confidence",
      symptomsLabel: "Symptoms",
      impactLabel: "Impact",
      top3: "Top 3 参考",
      exampleTitle: "Identification Examples",
      exampleDesc: "You can refer to the following common disease patterns",
      pageTitle: "General Crop Disease Detection",
      pageDesc: "Upload an image to detect disease. Optionally return guidance and supplement info.",
      cropLabel: "Crop Type (Optional)",
      cropAuto: "Auto Detect",
      cropTomato: "Tomato",
      cropRice: "Rice",
      cropCorn: "Corn/Sugarcane",
      cropIdentified: "Host Plant",
    };
  }, [language]);

  const [engine, setEngine] = useState<DiseaseEngine>("general_rich");
  const [cropHint, setCropHint] = useState("");

  const renderResult = (res: DiseasePredictResponse) => {
    const raw = res.raw ?? {};
    const confidenceValue = raw?.confidence;
    const confidence =
      typeof confidenceValue === "number"
        ? confidenceValue
        : typeof confidenceValue === "string"
          ? Number.parseFloat(confidenceValue)
          : null;

    if (engine === "general_rich" || engine === "general_ai" || res.engine === "paddy" || res.engine === "sugarcane") {
      const details = res.details ?? raw?.details;
      return (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold dreamy-text">{copy.resultTitle}</h2>
            {typeof raw?.pred === "number" && <div className="badge badge-primary badge-lg">ID {raw.pred}</div>}
            {engine === "general_ai" && <div className="badge badge-accent badge-lg">AI</div>}
          </div>

          <div className="divider my-0 opacity-50" />

          <div className="grid grid-cols-1 gap-3 text-sm">
            {raw?.crop_identified && (
              <div className="p-4 bg-base-100/40 rounded-2xl backdrop-blur-sm">
                <div className="text-xs opacity-60 uppercase tracking-wider">{copy.cropIdentified}</div>
                <div className="text-lg font-bold mt-1 text-primary">{raw.crop_identified}</div>
              </div>
            )}

            <div className="p-4 bg-base-100/40 rounded-2xl backdrop-blur-sm">
              <div className="text-xs opacity-60 uppercase tracking-wider">{copy.diseaseName}</div>
              <div className="text-lg font-bold mt-1">{raw?.title ?? res.prediction ?? "未知"}</div>
            </div>

            {typeof confidence === "number" && Number.isFinite(confidence) && (
              <div className="p-4 bg-base-100/40 rounded-2xl backdrop-blur-sm">
                <div className="text-xs opacity-60 uppercase tracking-wider">{copy.confidenceLabel}</div>
                <div className="text-lg font-bold mt-1">{confidence.toFixed(1)}%</div>
              </div>
            )}

            {(raw?.desc || details?.description) && (
              <div className="p-4 bg-base-100/40 rounded-2xl backdrop-blur-sm">
                <div className="text-xs opacity-60 uppercase tracking-wider">{copy.desc}</div>
                <div className="mt-1 leading-relaxed opacity-90">{raw.desc || details?.description}</div>
              </div>
            )}

            {(raw?.prevent || details?.recommended_action) && (
              <div className="p-4 bg-base-100/40 rounded-2xl backdrop-blur-sm">
                <div className="text-xs opacity-60 uppercase tracking-wider">{copy.prevent}</div>
                <div className="mt-1 leading-relaxed opacity-90">{raw.prevent || details?.recommended_action}</div>
              </div>
            )}

            {details?.symptoms && (
              <div className="p-4 bg-base-100/40 rounded-2xl backdrop-blur-sm">
                <div className="text-xs opacity-60 uppercase tracking-wider">{copy.symptomsLabel}</div>
                <div className="mt-1 leading-relaxed opacity-90">{details.symptoms}</div>
              </div>
            )}

            {details?.impact && (
              <div className="p-4 bg-base-100/40 rounded-2xl backdrop-blur-sm">
                <div className="text-xs opacity-60 uppercase tracking-wider">{copy.impactLabel}</div>
                <div className="mt-1 leading-relaxed opacity-90">{details.impact}</div>
              </div>
            )}

            {details?.differential_diagnosis && (
              <div className="p-4 bg-primary/5 border border-primary/10 rounded-2xl backdrop-blur-sm">
                <div className="text-xs text-primary font-bold uppercase tracking-wider flex items-center gap-2">
                  <span>⚖️</span> 鉴别诊断 / Differential Diagnosis
                </div>
                <div className="mt-1 text-sm italic leading-relaxed opacity-90">{details.differential_diagnosis}</div>
              </div>
            )}

            {(raw?.image_url || raw?.sname || raw?.buy_link || raw?.simage) && (
              <div className="p-4 bg-base-100/40 rounded-2xl backdrop-blur-sm">
                <div className="text-xs opacity-60 uppercase tracking-wider">{copy.supplement}</div>
                <div className="mt-2 flex flex-col gap-2">
                  {raw?.sname && <div className="font-semibold">{raw.sname}</div>}
                  {raw?.buy_link && (
                    <a className="link link-primary break-all" href={raw.buy_link} target="_blank" rel="noreferrer">
                      {raw.buy_link}
                    </a>
                  )}
                  {raw?.image_url && (
                    <a className="link link-secondary break-all" href={raw.image_url} target="_blank" rel="noreferrer">
                      {copy.diseaseImage}
                    </a>
                  )}
                  {raw?.simage && (
                    <a className="link link-secondary break-all" href={raw.simage} target="_blank" rel="noreferrer">
                      {copy.supplementImage}
                    </a>
                  )}
                </div>
              </div>
            )}

            {Array.isArray(raw?.top3) && raw.top3.length > 0 && (
              <div className="p-4 bg-base-100/40 rounded-2xl backdrop-blur-sm">
                <div className="text-xs opacity-60 uppercase tracking-wider">{copy.top3}</div>
                <div className="mt-2 flex flex-col gap-1">
                  {raw.top3.slice(0, 3).map((item: any, i: number) => (
                    <div key={i} className="flex items-center justify-between gap-3">
                      <div className="font-semibold truncate">{item?.title ?? item?.prediction ?? "-"}</div>
                      {typeof item?.confidence === "number" && <div className="opacity-70">{item.confidence.toFixed(1)}%</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold dreamy-text">{copy.resultTitle}</h2>
          <div className="badge badge-primary badge-lg">{copy.resultSimple}</div>
        </div>

        <div className="divider my-0 opacity-50" />

        <div className="p-4 bg-base-100/40 rounded-2xl backdrop-blur-sm">
          <div className="text-xs opacity-60 uppercase tracking-wider">{copy.predictionLabel}</div>
          <div className="text-lg font-bold mt-1">{res.prediction ?? raw?.prediction ?? "未知"}</div>
        </div>

        {typeof confidence === "number" && Number.isFinite(confidence) && (
          <div className="p-4 bg-base-100/40 rounded-2xl backdrop-blur-sm">
            <div className="text-xs opacity-60 uppercase tracking-wider">{copy.confidenceLabel}</div>
            <div className="text-lg font-bold mt-1">{confidence.toFixed(1)}%</div>
          </div>
        )}

        {Array.isArray(raw?.top3) && raw.top3.length > 0 && (
          <div className="p-4 bg-base-100/40 rounded-2xl backdrop-blur-sm">
            <div className="text-xs opacity-60 uppercase tracking-wider">{copy.top3}</div>
            <div className="mt-2 flex flex-col gap-1">
              {raw.top3.slice(0, 3).map((item: any, i: number) => (
                <div key={i} className="flex items-center justify-between gap-3">
                  <div className="font-semibold truncate">{item?.prediction ?? item?.title ?? "-"}</div>
                  {typeof item?.confidence === "number" && <div className="opacity-70">{item.confidence.toFixed(1)}%</div>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      {/* Engine switcher — inline, not fixed, to avoid overlapping on mobile */}
      <div className="w-full flex flex-col items-center gap-3 px-6 pt-4 pb-0 relative z-20">
        <div className="glass-card rounded-2xl p-3 shadow-lg w-full max-w-md">
          <div className="flex flex-wrap gap-2 justify-center">
            <button
              className={`btn btn-sm rounded-full ${engine === "general_ai" ? "btn-primary" : "btn-outline"}`}
              onClick={() => setEngine("general_ai")}
            >
              {copy.engineAI}
            </button>
            <button
              className={`btn btn-sm rounded-full ${engine === "general_rich" ? "btn-primary" : "btn-outline"}`}
              onClick={() => setEngine("general_rich")}
            >
              {copy.engineRich}
            </button>
            <button
              className={`btn btn-sm rounded-full ${engine === "general_simple" ? "btn-primary" : "btn-outline"}`}
              onClick={() => setEngine("general_simple")}
            >
              {copy.engineSimple}
            </button>
          </div>
        </div>

        {/* Crop Hint Selector — only shown for AI engine or as a general helper */}
        <div className="glass-card rounded-2xl p-3 shadow-lg w-full max-w-md">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold opacity-60 px-1">{copy.cropLabel}</label>
            <div className="flex flex-wrap gap-2">
              {[
                { id: "", label: copy.cropAuto },
                { id: "Tomato", label: copy.cropTomato },
                { id: "Rice", label: copy.cropRice },
                { id: "Corn/Sugarcane", label: copy.cropCorn },
              ].map(item => (
                <button
                  key={item.id}
                  className={`btn btn-xs rounded-full ${cropHint === item.id ? "btn-accent" : "btn-ghost bg-base-100/30"}`}
                  onClick={() => setCropHint(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <DiseasePredictor
        engine={engine}
        title={copy.pageTitle}
        description={copy.pageDesc}
        renderResult={renderResult}
        extraParams={cropHint ? { crop: cropHint } : undefined}
        onResult={(res) => {
          const raw = res.raw ?? {};
          const disease = raw?.title ?? raw?.prediction ?? res.prediction ?? "";
          const confidence = typeof raw?.confidence === "number" ? raw.confidence : 0;
          if (disease && !disease.toLowerCase().includes("healthy")) {
            appendAlert({ disease, confidence, source: "general" });
          }
        }}
      />
    </div>
  );
}
