import { useScaffoldReadContract } from "~~/hooks/scaffold-eth";
import { useLanguage } from "~~/components/LanguageProvider";

export const TraceabilityModal = ({ tokenId, isOpen, onClose }: { tokenId: bigint; isOpen: boolean; onClose: () => void }) => {
  const { language } = useLanguage();

  const copy = {
    en: {
        title: "Traceability Logs #",
        noLogs: "No trace logs recorded yet.",
        operator: "Operator:",
        remarks: "Remarks:",
        data: "Data:",
        viewProof: "View Proof",
    },
    zh: {
        title: "溯源日志 #",
        noLogs: "暂无溯源日志记录。",
        operator: "操作人：",
        remarks: "备注：",
        data: "数据：",
        viewProof: "查看证明",
    }
  } as const;
  const t = copy[language];

  const { data: logs, isLoading } = useScaffoldReadContract({
    contractName: "AgriProduct",
    functionName: "getTraceLogs",
    args: [tokenId],
  });

  if (!isOpen) return null;

  return (
    <div className="modal modal-open backdrop-blur-sm bg-base-300/30">
      <div className="modal-box glass-card border border-white/20 shadow-2xl relative max-w-2xl">
        <button className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2 hover:bg-white/20" onClick={onClose}>✕</button>
        <h3 className="font-bold text-2xl mb-6 dreamy-text">{t.title}{tokenId.toString()}</h3>
        
        {isLoading ? (
          <div className="flex justify-center p-8">
            <span className="loading loading-spinner loading-lg text-primary"></span>
          </div>
        ) : (
          <div className="py-2 max-h-[60vh] overflow-y-auto custom-scrollbar">
            {!logs || logs.length === 0 ? (
              <div className="alert bg-base-100/50 backdrop-blur border-none shadow-sm text-base-content/70">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                <span>{t.noLogs}</span>
              </div>
            ) : (
              <ul className="steps steps-vertical w-full">
                {logs.map((log: any, index: number) => (
                  <li key={index} className="step step-primary w-full before:!bg-primary/30 after:!bg-primary/30">
                    <div className="text-left w-full pl-4 pb-6">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-bold text-primary text-lg">{log.action}</span>
                        <span className="text-xs font-mono opacity-60 bg-base-100/50 px-3 py-1 rounded-full border border-base-content/5">
                          {new Date(Number(log.timestamp) * 1000).toLocaleString()}
                        </span>
                      </div>
                      <div className="bg-base-100/40 backdrop-blur-md p-4 rounded-2xl text-sm space-y-2 border border-base-content/5 hover:border-primary/20 transition-colors">
                        <p className="flex items-center gap-2"><span className="font-semibold opacity-70">{t.operator}</span> <span className="font-mono text-xs md:text-sm bg-base-200/50 px-2 py-0.5 rounded">{log.operator}</span></p>
                        {log.remarks && <p><span className="font-semibold opacity-70">{t.remarks}</span> {log.remarks}</p>}
                        {log.dataHash && (
                           <p>
                             <span className="font-semibold opacity-70">{t.data}</span> 
                             <a href={`https://ipfs.io/ipfs/${log.dataHash}`} target="_blank" rel="noreferrer" className="link link-primary ml-1 hover:text-accent transition-colors">
                               {t.viewProof}
                             </a>
                           </p>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
      <div className="modal-backdrop bg-transparent" onClick={onClose}></div>
    </div>
  );
};
