"use client";

import { useEffect, useMemo, useState } from "react";
import { NFTCard } from "./NFTCard";
import { useAccount } from "wagmi";
import { useScaffoldContract, useScaffoldReadContract } from "~~/hooks/scaffold-eth";
// 新增：写合约的 hook 与价格解析
import { useScaffoldWriteContract } from "~~/hooks/scaffold-eth";
import { isAddress, parseEther } from "viem";
import { notification } from "~~/utils/scaffold-eth";
import { isZeroAddress } from "~~/utils/scaffold-eth/common";
import { getParsedError } from "~~/utils/scaffold-eth/getParsedError";
import { getMetadataFromTokenURI } from "~~/utils/simpleNFT/ipfs-fetch";
import { Collectible, NFTMetaData } from "../types";

import { useLanguage } from "~~/components/LanguageProvider";
import { useDeployedContractInfo } from "~~/hooks/scaffold-eth";

export const MyHoldings = () => {
  const { address: connectedAddress } = useAccount();
  const { language } = useLanguage();

  const copy = {
    en: {
        searchPlaceholder: "Search name, description or ID",
        total: "Total",
        items: "items",
        bulkList: "Bulk List",
        unitPrice: "Unit Price (ETH)",
        selectPage: "Select Page",
        clear: "Clear",
        exitBulk: "Exit Bulk",
        listSelected: "List Selected",
        listing: "Listing...",
        progress: "Progress",
        noNFTs: "No NFTs to display",
        noNFTsDesc: "Register products and mint NFTs on the left to see them here.",
        page: "Page",
        selectNFTAndPrice: "Please select NFTs and enter a valid price",
        bulkSuccess: "Bulk listing successful",
        bulkFailed: "Bulk listing failed",
    },
    zh: {
        searchPlaceholder: "搜索名称、描述或ID",
        total: "共",
        items: "项",
        bulkList: "批量上架",
        unitPrice: "统一价格(ETH)",
        selectPage: "全选本页",
        clear: "清空选择",
        exitBulk: "退出批量",
        listSelected: "上架选中",
        listing: "上架中...",
        progress: "进度",
        noNFTs: "暂无可展示的 NFT",
        noNFTsDesc: "先在左侧注册产品并铸造 NFT，随后会出现在这里。",
        page: "第",
        selectNFTAndPrice: "请选择NFT并输入有效价格",
        bulkSuccess: "批量上架成功",
        bulkFailed: "批量上架失败",
    }
  } as const;
  const t = copy[language];
  
  const [myAllCollectibles, setMyAllCollectibles] = useState<Collectible[]>([]);
  const [allCollectiblesLoading, setAllCollectiblesLoading] = useState(false);

  // 搜索 & 分页状态
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  // 新增：批量模式状态
  const [bulkMode, setBulkMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkPrice, setBulkPrice] = useState("");
  const [isBulkListing, setIsBulkListing] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<{ listed: number; total: number; currentTokenId?: number }>();

  const { data: yourCollectibleContract } = useScaffoldContract({
    contractName: "AgriProduct",
  });

  // 新增：批量上架所需写合约方法与地址
  const { writeContractAsync: writeCollectible } = useScaffoldWriteContract({ contractName: "AgriProduct" });
  const { writeContractAsync: writeMarketplace } = useScaffoldWriteContract({
    contractName: "NFTMarketplace",
    disableSimulate: true,
  });
  const { data: agriProductInfo } = useDeployedContractInfo({ contractName: "AgriProduct" });
  const { data: marketplaceInfo } = useDeployedContractInfo({ contractName: "NFTMarketplace" });
  const nftContractAddress = agriProductInfo?.address;
  const marketplaceAddress = marketplaceInfo?.address;
  const isValidNonZeroAddress = (address?: string) => !!address && isAddress(address) && !isZeroAddress(address);

  const { data: myTotalBalance } = useScaffoldReadContract({
    contractName: "AgriProduct",
    functionName: "balanceOf",
    args: [connectedAddress],
    watch: true,
  });

  useEffect(() => {
    const updateMyCollectibles = async (): Promise<void> => {
      if (myTotalBalance === undefined || yourCollectibleContract === undefined || connectedAddress === undefined)
        return;

      setAllCollectiblesLoading(true);
      const collectibleUpdate: Collectible[] = [];
      const totalBalance = parseInt(myTotalBalance.toString());
      for (let tokenIndex = 0; tokenIndex < totalBalance; tokenIndex++) {
        try {
          const tokenId = await yourCollectibleContract.read.tokenOfOwnerByIndex([
            connectedAddress,
            BigInt(tokenIndex),
          ]);

          const tokenURI = await yourCollectibleContract.read.tokenURI([tokenId]);
          
          // Get product details
          const productInfo = await yourCollectibleContract.read.getProductInfo([tokenId]);
          // productInfo structure: { name, batchId, origin, harvestDate, category }
          // We cast to any to avoid strict type checking issues if types aren't fully generated
          const { name: productName, batchId, origin, harvestDate, category, imageHash } = productInfo as any;

          let nftMetadata: NFTMetaData = {};
          try {
            nftMetadata = await getMetadataFromTokenURI(tokenURI);
          } catch (e) {
            console.log("Error fetching IPFS metadata", e);
          }

          collectibleUpdate.push({
            id: parseInt(tokenId.toString()),
            uri: tokenURI,
            owner: connectedAddress,
            productName,
            batchId,
            origin,
            harvestDate,
            category,
            imageHash,
            ...nftMetadata,
          });
        } catch (e) {
          notification.error("Error fetching all collectibles");
          setAllCollectiblesLoading(false);
          console.log(e);
        }
      }
      collectibleUpdate.sort((a, b) => a.id - b.id);
      setMyAllCollectibles(collectibleUpdate);
      setAllCollectiblesLoading(false);
      // 重置分页到第一页
      setCurrentPage(1);
      // 重置批量选择
      setSelectedIds([]);
    };

    updateMyCollectibles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connectedAddress, myTotalBalance]);

  // 派生：根据搜索过滤
  const filteredCollectibles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return myAllCollectibles;
    return myAllCollectibles.filter(item => {
      const name = (item.name || "").toLowerCase();
      const desc = (item.description || "").toLowerCase();
      const idStr = String(item.id);
      return name.includes(q) || desc.includes(q) || idStr.includes(q);
    });
  }, [myAllCollectibles, searchQuery]);

  // 分页切片
  const pageCount = Math.max(1, Math.ceil(filteredCollectibles.length / pageSize));
  const currentPageSafe = Math.min(currentPage, pageCount);
  const startIndex = (currentPageSafe - 1) * pageSize;
  const pageItems = filteredCollectibles.slice(startIndex, startIndex + pageSize);

  // 搜索输入处理
  const onSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  // 分页控制
  const gotoPage = (p: number) => {
    const next = Math.max(1, Math.min(p, pageCount));
    setCurrentPage(next);
  };

  // 新增：批量上架逻辑
  const handleBulkList = async () => {
    if (selectedIds.length === 0 || !bulkPrice || parseFloat(bulkPrice) <= 0) {
      notification.warning(t.selectNFTAndPrice);
      return;
    }
    if (!isValidNonZeroAddress(nftContractAddress) || !isValidNonZeroAddress(marketplaceAddress)) {
      notification.error(
        language === "zh"
          ? "合约地址无效/为零地址（可能未部署或网络不一致）"
          : "Invalid/zero contract address (maybe not deployed or wrong network)",
      );
      return;
    }
    try {
      setIsBulkListing(true);
      setBulkProgress({ listed: 0, total: selectedIds.length });
      // 一次性授权市场对所有 NFT 进行操作
      await writeCollectible({
        functionName: "setApprovalForAll",
        args: [marketplaceAddress, true],
      });
      // 逐个上架
      for (let i = 0; i < selectedIds.length; i++) {
        const tokenId = BigInt(selectedIds[i]);
        setBulkProgress({ listed: i, total: selectedIds.length, currentTokenId: selectedIds[i] });
        await writeMarketplace({
          functionName: "listNFT",
          args: [nftContractAddress, tokenId, parseEther(bulkPrice)],
        });
      }
      setBulkProgress({ listed: selectedIds.length, total: selectedIds.length });
      notification.success(t.bulkSuccess);
      setSelectedIds([]);
      setBulkPrice("");
      setBulkMode(false);
    } catch (e: any) {
      console.error("Bulk listing error", e);
      const msg = getParsedError(e);
      const hint =
        msg.includes("NFT already listed")
          ? language === "zh"
            ? "（该 NFT 可能存在历史挂单/暂停挂单，请先在“我的上架记录”中恢复或下架）"
            : " (This NFT may have an existing/paused listing; resume or cancel it in My Listings first)"
          : "";
      notification.error(msg ? `${t.bulkFailed}: ${msg}${hint}` : t.bulkFailed);
    } finally {
      setIsBulkListing(false);
    }
  };

  if (allCollectiblesLoading)
    return (
      <div className="flex flex-1 min-h-0 justify-center items-center">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <div className="shrink-0 flex flex-col gap-3">
        {/* Search row + total count */}
        <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
          <div className="form-control w-full sm:w-80 relative">
            <input
              className="input input-bordered input-md bg-base-100/45 backdrop-blur-sm border-base-content/20 focus:border-primary focus:bg-base-100/70 transition-all rounded-2xl pl-10"
              placeholder={t.searchPlaceholder}
              value={searchQuery}
              onChange={onSearchChange}
            />
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 absolute left-3 top-1/2 -translate-y-1/2 opacity-50"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
          <div className="text-sm font-medium opacity-70 bg-base-100/35 px-3 py-2 rounded-xl border border-base-content/5 self-start sm:self-auto">
            {t.total} <span className="text-primary font-bold">{filteredCollectibles.length}</span> / {myAllCollectibles.length} {t.items}
          </div>
        </div>

        {/* Bulk mode toolbar */}
        <div className="flex flex-wrap gap-2 items-center">
          {!bulkMode ? (
            <button className="btn btn-primary btn-sm" onClick={() => setBulkMode(true)}>
              {t.bulkList}
            </button>
          ) : (
            <div className="flex flex-col gap-2 w-full">
              {/* Price input + action buttons row */}
              <div className="flex flex-wrap gap-2 items-center">
                <input
                  type="number"
                  min="0"
                  step="0.001"
                  placeholder={t.unitPrice}
                  className="input input-bordered input-sm flex-1 min-w-[120px] max-w-[160px]"
                  value={bulkPrice}
                  onChange={e => setBulkPrice(e.target.value)}
                />
                <button className="btn btn-outline btn-sm" onClick={() => setSelectedIds(pageItems.map(i => i.id))}>
                  {t.selectPage}
                </button>
                <button className="btn btn-outline btn-sm" onClick={() => setSelectedIds([])}>
                  {t.clear}
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setBulkMode(false);
                    setSelectedIds([]);
                  }}
                >
                  {t.exitBulk}
                </button>
              </div>
              {/* List selected button on its own row for clarity on mobile */}
              <div className="flex items-center gap-3">
                <button
                  className="btn btn-primary btn-sm flex-1 sm:flex-none sm:w-auto"
                  disabled={isBulkListing || selectedIds.length === 0 || !bulkPrice || parseFloat(bulkPrice) <= 0}
                  onClick={handleBulkList}
                >
                  {isBulkListing ? (
                    <>
                      <span className="loading loading-spinner loading-xs mr-1"></span>
                      {t.listing}
                    </>
                  ) : (
                    <>{t.listSelected}({selectedIds.length})</>
                  )}
                </button>
                {isBulkListing && bulkProgress ? (
                  <span className="text-xs opacity-70">{t.progress} {bulkProgress.listed}/{bulkProgress.total}</span>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>

      {filteredCollectibles.length === 0 ? (
        <div className="flex justify-center items-center py-16">
          <div className="text-center">
            <div className="text-5xl opacity-30 leading-none">□</div>
            <div className="mt-3 text-xl font-bold opacity-70">{t.noNFTs}</div>
            <div className="mt-2 text-sm opacity-60">{t.noNFTsDesc}</div>
          </div>
        </div>
      ) : (
        <>
          <div className="pr-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-4 items-start">
              {pageItems.map(item => (
                <NFTCard
                  nft={item}
                  key={item.id}
                  selectable={bulkMode}
                  selected={selectedIds.includes(item.id)}
                  onSelectedChange={checked => {
                    setSelectedIds(prev => {
                      const exists = prev.includes(item.id);
                      if (checked) return exists ? prev : [...prev, item.id];
                      return prev.filter(id => id !== item.id);
                    });
                  }}
                />
              ))}
            </div>
          </div>

          <div className="shrink-0 join flex justify-center">
            <button className="join-item btn" onClick={() => gotoPage(currentPageSafe - 1)} disabled={currentPageSafe <= 1}>
              «
            </button>
            <button className="join-item btn">{t.page} {currentPageSafe} / {pageCount}</button>
            <button className="join-item btn" onClick={() => gotoPage(currentPageSafe + 1)} disabled={currentPageSafe >= pageCount}>
              »
            </button>
          </div>
        </>
      )}
    </div>
  );
};
