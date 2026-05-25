export interface NFTMetaData {
  name?: string;
  description?: string;
  image?: string;
  attributes?: Array<{ trait_type?: string; value?: string }>;
}

export interface Collectible extends Partial<NFTMetaData> {
  id: number;
  uri: string;
  owner: string;
  productName?: string;
  batchId?: string;
  origin?: string;
  harvestDate?: bigint;
  category?: string;
  imageHash?: `0x${string}`;
}

export interface ListingWithId {
  listingId: bigint;
  tokenId: bigint;
  nftContract: `0x${string}`;
  seller: `0x${string}`;
  price: bigint;
  active: boolean;
}

export interface MyListingItem extends ListingWithId {
  metadata?: NFTMetaData;
  productName?: string;
  batchId?: string;
  origin?: string;
  harvestDate?: bigint;
  category?: string;
}
