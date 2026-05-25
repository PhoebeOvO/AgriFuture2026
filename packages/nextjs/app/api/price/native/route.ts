import scaffoldConfig from "~~/scaffold.config";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const chainIdRaw = url.searchParams.get("chainId");
    const chainId = chainIdRaw ? Number(chainIdRaw) : undefined;

    const targetNetwork =
      typeof chainId === "number" && !Number.isNaN(chainId)
        ? scaffoldConfig.targetNetworks.find(n => n.id === chainId)
        : scaffoldConfig.targetNetworks[0];

    if (!targetNetwork) return Response.json({ price: 0 });

    if (targetNetwork.id === 1337 || targetNetwork.id === 31337 || targetNetwork.id === 1338) {
      return Response.json(
        { price: 0 },
        {
          headers: {
            "Cache-Control": "public, max-age=30, stale-while-revalidate=300",
          },
        },
      );
    }

    const { fetchPriceFromUniswap } = await import("~~/utils/scaffold-eth/fetchPriceFromUniswap");
    const price = await fetchPriceFromUniswap(targetNetwork);
    return Response.json(
      { price },
      {
        headers: {
          "Cache-Control": "public, max-age=30, stale-while-revalidate=300",
        },
      },
    );
  } catch (e: any) {
    const msg = String(e?.message ?? "Failed to fetch price");
    return Response.json({ error: msg }, { status: 500 });
  }
}
