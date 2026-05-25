import { wagmiConnectors } from "./wagmiConnectors";
import { Chain, createClient, fallback, http } from "viem";
import { localhost, mainnet } from "viem/chains";
import { createConfig, createStorage } from "wagmi";
import scaffoldConfig, { DEFAULT_ALCHEMY_API_KEY, ScaffoldConfig } from "~~/scaffold.config";
import { getAlchemyHttpUrl } from "~~/utils/scaffold-eth";

// Polyfill for indexedDB in SSR to prevent ReferenceError
if (typeof window === "undefined") {
  const globalAny: any = global;
  if (!globalAny.indexedDB) {
    globalAny.indexedDB = {
      open: () => ({
        result: {
          createObjectStore: () => {},
          transaction: () => ({
            objectStore: () => ({
              get: () => ({
                onsuccess: () => {},
                result: null,
              }),
              put: () => ({
                onsuccess: () => {},
              }),
            }),
          }),
        },
        onupgradeneeded: () => {},
        onsuccess: () => {},
        onerror: () => {},
      }),
    };
  }
}

const { targetNetworks } = scaffoldConfig;

const isPlaceholderAlchemyKey =
  scaffoldConfig.alchemyApiKey === "your_alchemy_api_key_here" || scaffoldConfig.alchemyApiKey === DEFAULT_ALCHEMY_API_KEY || scaffoldConfig.alchemyApiKey.trim().length === 0;

const shouldIncludeMainnet = !isPlaceholderAlchemyKey && Boolean(getAlchemyHttpUrl(mainnet.id));

const HTTP_TIMEOUT_MS = 100_000;

export const enabledChains = targetNetworks.find((network: Chain) => network.id === mainnet.id)
  ? targetNetworks
  : shouldIncludeMainnet
    ? ([...targetNetworks, mainnet] as const)
    : targetNetworks;

export const wagmiConfig = createConfig({
  chains: enabledChains,
  connectors: wagmiConnectors,
  ssr: true,
  client: ({ chain }) => {
    let rpcFallbacks = [http(undefined, { timeout: HTTP_TIMEOUT_MS })];
    const rpcOverrideUrl = (scaffoldConfig.rpcOverrides as ScaffoldConfig["rpcOverrides"])?.[chain.id];
    if (rpcOverrideUrl) {
      rpcFallbacks = [http(rpcOverrideUrl, { timeout: HTTP_TIMEOUT_MS }), http(undefined, { timeout: HTTP_TIMEOUT_MS })];
    } else {
      const alchemyHttpUrl = getAlchemyHttpUrl(chain.id);
      if (alchemyHttpUrl) {
        const isUsingDefaultKey = scaffoldConfig.alchemyApiKey === DEFAULT_ALCHEMY_API_KEY;
        rpcFallbacks = isUsingDefaultKey
          ? [http(undefined, { timeout: HTTP_TIMEOUT_MS }), http(alchemyHttpUrl, { timeout: HTTP_TIMEOUT_MS })]
          : [http(alchemyHttpUrl, { timeout: HTTP_TIMEOUT_MS }), http(undefined, { timeout: HTTP_TIMEOUT_MS })];
      }
    }
    return createClient({
      chain,
      transport: fallback(rpcFallbacks),
      ...(chain.id !== localhost.id ? { pollingInterval: scaffoldConfig.pollingInterval } : {}),
    });
  },
});
