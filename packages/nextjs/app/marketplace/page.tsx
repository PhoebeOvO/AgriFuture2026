"use client";

import { useState, useEffect, useMemo } from "react";
import { formatEther, parseEther } from "viem";
import { useAccount } from "wagmi";
import { useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";
import { Address } from "~~/components/scaffold-eth";
import { useLanguage } from "~~/components/LanguageProvider";
import { 
  SparklesIcon, 
  FunnelIcon, 
  ArrowPathIcon, 
  UserCircleIcon, 
  ShoppingCartIcon, 
  TagIcon,
  CheckCircleIcon,
  XCircleIcon,
  AdjustmentsHorizontalIcon
} from "@heroicons/react/24/outline";

// Client-side check to avoid SSR issues
const isClient = typeof window !== "undefined";

interface MarketplaceListing {
  listingId: bigint;
  tokenId: bigint;
  seller: string;
  price: bigint;
  active: boolean;
  nftContract: string;
}

interface NFTMetadata {
  name: string;
  description: string;
  image: string;
  attributes?: Array<{
    trait_type: string;
    value: string;
  }>;
}

interface MarketplaceNFT extends MarketplaceListing {
  metadata?: NFTMetadata;
}

export default function Marketplace() {
  const { address: connectedAddress } = useAccount();
  const { language } = useLanguage();
  const [listings, setListings] = useState<MarketplaceNFT[]>([]);
  const [loading, setLoading] = useState(true);
  const [buyingTokenId, setBuyingTokenId] = useState<string | null>(null);
  // 分页状态：每页 8 个
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const copy = {
    en: {
      badge: "Decentralized Trading",
      title: "Agricultural Marketplace",
      subtitle:
        "Discover, trade, and invest in premium tokenized agricultural assets. Secure, transparent, and built for the future of farming.",
      refresh: "Refresh Market",
      filters: "Filters",
      minPrice: "Min Price (ETH)",
      maxPrice: "Max Price (ETH)",
      seller: "Seller Address",
      contract: "Contract Address",
      excludeMine: "Exclude My Listings",
      sortRecent: "Most Recent",
      sortPriceAsc: "Price: Low to High",
      sortPriceDesc: "Price: High to Low",
      sortTokenAsc: "Token ID: Low to High",
      sortTokenDesc: "Token ID: High to Low",
      clear: "Clear Filters",
      advanced: "Advanced",
      show: "Show",
      hide: "Hide",
      showing: "Showing",
      items: "items",
      batchMode: "Batch Buy",
      batchOn: "Batch Mode",
      selectAll: "Select All",
      clearSel: "Clear",
      exit: "Exit",
      buySelected: "Buy Selected",
      processing: "Processing...",
      emptyTitle: "Marketplace is Empty",
      emptyDesc: "Be the first pioneer to list your premium agricultural assets on our decentralized marketplace.",
      refreshListings: "Refresh Listings",
      loading: "Loading Marketplace...",
      page: "Page",
      of: "of",
      prev: "Prev",
      next: "Next",
      offer: "Offer Amount",
      buyNow: "Buy Now",
      newPrice: "New Price",
      pause: "Pause Listing",
      you: "You",
      currentPrice: "Current Price",
    },
    zh: {
      badge: "去中心化交易",
      title: "农业资产市场",
      subtitle: "发现、交易与投资优质农业资产 NFT。安全透明，为未来农业而生。",
      refresh: "刷新市场",
      filters: "筛选",
      minPrice: "最低价 (ETH)",
      maxPrice: "最高价 (ETH)",
      seller: "卖家地址",
      contract: "合约地址",
      excludeMine: "排除我的上架",
      sortRecent: "最新",
      sortPriceAsc: "价格：低到高",
      sortPriceDesc: "价格：高到低",
      sortTokenAsc: "Token ID：低到高",
      sortTokenDesc: "Token ID：高到低",
      clear: "清空筛选",
      advanced: "高级筛选",
      show: "展开",
      hide: "收起",
      showing: "显示",
      items: "个商品",
      batchMode: "批量购买",
      batchOn: "批量模式",
      selectAll: "全选本页",
      clearSel: "清空",
      exit: "退出",
      buySelected: "购买选中",
      processing: "处理中...",
      emptyTitle: "市场暂无商品",
      emptyDesc: "快来成为第一个上架优质农业资产的先行者。",
      refreshListings: "刷新列表",
      loading: "市场加载中...",
      page: "第",
      of: "页 / 共",
      prev: "上一页",
      next: "下一页",
      offer: "报价金额",
      buyNow: "立即购买",
      newPrice: "新价格",
      pause: "暂停上架",
      you: "我的",
      currentPrice: "当前价格",
    },
  } as const;
  const t = copy[language];

  // 新增：批量购买状态
  const [bulkMode, setBulkMode] = useState(false);
  const [selectedListingIds, setSelectedListingIds] = useState<bigint[]>([]);
  const [isBulkBuying, setIsBulkBuying] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<{ done: number; total: number; current?: bigint } | null>(null);

  // 新增：筛选与排序状态
  const [minPrice, setMinPrice] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [sellerQuery, setSellerQuery] = useState<string>("");
  const [contractQuery, setContractQuery] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search);
      return p.get("contract") ?? "";
    }
    return "";
  });
  const [excludeMine, setExcludeMine] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<"recent" | "priceAsc" | "priceDesc" | "tokenIdAsc" | "tokenIdDesc">("recent");

  // 新增：我的上架管理（改价/暂停）状态
  const [editPrices, setEditPrices] = useState<Record<string, string>>({});
  const [updatingId, setUpdatingId] = useState<bigint | null>(null);
  const [pausingId, setPausingId] = useState<bigint | null>(null);
  // 新增：报价状态
  const [offerPrices, setOfferPrices] = useState<Record<string, string>>({});
  const [offeringId, setOfferingId] = useState<bigint | null>(null);
  const [acceptingKey, setAcceptingKey] = useState<string | null>(null);

  const { writeContractAsync: buyNFT } = useScaffoldWriteContract({ contractName: "NFTMarketplace" });
  const { writeContractAsync: writeMarketplace } = useScaffoldWriteContract({ contractName: "NFTMarketplace" });
  const { writeContractAsync: makeOffer } = useScaffoldWriteContract({ contractName: "NFTMarketplace" });

  // 获取所有活跃的市场列表
  const { data: activeListings, refetch: refetchListings } = useScaffoldReadContract({
    contractName: "NFTMarketplace",
    functionName: "getAllActiveListings",
  });

  // 获取 NFT 元数据
  const fetchNFTMetadata = async (tokenId: bigint): Promise<NFTMetadata | undefined> => {
    try {
      const response = await fetch(`/api/nft/metadata/${tokenId}`);
      if (response.ok) {
        return await response.json();
      }
    } catch (error) {
      console.error("Error fetching NFT metadata:", error);
    }
    return undefined;
  };

  // 处理购买 NFT（单个）
  const handleBuyNFT = async (listing: MarketplaceNFT) => {
    if (!connectedAddress) {
      alert("请先连接钱包");
      return;
    }

    try {
      setBuyingTokenId(listing.tokenId.toString());
      await buyNFT({
        functionName: "buyNFT",
        args: [listing.listingId],
        value: listing.price,
      });
      alert("购买成功！");
      refetchListings();
    } catch (error) {
      console.error("Error buying NFT:", error);
      alert("购买失败，请重试");
    } finally {
      setBuyingTokenId(null);
    }
  };

  // 新增：改价
  const handleUpdatePrice = async (listing: MarketplaceNFT) => {
    const key = listing.listingId.toString();
    const priceStr = editPrices[key];
    if (!priceStr) return;
    try {
      setUpdatingId(listing.listingId);
      const newPrice = parseEther(priceStr as any);
      await writeMarketplace({ functionName: "updatePrice", args: [listing.listingId, newPrice] });
      await refetchListings();
    } catch (e) {
      console.error("Update price failed", e);
      alert("改价失败，请检查输入并重试");
    } finally {
      setUpdatingId(null);
    }
  };

  // 新增：暂停
  const handlePauseListing = async (listing: MarketplaceNFT) => {
    try {
      setPausingId(listing.listingId);
      await writeMarketplace({ functionName: "pauseListing", args: [listing.listingId] });
      await refetchListings();
    } catch (e) {
      console.error("Pause listing failed", e);
      alert("暂停失败，请重试");
    } finally {
      setPausingId(null);
    }
  };

  // 新增：提交报价
  const handleMakeOffer = async (listing: MarketplaceNFT) => {
    const key = listing.listingId.toString();
    const priceStr = offerPrices[key];
    if (!connectedAddress) {
      alert("请先连接钱包");
      return;
    }
    if (!priceStr || parseFloat(priceStr) <= 0) {
      alert("请输入有效的报价");
      return;
    }
    try {
      setOfferingId(listing.listingId);
      const expiration = BigInt(Math.floor(Date.now() / 1000) + 7 * 24 * 3600);
      await makeOffer({ functionName: "makeOffer", args: [listing.listingId, expiration], value: parseEther(priceStr as any) });
      alert("报价已提交！");
      setOfferPrices(prev => ({ ...prev, [key]: "" }));
    } catch (e) {
      console.error("Make offer failed", e);
      alert("报价失败，请重试");
    } finally {
      setOfferingId(null);
    }
  };

  // 新增：接受报价
  const handleAcceptOffer = async (listingId: bigint, offerIndex: number) => {
    try {
      setAcceptingKey(`${listingId}-${offerIndex}`);
      await writeMarketplace({ functionName: "acceptOffer", args: [listingId, BigInt(offerIndex)] });
      alert("已接受报价并完成交易");
      await refetchListings();
    } catch (e) {
      console.error("Accept offer failed", e);
      alert("接受报价失败，请重试");
    } finally {
      setAcceptingKey(null);
    }
  };

  // 新增：批量购买
  const handleBulkBuy = async () => {
    if (!connectedAddress || selectedListingIds.length === 0) return;
    try {
      setIsBulkBuying(true);
      setBulkProgress({ done: 0, total: selectedListingIds.length });
      for (let i = 0; i < selectedListingIds.length; i++) {
        const id = selectedListingIds[i];
        const listing = listings.find(l => l.listingId === id);
        if (!listing) continue;
        // 跳过自己的 NFT
        if (listing.seller.toLowerCase() === connectedAddress.toLowerCase()) continue;
        setBulkProgress({ done: i, total: selectedListingIds.length, current: id });
        await buyNFT({ functionName: "buyNFT", args: [id], value: listing.price });
      }
      setBulkProgress({ done: selectedListingIds.length, total: selectedListingIds.length });
      alert("批量购买完成");
      setSelectedListingIds([]);
      setBulkMode(false);
      refetchListings();
    } catch (e) {
      console.error("Bulk buy failed", e);
      alert("批量购买失败，请重试");
    } finally {
      setIsBulkBuying(false);
    }
  };

  // 加载列表和元数据
  useEffect(() => {
    if (!isClient) return;
    
    const loadListings = async () => {
      if (!activeListings || activeListings.length === 0) {
        setLoading(false);
        setListings([]);
        return;
      }

      const listingsWithMetadata = await Promise.all(
        activeListings.map(async (listing: MarketplaceListing) => {
          const metadata = await fetchNFTMetadata(listing.tokenId);
          return {
            ...listing,
            metadata,
          };
        })
      );

      setListings(listingsWithMetadata);
      setLoading(false);
      setCurrentPage(1); // 数据更新后重置到第一页
      setSelectedListingIds([]); // 重置选择
    };

    loadListings();
  }, [activeListings]);

  // 新增：聚合筛选
  const filteredListings = useMemo(() => {
    let result = listings;
    // 价格过滤（输入为字符串 ETH）
    let min: bigint | null = null;
    let max: bigint | null = null;
    try { min = minPrice ? parseEther(minPrice as any) : null; } catch (e) {}
    try { max = maxPrice ? parseEther(maxPrice as any) : null; } catch (e) {}

    result = result.filter(l => {
      const priceOk = (min === null || l.price >= min) && (max === null || l.price <= max);
      const sellerOk = sellerQuery ? l.seller.toLowerCase().includes(sellerQuery.toLowerCase()) : true;
      const contractOk = contractQuery ? l.nftContract.toLowerCase() === contractQuery.toLowerCase() : true;
      const mineOk = excludeMine && connectedAddress ? l.seller.toLowerCase() !== connectedAddress.toLowerCase() : true;
      return priceOk && sellerOk && contractOk && mineOk;
    });

    return result;
  }, [listings, minPrice, maxPrice, sellerQuery, contractQuery, excludeMine, connectedAddress]);

  // 新增：排序
  const sortedListings = useMemo(() => {
    const arr = [...filteredListings];
    switch (sortBy) {
      case "priceAsc":
        arr.sort((a, b) => (a.price < b.price ? -1 : a.price > b.price ? 1 : 0));
        break;
      case "priceDesc":
        arr.sort((a, b) => (a.price > b.price ? -1 : a.price < b.price ? 1 : 0));
        break;
      case "tokenIdAsc":
        arr.sort((a, b) => (a.tokenId < b.tokenId ? -1 : a.tokenId > b.tokenId ? 1 : 0));
        break;
      case "tokenIdDesc":
        arr.sort((a, b) => (a.tokenId > b.tokenId ? -1 : a.tokenId < b.tokenId ? 1 : 0));
        break;
      case "recent":
      default:
        // 以 listingId 倒序近似“最近”
        arr.sort((a, b) => (a.listingId > b.listingId ? -1 : a.listingId < b.listingId ? 1 : 0));
        break;
    }
    return arr;
  }, [filteredListings, sortBy]);

  // 分页派生（基于排序后的结果）
  const pageCount = Math.max(1, Math.ceil(sortedListings.length / pageSize));
  const currentPageSafe = Math.min(currentPage, pageCount);
  const startIndex = (currentPageSafe - 1) * pageSize;
  const pageListings = sortedListings.slice(startIndex, startIndex + pageSize);

  const gotoPage = (p: number) => {
    const next = Math.max(1, Math.min(p, pageCount));
    setCurrentPage(next);
  };

  // 计算选中总价（用于提示）
  const totalSelectedPrice = useMemo(() => {
    return selectedListingIds.reduce((acc, id) => {
      const listing = listings.find(l => l.listingId === id);
      return acc + (listing?.price ?? 0n);
    }, 0n);
  }, [selectedListingIds, listings]);

  if (!isClient || loading) {
    return (
      <div className="relative flex flex-col lg:flex-1 lg:min-h-0 items-center justify-center bg-base-200 overflow-hidden min-h-screen lg:min-h-0">
        <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
          <div className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] bg-primary/10 rounded-full blur-[150px]" />
          <div className="absolute bottom-[-20%] right-[-10%] w-[70%] h-[70%] bg-secondary/10 rounded-full blur-[150px]" />
        </div>
        <span className="loading loading-spinner loading-lg text-primary z-10"></span>
        <p className="mt-4 text-xl font-bold dreamy-text animate-pulse z-10">{t.loading}</p>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col flex-1 min-h-0 overflow-y-auto lg:overflow-hidden bg-base-200 font-sans px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] bg-primary/10 rounded-full blur-[150px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[70%] h-[70%] bg-secondary/10 rounded-full blur-[150px]" />
        <div className="absolute top-[40%] left-[30%] w-[40%] h-[40%] bg-accent/5 rounded-full blur-[120px]" />
      </div>

      <div className="relative z-10 mx-auto flex flex-col w-full max-w-screen-2xl gap-6 lg:flex-1 lg:min-h-0">
        <div className="shrink-0 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 mb-4 rounded-full bg-primary/10 border border-primary/20 text-xs font-bold text-primary uppercase tracking-wider shadow-sm backdrop-blur-md">
              <SparklesIcon className="w-4 h-4" />
              {t.badge}
            </div>
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold dreamy-text leading-tight tracking-tight">{t.title}</h1>
            <p className="mt-3 text-base md:text-lg text-base-content/70 max-w-3xl font-medium leading-relaxed">{t.subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-3 items-center justify-start lg:justify-end">
            {!bulkMode ? (
              <button className="btn btn-secondary btn-md rounded-2xl px-6 border-none shadow-lg shadow-secondary/15" onClick={() => setBulkMode(true)}>
                <ShoppingCartIcon className="w-5 h-5" />
                {t.batchMode}
              </button>
            ) : (
              <div className="glass-card px-4 py-3 rounded-2xl border border-secondary/30 bg-secondary/5 shadow-lg shadow-secondary/10">
                {/* Top row: label + action buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold text-secondary mr-1 uppercase tracking-wide flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-secondary"></div>
                    {t.batchOn}
                  </span>
                  <button className="btn btn-sm btn-outline border-secondary/50 text-secondary rounded-xl" onClick={() => setSelectedListingIds(pageListings.map(i => i.listingId))}>
                    {t.selectAll}
                  </button>
                  <button className="btn btn-sm btn-outline border-secondary/50 text-secondary rounded-xl" onClick={() => setSelectedListingIds([])}>
                    {t.clearSel}
                  </button>
                  <button className="btn btn-sm btn-ghost rounded-xl" onClick={() => { setBulkMode(false); setSelectedListingIds([]); }}>
                    {t.exit}
                  </button>
                  <div className="hidden sm:block w-px h-6 bg-secondary/20 mx-1"></div>
                  <button
                    className="btn btn-secondary btn-sm rounded-xl px-4 ml-auto"
                    disabled={!connectedAddress || isBulkBuying || selectedListingIds.length === 0}
                    onClick={handleBulkBuy}
                  >
                  {isBulkBuying ? (
                    <>
                      <span className="loading loading-spinner loading-xs mr-2"></span>
                      {t.processing}
                    </>
                  ) : (
                    <>
                      {t.buySelected} ({selectedListingIds.length})
                    </>
                  )}
                </button>
                {selectedListingIds.length > 0 && (
                  <span className="text-sm font-mono font-bold text-secondary ml-1 bg-secondary/10 px-3 py-1 rounded-lg">
                    ~{formatEther(totalSelectedPrice)} ETH
                  </span>
                )}
                </div>
              </div>
            )}

            <button
              className="btn btn-primary btn-md shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all duration-300 rounded-2xl px-7 border-none bg-gradient-to-r from-primary to-accent text-primary-content font-bold tracking-wide"
              onClick={() => refetchListings()}
              disabled={loading}
            >
              <ArrowPathIcon className={`w-5 h-5 ${loading ? "animate-spin" : ""}`} />
              {t.refresh}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 lg:flex-1 lg:min-h-0">
          {/* 筛选面板 — 移动端可折叠，桌面端侧边栏 */}
          <div className="glass-card rounded-[2rem] lg:rounded-[2.5rem] border border-white/10 bg-base-100/45 backdrop-blur-xl p-5 sm:p-7 md:p-8 shadow-2xl shadow-primary/5 flex flex-col lg:min-h-0 lg:col-span-4">
            <div className="shrink-0 flex items-center justify-between gap-3 pb-4 border-b border-base-content/10">
              <div className="flex items-center gap-3 text-primary font-bold text-xl">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <FunnelIcon className="w-6 h-6" />
                </div>
                <span>{t.filters}</span>
              </div>
              <button
                className="btn btn-ghost btn-sm rounded-full text-base-content/60 hover:text-error hover:bg-error/10 transition-colors"
                onClick={() => {
                  setMinPrice("");
                  setMaxPrice("");
                  setSellerQuery("");
                  setContractQuery("");
                  setExcludeMine(false);
                  setSortBy("recent");
                  setCurrentPage(1);
                }}
              >
                {t.clear}
              </button>
            </div>

            <div className="pt-5 lg:flex-1 lg:min-h-0 lg:overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-5">
                <div className="form-control group">
                  <label className="label pl-1 py-1">
                    <span className="label-text font-bold text-base-content/80">{t.minPrice}</span>
                  </label>
                  <input
                    className="input input-md w-full bg-base-100/55 backdrop-blur-sm border-base-content/10 focus:border-primary focus:bg-base-100/85 transition-all duration-300 rounded-2xl placeholder:text-base-content/30"
                    placeholder="0.00"
                    value={minPrice}
                    onChange={e => setMinPrice(e.target.value)}
                  />
                </div>
                <div className="form-control group">
                  <label className="label pl-1 py-1">
                    <span className="label-text font-bold text-base-content/80">{t.maxPrice}</span>
                  </label>
                  <input
                    className="input input-md w-full bg-base-100/55 backdrop-blur-sm border-base-content/10 focus:border-primary focus:bg-base-100/85 transition-all duration-300 rounded-2xl placeholder:text-base-content/30"
                    placeholder="10.00"
                    value={maxPrice}
                    onChange={e => setMaxPrice(e.target.value)}
                  />
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 bg-base-100/35 p-2 rounded-2xl border border-base-content/5 flex-1">
                  <AdjustmentsHorizontalIcon className="w-5 h-5 opacity-50 ml-2" />
                  <select
                    className="select select-ghost select-sm w-full focus:bg-transparent font-bold text-base-content/80"
                    value={sortBy}
                    onChange={e => setSortBy(e.target.value as any)}
                  >
                    <option value="recent">{t.sortRecent}</option>
                    <option value="priceAsc">{t.sortPriceAsc}</option>
                    <option value="priceDesc">{t.sortPriceDesc}</option>
                    <option value="tokenIdAsc">{t.sortTokenAsc}</option>
                    <option value="tokenIdDesc">{t.sortTokenDesc}</option>
                  </select>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3">
                <label className="cursor-pointer label gap-3 p-0 hover:opacity-80 transition-opacity">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-primary checkbox-md rounded-lg"
                    checked={excludeMine}
                    onChange={e => setExcludeMine(e.target.checked)}
                  />
                  <span className="label-text font-bold text-base">{t.excludeMine}</span>
                </label>

                <button
                  type="button"
                  className="btn btn-ghost btn-sm rounded-full"
                  onClick={() => setShowAdvancedFilters(v => !v)}
                >
                  {t.advanced} · {showAdvancedFilters ? t.hide : t.show}
                </button>
              </div>

              {showAdvancedFilters ? (
                <div className="mt-5 grid grid-cols-1 gap-5">
                  <div className="form-control group">
                    <label className="label pl-1 py-1">
                      <span className="label-text font-bold text-base-content/80">{t.seller}</span>
                    </label>
                    <input
                      className="input input-md w-full bg-base-100/55 backdrop-blur-sm border-base-content/10 focus:border-primary focus:bg-base-100/85 transition-all duration-300 rounded-2xl placeholder:text-base-content/30"
                      placeholder="0x..."
                      value={sellerQuery}
                      onChange={e => setSellerQuery(e.target.value)}
                    />
                  </div>
                  <div className="form-control group">
                    <label className="label pl-1 py-1">
                      <span className="label-text font-bold text-base-content/80">{t.contract}</span>
                    </label>
                    <input
                      className="input input-md w-full bg-base-100/55 backdrop-blur-sm border-base-content/10 focus:border-primary focus:bg-base-100/85 transition-all duration-300 rounded-2xl placeholder:text-base-content/30"
                      placeholder="0x..."
                      value={contractQuery}
                      onChange={e => setContractQuery(e.target.value)}
                    />
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          <div className="glass-card rounded-[2rem] lg:rounded-[2.5rem] border border-white/10 bg-base-100/45 backdrop-blur-xl p-5 sm:p-7 md:p-8 shadow-2xl shadow-primary/5 flex flex-col lg:min-h-0 lg:col-span-8 relative overflow-hidden">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-primary/8 via-transparent to-transparent" />
            <div className="shrink-0 flex flex-wrap gap-4 items-center justify-between pb-4 border-b border-base-content/10">
              <div className="text-base font-bold opacity-70">
                {t.showing} <span className="text-primary">{pageListings.length}</span> / {sortedListings.length} {t.items}
              </div>
              <div className="join">
                <button className="join-item btn btn-sm" onClick={() => gotoPage(currentPageSafe - 1)} disabled={currentPageSafe <= 1}>
                  {t.prev}
                </button>
                <button className="join-item btn btn-sm btn-ghost cursor-default">
                  {t.page} {currentPageSafe} {t.of} {pageCount}
                </button>
                <button className="join-item btn btn-sm" onClick={() => gotoPage(currentPageSafe + 1)} disabled={currentPageSafe >= pageCount}>
                  {t.next}
                </button>
              </div>
            </div>
            <div className="pt-5 lg:flex-1 lg:min-h-0 lg:overflow-y-auto">
              {sortedListings.length === 0 ? (
                <div className="flex min-h-[200px] lg:h-full items-center justify-center">
                  <div className="text-center max-w-xl">
                    <div className="text-6xl opacity-25 leading-none">🌾</div>
                    <h2 className="mt-4 text-2xl font-extrabold dreamy-text">
                      {listings.length === 0 ? t.emptyTitle : language === "zh" ? "没有符合筛选条件的商品" : "No items match your filters"}
                    </h2>
                    <p className="mt-2 text-base opacity-60 leading-relaxed font-medium">
                      {listings.length === 0 ? t.emptyDesc : language === "zh" ? "请调整筛选条件或清空筛选后重试。" : "Try adjusting or clearing filters."}
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-3">
                      <button
                        className="btn btn-primary btn-md rounded-2xl shadow-xl shadow-primary/25 border-none bg-gradient-to-r from-primary to-accent text-primary-content font-bold tracking-wide px-8"
                        onClick={() => refetchListings()}
                      >
                        <ArrowPathIcon className="w-5 h-5 mr-2" />
                        {t.refreshListings}
                      </button>
                      <button
                        className="btn btn-ghost btn-md rounded-2xl"
                        onClick={() => {
                          setMinPrice("");
                          setMaxPrice("");
                          setSellerQuery("");
                          setContractQuery("");
                          setExcludeMine(false);
                          setSortBy("recent");
                          setCurrentPage(1);
                        }}
                      >
                        {t.clear}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
                  {pageListings.map((listing, index) => (
                    <div
                      key={`${listing.nftContract}-${listing.tokenId}`}
                      className="glass-card rounded-[2rem] overflow-hidden group relative transition-all duration-500 hover:shadow-2xl hover:shadow-primary/20 hover:-translate-y-1 border border-white/10 bg-base-100/40 hover:bg-base-100/60 backdrop-blur-md"
                      style={{ animationDelay: `${index * 30}ms` }}
                    >
                      {bulkMode ? (
                        <div className="absolute top-4 left-4 z-30">
                          <input
                            type="checkbox"
                            className="checkbox checkbox-secondary checkbox-lg shadow-lg border-2 border-white/50 bg-base-100/80 backdrop-blur-md checked:shadow-secondary/50 rounded-xl"
                            checked={selectedListingIds.includes(listing.listingId)}
                            disabled={listing.seller.toLowerCase() === connectedAddress?.toLowerCase()}
                            onChange={e => {
                              const checked = e.target.checked;
                              setSelectedListingIds(prev => {
                                const exists = prev.includes(listing.listingId);
                                if (checked) return exists ? prev : [...prev, listing.listingId];
                                return prev.filter(id => id !== listing.listingId);
                              });
                            }}
                          />
                        </div>
                      ) : null}

                      <figure className="relative h-56 w-full overflow-hidden bg-base-300">
                        {listing.metadata?.image ? (
                          <img
                            src={listing.metadata.image}
                            alt={listing.metadata.name || "NFT"}
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-base-300 to-base-200 flex items-center justify-center relative overflow-hidden">
                            <div className="absolute inset-0 bg-grid-pattern opacity-10"></div>
                            <span className="text-6xl grayscale opacity-30 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-500 transform group-hover:scale-125">
                              🌱
                            </span>
                          </div>
                        )}

                        <div className="absolute inset-0 bg-gradient-to-t from-base-100 via-base-100/20 to-transparent opacity-60 group-hover:opacity-40 transition-opacity duration-500" />

                        <div className="absolute top-4 right-4 badge badge-lg badge-primary shadow-lg glass bg-primary/90 backdrop-blur-md border-none font-bold text-white px-3 py-4 rounded-xl z-20">
                          #{listing.tokenId.toString()}
                        </div>
                      </figure>

                      <div className="p-5 relative -mt-6 z-20">
                        <div className="glass-card rounded-[1.5rem] p-5 shadow-xl border border-white/20 bg-base-100/70 backdrop-blur-xl group-hover:border-primary/30 transition-colors duration-300">
                          <h3 className="card-title text-lg font-extrabold mb-2 line-clamp-1 text-base-content tracking-tight group-hover:text-primary transition-colors">
                            {listing.metadata?.name || `NFT #${listing.tokenId.toString()}`}
                          </h3>
                      
                      <div className="flex items-center gap-2 mb-4 text-xs text-base-content/70 font-medium">
                        <span className="flex items-center gap-1.5 bg-base-200/50 px-3 py-1.5 rounded-full backdrop-blur-sm border border-base-content/5 hover:bg-base-200 transition-colors cursor-pointer">
                          <UserCircleIcon className="w-4 h-4 text-primary" />
                          <Address address={listing.seller} size="xs" format="short" disableAddressLink />
                        </span>
                      </div>

                      {listing.metadata?.description && (
                         <p className="text-xs line-clamp-2 h-[2.8em] text-base-content/60 mb-4 leading-relaxed font-medium">
                          {listing.metadata.description}
                        </p>
                      )}

                      {listing.metadata?.attributes && listing.metadata.attributes.length > 0 && (
                        <div className="mb-5 flex flex-wrap gap-1.5">
                          {listing.metadata.attributes.slice(0, 3).map((attr, index) => (
                            <span key={index} className="badge badge-ghost badge-sm text-[10px] border-primary/20 bg-primary/5 text-primary font-bold px-2 py-3 rounded-lg">
                              {attr.trait_type}: {attr.value}
                            </span>
                          ))}
                           {listing.metadata.attributes.length > 3 && (
                            <span className="badge badge-ghost badge-sm text-[10px] border-base-content/10 px-2 py-3 rounded-lg">+{listing.metadata.attributes.length - 3}</span>
                          )}
                        </div>
                      )}
                      
                      <div className="pt-4 border-t border-base-content/10">
                        <div className="flex items-end justify-between mb-5">
                          <div className="flex flex-col">
                            <span className="text-[10px] text-base-content/50 uppercase tracking-widest font-bold mb-1">{t.currentPrice}</span>
                            <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary flex items-baseline gap-1">
                              {formatEther(listing.price)} <span className="text-sm font-bold text-base-content/60">ETH</span>
                            </span>
                          </div>
                          {connectedAddress && listing.seller.toLowerCase() === connectedAddress.toLowerCase() && (
                            <span className="badge badge-lg badge-outline badge-primary font-bold border-2 px-3">{t.you}</span>
                          )}
                        </div>

                        {connectedAddress && listing.seller.toLowerCase() === connectedAddress.toLowerCase() ? (
                          <div className="space-y-3">
                            <div className="flex items-center gap-2">
                              <input
                                className="input input-sm input-bordered flex-1 bg-base-100/50 backdrop-blur-sm text-center rounded-xl focus:border-primary transition-all font-bold"
                                placeholder={t.newPrice}
                                value={editPrices[listing.listingId.toString()] || ""}
                                onChange={e => setEditPrices(prev => ({ ...prev, [listing.listingId.toString()]: e.target.value }))}
                              />
                              <button
                                className="btn btn-sm btn-primary btn-square rounded-xl shadow-md hover:shadow-primary/30 border-none bg-gradient-to-r from-primary to-accent text-white"
                                disabled={updatingId === listing.listingId}
                                onClick={() => handleUpdatePrice(listing)}
                                title="Update Price"
                              >
                                {updatingId === listing.listingId ? (
                                  <span className="loading loading-spinner loading-xs"></span>
                                ) : (
                                  <CheckCircleIcon className="w-5 h-5" />
                                )}
                              </button>
                            </div>
                            <button
                              className="btn btn-sm btn-error btn-outline w-full rounded-xl hover:bg-error hover:text-white transition-all font-bold"
                              disabled={pausingId === listing.listingId}
                              onClick={() => handlePauseListing(listing)}
                            >
                              {pausingId === listing.listingId ? (
                                <span className="loading loading-spinner loading-xs"></span>
                              ) : (
                                <>
                                  <XCircleIcon className="w-4 h-4 mr-1" /> {t.pause}
                                </>
                              )}
                            </button>
                            <SellerOffersPanel listingId={listing.listingId} onAccept={handleAcceptOffer} acceptingKey={acceptingKey} />
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <div className="flex items-center gap-2">
                              <input
                                className="input input-sm input-bordered flex-1 bg-base-100/50 backdrop-blur-sm text-center rounded-xl focus:border-secondary transition-all font-bold"
                                placeholder={t.offer}
                                value={offerPrices[listing.listingId.toString()] || ""}
                                onChange={e => setOfferPrices(prev => ({ ...prev, [listing.listingId.toString()]: e.target.value }))}
                              />
                              <button
                                className="btn btn-sm btn-secondary btn-square rounded-xl shadow-md hover:shadow-secondary/30 border-none bg-secondary text-white"
                                disabled={offeringId === listing.listingId}
                                onClick={() => handleMakeOffer(listing)}
                                title="Make Offer"
                              >
                                {offeringId === listing.listingId ? (
                                  <span className="loading loading-spinner loading-xs"></span>
                                ) : (
                                  <TagIcon className="w-5 h-5" />
                                )}
                              </button>
                            </div>
                            <button
                              className="btn btn-primary btn-md w-full shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all duration-300 rounded-xl border-none bg-gradient-to-r from-primary to-accent text-primary-content font-bold tracking-wide hover:-translate-y-0.5"
                              disabled={buyingTokenId === listing.tokenId.toString()}
                              onClick={() => handleBuyNFT(listing)}
                            >
                              {buyingTokenId === listing.tokenId.toString() ? (
                                <>
                                  <span className="loading loading-spinner loading-sm mr-2"></span>
                                  {t.processing}
                                </>
                              ) : (
                                <>
                                  <ShoppingCartIcon className="w-5 h-5 mr-2" /> {t.buyNow}
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// 卖家报价面板组件
function SellerOffersPanel({
  listingId,
  onAccept,
  acceptingKey,
}: {
  listingId: bigint;
  onAccept: (listingId: bigint, offerIndex: number) => void;
  acceptingKey: string | null;
}) {
  const { language } = useLanguage();
  const t = language === "zh"
    ? { loading: "报价加载中...", title: "收到的报价", expired: "已过期", active: "有效", accept: "接受" }
    : { loading: "Loading offers...", title: "Offers Received", expired: "Expired", active: "Active", accept: "Accept" };
  const { data: offers, isLoading } = useScaffoldReadContract({
    contractName: "NFTMarketplace",
    functionName: "getOffers",
    args: [listingId],
  });

  if (isLoading) return <div className="text-xs text-center py-2 opacity-50 font-medium">{t.loading}</div>;
  if (!offers || (offers as any[]).length === 0) return null;

  return (
    <div className="mt-3 pt-3 border-t border-base-content/5 animate-fade-in">
      <div className="text-[10px] font-bold uppercase tracking-wider opacity-60 mb-2 flex items-center gap-1">
        <TagIcon className="w-3 h-3" />
        {t.title}
      </div>
      <div className="space-y-2 max-h-40 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-base-content/10 scrollbar-track-transparent">
        {(offers as any[]).map((offer, idx) => {
          const amount = (offer.amount ?? offer[1]) as bigint;
          const offerer = (offer.offerer ?? offer[0]) as string;
          const expiration = (offer.expiration ?? offer[2]) as bigint;
          const active = (offer.active ?? offer[3]) as boolean;
          const expired = Number(expiration) * 1000 < Date.now();
          const key = `${listingId}-${idx}`;
          
          if (!active) return null; // Skip inactive offers

          return (
            <div key={key} className="flex flex-col gap-1.5 p-3 rounded-xl bg-base-200/50 border border-base-content/5 text-xs hover:bg-base-200 transition-colors">
              <div className="flex justify-between items-center">
                 <div className="font-bold text-secondary text-sm">{formatEther(amount)} ETH</div>
                 <Address address={offerer} format="short" size="xs" disableAddressLink />
              </div>
              <div className="flex justify-between items-center mt-1">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${expired ? "bg-error/10 text-error" : "bg-success/10 text-success"}`}>{expired ? t.expired : t.active}</span>
                <button
                  className="btn btn-xs btn-success btn-outline text-[10px] h-7 min-h-0 px-3 rounded-lg font-bold"
                  disabled={!active || expired || acceptingKey === key}
                  onClick={() => onAccept(listingId, idx)}
                >
                  {acceptingKey === key ? (
                    <span className="loading loading-spinner loading-xs"></span>
                  ) : (
                    t.accept
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
