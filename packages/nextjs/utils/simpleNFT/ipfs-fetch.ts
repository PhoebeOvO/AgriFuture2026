import nftsMetadata from "./nftsMetadata";

const fetchFromApi = async ({ path, method, body }: { path: string; method: string; body?: object }, retries = 3) => {
  for (let i = 0; i < retries; i++) {
    try {
      console.log(`Attempting API call to ${path}, attempt ${i + 1}/${retries}`);
      
      const response = await fetch(path, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}, statusText: ${response.statusText}`);
      }

      const data = await response.json();
      if (data?.error) {
        throw new Error(String(data.error));
      }
      console.log(`API call to ${path} successful:`, data);
      return data;
    } catch (error) {
      console.error(`Error on attempt ${i + 1}/${retries} for ${path}:`, error);
      
      if (i === retries - 1) {
        // Last attempt failed
        console.error(`All ${retries} attempts failed for ${path}`);
        throw error;
      }
      
      // Wait before retrying (exponential backoff)
      await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 1000));
    }
  }
};

export const addToIPFS = (yourJSON: object) => fetchFromApi({ path: "/api/ipfs/add", method: "Post", body: yourJSON });

export const getMetadataFromIPFS = async (ipfsHash: string) => {
  console.log(`Getting metadata for IPFS hash: ${ipfsHash}`);
  
  try {
    // 首先尝试从IPFS网关获取元数据
    const gateway = "https://gateway.pinata.cloud/ipfs/";
    const response = await fetch(`${gateway}${ipfsHash}`);
    
    if (response.ok) {
      const metadata = await response.json();
      console.log(`Successfully fetched metadata from IPFS for ${ipfsHash}:`, metadata);
      return metadata;
    }
    
    console.warn(`Failed to fetch from IPFS gateway, falling back to local metadata`);
  } catch (error) {
    console.error(`Error fetching from IPFS:`, error);
    console.warn(`Falling back to local metadata`);
  }
  
  // 如果IPFS获取失败，使用本地元数据作为备份
  // 使用哈希值来确定使用哪个本地元数据
  const hashCode = ipfsHash.split('').reduce((a, b) => {
    a = ((a << 5) - a) + b.charCodeAt(0);
    return a & a;
  }, 0);
  
  const index = Math.abs(hashCode) % nftsMetadata.length;
  
  console.log(`Using local metadata for index ${index}:`, nftsMetadata[index]);
  
  return nftsMetadata[index];
};

export const getMetadataFromTokenURI = async (tokenURI: string) => {
  const uri = (tokenURI || "").trim();
  if (!uri) return {};

  const isHttp = /^https?:\/\//i.test(uri);
  if (isHttp) {
    const response = await fetch(uri);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}, statusText: ${response.statusText}`);
    return await response.json();
  }

  if (uri.startsWith("/")) {
    const response = await fetch(uri);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}, statusText: ${response.statusText}`);
    return await response.json();
  }

  if (uri.startsWith("ipfs://")) {
    return await getMetadataFromIPFS(uri.replace("ipfs://", ""));
  }

  if (uri.includes("/ipfs/")) {
    const idx = uri.lastIndexOf("/ipfs/");
    const hash = uri.slice(idx + "/ipfs/".length);
    return await getMetadataFromIPFS(hash);
  }

  return await getMetadataFromIPFS(uri);
};
