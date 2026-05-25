import { Address } from "viem";
import { useContractLogs } from "~~/hooks/scaffold-eth";
import { replacer } from "~~/utils/scaffold-eth/common";

export const AddressLogsTab = ({ address }: { address: Address }) => {
  const contractLogs = useContractLogs(address);

  return (
    <div className="flex flex-col gap-8 p-2 lg:p-6">
      {contractLogs.length === 0 ? (
        <div className="glass-card p-20 rounded-[2.5rem] border border-white/10 bg-base-100/40 backdrop-blur-xl text-center shadow-2xl shadow-primary/5 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5 opacity-50 group-hover:opacity-100 transition-opacity duration-700"></div>
          <div className="text-9xl mb-8 opacity-20 group-hover:scale-110 transition-transform duration-500 filter drop-shadow-2xl">📜</div>
          <p className="text-3xl font-bold opacity-60 dreamy-text">No logs found for this contract</p>
        </div>
      ) : (
        <div className="glass-card p-8 lg:p-10 rounded-[2.5rem] border border-white/10 bg-base-100/40 backdrop-blur-xl shadow-2xl shadow-primary/5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none group-hover:bg-primary/10 transition-colors duration-700"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-secondary/5 rounded-full blur-3xl -ml-20 -mb-20 pointer-events-none group-hover:bg-secondary/10 transition-colors duration-700"></div>
          
          <h3 className="text-2xl font-black dreamy-text mb-8 flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 text-primary shadow-inner">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            </div>
            Contract Logs
          </h3>
          <div className="mockup-code bg-base-300/40 backdrop-blur-md text-base-content overflow-auto max-h-[600px] border border-white/5 shadow-inner scrollbar-thin scrollbar-thumb-primary/20 scrollbar-track-transparent rounded-2xl">
            <pre className="px-8 pt-8 pb-8 whitespace-pre-wrap break-words">
              {contractLogs.map((log, i) => (
                <div key={i} className="mb-8 last:mb-0 group/log hover:bg-white/5 p-6 rounded-2xl transition-all duration-300 border border-transparent hover:border-white/10 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-1">
                  <strong className="text-secondary block mb-4 text-xl flex items-center gap-3">
                    <span className="badge badge-secondary badge-lg font-mono shadow-md">Log #{i + 1}</span>
                  </strong>
                  <span className="text-sm md:text-base opacity-90 font-mono text-base-content/80 leading-relaxed group-hover/log:text-base-content transition-colors">{JSON.stringify(log, replacer, 2)}</span>
                  {i < contractLogs.length - 1 && <div className="divider my-8 opacity-10"></div>}
                </div>
              ))}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
