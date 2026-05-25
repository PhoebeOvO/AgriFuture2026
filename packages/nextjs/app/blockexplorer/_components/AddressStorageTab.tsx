"use client";

import { useEffect, useState } from "react";
import { Address, createPublicClient, http, toHex } from "viem";
import { hardhat } from "viem/chains";

const publicClient = createPublicClient({
  chain: hardhat,
  transport: http(),
});

export const AddressStorageTab = ({ address }: { address: Address }) => {
  const [storage, setStorage] = useState<string[]>([]);

  useEffect(() => {
    const fetchStorage = async () => {
      try {
        const storageData = [];
        let idx = 0;

        while (true) {
          const storageAtPosition = await publicClient.getStorageAt({
            address: address,
            slot: toHex(idx),
          });

          if (storageAtPosition === "0x" + "0".repeat(64)) break;

          if (storageAtPosition) {
            storageData.push(storageAtPosition);
          }

          idx++;
        }
        setStorage(storageData);
      } catch (error) {
        console.error("Failed to fetch storage:", error);
      }
    };

    fetchStorage();
  }, [address]);

  return (
    <div className="flex flex-col gap-8 p-2 lg:p-6">
      {storage.length > 0 ? (
        <div className="glass-card p-8 lg:p-10 rounded-[2.5rem] border border-white/10 bg-base-100/40 backdrop-blur-xl shadow-2xl shadow-accent/5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-96 h-96 bg-accent/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none group-hover:bg-accent/10 transition-colors duration-700"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -ml-20 -mb-20 pointer-events-none group-hover:bg-primary/10 transition-colors duration-700"></div>

          <h3 className="text-2xl font-black dreamy-text mb-8 flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-accent/20 to-primary/20 text-accent shadow-inner">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 2.21 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" /></svg>
            </div>
            Contract Storage
          </h3>
          <div className="mockup-code bg-base-300/40 backdrop-blur-md text-base-content overflow-auto max-h-[600px] border border-white/5 shadow-inner scrollbar-thin scrollbar-thumb-accent/20 scrollbar-track-transparent rounded-2xl">
            <pre className="px-8 pt-8 pb-8 whitespace-pre-wrap break-words">
              {storage.map((data, i) => (
                <div key={i} className="mb-4 last:mb-0 hover:bg-white/5 p-4 rounded-xl transition-all duration-300 group/storage flex flex-col md:flex-row md:items-center gap-4 border border-transparent hover:border-white/10 hover:shadow-md hover:-translate-y-0.5">
                  <strong className="text-accent min-w-[5rem] text-right font-mono opacity-80 group-hover/storage:opacity-100 transition-opacity bg-accent/10 px-3 py-1 rounded-lg">Slot {i}</strong> 
                  <span className="font-mono text-sm opacity-90 text-base-content/80 group-hover/storage:text-base-content bg-base-100/50 px-4 py-2 rounded-lg border border-white/5 w-full break-all shadow-sm">{data}</span>
                </div>
              ))}
            </pre>
          </div>
        </div>
      ) : (
        <div className="glass-card p-20 rounded-[2.5rem] border border-white/10 bg-base-100/40 backdrop-blur-xl text-center shadow-2xl shadow-accent/5 relative overflow-hidden group">
           <div className="absolute inset-0 bg-gradient-to-br from-accent/5 via-transparent to-primary/5 opacity-50 group-hover:opacity-100 transition-opacity duration-700"></div>
          <div className="text-9xl mb-8 opacity-20 group-hover:scale-110 transition-transform duration-500 filter drop-shadow-2xl">📦</div>
          <p className="text-3xl font-bold opacity-60 dreamy-text">This contract does not have any variables.</p>
        </div>
      )}
    </div>
  );
};
