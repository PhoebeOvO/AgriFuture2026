import { BackButton } from "./BackButton";
import { ContractTabs } from "./ContractTabs";
import { Address as AddressType } from "viem";
import { Address, Balance } from "~~/components/scaffold-eth";

export const AddressComponent = ({
  address,
  contractData,
}: {
  address: AddressType;
  contractData: { bytecode: string; assembly: string } | null;
}) => {
  return (
    <div className="m-10 mb-20 max-w-7xl mx-auto">
      <div className="flex justify-start mb-5">
        <BackButton />
      </div>
      <div className="col-span-5 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 mb-8">
        <div className="col-span-1 flex flex-col">
          <div className="glass-card shadow-2xl shadow-primary/5 rounded-[2.5rem] p-8 lg:p-10 space-y-6 border border-white/10 relative overflow-hidden group">
            <div className="absolute top-0 right-0 -mt-10 -mr-10 w-48 h-48 bg-primary/10 blur-3xl rounded-full group-hover:bg-primary/20 transition-colors duration-700"></div>
            <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-48 h-48 bg-secondary/10 blur-3xl rounded-full group-hover:bg-secondary/20 transition-colors duration-700"></div>
            
            <div className="flex flex-col gap-6 relative z-10">
              <div className="flex items-center gap-4 border-b border-base-content/5 pb-4">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center text-primary shadow-inner">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                </div>
                <h3 className="text-2xl font-black dreamy-text">Address Details</h3>
              </div>
              
              <div className="pl-2 bg-base-100/30 rounded-xl p-4 border border-base-content/5 shadow-inner">
                <Address address={address} format="long" onlyEnsOrAddress />
              </div>
              
              <div className="flex gap-4 items-center pl-2 bg-base-100/30 rounded-xl p-4 border border-base-content/5 shadow-inner">
                <span className="font-bold text-sm text-base-content/60 uppercase tracking-widest">Balance:</span>
                <div className="flex items-center gap-2">
                  <Balance address={address} className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <ContractTabs address={address} contractData={contractData} />
    </div>
  );
};
