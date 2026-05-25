"use client";

import type { NextPage } from "next";
import { Address } from "~~/components/scaffold-eth";
import { useScaffoldEventHistory } from "~~/hooks/scaffold-eth";
import { ArrowsRightLeftIcon, ClockIcon, CubeIcon } from "@heroicons/react/24/outline";

const Transfers: NextPage = () => {
  const { data: transferEvents, isLoading } = useScaffoldEventHistory({
    contractName: "AgriProduct",
    eventName: "Transfer",
  });

  if (isLoading)
    return (
      <div className="flex flex-col justify-center items-center min-h-screen bg-base-200">
        <span className="loading loading-spinner loading-xl text-primary"></span>
        <p className="mt-4 text-primary/70 animate-pulse">Loading transfers...</p>
      </div>
    );

  return (
    <div className="min-h-screen bg-base-200 relative overflow-hidden font-sans">
      {/* 梦幻背景光效 */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] bg-primary/10 rounded-full blur-[150px] animate-pulse" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[70%] h-[70%] bg-secondary/10 rounded-full blur-[150px] animate-pulse delay-1000" />
        <div className="absolute top-[40%] left-[30%] w-[50%] h-[50%] bg-accent/5 rounded-full blur-[120px] animate-pulse delay-500" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-16 relative">
           <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/5 rounded-full blur-3xl -z-10"></div>
          <div className="inline-flex items-center gap-2 px-4 py-2 mb-6 rounded-full bg-base-100/50 backdrop-blur-md border border-base-content/10 shadow-lg text-xs font-bold text-primary uppercase tracking-widest hover:scale-105 transition-transform duration-300">
            <ArrowsRightLeftIcon className="w-4 h-4" />
            区块链历史记录
          </div>
          <h1 className="text-3xl sm:text-5xl md:text-7xl font-black dreamy-text mb-6 tracking-tight">
            流转记录
          </h1>
          <p className="text-xl text-base-content/70 max-w-2xl mx-auto font-light leading-relaxed">
            追踪每一个农业资产在区块链上的旅程。<br/>
            <span className="font-semibold text-primary">透明</span>, <span className="font-semibold text-secondary">不可篡改</span>, 且 <span className="font-semibold text-accent">值得信赖</span>。
          </p>
        </div>

        <div className="glass-card rounded-[2.5rem] overflow-hidden shadow-2xl shadow-primary/5 border border-white/10 bg-base-100/40 backdrop-blur-xl relative group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5 pointer-events-none opacity-50 group-hover:opacity-100 transition-opacity duration-700"></div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-secondary/5 rounded-full blur-3xl -ml-20 -mb-20 pointer-events-none"></div>
          
          <div className="overflow-x-auto relative z-10">
            <table className="table w-full">
              <thead>
                <tr className="bg-base-200/40 backdrop-blur-md text-base-content/60 border-b border-base-content/5">
                  <th className="py-6 px-8 font-extrabold text-sm uppercase tracking-widest flex items-center gap-2 text-primary">
                    <CubeIcon className="w-5 h-5" /> 代币 ID
                  </th>
                  <th className="py-6 px-8 font-extrabold text-sm uppercase tracking-widest text-primary">发送方地址</th>
                  <th className="py-6 px-8 font-extrabold text-sm uppercase tracking-widest text-primary">接收方地址</th>
                  <th className="py-6 px-8 font-extrabold text-sm uppercase tracking-widest text-right flex items-center justify-end gap-2 text-primary">
                    <ClockIcon className="w-5 h-5" /> 区块高度
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-content/5">
                {!transferEvents || transferEvents.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-32 opacity-50 italic">
                      <div className="flex flex-col items-center gap-6 animate-pulse">
                        <span className="text-6xl filter drop-shadow-lg">📭</span>
                        <span className="text-lg font-medium">暂无流转记录</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  transferEvents?.map((event, index) => {
                    return (
                      <tr key={index} className="hover:bg-base-100/60 transition-all duration-300 group hover:shadow-inner">
                        <td className="py-6 px-8">
                          <span className="badge badge-lg badge-outline border-primary/30 text-primary font-mono font-bold group-hover:bg-primary group-hover:text-primary-content transition-all shadow-sm h-10 px-4 min-w-[3rem] shadow-primary/10 backdrop-blur-sm">
                            #{event.args.tokenId?.toString()}
                          </span>
                        </td>
                        <td className="py-6 px-8">
                          <div className="flex items-center gap-3 bg-base-100/30 w-fit px-4 py-2 rounded-full border border-base-content/5 group-hover:border-primary/20 transition-colors shadow-sm">
                            <div className="w-2.5 h-2.5 rounded-full bg-error/50 group-hover:bg-error transition-colors shadow-[0_0_10px_rgba(239,68,68,0.3)]"></div>
                            <Address address={event.args.from} size="sm" />
                          </div>
                        </td>
                        <td className="py-6 px-8">
                           <div className="flex items-center gap-3 bg-base-100/30 w-fit px-4 py-2 rounded-full border border-base-content/5 group-hover:border-success/20 transition-colors shadow-sm">
                            <div className="w-2.5 h-2.5 rounded-full bg-success/50 group-hover:bg-success transition-colors shadow-[0_0_10px_rgba(34,197,94,0.3)]"></div>
                            <Address address={event.args.to} size="sm" />
                          </div>
                        </td>
                        <td className="py-6 px-8 text-right font-mono opacity-60">
                           <span className="group-hover:text-primary transition-colors font-bold text-lg drop-shadow-sm">
                             {event.blockNumber.toString()}
                           </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-12 text-center flex items-center justify-center gap-3 text-sm opacity-50 font-mono">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-success"></span>
          </span>
          实时区块链数据源已激活
        </div>
      </div>
    </div>
  );
};

export default Transfers;
