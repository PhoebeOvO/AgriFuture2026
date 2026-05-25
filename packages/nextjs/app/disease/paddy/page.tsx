"use client";

import { useMemo } from "react";
import { DiseasePredictor, DiseasePredictResponse } from "../_components/DiseasePredictor";
import { appendAlert } from "../_components/alertStorage";
import { useLanguage } from "~~/components/LanguageProvider";

export default function PaddyDiseasePage() {
  const { language } = useLanguage();
  const copy = useMemo(() => {
    if (language === "zh") {
      return {
        report: "诊断报告",
        confidence: "置信度",
        top3: "Top 3 参考",
        desc: "病害说明",
        symptoms: "典型症状",
        impact: "影响",
        action: "建议措施",
        noDetails: "未返回病害详情（details）。",
        title: "水稻病害识别",
        pageDesc: "上传水稻叶片图片，返回预测结果与对应的症状、影响及防治建议。",
        unknown: "未知",
        cropIdentified: "识别作物",
      };
    }
    return {
      report: "Report",
      confidence: "Confidence",
      top3: "Top 3",
      desc: "Description",
      symptoms: "Symptoms",
      impact: "Impact",
      action: "Recommended Action",
      noDetails: "No details returned (details).",
      title: "Paddy Disease Detection",
      pageDesc: "Upload a paddy leaf image to get prediction, symptoms, impact and actions.",
      unknown: "Unknown",
      cropIdentified: "Host Plant",
    };
  }, [language]);

  const renderResult = (res: DiseasePredictResponse) => {
    const raw = res.raw ?? {};
    const details = raw?.details ?? res.details ?? null;
    const confidenceValue = raw?.confidence;
    const confidence =
      typeof confidenceValue === "number"
        ? confidenceValue
        : typeof confidenceValue === "string"
          ? Number.parseFloat(confidenceValue)
          : null;

    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold dreamy-text">{copy.report}</h2>
          <div className={`badge badge-lg ${String(raw?.prediction || res.prediction).toLowerCase() === "normal" ? "badge-success" : "badge-warning"}`}>
            {raw?.prediction ?? res.prediction ?? copy.unknown}
          </div>
        </div>

        <div className="divider my-0 opacity-50" />

        <div className="grid grid-cols-1 gap-3 text-sm">
          {raw?.crop_identified && (
            <div className="p-4 bg-base-100/40 rounded-2xl backdrop-blur-sm">
              <div className="text-xs opacity-60 uppercase tracking-wider">{copy.cropIdentified}</div>
              <div className="text-lg font-bold mt-1 text-primary">{raw.crop_identified}</div>
            </div>
          )}

          {typeof confidence === "number" && Number.isFinite(confidence) && (
            <div className="p-4 bg-base-100/40 rounded-2xl backdrop-blur-sm">
              <div className="text-xs opacity-60 uppercase tracking-wider">{copy.confidence}</div>
              <div className="text-lg font-bold mt-1">{confidence.toFixed(1)}%</div>
            </div>
          )}

          {Array.isArray(raw?.top3) && raw.top3.length > 0 && (
            <div className="p-4 bg-base-100/40 rounded-2xl backdrop-blur-sm">
              <div className="text-xs opacity-60 uppercase tracking-wider">{copy.top3}</div>
              <div className="mt-2 flex flex-col gap-1">
                {raw.top3.slice(0, 3).map((item: any, i: number) => (
                  <div key={i} className="flex items-center justify-between gap-3">
                    <div className="font-semibold truncate">{item?.prediction ?? "-"}</div>
                    {typeof item?.confidence === "number" && <div className="opacity-70">{item.confidence.toFixed(1)}%</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {details ? (
            <>
              {details?.description && (
                <div className="p-4 bg-base-100/40 rounded-2xl backdrop-blur-sm">
                  <div className="text-xs opacity-60 uppercase tracking-wider">{copy.desc}</div>
                  <div className="mt-1 leading-relaxed opacity-90">{details.description}</div>
                </div>
              )}

              {details?.symptoms && (
                <div className="p-4 bg-base-100/40 rounded-2xl backdrop-blur-sm">
                  <div className="text-xs opacity-60 uppercase tracking-wider">{copy.symptoms}</div>
                  <div className="mt-1 leading-relaxed opacity-90">{details.symptoms}</div>
                </div>
              )}

              {details?.impact && (
                <div className="p-4 bg-base-100/40 rounded-2xl backdrop-blur-sm">
                  <div className="text-xs opacity-60 uppercase tracking-wider">{copy.impact}</div>
                  <div className="mt-1 leading-relaxed opacity-90">{details.impact}</div>
                </div>
              )}

              {details?.recommended_action && (
                <div className="p-4 bg-base-100/40 rounded-2xl backdrop-blur-sm">
                  <div className="text-xs opacity-60 uppercase tracking-wider">{copy.action}</div>
                  <div className="mt-1 leading-relaxed opacity-90">{details.recommended_action}</div>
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
            </>
          ) : (
            <div className="alert bg-base-100/40 border-base-content/10 rounded-2xl text-sm">
              <span>{copy.noDetails}</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <DiseasePredictor
      engine="paddy"
      title={copy.title}
      description={copy.pageDesc}
      renderResult={renderResult}
      onResult={(res) => {
        const raw = res.raw ?? {};
        const prediction = raw?.prediction ?? res.prediction ?? "";
        const confidence = typeof raw?.confidence === "number" ? raw.confidence : 0;
        if (prediction && prediction.toLowerCase() !== "unknown") {
          appendAlert({
            disease: prediction,
            confidence,
            source: "paddy",
            details: raw?.details ?? res.details ?? undefined,
          });
        }
      }}
    />
  );
}
