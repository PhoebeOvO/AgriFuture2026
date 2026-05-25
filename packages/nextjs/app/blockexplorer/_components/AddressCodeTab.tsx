type AddressCodeTabProps = {
  bytecode: string;
  assembly: string;
};

export const AddressCodeTab = ({ bytecode, assembly }: AddressCodeTabProps) => {
  const formattedAssembly = Array.from(assembly.matchAll(/\w+( 0x[a-fA-F0-9]+)?/g))
    .map(it => it[0])
    .join("\n");

  return (
    <div className="flex flex-col gap-8 p-2 lg:p-6">
      <div className="glass-card p-8 lg:p-10 rounded-[2.5rem] border border-white/10 bg-base-100/40 backdrop-blur-xl shadow-2xl shadow-primary/5 relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none group-hover:bg-primary/10 transition-colors duration-700"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-secondary/5 rounded-full blur-3xl -ml-20 -mb-20 pointer-events-none group-hover:bg-secondary/10 transition-colors duration-700"></div>
        
        <h3 className="text-2xl font-black dreamy-text mb-8 flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 text-primary shadow-inner">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>
          </div>
          Bytecode
        </h3>
        <div className="mockup-code bg-base-300/40 backdrop-blur-md text-base-content -indent-5 overflow-y-auto max-h-[500px] border border-white/5 shadow-inner scrollbar-thin scrollbar-thumb-primary/20 scrollbar-track-transparent rounded-2xl">
          <pre className="px-8 pt-8 pb-8">
            <code className="whitespace-pre-wrap overflow-auto break-words font-mono text-sm leading-relaxed text-base-content/80 hover:text-base-content transition-colors duration-300">{bytecode}</code>
          </pre>
        </div>
      </div>
      
      <div className="glass-card p-8 lg:p-10 rounded-[2.5rem] border border-white/10 bg-base-100/40 backdrop-blur-xl shadow-2xl shadow-secondary/5 relative overflow-hidden group">
        <div className="absolute top-0 left-0 w-96 h-96 bg-secondary/5 rounded-full blur-3xl -ml-20 -mt-20 pointer-events-none group-hover:bg-secondary/10 transition-colors duration-700"></div>
        <div className="absolute bottom-0 right-0 w-64 h-64 bg-accent/5 rounded-full blur-3xl -mr-20 -mb-20 pointer-events-none group-hover:bg-accent/10 transition-colors duration-700"></div>

        <h3 className="text-2xl font-black dreamy-text mb-8 flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-secondary/20 to-accent/20 text-secondary shadow-inner">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
          </div>
          Opcodes
        </h3>
        <div className="mockup-code bg-base-300/40 backdrop-blur-md text-base-content -indent-5 overflow-y-auto max-h-[500px] border border-white/5 shadow-inner scrollbar-thin scrollbar-thumb-secondary/20 scrollbar-track-transparent rounded-2xl">
          <pre className="px-8 pt-8 pb-8">
            <code className="font-mono text-sm leading-relaxed text-base-content/80 hover:text-base-content transition-colors duration-300">{formattedAssembly}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
