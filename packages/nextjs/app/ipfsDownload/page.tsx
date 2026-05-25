"use client";

import { lazy, useEffect, useState } from "react";
import type { NextPage } from "next";
import { notification } from "~~/utils/scaffold-eth";
import { getMetadataFromIPFS } from "~~/utils/simpleNFT/ipfs-fetch";

const LazyReactJson = lazy(() => import("react-json-view"));

const IpfsDownload: NextPage = () => {
  const [yourJSON, setYourJSON] = useState({});
  const [ipfsPath, setIpfsPath] = useState("");
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const handleIpfsDownload = async () => {
    setLoading(true);
    const notificationId = notification.loading("Getting data from IPFS");
    try {
      const metaData = await getMetadataFromIPFS(ipfsPath);
      notification.remove(notificationId);
      notification.success("Downloaded from IPFS");

      setYourJSON(metaData);
    } catch (error) {
      notification.remove(notificationId);
      notification.error("Error downloading from IPFS");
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
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-6 py-16 flex flex-col items-center">
        <div className="text-center mb-16 relative">
           <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-secondary/5 rounded-full blur-3xl -z-10"></div>
          <h1 className="text-center mb-8 animate-fade-in-down">
            <span className="block text-3xl sm:text-5xl md:text-7xl font-black dreamy-text mb-4 tracking-tight">IPFS 数据下载</span>
            <span className="text-sm font-bold opacity-60 tracking-[0.3em] uppercase bg-base-100/50 px-4 py-2 rounded-full border border-base-content/5 inline-block">去中心化存储检索</span>
          </h1>
        </div>

        <div className="glass-card p-10 rounded-[2.5rem] w-full max-w-3xl shadow-2xl shadow-primary/5 border border-white/10 bg-base-100/40 backdrop-blur-xl animate-slide-in-up relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5 pointer-events-none opacity-50 group-hover:opacity-100 transition-opacity duration-700"></div>
          <div className="absolute -top-20 -right-20 w-64 h-64 bg-secondary/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700 pointer-events-none"></div>
          
          <div className="form-control w-full mb-12 relative z-10">
            <label className="label mb-4 pl-4">
              <span className="label-text font-black text-xl text-base-content/80 flex items-center gap-3 uppercase tracking-wide">
                <span className="w-3 h-3 rounded-full bg-secondary animate-pulse shadow-[0_0_15px_rgba(var(--s),0.6)]"></span>
                IPFS CID (内容标识符)
              </span>
            </label>
            <div className="relative group/input">
              <input
                className="input input-lg w-full bg-base-100/50 backdrop-blur-md border-white/10 focus:border-secondary/50 focus:bg-base-100/80 focus:shadow-[0_0_40px_rgba(var(--s),0.1)] transition-all duration-300 pr-16 rounded-3xl text-xl placeholder:text-base-content/30 h-20 font-mono shadow-inner"
                placeholder="Qm..."
                value={ipfsPath}
                onChange={e => setIpfsPath(e.target.value)}
                autoComplete="off"
              />
              <div className="absolute right-6 top-1/2 -translate-y-1/2 opacity-40 group-focus-within/input:opacity-100 group-focus-within/input:text-secondary transition-all duration-300">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="flex justify-center mb-12 relative z-10">
            <button
              className={`btn btn-secondary btn-lg rounded-2xl px-12 shadow-xl shadow-secondary/20 hover:shadow-secondary/40 hover:-translate-y-1 transition-all duration-300 w-full sm:w-auto min-w-[280px] h-16 border-none bg-gradient-to-r from-secondary to-accent text-secondary-content font-black tracking-wide text-lg hover:scale-[1.02] ${loading ? "loading" : ""}`}
              disabled={loading}
              onClick={handleIpfsDownload}
            >
              {loading ? (
                <span className="flex items-center gap-3">
                  <span className="loading loading-spinner loading-md"></span>
                  正在检索...
                </span>
              ) : (
                <span className="flex items-center gap-3">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-7 h-7">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                  </svg>
                  从 IPFS 下载
                </span>
              )}
            </button>
          </div>

          {mounted && (
            <div className={`mockup-code bg-base-300/50 backdrop-blur-md text-base-content shadow-2xl overflow-hidden border border-white/10 transition-all duration-500 relative z-10 rounded-3xl ${Object.keys(yourJSON).length > 0 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 hidden'}`}>
               <div className="absolute top-4 right-6 p-2 bg-base-100/30 rounded-lg opacity-50 font-mono text-xs font-bold border border-white/5">JSON RESULT</div>
               <LazyReactJson
                style={{ padding: "2.5rem", backgroundColor: "transparent", fontFamily: "monospace", fontSize: "1rem" }}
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
        </div>
      </div>
    </div>
  );
};

export default IpfsDownload;
