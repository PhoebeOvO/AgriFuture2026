"use client";

import { useEffect, useState } from "react";
import { AddressCodeTab } from "./AddressCodeTab";
import { AddressLogsTab } from "./AddressLogsTab";
import { AddressStorageTab } from "./AddressStorageTab";
import { PaginationButton } from "./PaginationButton";
import { TransactionsTable } from "./TransactionsTable";
import { Address, createPublicClient, http } from "viem";
import { hardhat } from "viem/chains";
import { useFetchBlocks } from "~~/hooks/scaffold-eth";

type AddressCodeTabProps = {
  bytecode: string;
  assembly: string;
};

type PageProps = {
  address: Address;
  contractData: AddressCodeTabProps | null;
};

const publicClient = createPublicClient({
  chain: hardhat,
  transport: http(),
});

export const ContractTabs = ({ address, contractData }: PageProps) => {
  const { blocks, transactionReceipts, currentPage, totalBlocks, setCurrentPage } = useFetchBlocks();
  const [activeTab, setActiveTab] = useState("transactions");
  const [isContract, setIsContract] = useState(false);

  useEffect(() => {
    const checkIsContract = async () => {
      const contractCode = await publicClient.getBytecode({ address: address });
      setIsContract(contractCode !== undefined && contractCode !== "0x");
    };

    checkIsContract();
  }, [address]);

  const filteredBlocks = blocks.filter(block =>
    block.transactions.some(tx => {
      if (typeof tx === "string") {
        return false;
      }
      return tx.from.toLowerCase() === address.toLowerCase() || tx.to?.toLowerCase() === address.toLowerCase();
    }),
  );

  return (
    <>
      {isContract && (
        <div role="tablist" className="tabs tabs-boxed bg-base-100/40 backdrop-blur-xl p-2 rounded-full mb-10 z-10 relative gap-2 shadow-2xl shadow-primary/10 border border-white/10 mx-auto max-w-4xl">
          <button
            role="tab"
            className={`tab h-14 rounded-full transition-all duration-500 flex-1 font-black tracking-wide text-lg ${activeTab === "transactions" ? "tab-active bg-gradient-to-r from-primary to-accent text-primary-content shadow-lg shadow-primary/30 scale-105" : "hover:bg-base-100/50 hover:text-primary hover:shadow-[0_0_20px_rgba(16,185,129,0.2)] text-base-content/60 border border-transparent hover:border-primary/20"}`}
            onClick={() => setActiveTab("transactions")}
          >
            Transactions
          </button>
          <button
            role="tab"
            className={`tab h-14 rounded-full transition-all duration-500 flex-1 font-black tracking-wide text-lg ${activeTab === "code" ? "tab-active bg-gradient-to-r from-primary to-accent text-primary-content shadow-lg shadow-primary/30 scale-105" : "hover:bg-base-100/50 hover:text-primary hover:shadow-[0_0_20px_rgba(16,185,129,0.2)] text-base-content/60 border border-transparent hover:border-primary/20"}`}
            onClick={() => setActiveTab("code")}
          >
            Code
          </button>
          <button
            role="tab"
            className={`tab h-14 rounded-full transition-all duration-500 flex-1 font-black tracking-wide text-lg ${activeTab === "storage" ? "tab-active bg-gradient-to-r from-primary to-accent text-primary-content shadow-lg shadow-primary/30 scale-105" : "hover:bg-base-100/50 hover:text-primary hover:shadow-[0_0_20px_rgba(16,185,129,0.2)] text-base-content/60 border border-transparent hover:border-primary/20"}`}
            onClick={() => setActiveTab("storage")}
          >
            Storage
          </button>
          <button
            role="tab"
            className={`tab h-14 rounded-full transition-all duration-500 flex-1 font-black tracking-wide text-lg ${activeTab === "logs" ? "tab-active bg-gradient-to-r from-primary to-accent text-primary-content shadow-lg shadow-primary/30 scale-105" : "hover:bg-base-100/50 hover:text-primary hover:shadow-[0_0_20px_rgba(16,185,129,0.2)] text-base-content/60 border border-transparent hover:border-primary/20"}`}
            onClick={() => setActiveTab("logs")}
          >
            Logs
          </button>
        </div>
      )}
      {activeTab === "transactions" && (
        <div className="pt-8 glass-card p-6 lg:p-10 rounded-[2.5rem] shadow-2xl shadow-primary/5 border border-white/10 backdrop-blur-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none group-hover:bg-primary/10 transition-colors duration-700"></div>
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary/5 rounded-full blur-3xl -ml-20 -mb-20 pointer-events-none group-hover:bg-secondary/10 transition-colors duration-700"></div>
          <TransactionsTable blocks={filteredBlocks} transactionReceipts={transactionReceipts} />
          <PaginationButton
            currentPage={currentPage}
            totalItems={Number(totalBlocks)}
            setCurrentPage={setCurrentPage}
          />
        </div>
      )}
      {activeTab === "code" && contractData && (
        <div className="glass-card p-6 lg:p-10 rounded-[2.5rem] shadow-2xl shadow-primary/5 border border-white/10 backdrop-blur-xl relative overflow-hidden group">
           <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none group-hover:bg-primary/10 transition-colors duration-700"></div>
           <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary/5 rounded-full blur-3xl -ml-20 -mb-20 pointer-events-none group-hover:bg-secondary/10 transition-colors duration-700"></div>
           <AddressCodeTab bytecode={contractData.bytecode} assembly={contractData.assembly} />
        </div>
      )}
      {activeTab === "storage" && (
        <div className="glass-card p-6 lg:p-10 rounded-[2.5rem] shadow-2xl shadow-primary/5 border border-white/10 backdrop-blur-xl relative overflow-hidden group">
           <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none group-hover:bg-primary/10 transition-colors duration-700"></div>
           <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary/5 rounded-full blur-3xl -ml-20 -mb-20 pointer-events-none group-hover:bg-secondary/10 transition-colors duration-700"></div>
           <AddressStorageTab address={address} />
        </div>
      )}
      {activeTab === "logs" && (
        <div className="glass-card p-6 lg:p-10 rounded-[2.5rem] shadow-2xl shadow-primary/5 border border-white/10 backdrop-blur-xl relative overflow-hidden group">
           <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none group-hover:bg-primary/10 transition-colors duration-700"></div>
           <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary/5 rounded-full blur-3xl -ml-20 -mb-20 pointer-events-none group-hover:bg-secondary/10 transition-colors duration-700"></div>
           <AddressLogsTab address={address} />
        </div>
      )}
    </>
  );
};
