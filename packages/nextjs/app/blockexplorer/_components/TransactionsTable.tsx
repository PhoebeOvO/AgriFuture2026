import { TransactionHash } from "./TransactionHash";
import { formatEther } from "viem";
import { Address } from "~~/components/scaffold-eth";
import { useTargetNetwork } from "~~/hooks/scaffold-eth/useTargetNetwork";
import { TransactionWithFunction } from "~~/utils/scaffold-eth";
import { TransactionsTableProps } from "~~/utils/scaffold-eth/";

export const TransactionsTable = ({ blocks, transactionReceipts }: TransactionsTableProps) => {
  const { targetNetwork } = useTargetNetwork();

  return (
    <div className="flex justify-center px-4 md:px-0 relative z-10">
      <div className="overflow-x-auto w-full glass-card shadow-2xl shadow-primary/5 rounded-[2.5rem] border border-white/5 backdrop-blur-xl relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5 pointer-events-none"></div>
        <table className="table table-lg w-full bg-transparent relative z-10">
          <thead>
            <tr className="border-b border-primary/10 text-base-content/70 text-sm uppercase tracking-wider shadow-sm">
              <th className="bg-gradient-to-b from-base-100/40 to-base-100/20 backdrop-blur-md text-primary font-bold pl-8 py-6 rounded-tl-[2rem]">Transaction Hash</th>
              <th className="bg-gradient-to-b from-base-100/40 to-base-100/20 backdrop-blur-md text-primary font-bold py-6">Function Called</th>
              <th className="bg-gradient-to-b from-base-100/40 to-base-100/20 backdrop-blur-md text-primary font-bold py-6">Block Number</th>
              <th className="bg-gradient-to-b from-base-100/40 to-base-100/20 backdrop-blur-md text-primary font-bold py-6">Time Mined</th>
              <th className="bg-gradient-to-b from-base-100/40 to-base-100/20 backdrop-blur-md text-primary font-bold py-6">From</th>
              <th className="bg-gradient-to-b from-base-100/40 to-base-100/20 backdrop-blur-md text-primary font-bold py-6">To</th>
              <th className="bg-gradient-to-b from-base-100/40 to-base-100/20 backdrop-blur-md text-primary font-bold text-end pr-8 py-6 rounded-tr-[2rem]">Value ({targetNetwork.nativeCurrency.symbol})</th>
            </tr>
          </thead>
          <tbody>
            {blocks.map(block =>
              (block.transactions as TransactionWithFunction[]).map(tx => {
                const receipt = transactionReceipts[tx.hash];
                const timeMined = new Date(Number(block.timestamp) * 1000).toLocaleString();
                const functionCalled = tx.input.substring(0, 10);

                return (
                  <tr key={tx.hash} className="hover:bg-primary/5 transition-all duration-300 border-b border-base-content/5 last:border-0 group hover:shadow-inner">
                    <td className="w-1/12 py-5 pl-8 group-hover:pl-9 transition-all duration-300">
                      <div className="group-hover:scale-105 transition-transform origin-left">
                        <TransactionHash hash={tx.hash} />
                      </div>
                    </td>
                    <td className="w-2/12 py-5">
                      {tx.functionName === "0x" ? "" : <span className="mr-1 font-bold text-sm text-base-content/90">{tx.functionName}</span>}
                      {functionCalled !== "0x" && (
                        <span className="badge badge-primary badge-outline badge-sm font-bold text-xs shadow-lg shadow-primary/10 bg-primary/5 backdrop-blur-sm border-primary/30 text-primary">{functionCalled}</span>
                      )}
                    </td>
                    <td className="w-1/12 py-5 font-mono group-hover:text-primary transition-colors font-medium text-base-content/70">{block.number?.toString()}</td>
                    <td className="w-2/12 py-5 text-sm opacity-60 font-medium">{timeMined}</td>
                    <td className="w-2/12 py-5">
                      <div className="group-hover:translate-x-1 transition-transform duration-300">
                        <Address address={tx.from} size="sm" onlyEnsOrAddress />
                      </div>
                    </td>
                    <td className="w-2/12 py-5">
                      <div className="group-hover:translate-x-1 transition-transform duration-300">
                        {!receipt?.contractAddress ? (
                          tx.to && <Address address={tx.to} size="sm" onlyEnsOrAddress />
                        ) : (
                          <div className="relative">
                            <Address address={receipt.contractAddress} size="sm" onlyEnsOrAddress />
                            <small className="absolute top-4 left-4 text-[10px] text-secondary font-bold uppercase tracking-wide opacity-80">(Contract Creation)</small>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="text-right py-5 pr-8 font-mono font-bold text-primary group-hover:text-secondary transition-colors duration-300 text-lg shadow-primary/5 drop-shadow-sm">
                      {formatEther(tx.value)} {targetNetwork.nativeCurrency.symbol}
                    </td>
                  </tr>
                );
              }),
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
