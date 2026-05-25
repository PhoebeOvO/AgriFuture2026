"use client";

import React, { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { hardhat } from "viem/chains";
import { Bars3Icon, HomeIcon, ShoppingBagIcon, EyeIcon, SignalIcon, GlobeAltIcon, BellAlertIcon, DocumentChartBarIcon, SparklesIcon } from "@heroicons/react/24/outline";
import { CubeTransparentIcon } from "@heroicons/react/24/outline";
import { AuthHeader } from "~~/components/AuthHeader";
import { useAuthUser } from "~~/components/AuthUserProvider";
import { useLanguage } from "~~/components/LanguageProvider";
import { isNavHrefVisibleForRole } from "~~/utils/auth/navByRole";
import { FaucetButton, RainbowKitCustomConnectButton } from "~~/components/scaffold-eth";
import { useOutsideClick, useTargetNetwork } from "~~/hooks/scaffold-eth";

type HeaderMenuLink = {
  label: string;
  href: string;
  icon?: React.ReactNode;
};

export const menuLinks: HeaderMenuLink[] = [
  {
    label: "Home",
    href: "/",
    icon: <HomeIcon className="h-4 w-4" />,
  },
  {
    label: "Traceability",
    href: "/traceability",
    icon: <CubeTransparentIcon className="h-4 w-4" />,
  },
  {
    label: "AI Diagnosis",
    href: "/disease",
    icon: <EyeIcon className="h-4 w-4" />,
  },
   {
    label: "Marketplace",
    href: "/marketplace",
    icon: <ShoppingBagIcon className="h-4 w-4" />,
  },
  {
    label: "Farm Center",
    href: "/farm-center",
    icon: <SignalIcon className="h-4 w-4" />,
  },
  {
    label: "Supply Chain",
    href: "/supply-chain",
    icon: <GlobeAltIcon className="h-4 w-4" />,
  },
  {
    label: "Alerts",
    href: "/alerts",
    icon: <BellAlertIcon className="h-4 w-4" />,
  },
  {
    label: "DNA Report",
    href: "/dna",
    icon: <DocumentChartBarIcon className="h-4 w-4" />,
  },
  {
    label: "Carbon",
    href: "/carbon",
    icon: <SparklesIcon className="h-4 w-4" />,
  },
];

export const HeaderMenuLinks = () => {
  const pathname = usePathname();
  const { language } = useLanguage();
  const { user } = useAuthUser();
  const role = user?.role;
  const labelMap: Record<string, { en: string; zh: string }> = {
    Home: { en: "Home", zh: "首页" },
    Traceability: { en: "Traceability", zh: "溯源" },
    "AI Diagnosis": { en: "AI Diagnosis", zh: "AI 诊断" },
    Marketplace: { en: "Marketplace", zh: "市场" },
    "Farm Center": { en: "Farm Center", zh: "农场中心" },
    "Supply Chain": { en: "Supply Chain", zh: "供应链" },
    Alerts: { en: "Alerts", zh: "预警中心" },
    "DNA Report": { en: "DNA Report", zh: "品质报告" },
    Carbon: { en: "Carbon", zh: "碳积分" },
  };

  const links = menuLinks.filter(({ href }) => isNavHrefVisibleForRole(href, role));

  return (
    <>
      {links.map(({ label, href, icon }) => {
        const isActive = pathname === href;
        const localizedLabel = labelMap[label]?.[language] ?? label;
        return (
          <li key={href}>
            <Link
              href={href}
              passHref
              className={`${
                isActive
                  ? "bg-gradient-to-r from-primary to-secondary text-primary-content shadow-lg shadow-primary/20"
                  : "hover:bg-base-200/50 hover:text-primary"
              } py-2 px-4 text-sm rounded-full gap-2 grid grid-flow-col transition-all duration-300`}
            >
              {icon}
              <span>{localizedLabel}</span>
            </Link>
          </li>
        );
      })}
    </>
  );
};

/**
 * Site header
 */
export const Header = () => {
  const { targetNetwork } = useTargetNetwork();
  const isLocalNetwork = targetNetwork.id === hardhat.id;
  const { language, toggleLanguage } = useLanguage();

  const burgerMenuRef = useRef<HTMLDetailsElement>(null);
  useOutsideClick(burgerMenuRef, () => {
    burgerMenuRef?.current?.removeAttribute("open");
  });

  return (
    <div className="sticky top-0 z-50 px-4 pt-4 pb-2">
      <div className="navbar glass-card min-h-0 shrink-0 justify-between shadow-lg rounded-full px-4 sm:px-6">
        <div className="navbar-start w-auto lg:w-1/2">
          <details className="dropdown" ref={burgerMenuRef}>
            <summary className="ml-1 btn btn-ghost lg:hidden hover:bg-transparent">
              <Bars3Icon className="h-1/2" />
            </summary>
            <ul
              className="menu menu-compact dropdown-content mt-3 p-2 shadow-xl bg-base-100/90 backdrop-blur-md rounded-2xl w-52 border border-base-content/5"
              onClick={() => {
                burgerMenuRef?.current?.removeAttribute("open");
              }}
            >
              <HeaderMenuLinks />
            </ul>
          </details>
          <Link href="/" passHref className="hidden lg:flex items-center gap-2 ml-2 mr-6 shrink-0 group">
            <div className="flex relative w-8 h-8 group-hover:scale-110 transition-transform duration-300">
              <Image alt="AgriFuture Logo" className="cursor-pointer" fill src="/logo.svg" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold leading-tight text-xl tracking-tight dreamy-gradient-text">AgriFuture</span>
              <span className="text-[10px] opacity-60 uppercase tracking-widest">
                {language === "zh" ? "Web3 生态" : "Web3 Ecosystem"}
              </span>
            </div>
          </Link>
          <ul className="hidden lg:flex lg:flex-nowrap menu menu-horizontal px-1 gap-2">
            <HeaderMenuLinks />
          </ul>
        </div>
        <div className="navbar-end grow mr-2 gap-2 flex-nowrap">
          <AuthHeader />
          <button type="button" className="btn btn-ghost btn-sm rounded-full" onClick={toggleLanguage}>
            {language === "zh" ? "EN" : "中文"}
          </button>
          <RainbowKitCustomConnectButton />
          {isLocalNetwork && <FaucetButton />}
        </div>
      </div>
    </div>
  );
};
