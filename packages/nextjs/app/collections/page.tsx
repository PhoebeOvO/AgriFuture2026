"use client";

import { useMemo } from "react";
import { formatEther } from "viem";
import { Address } from "~~/components/scaffold-eth";
import { useScaffoldReadContract } from "~~/hooks/scaffold-eth";
import { 
  CubeTransparentIcon, 
  UserGroupIcon, 
  TagIcon, 
  ChartBarIcon,
  ArrowRightIcon,
  SparklesIcon
} from "@heroicons/react/24/outline";

interface MarketplaceListing {
  listingId: bigint;
  tokenId: bigint;
  seller: string;
  price: bigint;
  active: boolean;
  nftContract: string;
}

interface CollectionStat {
  contract: string;
  count: number;
  floor: bigint;
  ceiling: bigint;
  avg: bigint;
  sellerCount: number;
}

export default function CollectionsPage() {
  const { data: activeListings } = useScaffoldReadContract({
    contractName: "NFTMarketplace",
    functionName: "getAllActiveListings",
  });

  const stats = useMemo<CollectionStat[]>(() => {
    if (!activeListings || (activeListings as MarketplaceListing[]).length === 0) return [];
    const byContract = new Map<string, MarketplaceListing[]>();
    for (const l of activeListings as MarketplaceListing[]) {
      const arr = byContract.get(l.nftContract) ?? [];
      arr.push(l);
      byContract.set(l.nftContract, arr);
    }
    const out: CollectionStat[] = [];
    for (const [contract, arr] of byContract.entries()) {
      let floor: bigint | null = null;
      let ceiling: bigint | null = null;
      let sum = 0n;
      const sellers = new Set<string>();
      for (const l of arr) {
        sellers.add(l.seller.toLowerCase());
        sum += l.price;
        floor = floor === null ? l.price : (l.price < floor ? l.price : floor);
        ceiling = ceiling === null ? l.price : (l.price > ceiling ? l.price : ceiling);
      }
      const count = arr.length;
      const avg = count > 0 ? sum / BigInt(count) : 0n;
      out.push({ contract, count, floor: floor ?? 0n, ceiling: ceiling ?? 0n, avg, sellerCount: sellers.size });
    }
    // 按照地板价升序
    out.sort((a, b) => (a.floor < b.floor ? -1 : a.floor > b.floor ? 1 : 0));
    return out;
  }, [activeListings]);

  return (
    <div className="min-h-screen bg-base-200 relative overflow-hidden font-sans">
      {/* 梦幻背景光效 - 增强版 */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] bg-primary/10 rounded-full blur-[150px] animate-pulse" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[70%] h-[70%] bg-secondary/10 rounded-full blur-[150px] animate-pulse delay-1000" />
        <div className="absolute top-[40%] left-[30%] w-[40%] h-[40%] bg-accent/5 rounded-full blur-[120px] animate-pulse delay-500" />
      </div>

      <div className="container mx-auto px-4 py-16 relative z-10">
        <div className="text-center mb-16 animate-slide-in-down">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 mb-6 rounded-full bg-primary/10 border border-primary/20 text-xs font-bold text-primary uppercase tracking-wider shadow-sm backdrop-blur-md">
            <SparklesIcon className="w-4 h-4" />
            Curated Assets
          </div>
          <h1 className="text-3xl sm:text-5xl md:text-7xl font-extrabold mb-6 dreamy-text tracking-tight leading-tight">
            NFT Collections
          </h1>
          <p className="text-xl md:text-2xl font-medium text-base-content/70 max-w-3xl mx-auto leading-relaxed">
            Explore rare agricultural assets in the metaverse. Each contract represents a unique harvest of future possibilities.
          </p>
        </div>

        {!activeListings || (activeListings as MarketplaceListing[]).length === 0 ? (
          <div className="glass-card rounded-[3rem] p-16 text-center border border-white/10 shadow-2xl shadow-primary/5 bg-base-100/40 backdrop-blur-xl animate-slide-in-up max-w-2xl mx-auto relative overflow-hidden group">
            {/* 装饰背景 */}
            <div className="absolute top-0 right-0 -mt-20 -mr-20 w-80 h-80 bg-gradient-to-br from-primary/10 to-transparent rounded-full blur-3xl group-hover:scale-110 transition-transform duration-700 pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 -mb-20 -ml-20 w-64 h-64 bg-gradient-to-tr from-secondary/10 to-transparent rounded-full blur-3xl group-hover:scale-110 transition-transform duration-700 pointer-events-none"></div>

            <div className="relative mb-8 group inline-block">
              <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full group-hover:bg-primary/30 transition-all duration-500"></div>
              <div className="text-9xl relative z-10 transform group-hover:scale-110 transition-transform duration-500 drop-shadow-xl">🌱</div>
            </div>
            <h2 className="text-3xl font-bold mb-4 text-base-content/90">No Active Collections</h2>
            <p className="text-lg text-base-content/60 max-w-md mx-auto mb-10 leading-relaxed font-medium">
              The marketplace is currently quiet. Be the first to list your agricultural NFTs and start a new collection.
            </p>
            <a href="/marketplace" className="btn btn-primary btn-lg rounded-2xl px-10 shadow-xl shadow-primary/30 hover:shadow-primary/50 hover:-translate-y-1 transition-all duration-300 border-none bg-gradient-to-r from-primary to-accent text-primary-content font-bold tracking-wide">
              Go to Marketplace <ArrowRightIcon className="w-5 h-5 ml-2" />
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pb-12">
            {stats.map((c, index) => (
              <div 
                key={c.contract} 
                className="glass-card group hover:-translate-y-2 hover:shadow-2xl hover:shadow-primary/20 transition-all duration-500 rounded-[2.5rem] p-8 border border-white/10 bg-base-100/40 backdrop-blur-xl overflow-hidden relative flex flex-col"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                {/* 卡片装饰背景 */}
                <div className="absolute -top-20 -right-20 w-64 h-64 bg-gradient-to-br from-primary/10 to-accent/5 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700 pointer-events-none opacity-50"></div>
                
                <div className="relative z-10 flex-1">
                  <div className="flex items-start justify-between mb-8 pb-6 border-b border-base-content/5">
                    <div className="flex flex-col gap-2">
                      <span className="text-xs font-bold text-primary uppercase tracking-widest flex items-center gap-1.5">
                        <CubeTransparentIcon className="w-4 h-4" /> Contract
                      </span>
                      <div className="bg-base-100/50 backdrop-blur-md rounded-xl px-3 py-1.5 border border-base-content/5 shadow-sm">
                        <Address address={c.contract} size="sm" />
                      </div>
                    </div>
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center shadow-inner text-2xl border border-white/10 group-hover:scale-110 transition-transform duration-500">
                      📦
                    </div>
                  </div>
                  
                  <div className="space-y-5">
                    <div className="flex items-center justify-between group-hover:translate-x-1 transition-transform duration-300">
                      <span className="text-base-content/60 text-sm font-bold flex items-center gap-2">
                        <TagIcon className="w-4 h-4 text-secondary" /> Listings
                      </span>
                      <span className="font-mono text-2xl font-bold">{c.count}</span>
                    </div>
                    <div className="flex items-center justify-between group-hover:translate-x-1 transition-transform duration-300 delay-75">
                      <span className="text-base-content/60 text-sm font-bold flex items-center gap-2">
                        <UserGroupIcon className="w-4 h-4 text-accent" /> Sellers
                      </span>
                      <span className="font-mono text-lg font-bold text-base-content/80">{c.sellerCount}</span>
                    </div>
                    
                    <div className="bg-gradient-to-br from-base-100/60 to-base-200/40 p-5 rounded-2xl my-6 border border-white/10 shadow-inner relative overflow-hidden group/price">
                      <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover/price:opacity-100 transition-opacity duration-500"></div>
                      <div className="flex items-center justify-between mb-3 relative z-10">
                        <span className="text-xs uppercase font-bold text-secondary tracking-widest flex items-center gap-1.5">
                          <ChartBarIcon className="w-4 h-4" /> Floor Price
                        </span>
                        <span className="font-black text-primary text-2xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary">
                          {formatEther(c.floor)} ETH
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-base-content/50 relative z-10 font-mono font-medium">
                        <span className="flex items-center gap-1">Avg: <span className="text-base-content/70">{parseFloat(formatEther(c.avg)).toFixed(4)}</span></span>
                        <span className="flex items-center gap-1">High: <span className="text-base-content/70">{parseFloat(formatEther(c.ceiling)).toFixed(4)}</span></span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="mt-4 relative z-10">
                  <a 
                    href={`/marketplace?contract=${c.contract}`}
                    className="btn btn-primary btn-md w-full rounded-xl shadow-lg shadow-primary/10 group-hover:shadow-primary/30 border-none bg-gradient-to-r from-primary to-accent text-primary-content font-bold tracking-wide transition-all duration-300 flex items-center justify-center gap-2 group/btn"
                  >
                    <span>View Collection</span>
                    <ArrowRightIcon className="w-5 h-5 group-hover/btn:translate-x-1 transition-transform" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}