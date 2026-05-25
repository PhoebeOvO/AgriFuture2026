"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { isAddress, isHex } from "viem";
import { hardhat } from "viem/chains";
import { usePublicClient } from "wagmi";

export const SearchBar = () => {
  const [searchInput, setSearchInput] = useState("");
  const router = useRouter();

  const client = usePublicClient({ chainId: hardhat.id });

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isHex(searchInput)) {
      try {
        const tx = await client?.getTransaction({ hash: searchInput });
        if (tx) {
          router.push(`/blockexplorer/transaction/${searchInput}`);
          return;
        }
      } catch (error) {
        console.error("Failed to fetch transaction:", error);
      }
    }

    if (isAddress(searchInput)) {
      router.push(`/blockexplorer/address/${searchInput}`);
      return;
    }
  };

  return (
    <form onSubmit={handleSearch} className="flex items-center justify-center mb-10 w-full relative z-10 px-4">
      <div className="relative w-full max-w-2xl group">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-secondary/20 rounded-full blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
        <input
          className="w-full border border-base-content/10 bg-base-100/40 backdrop-blur-xl text-base-content placeholder:text-base-content/40 py-4 pl-6 pr-14 rounded-full shadow-lg shadow-primary/5 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-base-100/60 transition-all duration-300 text-lg relative z-10"
          type="text"
          value={searchInput}
          placeholder="Search by Transaction Hash / Address..."
          onChange={e => setSearchInput(e.target.value)}
        />
        <button 
          className="absolute right-2 top-1/2 -translate-y-1/2 btn btn-primary btn-circle shadow-lg shadow-primary/30 hover:scale-110 hover:shadow-primary/50 transition-all duration-300 z-20 border-none bg-gradient-to-r from-primary to-accent text-white" 
          type="submit"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </button>
      </div>
    </form>
  );
};
