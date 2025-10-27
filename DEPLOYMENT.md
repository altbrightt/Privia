# 🚀 Privia Deployment Guide

> Complete deployment instructions for Privia on Ethereum Sepolia

## Table of Contents
- [Prerequisites](#prerequisites)
- [Environment Setup](#environment-setup)
- [Smart Contract Deployment](#smart-contract-deployment)
- [Frontend Deployment](#frontend-deployment)
- [Configuration](#configuration)
- [Verification](#verification)
- [Troubleshooting](#troubleshooting)

## Prerequisites

### Required Tools

```bash
# Node.js (v18 or higher)
node --version  # Should be >= 18.0.0

# npm or yarn
npm --version   # Should be >= 9.0.0

# Git
git --version
```

### Required Accounts

1. **Ethereum Wallet**
   - MetaMask or similar Web3 wallet
   - Funded with Sepolia ETH (get from [Sepolia Faucet](https://sepoliafaucet.com/))
   - Export private key for deployment

2. **Infura/Alchemy Account** (Optional but recommended)
   - Sign up at [Infura](https://infura.io/) or [Alchemy](https://alchemy.com/)
   - Create a new project
   - Get your API key

3. **Etherscan Account** (Optional, for verification)
   - Sign up at [Etherscan](https://etherscan.io/)
   - Get API key from account settings

## Environment Setup

### 1. Clone Repository

```bash
git clone <your-repo-url>
cd saver
```

### 2. Install Dependencies

```bash
# Install root dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### 3. Configure Environment Variables

#### Root `.env` File

Create `.env` in the project root:

```bash
cp .env.example .env
```

Edit `.env`:

```env
# Deployment Private Key (DO NOT COMMIT!)
PRIVATE_KEY=your_wallet_private_key_here

# RPC URLs
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY
# Or use Alchemy: https://eth-sepolia.g.alchemy.com/v2/YOUR_ALCHEMY_KEY

# Etherscan API Key (for contract verification)
ETHERSCAN_API_KEY=your_etherscan_api_key_here

# Optional: Custom gas settings
GAS_PRICE=20
GAS_LIMIT=8000000
```

#### Frontend `.env` File

Create `frontend/.env`:

```bash
cd frontend
cp .env.example .env
```

Edit `frontend/.env`:

```env
# Contract Address (will be filled after deployment)
VITE_SECURECHAT_CONTRACT_ADDRESS=

# Network Configuration
VITE_CHAIN_ID=11155111
VITE_CHAIN_NAME=Sepolia

# Optional: Custom RPC
VITE_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY
```

## Smart Contract Deployment

### 1. Compile Contract

```bash
npx hardhat compile
```

Expected output:
```
Compiled 1 Solidity file successfully
```

### 2. Run Tests (Optional but Recommended)

```bash
npx hardhat test
```

### 3. Deploy to Sepolia

```bash
npx hardhat run scripts/deploySecureChat.js --network sepolia
```

Expected output:
```
Deploying SecureChat contract...
SecureChat deployed to: 0x1234567890abcdef1234567890abcdef12345678
Deployment transaction: 0xabcdef...
Gas used: 3,456,789
```

**⚠️ IMPORTANT: Save the contract address!**

### 4. Verify Contract on Etherscan (Optional)

```bash
npx hardhat verify --network sepolia <CONTRACT_ADDRESS>
```

Example:
```bash
npx hardhat verify --network sepolia 0x1234567890abcdef1234567890abcdef12345678
```

### 5. Update Frontend Configuration

Edit `frontend/.env`:
```env
VITE_SECURECHAT_CONTRACT_ADDRESS=0x1234567890abcdef1234567890abcdef12345678
```

## Frontend Deployment

### Option 1: Local Development

```bash
cd frontend
npm run dev
```

Access at: `http://localhost:5173`

### Option 2: Production Build

```bash
cd frontend

# Build for production
npm run build

# Preview production build locally
npm run preview
```

### Option 3: Deploy to Vercel

#### Using Vercel CLI

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
cd frontend
vercel

# Follow prompts:
# - Set up and deploy? Yes
# - Which scope? Your account
# - Link to existing project? No
# - Project name? privia
# - Directory? ./
# - Override settings? No
```

#### Using Vercel Dashboard

1. Go to [vercel.com](https://vercel.com)
2. Click "New Project"
3. Import your Git repository
4. Configure:
   - **Framework Preset**: Vite
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Add Environment Variables:
   ```
   VITE_SECURECHAT_CONTRACT_ADDRESS=0x...
   VITE_CHAIN_ID=11155111
   ```
6. Click "Deploy"

### Option 4: Deploy to Netlify

```bash
cd frontend

# Install Netlify CLI
npm install -g netlify-cli

# Build
npm run build

# Deploy
netlify deploy --prod --dir=dist
```

Or use Netlify Dashboard:
1. Go to [netlify.com](https://netlify.com)
2. Drag and drop the `frontend/dist` folder
3. Configure environment variables in site settings

### Option 5: Deploy to GitHub Pages

Add to `frontend/vite.config.ts`:
```typescript
export default defineConfig({
  base: '/privia/', // Replace with your repo name
  // ... rest of config
})
```

Deploy:
```bash
cd frontend
npm run build

# Install gh-pages
npm install -D gh-pages

# Add to package.json scripts:
# "deploy": "gh-pages -d dist"

npm run deploy
```

## Configuration

### Network Configuration

Edit `hardhat.config.js`:

```javascript
module.exports = {
  solidity: "0.8.24",
  networks: {
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL,
      accounts: [process.env.PRIVATE_KEY],
      chainId: 11155111,
      gasPrice: 20000000000, // 20 gwei
    },
    // Add other networks as needed
    mainnet: {
      url: process.env.MAINNET_RPC_URL,
      accounts: [process.env.PRIVATE_KEY],
      chainId: 1,
    }
  },
  etherscan: {
    apiKey: process.env.ETHERSCAN_API_KEY
  }
};
```

### Frontend Configuration

Edit `frontend/src/config/wagmi.ts`:

```typescript
import { sepolia } from 'wagmi/chains';

export const chains = [sepolia] as const;

export const projectId = 'YOUR_WALLETCONNECT_PROJECT_ID';

export const config = createConfig({
  chains,
  transports: {
    [sepolia.id]: http(import.meta.env.VITE_RPC_URL || sepolia.rpcUrls.default.http[0])
  },
  // ... rest of config
});
```

## Verification

### 1. Verify Contract Deployment

```bash
# Check contract on Etherscan
https://sepolia.etherscan.io/address/<CONTRACT_ADDRESS>

# Verify contract is deployed
npx hardhat console --network sepolia
```

In console:
```javascript
const SecureChat = await ethers.getContractFactory("SecureChat");
const contract = await SecureChat.attach("YOUR_CONTRACT_ADDRESS");
await contract.meetingCount(); // Should return 0n initially
```

### 2. Test Contract Functions

Create a test meeting:
```javascript
const tx = await contract.createInstantMeeting(
  "Test Meeting",
  0, // MeetingType.Public
  false // requiresApproval
);
await tx.wait();

const meetingCount = await contract.meetingCount();
console.log("Meeting count:", meetingCount.toString()); // Should be 1
```

### 3. Verify Frontend Connection

1. Open frontend in browser
2. Connect wallet
3. Check console for any errors
4. Try creating a meeting
5. Verify transaction on Etherscan

## Post-Deployment Checklist

- [ ] Contract deployed successfully
- [ ] Contract verified on Etherscan
- [ ] Contract address added to frontend `.env`
- [ ] Frontend builds without errors
- [ ] Wallet connects successfully
- [ ] Can create meetings
- [ ] Can send messages
- [ ] Messages encrypt/decrypt correctly
- [ ] All features working as expected

## Troubleshooting

### Common Issues

#### 1. Deployment Fails: "Insufficient Funds"

**Solution:**
- Get more Sepolia ETH from faucet
- Check wallet balance: `npx hardhat console --network sepolia`
  ```javascript
  const balance = await ethers.provider.getBalance("YOUR_ADDRESS");
  console.log(ethers.formatEther(balance));
  ```

#### 2. Contract Verification Fails

**Solution:**
- Ensure Etherscan API key is correct
- Wait a few minutes after deployment
- Try manual verification on Etherscan:
  1. Go to contract page
  2. Click "Contract" tab
  3. Click "Verify and Publish"
  4. Select compiler version: 0.8.24
  5. Paste contract code

#### 3. Frontend Can't Connect to Contract

**Solution:**
- Check contract address in `.env`
- Verify network (should be Sepolia)
- Check browser console for errors
- Ensure wallet is on Sepolia network
- Clear browser cache and reload

#### 4. "Invalid Address" Error

**Solution:**
- Verify contract address format (0x...)
- Check address is correct in `.env`
- Ensure no extra spaces or quotes

#### 5. Transactions Failing

**Solution:**
- Check gas settings in wallet
- Ensure sufficient ETH for gas
- Verify contract is not paused
- Check function parameters are correct

#### 6. FHE Encryption Errors

**Solution:**
- Ensure fhevmjs is installed: `npm list fhevmjs`
- Check Zama gateway is accessible
- Verify contract supports FHE operations
- Clear browser cache

#### 7. Build Errors

**Solution:**
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install

# Frontend
cd frontend
rm -rf node_modules package-lock.json dist
npm install
npm run build
```

### Getting Help

- **Contract Issues**: Check [Hardhat docs](https://hardhat.org/docs)
- **FHE Issues**: See [Zama docs](https://docs.zama.ai/)
- **Frontend Issues**: Check [Vite docs](https://vitejs.dev/)
- **Web3 Issues**: See [Wagmi docs](https://wagmi.sh/)

## Security Best Practices

### For Production Deployment

1. **Never commit private keys**
   - Use `.gitignore` for `.env` files
   - Use environment variables in CI/CD

2. **Use hardware wallet for mainnet**
   - Ledger or Trezor recommended
   - Never use hot wallets for large amounts

3. **Enable contract verification**
   - Verify on Etherscan
   - Make source code public

4. **Set up monitoring**
   - Monitor contract events
   - Set up alerts for unusual activity

5. **Implement rate limiting**
   - Prevent spam/abuse
   - Add cooldown periods

6. **Regular security audits**
   - Get contract audited before mainnet
   - Regular code reviews

## Maintenance

### Updating Contract

If you need to update the contract:

1. Deploy new version
2. Update frontend `.env` with new address
3. Migrate data if needed
4. Notify users of new contract

### Updating Frontend

```bash
cd frontend
git pull
npm install
npm run build
# Deploy updated build
```

### Monitoring

Check contract activity:
```bash
# View recent transactions
https://sepolia.etherscan.io/address/<CONTRACT_ADDRESS>

# Check event logs
npx hardhat console --network sepolia
const contract = await ethers.getContractAt("SecureChat", "ADDRESS");
const filter = contract.filters.MeetingCreated();
const events = await contract.queryFilter(filter);
console.log(events);
```

## Cost Estimates

### Deployment Costs (Sepolia)

- Contract Deployment: ~3-4M gas (~0.06-0.08 ETH on mainnet)
- Create Meeting: ~200k gas
- Send Message: ~150k gas
- Join Meeting: ~100k gas

**Note**: Sepolia is free (testnet ETH), but plan for mainnet costs

## Next Steps

After successful deployment:

1. Test all features thoroughly
2. Share with beta users
3. Gather feedback
4. Monitor for issues
5. Plan mainnet deployment

---

**For architecture details, see [ARCHITECTURE.md](./ARCHITECTURE.md)**  
**For user instructions, see [USER_GUIDE.md](./USER_GUIDE.md)**
