"use client";

import { useEffect, useMemo, useState } from "react";
import type { NextPage } from "next";
import Image from "next/image";
import { useAccount, useBalance, usePublicClient } from "wagmi";
import { MyHoldings } from "./_components";
import { RainbowKitCustomConnectButton } from "~~/components/scaffold-eth";
import { useDeployedContractInfo } from "~~/hooks/scaffold-eth";
import { useTargetNetwork } from "~~/hooks/scaffold-eth/useTargetNetwork";
import { useScaffoldWriteContract } from "~~/hooks/scaffold-eth";
import { notification } from "~~/utils/scaffold-eth";
import { AllowedChainIds } from "~~/utils/scaffold-eth";
import { getParsedError } from "~~/utils/scaffold-eth/getParsedError";
import { addToIPFS } from "~~/utils/simpleNFT/ipfs-fetch";
import { CubeTransparentIcon, TagIcon, MapPinIcon, ArchiveBoxIcon, SparklesIcon } from "@heroicons/react/24/outline";

import { useLanguage } from "~~/components/LanguageProvider";

const Traceability: NextPage = () => {
  const { address: connectedAddress, isConnected, chain } = useAccount();
  const { targetNetwork } = useTargetNetwork();
  const publicClient = usePublicClient({ chainId: targetNetwork.id });
  const { data: deployedAgriProduct } = useDeployedContractInfo({
    contractName: "AgriProduct",
    chainId: targetNetwork.id as AllowedChainIds,
  });
  const [hasInjectedWallet, setHasInjectedWallet] = useState(true);
  const [hasInjectedAccounts, setHasInjectedAccounts] = useState(false);
  const { language } = useLanguage();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const copy = {
    en: {
        title: "Product Traceability",
        subtitle: "Register agricultural products on the blockchain to ensure immutable lifecycle tracking and consumer trust.",
        connectWalletTitle: "Wallet Connection Required",
        connectWalletDesc: "Connect your wallet to start managing your agricultural products",
        walletLockedTitle: "Wallet Locked / Not Authorized",
        walletLockedDesc: "Unlock MetaMask and approve account access, then connect again.",
        noWalletTitle: "Wallet Not Detected",
        noWalletDesc: "Install MetaMask (browser extension) or open this site inside a wallet-enabled browser.",
        wrongNetworkTitle: "Wrong Network",
        wrongNetworkDesc: "Switch your wallet network to continue.",
        registerTitle: "Register New Product",
        registerDesc: "Mint a new NFT representing your agricultural batch.",
        prodName: "Product Name",
        prodNamePlaceholder: "e.g. Wuchang Rice",
        batchId: "Batch ID",
        batchIdPlaceholder: "e.g. 20261001-A",
        origin: "Origin",
        originPlaceholder: "e.g. Heilongjiang",
        category: "Category",
        image: "Product Image",
        grain: "🌾 Grain (Rice, Wheat, etc.)",
        fruit: "🍎 Fruit (Apple, Orange, etc.)",
        vegetable: "🥦 Vegetable (Tomato, etc.)",
        livestock: "🐄 Livestock (Pork, Beef, etc.)",
        registering: "Registering...",
        mint: "Mint Product NFT",
        myProductsTitle: "My Registered Products",
        myProductsDesc: "Search, paginate, and manage your NFTs.",
        fillRequired: "Please fill in all required fields",
        uploading: "Uploading metadata to IPFS...",
        uploaded: "Metadata uploaded to IPFS",
        mintFailed: "Failed to mint product",
        uploadFailed: "Failed to upload metadata",
        noUri: "Token URI is missing. Please retry.",
    },
    zh: {
        title: "产品溯源",
        subtitle: "将农产品注册到区块链上，确保全生命周期不可篡改的追踪，建立消费者信任。",
        connectWalletTitle: "需要连接钱包",
        connectWalletDesc: "连接您的钱包以开始管理您的农产品",
        walletLockedTitle: "钱包未解锁/未授权",
        walletLockedDesc: "请先解锁 MetaMask，并授权账户访问后再连接。",
        noWalletTitle: "未检测到钱包",
        noWalletDesc: "请安装 MetaMask（浏览器插件），或使用支持钱包的浏览器打开本网站。",
        wrongNetworkTitle: "网络不匹配",
        wrongNetworkDesc: "请切换到正确的网络后继续操作。",
        registerTitle: "注册新产品",
        registerDesc: "铸造代表您的农业批次的新 NFT。",
        prodName: "产品名称",
        prodNamePlaceholder: "例如：五常大米",
        batchId: "批次号",
        batchIdPlaceholder: "例如：20261001-A",
        origin: "产地",
        originPlaceholder: "例如：黑龙江",
        category: "类别",
        image: "产品图片",
        grain: "🌾 谷物 (大米, 小麦等)",
        fruit: "🍎 水果 (苹果, 橘子等)",
        vegetable: "🥦 蔬菜 (番茄等)",
        livestock: "🐄 牲畜 (猪肉, 牛肉等)",
        registering: "注册中...",
        mint: "铸造产品 NFT",
        myProductsTitle: "我注册的产品",
        myProductsDesc: "搜索、分页和管理您的 NFT。",
        fillRequired: "请填写所有必填字段",
        uploading: "正在上传元数据到 IPFS...",
        uploaded: "元数据已上传到 IPFS",
        mintFailed: "铸造产品失败",
        uploadFailed: "元数据上传失败",
        noUri: "Token URI 为空，请重试。",
    }
  } as const;
  const t = copy[language];
  const isOnTargetNetwork = !isConnected || !chain?.id || chain.id === targetNetwork.id;
  const canUse = Boolean(connectedAddress) && isConnected && isOnTargetNetwork;

  const { data: balance } = useBalance({
    address: connectedAddress,
    chainId: targetNetwork.id,
    query: { enabled: Boolean(connectedAddress && isConnected) },
  });

  useEffect(() => {
    const eth = (window as any)?.ethereum;
    const injected = Boolean(eth);
    setHasInjectedWallet(injected);
    if (!injected || typeof eth?.request !== "function") {
      setHasInjectedAccounts(false);
      return;
    }
    eth
      .request({ method: "eth_accounts" })
      .then((accounts: unknown) => {
        setHasInjectedAccounts(Array.isArray(accounts) && accounts.length > 0);
      })
      .catch(() => {
        setHasInjectedAccounts(false);
      });
  }, []);
  
  const [formData, setFormData] = useState({
    name: "",
    batchId: "",
    origin: "",
    category: "Grain",
    imageFile: null as File | null,
  });
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>("");
  
  const [loading, setLoading] = useState(false);

  const { writeContractAsync, isPending: isMinting } = useScaffoldWriteContract({ contractName: "AgriProduct", disableSimulate: true });

  useEffect(() => {
    if (!formData.imageFile) {
      setImagePreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(formData.imageFile);
    setImagePreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [formData.imageFile]);

  const handleMint = async () => {
    if (!connectedAddress || !isConnected) {
      notification.error(t.connectWalletTitle);
      return;
    }
    if (!isOnTargetNetwork) {
      notification.error(t.wrongNetworkTitle);
      return;
    }
    try {
      const rpcChainId = await publicClient?.getChainId();
      if (rpcChainId && rpcChainId !== targetNetwork.id) {
        notification.error(
          language === "zh"
            ? `本地 RPC 链 ID 为 ${rpcChainId}，但当前选择网络为 ${targetNetwork.id}。请确保钱包网络配置（ChainID: 1337, Port: 8888）与 RPC 一致。`
            : `Local RPC chainId is ${rpcChainId}, but selected network is ${targetNetwork.id}. Ensure wallet config (ChainID: 1337, Port: 8888) matches RPC.`,
        );
        return;
      }
    } catch (e: any) {
      const hint =
        language === "zh"
          ? "区块链 RPC 连接失败，请确认本地链（yarn chain）正在运行并监听 127.0.0.1:8888。"
          : "Blockchain RPC unreachable. Ensure local chain (yarn chain) is running on 127.0.0.1:8888.";
      notification.error(hint);
      return;
    }
    if (!deployedAgriProduct?.address) {
      notification.error(
        language === "zh"
          ? "合约未部署。请先运行 yarn deploy 将合约部署到本地网络。"
          : "Contract not deployed. Run yarn deploy first.",
      );
      return;
    }

    if (balance && balance.value === 0n) {
      notification.error(
        language === "zh"
          ? "账户余额不足。请点击右上角 Faucet 按钮领取测试币后再试。"
          : "Insufficient balance. Use the Faucet button at the top-right to get test ETH.",
      );
      return;
    }

    if (!formData.name || !formData.batchId || !formData.origin) {
      notification.error(t.fillRequired);
      return;
    }

    setLoading(true);
    const notificationId = notification.loading(t.uploading);

    try {
      const imageMap: Record<string, string> = {
          Grain: "/traceability/grain.svg",
          Fruit: "/traceability/fruit.svg",
          Vegetable: "/traceability/vegetable.svg",
          Livestock: "/traceability/livestock.svg",
      };

      const emptyImageHash = ("0x" + "0".repeat(64)) as `0x${string}`;
      let imageHash: `0x${string}` = emptyImageHash;
      let imageUrl = `${window.location.origin}${imageMap[formData.category] || imageMap["Grain"]}`;

      if (formData.imageFile) {
        const fd = new FormData();
        fd.append("file", formData.imageFile);
        const res = await fetch("/api/image/upload", { method: "POST", body: fd });
        if (!res.ok) {
          const text = await res.text();
          throw new Error(text || "Image upload failed");
        }
        const data = (await res.json()) as { imageId: string; imageHash: `0x${string}`; imageUrl: string };
        imageHash = data.imageHash;
        imageUrl = `${window.location.origin}${data.imageUrl}`;
      }

      const metadata = {
        name: formData.name,
        description:
          language === "zh"
            ? `批次: ${formData.batchId}, 产地: ${formData.origin}, 类别: ${formData.category}`
            : `Batch: ${formData.batchId}, Origin: ${formData.origin}, Category: ${formData.category}`,
        image: imageUrl,
        attributes: [
            { trait_type: "Batch ID", value: formData.batchId },
            { trait_type: "Origin", value: formData.origin },
            { trait_type: "Category", value: formData.category },
            { trait_type: "Harvest Date", value: new Date().toISOString().split("T")[0] },
            { trait_type: "Image Hash", value: imageHash }
        ]
      };
      
      const uploadedItem = await addToIPFS(metadata);
      const uri = typeof uploadedItem?.uri === "string" ? uploadedItem.uri : typeof uploadedItem?.path === "string" ? uploadedItem.path : "";
      
      if (!uri) {
        throw new Error(t.noUri);
      }
      
      notification.remove(notificationId);
      notification.success(t.uploaded);

      // 2. Mint Product on Blockchain
      const mintNotificationId = notification.loading(language === "zh" ? "正在区块链上铸造..." : "Minting on blockchain...");
      
      try {
        const txHash = await writeContractAsync({
          functionName: "mintProduct",
          args: [
            connectedAddress,
            uri,
            imageHash,
            formData.name.toString(),
            formData.batchId.toString(),
            formData.origin,
            BigInt(Math.floor(Date.now() / 1000)),
            formData.category,
          ],
          // 强制指定 gas 限制，跳过可能失败的自动预估
          gas: 1000000n,
        });
        
        if (txHash && publicClient) {
          notification.loading(language === "zh" ? "等待区块确认..." : "Waiting for block confirmation...", {
            id: mintNotificationId,
          });
          await publicClient.waitForTransactionReceipt({ hash: txHash });
        }
        
        notification.remove(mintNotificationId);
        notification.success(language === "zh" ? "NFT 铸造成功！" : "NFT Minted Successfully!");

        // Reset form ONLY on success
        setFormData({
          name: "",
          batchId: "",
          origin: "",
          category: "Grain",
          imageFile: null,
        });
      } catch (err) {
        notification.remove(mintNotificationId);
        throw err;
      }

    } catch (error: any) {
      console.error("MINT_ERROR_DETAILS:", error);
      notification.remove(notificationId);
      const msg = getParsedError(error);
      const base =
        msg.toLowerCase().includes("upload") || msg.toLowerCase().includes("ipfs")
          ? t.uploadFailed
          : t.mintFailed;
      
      // 更加详细的错误提示
      const detailedMsg = msg.includes("User rejected") 
        ? "您拒绝了交易请求" 
        : msg.includes("insufficient funds") 
          ? "账户余额不足，请领取测试币" 
          : msg.includes("nonce") 
            ? "钱包 Nonce 冲突，请在 MetaMask 高级设置中重置账户" 
            : msg;

      notification.error(`${base}: ${detailedMsg}`);
    } finally {
      setLoading(false);
    }
  };

  if (!mounted) return <div className="h-[calc(100vh-64px)] bg-base-200" />;

  return (
    <div className="relative flex flex-col h-[calc(100vh-64px)] bg-base-200 px-4 sm:px-6 lg:px-10 py-4 font-sans overflow-hidden">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[-18%] left-[-10%] w-[55%] h-[55%] bg-primary/12 rounded-full blur-[160px]" />
        <div className="absolute bottom-[-18%] right-[-10%] w-[55%] h-[55%] bg-secondary/12 rounded-full blur-[160px]" />
        <div className="absolute top-[38%] left-[30%] w-[38%] h-[38%] bg-accent/6 rounded-full blur-[130px]" />
      </div>

      <div className="relative z-10 mx-auto flex flex-col w-full max-w-screen-2xl h-full gap-4 ">
        <div className="shrink-0 text-center py-2">
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-base-content">{t.title}</h1>
          <p className="mt-2 text-sm md:text-base font-medium text-base-content/70 max-w-4xl mx-auto leading-relaxed">
            {t.subtitle}
          </p>
        </div>

        {!canUse ? (
          <div className="py-4 flex items-center justify-center flex-1 min-h-0">
            <div className="flex flex-col items-center gap-6 glass-card p-10 rounded-[2.25rem] shadow-2xl shadow-primary/10 border border-white/10 backdrop-blur-xl">
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                <CubeTransparentIcon className="w-10 h-10 text-primary" />
              </div>
              <div className="text-center">
                <h2 className="text-2xl font-bold mb-2">{isConnected ? t.wrongNetworkTitle : t.connectWalletTitle}</h2>
                <p className="text-base opacity-60">
                  {isConnected ? (
                    <>
                      {t.wrongNetworkDesc} ({chain?.name} → {targetNetwork.name})
                    </>
                  ) : (
                    t.connectWalletDesc
                  )}
                </p>
              </div>
              {!hasInjectedWallet ? (
                <div className="text-center">
                  <h3 className="text-lg font-bold mb-1">{t.noWalletTitle}</h3>
                  <p className="text-sm opacity-60">{t.noWalletDesc}</p>
                </div>
              ) : !hasInjectedAccounts && !isConnected ? (
                <div className="text-center">
                  <h3 className="text-lg font-bold mb-1">{t.walletLockedTitle}</h3>
                  <p className="text-sm opacity-60">{t.walletLockedDesc}</p>
                </div>
              ) : null}
              <div className="scale-110">
                <RainbowKitCustomConnectButton />
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 flex-1 min-h-0 mb-4">
            {/* ── Register / Mint card ── */}
            <div className="glass-card rounded-[2rem] lg:rounded-[2.5rem] border border-white/10 bg-base-100/45 backdrop-blur-xl p-5 sm:p-8 md:p-10 shadow-2xl shadow-primary/5 flex flex-col lg:col-span-5 relative overflow-hidden">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-primary/10 via-transparent to-transparent" />
              <div className="shrink-0 flex items-center gap-3 pb-4 border-b border-base-content/10">
                <div className="w-11 h-11 sm:w-14 sm:h-14 shrink-0 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-content shadow-lg shadow-primary/25">
                  <ArchiveBoxIcon className="w-5 h-5 sm:w-7 sm:h-7" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-2xl font-bold tracking-tight truncate">{t.registerTitle}</h2>
                  <p className="text-sm sm:text-base font-medium opacity-60 leading-snug">{t.registerDesc}</p>
                </div>
              </div>

              {/* Form fields */}
              <div className="pt-4 sm:pt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 overflow-y-auto pr-2 custom-scrollbar">
                <div className="form-control w-full">
                  <label className="label pl-1 py-1">
                    <span className="label-text font-bold text-sm sm:text-base flex items-center gap-2 text-base-content/80">
                      <TagIcon className="w-4 h-4 sm:w-5 sm:h-5 text-primary" /> {t.prodName}
                    </span>
                  </label>
                  <input
                    type="text"
                    placeholder={t.prodNamePlaceholder}
                    className="input input-md sm:input-lg w-full bg-base-100/55 backdrop-blur-sm border-base-content/10 focus:border-primary focus:bg-base-100/85 transition-all rounded-2xl placeholder:text-base-content/30"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                <div className="form-control w-full">
                  <label className="label pl-1 py-1">
                    <span className="label-text font-bold text-sm sm:text-base flex items-center gap-2 text-base-content/80">
                      <CubeTransparentIcon className="w-4 h-4 sm:w-5 sm:h-5 text-secondary" /> {t.batchId}
                    </span>
                  </label>
                  <input
                    type="text"
                    placeholder={t.batchIdPlaceholder}
                    className="input input-md sm:input-lg w-full bg-base-100/55 backdrop-blur-sm border-base-content/10 focus:border-secondary focus:bg-base-100/85 transition-all rounded-2xl placeholder:text-base-content/30"
                    value={formData.batchId}
                    onChange={e => setFormData({ ...formData, batchId: e.target.value })}
                  />
                </div>

                <div className="form-control w-full">
                  <label className="label pl-1 py-1">
                    <span className="label-text font-bold text-sm sm:text-base flex items-center gap-2 text-base-content/80">
                      <MapPinIcon className="w-4 h-4 sm:w-5 sm:h-5 text-accent" /> {t.origin}
                    </span>
                  </label>
                  <input
                    type="text"
                    placeholder={t.originPlaceholder}
                    className="input input-md sm:input-lg w-full bg-base-100/55 backdrop-blur-sm border-base-content/10 focus:border-accent focus:bg-base-100/85 transition-all rounded-2xl placeholder:text-base-content/30"
                    value={formData.origin}
                    onChange={e => setFormData({ ...formData, origin: e.target.value })}
                  />
                </div>

                <div className="form-control w-full">
                  <label className="label pl-1 py-1">
                    <span className="label-text font-bold text-sm sm:text-base flex items-center gap-2 text-base-content/80">
                      <ArchiveBoxIcon className="w-4 h-4 sm:w-5 sm:h-5 text-info" /> {t.category}
                    </span>
                  </label>
                  <select
                    className="select select-md sm:select-lg w-full bg-base-100/55 backdrop-blur-sm border-base-content/10 focus:border-info focus:bg-base-100/85 transition-all rounded-2xl"
                    value={formData.category}
                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                  >
                    <option value="Grain">{t.grain}</option>
                    <option value="Fruit">{t.fruit}</option>
                    <option value="Vegetable">{t.vegetable}</option>
                    <option value="Livestock">{t.livestock}</option>
                  </select>
                </div>

                <div className="form-control w-full col-span-1 sm:col-span-2">
                  <label className="label pl-1 py-1">
                    <span className="label-text font-bold text-sm sm:text-base flex items-center gap-2 text-base-content/80">
                      <ArchiveBoxIcon className="w-4 h-4 sm:w-5 sm:h-5 text-info" /> {t.image}
                    </span>
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    className="file-input file-input-md sm:file-input-lg w-full bg-base-100/55 backdrop-blur-sm border-base-content/10 focus:border-info focus:bg-base-100/85 transition-all rounded-2xl"
                    onChange={e => setFormData({ ...formData, imageFile: e.target.files?.[0] ?? null })}
                  />
                  {imagePreviewUrl ? (
                    <div className="relative mt-3 w-full h-40 sm:h-56 overflow-hidden rounded-2xl border border-base-content/10">
                      <Image src={imagePreviewUrl} alt="preview" fill className="object-cover" unoptimized />
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Mint button */}
              <div className="shrink-0 pt-4 sm:pt-5 flex lg:justify-end">
                <button
                  className={`btn btn-primary btn-md sm:btn-lg w-full lg:w-auto rounded-2xl px-6 sm:px-10 shadow-lg shadow-primary/25 hover:shadow-primary/45 transition-all border-none bg-gradient-to-r from-primary to-accent text-primary-content font-bold tracking-wide ${loading ? "loading" : ""}`}
                  onClick={handleMint}
                  disabled={loading}
                >
                  {loading ? (
                    t.registering
                  ) : (
                    <span className="flex items-center gap-2">
                      {t.mint}
                      <SparklesIcon className="w-5 h-5" />
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* ── My Holdings card ── */}
            <div className="glass-card rounded-[2rem] lg:rounded-[2.5rem] border border-white/10 bg-base-100/45 backdrop-blur-xl p-5 sm:p-8 md:p-10 shadow-2xl shadow-primary/5 flex flex-col lg:min-h-0 lg:col-span-7 relative overflow-hidden">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-secondary/10 via-transparent to-transparent" />
              <div className="shrink-0 flex items-center justify-between gap-4 pb-4 border-b border-base-content/10">
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-2xl font-bold tracking-tight truncate">{t.myProductsTitle}</h2>
                  <p className="text-sm sm:text-base opacity-60">{t.myProductsDesc}</p>
                </div>
              </div>
              <div className="pt-4 lg:flex-1 lg:min-h-0 lg:overflow-y-auto pr-1">
                <MyHoldings />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Traceability;
