import { useState } from "react";
import Link from "next/link";
import { isAddress, parseEther } from "viem";
import { Collectible } from "../types";
import { Address, AddressInput } from "~~/components/scaffold-eth";
import { useDeployedContractInfo, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";
import { useLanguage } from "~~/components/LanguageProvider";
import { TraceabilityModal } from "./TraceabilityModal";
import { notification } from "~~/utils/scaffold-eth";
import { isZeroAddress } from "~~/utils/scaffold-eth/common";
import { getParsedError } from "~~/utils/scaffold-eth/getParsedError";

export const NFTCard = ({ nft, selectable, selected, onSelectedChange }: { nft: Collectible; selectable?: boolean; selected?: boolean; onSelectedChange?: (checked: boolean) => void; }) => {
  const { language } = useLanguage();
  
  const copy = {
    en: {
        validPrice: "Please enter a valid price",
        listedSuccess: "NFT listed successfully!",
        listFailed: "Listing failed, please try again",
        viewLogs: "View Traceability Logs",
        viewPublic: "Public Verify Page",
        owner: "Owner",
        transfer: "Transfer",
        sell: "Sell",
        transferTo: "Transfer to:",
        recipientPlaceholder: "Enter recipient address",
        cancel: "Cancel",
        send: "Send",
        salePrice: "Sale Price (ETH):",
        pricePlaceholder: "Enter price in ETH",
        listing: "Listing...",
        listForSale: "List for Sale",
        errorTransfer: "Error calling transferFrom function",
        verifyImage: "Verify Image",
        verifying: "Verifying...",
        verifyIdle: "Not verified",
        verifyOk: "Verified",
        verifyMismatch: "Mismatch",
        verifyNoHash: "No on-chain hash",
        verifyError: "Verify failed",
    },
    zh: {
        validPrice: "请输入有效的价格",
        listedSuccess: "NFT 已成功上架到市场！",
        listFailed: "上架失败，请重试",
        viewLogs: "查看溯源日志",
        viewPublic: "公共溯源页面",
        owner: "拥有者",
        transfer: "转账",
        sell: "出售",
        transferTo: "转账给：",
        recipientPlaceholder: "输入接收地址",
        cancel: "取消",
        send: "发送",
        salePrice: "售价 (ETH):",
        pricePlaceholder: "输入 ETH 价格",
        listing: "上架中...",
        listForSale: "确认上架",
        errorTransfer: "调用 transferFrom 函数出错",
        verifyImage: "校验图片",
        verifying: "校验中...",
        verifyIdle: "未校验",
        verifyOk: "已校验",
        verifyMismatch: "不一致",
        verifyNoHash: "无链上哈希",
        verifyError: "校验失败",
    }
  } as const;
  const t = copy[language];

  const [transferToAddress, setTransferToAddress] = useState("");
  const [showTransfer, setShowTransfer] = useState(false);
  const [showSell, setShowSell] = useState(false);
  const [sellPrice, setSellPrice] = useState("");
  const [isListing, setIsListing] = useState(false);
  const [showTraceability, setShowTraceability] = useState(false);
  const [verifyState, setVerifyState] = useState<"idle" | "verifying" | "ok" | "mismatch" | "nohash" | "error">("idle");
  const [verifiedHash, setVerifiedHash] = useState<`0x${string}` | undefined>();

  const { writeContractAsync } = useScaffoldWriteContract({ contractName: "AgriProduct" });
  const { writeContractAsync: writeMarketplaceContract } = useScaffoldWriteContract({ contractName: "NFTMarketplace" });
  const { data: agriProductInfo } = useDeployedContractInfo({ contractName: "AgriProduct" });
  const { data: marketplaceInfo } = useDeployedContractInfo({ contractName: "NFTMarketplace" });
  const nftContractAddress = agriProductInfo?.address;
  const marketplaceAddress = marketplaceInfo?.address;
  const isValidNonZeroAddress = (address?: string) => !!address && isAddress(address) && !isZeroAddress(address);

  const normalizeHash = (h: unknown) => (typeof h === "string" ? h.toLowerCase() : "");
  const isZeroHash = (h: unknown) => typeof h === "string" && /^0x0{64}$/.test(h.toLowerCase());

  const sha256Hex = async (data: ArrayBuffer): Promise<`0x${string}`> => {
    const digest = await crypto.subtle.digest("SHA-256", data);
    const bytes = new Uint8Array(digest);
    let hex = "";
    for (let i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, "0");
    return `0x${hex}` as const;
  };

  const verifyImageHash = async () => {
    const onchainHash = nft.imageHash;
    if (!onchainHash || isZeroHash(onchainHash)) {
      setVerifyState("nohash");
      return;
    }
    if (!nft.image) {
      setVerifyState("error");
      return;
    }
    try {
      setVerifyState("verifying");
      const res = await fetch(nft.image, { cache: "no-store" });
      if (!res.ok) throw new Error("image fetch failed");
      const buf = await res.arrayBuffer();
      const computed = await sha256Hex(buf);
      setVerifiedHash(computed);
      setVerifyState(normalizeHash(computed) === normalizeHash(onchainHash) ? "ok" : "mismatch");
    } catch {
      setVerifyState("error");
    }
  };

  const handleSellNFT = async () => {
    if (!sellPrice || parseFloat(sellPrice) <= 0) {
      notification.warning(t.validPrice);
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
      setIsListing(true);
      
      // 首先需要授权市场合约操作这个 NFT
      await writeContractAsync({
        functionName: "approve",
        args: [marketplaceAddress, BigInt(nft.id.toString())],
      });

      // 然后在市场上列出 NFT
      await writeMarketplaceContract({
        functionName: "listNFT",
        args: [
          nftContractAddress,
          BigInt(nft.id.toString()),
          parseEther(sellPrice)
        ],
      });

      setShowSell(false);
      setSellPrice("");
      notification.success(t.listedSuccess);
    } catch (err) {
      console.error("Error listing NFT:", err);
      const msg = getParsedError(err);
      const hint =
        msg.includes("NFT already listed")
          ? language === "zh"
            ? "（该 NFT 可能存在历史挂单/暂停挂单，请先在“我的上架记录”中恢复或下架）"
            : " (This NFT may have an existing/paused listing; resume or cancel it in My Listings first)"
          : msg.includes("Marketplace not approved")
            ? language === "zh"
              ? "（请确认已授权市场合约，并且市场合约地址与当前网络一致）"
              : " (Ensure approval is granted and marketplace address matches current network)"
            : "";
      notification.error(msg ? `${t.listFailed}: ${msg}${hint}` : t.listFailed);
    } finally {
      setIsListing(false);
    }
  };

  return (
    <div className="glass-card overflow-hidden group relative transition-all duration-500 hover:shadow-primary/20 hover:shadow-2xl hover:-translate-y-1 rounded-2xl">
      {/* 选择复选框（批量模式） */}
      {selectable ? (
        <div className="absolute top-3 left-3 z-10">
          <input
            type="checkbox"
            className="checkbox checkbox-primary checkbox-sm border-2"
            checked={!!selected}
            onChange={(e) => onSelectedChange?.(e.target.checked)}
          />
        </div>
      ) : null}

      <figure className="relative overflow-hidden h-64">
        {/* eslint-disable-next-line  */}
        <img 
          src={nft.image} 
          alt="NFT Image" 
          className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-700" 
        />
        <div className="absolute inset-0 bg-gradient-to-t from-base-100 via-transparent to-transparent opacity-80"></div>
        
        <div className="absolute top-4 right-4 flex gap-2">
           {nft.attributes && nft.attributes.length > 0 && (
            <div className="badge badge-primary badge-sm shadow-lg backdrop-blur-md bg-primary/80 border-none text-white">
              {nft.attributes[0]?.value}
            </div>
          )}
          <div className="badge badge-neutral badge-sm shadow-lg backdrop-blur-md bg-neutral/80 border-none text-white">
            #{nft.id}
          </div>
        </div>
      </figure>
      
      <div className="card-body p-6 relative">
        {/* Product Info */}
        <div className="mb-4">
          <h3 className="card-title text-xl font-bold mb-1 line-clamp-1 dreamy-gradient-text">{nft.productName || nft.name}</h3>
          <p className="text-xs opacity-60 line-clamp-2 min-h-[2.5em]">{nft.description}</p>
        </div>

        <div className="flex items-center justify-between gap-2 mb-4">
          <div
            className={`badge badge-sm ${
              verifyState === "ok"
                ? "badge-success"
                : verifyState === "mismatch"
                  ? "badge-error"
                  : verifyState === "verifying"
                    ? "badge-warning"
                    : "badge-neutral"
            }`}
            title={
              verifyState === "ok" || verifyState === "mismatch"
                ? `on-chain: ${nft.imageHash || ""}\ncomputed: ${verifiedHash || ""}`
                : nft.imageHash
                  ? `on-chain: ${nft.imageHash}`
                  : ""
            }
          >
            {verifyState === "verifying"
              ? t.verifying
              : verifyState === "ok"
                ? t.verifyOk
                : verifyState === "mismatch"
                  ? t.verifyMismatch
                  : verifyState === "nohash"
                    ? t.verifyNoHash
                    : verifyState === "error"
                      ? t.verifyError
                      : t.verifyIdle}
          </div>
          <button
            className="btn btn-xs btn-outline"
            disabled={verifyState === "verifying"}
            onClick={verifyImageHash}
          >
            {t.verifyImage}
          </button>
        </div>

        {/* Agricultural Details */}
        <div className="grid grid-cols-2 gap-3 text-sm mb-6 bg-base-100/40 p-4 rounded-xl border border-base-content/5 backdrop-blur-sm">
          {nft.batchId && (
            <div className="flex flex-col">
              <span className="text-[10px] opacity-50 uppercase tracking-wider">Batch ID</span>
              <span className="font-semibold text-xs truncate" title={nft.batchId}>{nft.batchId}</span>
            </div>
          )}
          {nft.origin && (
            <div className="flex flex-col">
              <span className="text-[10px] opacity-50 uppercase tracking-wider">Origin</span>
              <span className="font-semibold text-xs truncate" title={nft.origin}>{nft.origin}</span>
            </div>
          )}
          {nft.category && (
            <div className="flex flex-col">
              <span className="text-[10px] opacity-50 uppercase tracking-wider">Category</span>
              <span className="font-semibold text-xs truncate">{nft.category}</span>
            </div>
          )}
          {nft.harvestDate && (
            <div className="flex flex-col">
              <span className="text-[10px] opacity-50 uppercase tracking-wider">Harvest Date</span>
              <span className="font-semibold text-xs truncate">{new Date(Number(nft.harvestDate) * 1000).toLocaleDateString()}</span>
            </div>
          )}
           <div className="col-span-2 mt-1 flex flex-col gap-2">
            <button
              className="btn btn-xs btn-outline btn-primary btn-block shadow-sm shadow-primary/20 hover:shadow-md hover:shadow-primary/40 transition-all duration-300"
              onClick={() => setShowTraceability(true)}
            >
              {t.viewLogs}
            </button>
            <Link
              href={`/verify/${nft.id}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-xs btn-outline btn-secondary btn-block transition-all duration-300"
            >
              🔍 {t.viewPublic}
            </Link>
          </div>
        </div>

        {/* Traceability Modal */}
        <TraceabilityModal 
          tokenId={BigInt(nft.id)} 
          isOpen={showTraceability} 
          onClose={() => setShowTraceability(false)} 
        />

        {/* Original Attributes (if any, as fallback or extra info) */}
        {nft.attributes && nft.attributes.length > 0 && (
          <div className="mb-4">
            <div className="flex flex-wrap gap-2">
              {nft.attributes.map((attr, index) => (
                <div key={index} className="badge badge-outline badge-sm">
                  <span className="text-xs">{attr.trait_type}: {attr.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Owner Info */}
        <div className="mb-4 p-3 bg-base-200 rounded-lg">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold opacity-70">{t.owner}</span>
            <Address address={nft.owner} size="sm" />
          </div>
        </div>

        {/* Action Buttons Section */}
        <div className="card-actions flex-col">
          {!showTransfer && !showSell ? (
            <div className="flex gap-2 w-full">
              <button
                className="btn btn-outline btn-sm flex-1"
                onClick={() => setShowTransfer(true)}
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
                {t.transfer}
              </button>
              <button
                className="btn btn-primary btn-sm flex-1"
                onClick={() => setShowSell(true)}
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
                {t.sell}
              </button>
            </div>
          ) : showTransfer ? (
            <div className="w-full space-y-3">
              <div className="form-control">
                <label className="label">
                  <span className="label-text text-sm font-semibold">{t.transferTo}</span>
                </label>
                <AddressInput
                  value={transferToAddress}
                  placeholder={t.recipientPlaceholder}
                  onChange={newValue => setTransferToAddress(newValue)}
                />
              </div>
              <div className="flex gap-2">
                <button
                  className="btn btn-ghost btn-sm flex-1"
                  onClick={() => {
                    setShowTransfer(false);
                    setTransferToAddress("");
                  }}
                >
                  {t.cancel}
                </button>
                <button
                  className="btn btn-primary btn-sm flex-1"
                  disabled={!transferToAddress}
                  onClick={() => {
                    try {
                      writeContractAsync({
                        functionName: "transferFrom",
                        args: [nft.owner, transferToAddress, BigInt(nft.id.toString())],
                      });
                      setShowTransfer(false);
                      setTransferToAddress("");
                    } catch (err) {
                      console.error(t.errorTransfer, err);
                    }
                  }}
                >
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                  {t.send}
                </button>
              </div>
            </div>
          ) : showSell ? (
            <div className="w-full space-y-3">
              <div className="form-control">
                <label className="label">
                  <span className="label-text text-sm font-semibold">{t.salePrice}</span>
                </label>
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  placeholder={t.pricePlaceholder}
                  className="input input-bordered input-sm w-full"
                  value={sellPrice}
                  onChange={(e) => setSellPrice(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <button
                  className="btn btn-ghost btn-sm flex-1"
                  onClick={() => {
                    setShowSell(false);
                    setSellPrice("");
                  }}
                >
                  {t.cancel}
                </button>
                <button
                  className="btn btn-primary btn-sm flex-1"
                  disabled={!sellPrice || parseFloat(sellPrice) <= 0 || isListing}
                  onClick={handleSellNFT}
                >
                  {isListing ? (
                    <>
                      <span className="loading loading-spinner loading-xs mr-1"></span>
                      {t.listing}
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                      </svg>
                      {t.listForSale}
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
