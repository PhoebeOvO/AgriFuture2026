"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Hash, Transaction, TransactionReceipt, formatEther, formatUnits } from "viem";
import { hardhat } from "viem/chains";
import { usePublicClient } from "wagmi";
import { Address } from "~~/components/scaffold-eth";
import { useTargetNetwork } from "~~/hooks/scaffold-eth/useTargetNetwork";
import { decodeTransactionData, getFunctionDetails } from "~~/utils/scaffold-eth";
import { replacer } from "~~/utils/scaffold-eth/common";

const TransactionComp = ({ txHash }: { txHash: Hash }) => {
  const client = usePublicClient({ chainId: hardhat.id });
  const router = useRouter();
  const [transaction, setTransaction] = useState<Transaction>();
  const [receipt, setReceipt] = useState<TransactionReceipt>();
  const [functionCalled, setFunctionCalled] = useState<string>();

  const { targetNetwork } = useTargetNetwork();

  useEffect(() => {
    if (txHash && client) {
      const fetchTransaction = async () => {
        const tx = await client.getTransaction({ hash: txHash });
        const receipt = await client.getTransactionReceipt({ hash: txHash });

        const transactionWithDecodedData = decodeTransactionData(tx);
        setTransaction(transactionWithDecodedData);
        setReceipt(receipt);

        const functionCalled = transactionWithDecodedData.input.substring(0, 10);
        setFunctionCalled(functionCalled);
      };

      fetchTransaction();
    }
  }, [client, txHash]);

  return (
    <div className="container mx-auto mt-10 mb-20 px-10 md:px-0 max-w-5xl">
      <button className="btn btn-sm glass-card mb-6 hover:bg-primary hover:text-white border-0 shadow-lg shadow-primary/5 transition-all duration-300 gap-2 group px-6 rounded-full" onClick={() => router.back()}>
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 transition-transform group-hover:-translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        Back
      </button>
      {transaction ? (
        <div className="glass-card p-8 rounded-[2.5rem] border border-white/10 relative overflow-hidden shadow-2xl shadow-primary/5">
           <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-primary/10 blur-3xl rounded-full pointer-events-none animate-pulse"></div>
           
          <h2 className="text-3xl font-bold mb-8 text-center dreamy-text flex items-center justify-center gap-3">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            Transaction Details
          </h2>
          
          <div className="overflow-x-auto rounded-xl border border-white/5 bg-base-100/30 backdrop-blur-md shadow-inner">
            <table className="table w-full text-base">
              <tbody>
                <tr className="hover:bg-white/5 border-b border-white/5 transition-colors duration-300">
                  <td className="font-bold opacity-70 w-48 align-top py-5 pl-8 text-sm uppercase tracking-wide">Transaction Hash:</td>
                  <td className="font-mono text-sm md:text-base py-5 break-all pr-8">{transaction.hash}</td>
                </tr>
                <tr className="hover:bg-white/5 border-b border-white/5 transition-colors duration-300">
                  <td className="font-bold opacity-70 align-top py-5 pl-8 text-sm uppercase tracking-wide">Block Number:</td>
                  <td className="py-5 font-mono text-secondary pr-8 flex items-center gap-2">
                    <span className="text-lg">📦</span>
                    {Number(transaction.blockNumber)}
                  </td>
                </tr>
                <tr className="hover:bg-white/5 border-b border-white/5 transition-colors duration-300">
                  <td className="font-bold opacity-70 align-top py-5 pl-8 text-sm uppercase tracking-wide">From:</td>
                  <td className="py-5 pr-8">
                    <div className="bg-base-200/50 rounded-full px-4 py-2 w-fit border border-white/5">
                      <Address address={transaction.from} format="long" onlyEnsOrAddress />
                    </div>
                  </td>
                </tr>
                <tr className="hover:bg-white/5 border-b border-white/5 transition-colors duration-300">
                  <td className="font-bold opacity-70 align-top py-5 pl-8 text-sm uppercase tracking-wide">To:</td>
                  <td className="py-5 pr-8">
                    {!receipt?.contractAddress ? (
                      transaction.to && (
                        <div className="bg-base-200/50 rounded-full px-4 py-2 w-fit border border-white/5">
                          <Address address={transaction.to} format="long" onlyEnsOrAddress />
                        </div>
                      )
                    ) : (
                      <div className="flex flex-col gap-2">
                        <span className="text-xs font-bold text-accent bg-accent/10 px-2 py-1 rounded-lg w-fit border border-accent/20">Contract Creation</span>
                        <div className="bg-base-200/50 rounded-full px-4 py-2 w-fit border border-white/5">
                          <Address address={receipt.contractAddress} format="long" onlyEnsOrAddress />
                        </div>
                      </div>
                    )}
                  </td>
                </tr>
                <tr className="hover:bg-white/5 border-b border-white/5 transition-colors duration-300">
                  <td className="font-bold opacity-70 align-top py-5 pl-8 text-sm uppercase tracking-wide">Value:</td>
                  <td className="py-5 font-black text-xl text-primary pr-8 flex items-center gap-2">
                    <span className="text-2xl">💰</span>
                    {formatEther(transaction.value)} <span className="text-sm font-normal opacity-70 self-end mb-1">{targetNetwork.nativeCurrency.symbol}</span>
                  </td>
                </tr>
                <tr className="hover:bg-white/5 border-b border-white/5 transition-colors duration-300">
                  <td className="font-bold opacity-70 align-top py-5 pl-8 text-sm uppercase tracking-wide">Function called:</td>
                  <td className="py-5 pr-8">
                    <div className="w-full overflow-x-auto whitespace-nowrap">
                      {functionCalled === "0x" ? (
                        <span className="opacity-50 italic flex items-center gap-2">
                          <span className="text-lg">🚫</span> This transaction did not call any function.
                        </span>
                      ) : (
                        <div className="flex items-center gap-3">
                          <span className="font-mono bg-base-300/50 px-4 py-2 rounded-xl border border-white/10 text-primary font-bold">{getFunctionDetails(transaction)}</span>
                          <span className="badge badge-secondary badge-lg font-mono shadow-sm opacity-80">{functionCalled}</span>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
                <tr className="hover:bg-white/5 border-b border-white/5 transition-colors duration-300">
                  <td className="font-bold opacity-70 align-top py-5 pl-8 text-sm uppercase tracking-wide">Gas Price:</td>
                  <td className="py-5 font-mono pr-8 text-accent font-bold">
                    {formatUnits(transaction.gasPrice || 0n, 9)} <span className="text-xs font-normal opacity-70">Gwei</span>
                  </td>
                </tr>
                <tr className="hover:bg-white/5 border-b border-white/5 transition-colors duration-300">
                  <td className="font-bold opacity-70 align-top py-5 pl-8 text-sm uppercase tracking-wide">Data:</td>
                  <td className="py-5 pr-8">
                    <div className="mockup-code bg-base-300/50 text-base-content border border-white/5 max-h-[200px] overflow-auto shadow-inner rounded-2xl scrollbar-thin scrollbar-thumb-primary/20 scrollbar-track-transparent">
                      <pre className="px-6 py-4"><code className="break-all whitespace-pre-wrap text-sm font-mono text-base-content/80 hover:text-base-content transition-colors">{transaction.input}</code></pre>
                    </div>
                  </td>
                </tr>
                <tr className="hover:bg-white/5 transition-colors duration-300">
                  <td className="font-bold opacity-70 align-top py-5 pl-8 text-sm uppercase tracking-wide">Logs:</td>
                  <td className="py-5 pr-8">
                    {receipt?.logs?.length ? (
                      <div className="flex flex-col gap-4">
                        {receipt.logs.map((log, i) => (
                          <div key={i} className="mockup-code bg-base-300/50 text-base-content border border-white/5 shadow-inner rounded-2xl scrollbar-thin scrollbar-thumb-secondary/20 scrollbar-track-transparent">
                            <pre className="px-6 py-4">
                              <code className="text-sm font-mono leading-relaxed">
                                <span className="text-secondary font-bold mr-2">Log #{i + 1}:</span> 
                                <span className="text-base-content/80 hover:text-base-content transition-colors">{JSON.stringify(log.topics, replacer, 2)}</span>
                              </code>
                            </pre>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="opacity-50 italic flex items-center gap-2">
                        <span className="text-lg">📭</span> No logs
                      </span>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="glass-card p-10 text-center rounded-3xl animate-pulse">
          <p className="text-2xl text-base-content/70">Loading transaction details...</p>
        </div>
      )}
    </div>
  );
};

export default TransactionComp;
