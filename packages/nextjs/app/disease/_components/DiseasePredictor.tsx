"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useLanguage } from "~~/components/LanguageProvider";

export type DiseaseEngine = "general_rich" | "general_simple" | "paddy" | "sugarcane" | "general_ai";

export type DiseasePredictResponse = {
  engine: DiseaseEngine;
  prediction?: string;
  details?: any;
  raw: any;
  error?: string;
  upstreamStatus?: number;
  targetUrl?: string;
};

type Props = {
  engine: DiseaseEngine;
  title: string;
  description: string;
  renderResult: (result: DiseasePredictResponse) => React.ReactNode;
  onResult?: (result: DiseasePredictResponse) => void;
  extraParams?: Record<string, string>;
};

export function DiseasePredictor({ engine, title, description, renderResult, onResult, extraParams }: Props) {
  const { language } = useLanguage();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<DiseasePredictResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const copy = useMemo(() => {
    if (language === "zh") {
      return {
        uploadLabel: "上传作物图片",
        previewHint: "点击或拖拽图片到此处",
        pendingTag: "待分析图片",
        analyze: "开始 AI 诊断",
        analyzing: "正在智能分析中...",
        requestFailed: "请求失败，请检查后端服务是否启动",
        invalidType: "请选择图片文件",
        tooLarge: "图片过大（建议小于 10MB）",
        detectFailed: "识别失败",
      };
    }
    return {
      uploadLabel: "Upload Image",
      previewHint: "Click or drag an image here",
      pendingTag: "Image ready",
      analyze: "Start Diagnosis",
      analyzing: "Analyzing...",
      requestFailed: "Request failed. Please check if backend is running.",
      invalidType: "Please select an image file",
      tooLarge: "Image too large (recommended < 10MB)",
      detectFailed: "Prediction failed",
    };
  }, [language]);

  const canAnalyze = useMemo(() => Boolean(selectedFile) && !analyzing, [selectedFile, analyzing]);

  const setFile = (file: File | null) => {
    setSelectedFile(file);
    setResult(null);
    setError(null);

    if (!file) {
      setSelectedImage(null);
      return;
    }

    if (!file.type.startsWith("image/")) {
      setSelectedFile(null);
      setSelectedImage(null);
      setError(copy.invalidType);
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setSelectedFile(null);
      setSelectedImage(null);
      setError(copy.tooLarge);
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => setSelectedImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setFile(file);
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;

    setAnalyzing(true);
    setResult(null);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("image", selectedFile, selectedFile.name);
      formData.append("engine", engine);
      formData.append("lang", language);
      if (extraParams) {
        Object.entries(extraParams).forEach(([key, value]) => {
          formData.append(key, value);
        });
      }

      const res = await fetch("/api/disease/predict", { method: "POST", body: formData });
      const data = (await res.json()) as DiseasePredictResponse;

      if (!res.ok) {
        setError(data?.error || copy.detectFailed);
        setResult(data);
        return;
      }

      setResult(data);
      onResult?.(data);
    } catch {
      setError(copy.requestFailed);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="h-[calc(100vh-64px)] bg-base-200 p-6 relative flex flex-col items-center pt-6 sm:pt-10 pb-10 overflow-hidden">
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary/20 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-secondary/20 rounded-full blur-[120px] animate-pulse delay-1000" />
        <div className="absolute top-[40%] left-[40%] w-[30%] h-[30%] bg-accent/10 rounded-full blur-[100px] animate-pulse delay-2000" />
      </div>

      <div className="relative z-10 w-full max-w-5xl h-full flex flex-col lg:flex-row items-start justify-center gap-8 lg:gap-12 overflow-y-auto pr-2 custom-scrollbar">
        {/* 左侧：上传区 */}
        <div className="w-full max-w-md flex flex-col items-center">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2 dreamy-text text-center">{title}</h1>
          <p className="text-sm text-base-content/60 mb-8 text-center max-w-lg">{description}</p>

          <div className="glass-card w-full rounded-3xl p-6 sm:p-8 shadow-2xl hover:shadow-primary/20 transition-all duration-500">
            <div className="flex flex-col items-center gap-6">
              <div className="w-full">
                <label className="block text-sm font-bold opacity-70 mb-2 ml-1 uppercase tracking-wider">{copy.uploadLabel}</label>
                <input
                  type="file"
                  accept="image/*"
                  className="file-input file-input-bordered file-input-primary w-full bg-base-100/50 backdrop-blur-sm shadow-inner"
                  onChange={handleImageUpload}
                  ref={fileInputRef}
                />
              </div>

              {selectedImage ? (
                <div
                  className={`relative h-64 w-full rounded-2xl overflow-hidden border-2 shadow-lg group ${
                    isDragging ? "border-primary" : "border-base-content/5"
                  }`}
                  onDragOver={e => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={e => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0] ?? null;
                    if (file) setFile(file);
                  }}
                >
                  <Image
                    src={selectedImage}
                    alt="Selected crop"
                    fill
                    unoptimized
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-4">
                    <span className="text-white text-xs font-medium backdrop-blur-md px-4 py-1.5 rounded-full bg-white/10">
                      {copy.pendingTag}
                    </span>
                  </div>
                </div>
              ) : (
                <div
                  className={`h-64 w-full rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 bg-base-100/30 backdrop-blur-sm cursor-pointer ${
                    isDragging ? "border-primary" : "border-base-content/20"
                  }`}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={e => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={e => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0] ?? null;
                    if (file) setFile(file);
                  }}
                >
                  <span className="text-4xl opacity-50">📸</span>
                  <span className="text-sm opacity-50">{copy.previewHint}</span>
                </div>
              )}

              <button
                className={`btn btn-md md:btn-lg w-full border-none bg-gradient-to-r from-primary to-accent text-primary-content shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all duration-300 text-lg font-bold hover:scale-[1.02] active:scale-[0.98] ${
                  analyzing ? "loading" : ""
                }`}
                onClick={handleAnalyze}
                disabled={!canAnalyze}
              >
                {analyzing ? copy.analyzing : copy.analyze}
              </button>

              {error && (
                <div className="alert alert-error w-full py-3 px-4 text-sm rounded-xl">
                  <div className="flex flex-col gap-1">
                    <span className="font-bold">{error}</span>
                    {result?.targetUrl && <span className="opacity-80 break-all">target: {result.targetUrl}</span>}
                    {typeof result?.upstreamStatus === "number" && <span className="opacity-80">status: {result.upstreamStatus}</span>}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 右侧：结果展示 */}
        {result && (
          <div className="w-full max-w-md glass-card rounded-3xl shadow-xl overflow-hidden animate-in slide-in-from-right-4 duration-500 lg:sticky lg:top-10">
            <div className="p-6">{renderResult(result)}</div>
          </div>
        )}
      </div>
    </div>
  );
}
