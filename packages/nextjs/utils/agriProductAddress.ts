import deployedContracts from "~~/contracts/deployedContracts";

/** AgriProduct address for the given chain (handles 1337 ↔ 31337 alias). */
export function getAgriProductAddress(chainId: number): `0x${string}` | undefined {
  const dc = deployedContracts as Record<number, { AgriProduct?: { address: string } } | undefined>;
  const direct = dc[chainId]?.AgriProduct?.address;
  if (direct) return direct as `0x${string}`;
  if (chainId === 31337 && dc[1337]?.AgriProduct?.address) return dc[1337].AgriProduct.address as `0x${string}`;
  if (chainId === 1337 && dc[31337]?.AgriProduct?.address) return dc[31337].AgriProduct.address as `0x${string}`;
  return undefined;
}
