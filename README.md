# 🌾 AgriFuture 2026

> **Web3 + AIoT Smart Agriculture Platform** — Blockchain traceability, AI crop disease diagnosis, 3D farm monitoring, and NFT marketplace in one monorepo.

---

## ✨ Core Features

| Module | Description |
|--------|-------------|
| 🔗 **Product Traceability** | Mint ERC-721 NFTs as agricultural digital passports; store immutable `TraceLog` on-chain with IPFS metadata |
| 🛒 **NFT Marketplace** | Buy / sell / offer on agricultural NFTs with Offer-Escrow mechanism and ReentrancyGuard |
| 🏷️ **Blind Auction** | Commit-Reveal two-phase auction for fair price discovery |
| 🤖 **AI Disease Detection** | Dual-engine: TensorFlow Lite (local) + Gemini 1.5 Flash (cloud fallback) for paddy, sugarcane & general crops |
| 🗺️ **Supply Chain Map** | SVG China map with real on-chain origin data and animated flow lines |
| 🌿 **Carbon Credit System** | On-chain leaderboard aggregating wallet mint & trace activity into carbon points |
| 📊 **3D Farm Dashboard** | Standalone Vue 3 + Three.js + ECharts IoT monitoring panel |
| 🔍 **Block Explorer** | Built-in explorer for local Hardhat chain and Sepolia testnet |

---

## 🏗️ Tech Stack

| Layer | Technologies |
|-------|-------------|
| **Main Frontend** | Next.js 15, React 19, TypeScript, TailwindCSS 4, DaisyUI 5 |
| **Web3** | wagmi 2, viem 2, RainbowKit 2 |
| **Smart Contracts** | Solidity 0.8.20, Hardhat, OpenZeppelin 5 |
| **Storage** | IPFS (kubo-rpc-client + Pinata) |
| **3D Dashboard** | Vue 3, Vite, Three.js, ECharts, Axios |
| **AI Backend** | Flask, TensorFlow Lite, Google Gemini 1.5 Flash |
| **Database / Auth** | MongoDB, JWT (jose), bcryptjs, Nodemailer |
| **State Management** | Zustand |
| **Package Manager** | Yarn 3 (Workspaces Monorepo) |

---

## 📁 Project Structure

```
AgriFuture2026/
├── packages/
│   ├── nextjs/          # Main frontend (Next.js 15)
│   │   ├── app/         # App Router pages
│   │   ├── components/  # Shared UI components
│   │   ├── hooks/       # Custom React hooks (scaffold-eth)
│   │   ├── services/    # Zustand store, MongoDB, Web3 helpers
│   │   └── utils/       # Auth, IPFS, scaffold utilities
│   ├── hardhat/         # Smart contracts & deployment
│   │   └── contracts/
│   │       ├── AgriProduct.sol      # ERC-721 traceability NFT
│   │       ├── NFTMarketplace.sol   # Marketplace with Offer/Escrow
│   │       └── BlindAuction.sol     # Commit-Reveal auction
│   └── disease-api/     # Flask AI inference service
│       ├── app.py
│       └── models/      # TFLite model files
└── dashboard/           # 3D farm monitoring panel (Vue 3 + Three.js)
```

---

## 🚀 Quick Start

### Prerequisites

- Node.js ≥ 20.18
- Yarn 3 (`corepack enable`)
- Python 3.9+ (for AI service)
- MongoDB (local or Atlas, for auth features)

---

### Step 1 — Install Dependencies

```bash
# Root (Next.js + Hardhat)
yarn install

# 3D Dashboard
yarn dashboard:install
```

---

### Step 2 — Configure Environment Variables

**`packages/nextjs/.env.local`** (copy from `.env.example`):

```env
NEXT_PUBLIC_ALCHEMY_API_KEY=        # Optional, for Sepolia
NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID=

NEXT_PUBLIC_MONITOR_DASHBOARD_URL=http://localhost:5173

# Pinata IPFS — https://app.pinata.cloud/keys
PINATA_API_KEY=
PINATA_SECRET_API_KEY=

# Flask AI service endpoints (default: local port 5005)
DISEASE_GENERAL_RICH_URL=http://127.0.0.1:5005
DISEASE_GENERAL_SIMPLE_URL=http://127.0.0.1:5005
DISEASE_PADDY_URL=http://127.0.0.1:5005
DISEASE_SUGARCANE_URL=http://127.0.0.1:5005

# MongoDB + JWT auth
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=agrifuture
JWT_SECRET=your_jwt_secret_here

# SMTP (optional, for login email notifications)
SMTP_HOST=smtp.qq.com
SMTP_PORT=465
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
```

**`packages/hardhat/.env`** (copy from `.env.example`):

```env
ALCHEMY_API_KEY=          # Optional, for Sepolia deployment
SEPOLIA_RPC_URL=          # Optional override
ETHERSCAN_V2_API_KEY=     # Optional, for contract verification
```

**`packages/disease-api/.env`**:

```env
GEMINI_API_KEY=           # Required for /general_rich (Gemini engine)
```

---

### Step 3 — Start All Services

Open **4 terminals** and run each command:

```bash
# Terminal 1 — Local Hardhat blockchain
yarn chain

# Terminal 2 — Deploy smart contracts
yarn deploy

# Terminal 3 — Next.js frontend  (http://localhost:3000)
yarn start

# Terminal 4 — Flask AI service  (http://localhost:5005)
# Python venv is created and dependencies installed automatically on first run
yarn disease:api
```

```bash
# Terminal 5 (optional) — 3D Dashboard  (http://localhost:5173)
yarn dashboard
```

> **Windows one-click:** run `start-dev.ps1` in PowerShell.

---

### Deploy to Sepolia Testnet

```bash
# Generate or import a deployer wallet first
yarn account:generate

# Deploy
yarn deploy:sepolia
```

---

## 🤖 AI Disease Detection API

The Flask service runs on `http://127.0.0.1:5005` and exposes:

| Endpoint | Description |
|----------|-------------|
| `GET /health` | Health check |
| `POST /submit_paddy` | Rice disease (TFLite) |
| `POST /submit_sugarcane` | Sugarcane disease (TFLite) |
| `POST /submit_ai` | General crop — Gemini 1.5 Flash engine |
| `POST /predict` | General crop — TFLite simple engine |

Both `multipart/form-data` (field: `image`) and `application/json` (`{ "image": "base64..." }`) are supported.

---

## 📜 Smart Contracts

| Contract | Description |
|----------|-------------|
| `AgriProduct.sol` | ERC-721 NFT with on-chain `ProductInfo` + `TraceLog[]`; metadata stored on IPFS |
| `NFTMarketplace.sol` | Full marketplace: list / buy / offer / accept-offer; ETH escrow + `ReentrancyGuard`; 2.5% platform fee |
| `BlindAuction.sol` | Commit-Reveal auction: hash commitment phase → reveal phase → finalize; supports multiple bids per bidder |

---

## 📄 License

[MIT](./LICENCE)
