import { NextRequest, NextResponse } from "next/server";
import { createPublicClient, http } from "viem";
import { hardhat, localhost, sepolia } from "viem/chains";
import scaffoldConfig from "~~/scaffold.config";
import { getAgriProductAddress } from "~~/utils/agriProductAddress";
import { getAlchemyHttpUrl } from "~~/utils/scaffold-eth/networks";

function createMetadataClient(chainId: number) {
  if (chainId === sepolia.id) {
    const rpc =
      (scaffoldConfig.rpcOverrides as Record<number, string> | undefined)?.[sepolia.id] ??
      getAlchemyHttpUrl(sepolia.id) ??
      "https://1rpc.io/sepolia";
    return createPublicClient({ chain: sepolia, transport: http(rpc) });
  }
  const rpcMap = scaffoldConfig.rpcOverrides as Record<number, string> | undefined;
  const rpc = rpcMap?.[hardhat.id] ?? rpcMap?.[localhost.id] ?? "http://127.0.0.1:8888";
  return createPublicClient({ chain: hardhat, transport: http(rpc) });
}

function resolveChainId(request: NextRequest): number {
  const q = request.nextUrl.searchParams.get("chainId");
  if (q) {
    const n = parseInt(q, 10);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return sepolia.id;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ tokenId: string }> }
) {
  try {
    const { tokenId } = await params;

    if (!tokenId) {
      return NextResponse.json({ error: "Token ID is required" }, { status: 400 });
    }

    const chainId = resolveChainId(request);

    const agriProductAddress =
      (process.env.NEXT_PUBLIC_AGRI_PRODUCT_ADDRESS as `0x${string}` | undefined) ?? getAgriProductAddress(chainId);
    if (!agriProductAddress) {
      return NextResponse.json({ error: "AgriProduct address is not configured for this chain" }, { status: 500 });
    }

    const publicClient = createMetadataClient(chainId);

    const tokenURI = await publicClient.readContract({
      address: agriProductAddress,
      abi: [
        {
          inputs: [{ name: "tokenId", type: "uint256" }],
          name: "tokenURI",
          outputs: [{ name: "", type: "string" }],
          stateMutability: "view",
          type: "function",
        },
      ],
      functionName: "tokenURI",
      args: [BigInt(tokenId)],
    });

    if (!tokenURI) {
      return NextResponse.json({ error: "Token URI not found" }, { status: 404 });
    }

    let metadataUrl = tokenURI as string;
    if (metadataUrl.startsWith("ipfs://")) {
      metadataUrl = metadataUrl.replace("ipfs://", "https://gateway.pinata.cloud/ipfs/");
    }

    const metadataResponse = await fetch(metadataUrl);
    if (!metadataResponse.ok) {
      return NextResponse.json({ error: "Failed to fetch metadata" }, { status: 500 });
    }

    const metadata = await metadataResponse.json();

    if (metadata.image && metadata.image.startsWith("ipfs://")) {
      metadata.image = metadata.image.replace("ipfs://", "https://gateway.pinata.cloud/ipfs/");
    }

    return NextResponse.json(metadata);
  } catch (error) {
    console.error("Error fetching NFT metadata:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
