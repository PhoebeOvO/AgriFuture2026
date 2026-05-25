"use client";

import { lazy, useEffect, useState } from "react";
import type { NextPage } from "next";
import { notification } from "~~/utils/scaffold-eth";
import { addToIPFS } from "~~/utils/simpleNFT/ipfs-fetch";
import nftsMetadata from "~~/utils/simpleNFT/nftsMetadata";
import { CloudArrowUpIcon, DocumentTextIcon, CheckCircleIcon } from "@heroicons/react/24/outline";

const LazyReactJson = lazy(() => import("react-json-view"));

const IpfsUpload: NextPage = () => {
  const [yourJSON, setYourJSON] = useState<object>(nftsMetadata[0]);
  const [loading, setLoading] = useState(false);
  const [uploadedIpfsPath, setUploadedIpfsPath] = useState("");
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const handleIpfsUpload = async () => {
    setLoading(true);
    const notificationId = notification.loading("Uploading to IPFS...");
    try {
      const uploadedItem = await addToIPFS(yourJSON);
      notification.remove(notificationId);
      notification.success("Uploaded to IPFS");

      setUploadedIpfsPath(uploadedItem.path);
    } catch (error) {
      notification.remove(notificationId);
      notification.error("Error uploading to IPFS");
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-200 relative overflow-hidden font-sans">
      {/* 梦幻背景光效 */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-primary/20 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-secondary/20 rounded-full blur-[120px] animate-pulse delay-1000" />
        <div className="absolute top-[30%] left-[40%] w-[40%] h-[40%] bg-accent/10 rounded-full blur-[100px] animate-pulse delay-500" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-6 py-16 flex flex-col items-center">
        <div className="text-center mb-16 relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/5 rounded-full blur-3xl -z-10"></div>
          <div className="inline-flex items-center gap-2 px-4 py-2 mb-6 rounded-full bg-base-100/50 backdrop-blur-md border border-base-content/10 shadow-lg text-xs font-bold text-primary uppercase tracking-widest hover:scale-105 transition-transform duration-300">
            <CloudArrowUpIcon className="w-4 h-4" />
            去中心化存储
          </div>
          <h1 className="text-3xl sm:text-5xl md:text-7xl font-black dreamy-text mb-6 tracking-tight">
            IPFS 数据上传
          </h1>
          <p className="text-xl text-base-content/70 max-w-2xl mx-auto font-light leading-relaxed">
            将您的农业数据永久存储在星际文件系统上。<br/>
            <span className="font-semibold text-primary">安全</span>, <span className="font-semibold text-secondary">分布式</span>, 且 <span className="font-semibold text-accent">抗审查</span>。
          </p>
        </div>

        <div className="glass-card p-10 rounded-[2.5rem] w-full max-w-4xl shadow-2xl shadow-primary/5 border border-white/10 bg-base-100/40 backdrop-blur-xl relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5 pointer-events-none opacity-50 group-hover:opacity-100 transition-opacity duration-700"></div>
          <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-br from-primary/10 to-transparent rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none group-hover:scale-110 transition-transform duration-700"></div>
          
          <div className="flex items-center gap-3 mb-8 opacity-80 border-b border-base-content/5 pb-4 relative z-10">
            <div className="p-3 bg-primary/10 rounded-2xl shadow-inner shadow-primary/5">
               <DocumentTextIcon className="w-8 h-8 text-primary" />
            </div>
            <span className="font-black text-xl uppercase tracking-widest text-base-content/70">元数据编辑器</span>
          </div>

          {mounted && (
            <div className="mockup-code bg-base-300/50 backdrop-blur-md text-base-content mb-10 shadow-inner border border-white/5 overflow-hidden relative z-10 rounded-3xl">
               <div className="absolute top-4 right-6 p-2 bg-base-100/30 rounded-lg opacity-50 font-mono text-xs font-bold border border-white/5">JSON</div>
               <LazyReactJson
                style={{ padding: "2.5rem", backgroundColor: "transparent", fontSize: "1rem", fontFamily: "monospace" }}
                src={yourJSON}
                theme="apathy:inverted"
                enableClipboard={false}
                onEdit={edit => {
                  setYourJSON(edit.updated_src);
                }}
                onAdd={add => {
                  setYourJSON(add.updated_src);
                }}
                onDelete={del => {
                  setYourJSON(del.updated_src);
                }}
              />
            </div>
          )}
          
          <div className="flex justify-center mb-8 relative z-10">
            <button
              className={`btn btn-primary btn-lg rounded-2xl shadow-xl shadow-primary/20 hover:shadow-primary/40 transition-all duration-300 w-full max-w-md h-16 text-lg border-none bg-gradient-to-r from-primary to-accent text-primary-content font-black tracking-wide hover:-translate-y-1 hover:scale-[1.02] ${loading ? "loading" : ""}`}
              disabled={loading}
              onClick={handleIpfsUpload}
            >
              {!loading && <CloudArrowUpIcon className="w-8 h-8 mr-2" />}
              {loading ? "正在上传..." : "上传到 IPFS"}
            </button>
          </div>

          {uploadedIpfsPath && (
            <div className="mt-8 p-10 bg-success/5 border border-success/10 rounded-[2.5rem] text-center animate-in zoom-in duration-500 backdrop-blur-xl relative overflow-hidden z-10 shadow-xl shadow-success/5">
               <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-success/50 to-transparent opacity-50"></div>
               <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-success/10 rounded-full blur-3xl pointer-events-none"></div>
              <div className="flex flex-col items-center justify-center gap-4 mb-6 text-success relative z-10">
                <div className="p-4 bg-success/10 rounded-full mb-2 shadow-[0_0_30px_rgba(34,197,94,0.2)] animate-pulse">
                  <CheckCircleIcon className="w-12 h-12" />
                </div>
                <span className="font-black text-3xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-success to-primary">上传成功!</span>
              </div>
              <p className="text-lg opacity-70 mb-8 font-medium max-w-lg mx-auto leading-relaxed">您的数据现已安全固定在 IPFS 分布式网络上。</p>
              <div className="bg-base-100/40 p-6 rounded-2xl border border-white/10 break-all font-mono text-sm text-base-content/80 mb-8 shadow-inner select-all hover:bg-base-100/60 transition-colors cursor-pointer relative z-10">
                {uploadedIpfsPath}
              </div>
              <a 
                href={`https://gateway.pinata.cloud/ipfs/${uploadedIpfsPath}`} 
                target="_blank" 
                rel="noreferrer"
                className="btn btn-outline btn-success btn-lg rounded-2xl px-10 hover:scale-105 transition-transform border-2 font-bold shadow-lg shadow-success/10 relative z-10"
              >
                在网关查看
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default IpfsUpload;
