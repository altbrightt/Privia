# 📖 Privia User Guide

> Complete guide to using Privia for secure, encrypted meetings

## Table of Contents
- [Getting Started](#getting-started)
- [Creating Meetings](#creating-meetings)
- [Joining Meetings](#joining-meetings)
- [During a Meeting](#during-a-meeting)
- [Host Controls](#host-controls)
- [Encryption & Privacy](#encryption--privacy)
- [Tips & Best Practices](#tips--best-practices)
- [FAQ](#faq)

## Getting Started

### What is Privia?

Privia is a decentralized meeting platform that uses blockchain technology and Fully Homomorphic Encryption (FHE) to ensure your conversations remain completely private. Unlike traditional meeting apps, your messages are encrypted even when stored on the blockchain, and only authorized participants can decrypt them.

### Prerequisites

Before using Privia, you'll need:

1. **Web3 Wallet**
   - MetaMask (recommended)
   - WalletConnect-compatible wallet
   - Rainbow Wallet
   - Or any Ethereum wallet

2. **Sepolia ETH**
   - Small amount for gas fees
   - Get free testnet ETH from [Sepolia Faucet](https://sepoliafaucet.com/)

3. **Modern Web Browser**
   - Chrome, Firefox, Brave, or Edge
   - JavaScript enabled
   - Pop-ups allowed for wallet

### First Time Setup

#### Step 1: Install MetaMask

1. Go to [metamask.io](https://metamask.io/)
2. Click "Download"
3. Install browser extension
4. Create new wallet or import existing
5. **Save your seed phrase securely!**

#### Step 2: Add Sepolia Network

1. Open MetaMask
2. Click network dropdown (top)
3. Click "Add Network"
4. Select "Sepolia Test Network"
5. Or add manually:
   - **Network Name**: Sepolia
   - **RPC URL**: https://sepolia.infura.io/v3/...
   - **Chain ID**: 11155111
   - **Currency**: SepoliaETH

#### Step 3: Get Test ETH

1. Copy your wallet address
2. Go to [sepoliafaucet.com](https://sepoliafaucet.com/)
3. Paste address and request ETH
4. Wait for confirmation (~30 seconds)

#### Step 4: Connect to Privia

1. Visit Privia website
2. Click "Connect Wallet"
3. Select your wallet
4. Approve connection
5. You're ready! 🎉

## Creating Meetings

### Instant Meeting

Create a meeting that starts immediately:

1. **Click "Start Meeting"** on home page
2. **Enter meeting details:**
   - Title (e.g., "Team Standup")
   - Meeting type (Public/Private/Encrypted)
   - Approval requirement (optional)
3. **Click "Create Meeting"**
4. **Approve transaction** in wallet
5. **Wait for confirmation** (~15 seconds)
6. **Share meeting ID** with participants

**Meeting Types:**
- 🌐 **Public**: Anyone can join instantly
- 🔒 **Private**: Requires host approval
- 🔐 **Encrypted**: Fully encrypted with FHE

### Scheduled Meeting

Plan a meeting for later:

1. **Click "Schedule Meeting"**
2. **Enter details:**
   - Title
   - Date and time
   - Meeting type
   - Approval settings
3. **Click "Schedule"**
4. **Approve transaction**
5. **Note the meeting ID**
6. **Share with participants**

**Starting Scheduled Meeting:**
- Meeting appears in your list
- Click "Start Meeting" when ready
- Only host can start scheduled meetings

## Joining Meetings

### Join by Meeting ID

1. **Get meeting ID** from host
2. **Click "Join Meeting"** on home page
3. **Enter meeting ID**
4. **Click "Join"**
5. **Approve transaction**

**If approval required:**
- Wait in lobby
- Host will see your join request
- You'll be notified when approved

### Join from Meeting List

1. **View "Recent Meetings"** on home page
2. **Click meeting card**
3. **Click "Enter Meeting"**
4. **Start chatting!**

## During a Meeting

### Sending Messages

1. **Type message** in input box at bottom
2. **Press Enter** or click "Send"
3. **Watch progress modal:**
   - Preparing message data
   - Encrypting with Zama FHE
   - Submitting to blockchain
   - Confirming transaction
4. **Message appears** in chat

**Progress Tracking:**
- Visual progress bar shows encryption status
- Step-by-step breakdown displayed
- Success notification when complete

### Reading Messages

**Encrypted Messages:**
- Show as "🔒 Encrypted"
- Click "Decrypt" to read
- Requires blockchain transaction

**Decryption Process:**
1. Click "Decrypt" on message
2. Watch progress modal:
   - Requesting FHE access permission
   - Fetching encrypted data
   - Decrypting with Zama FHE
3. Message content revealed

**Bulk Decryption:**
- Click "Decrypt All" button
- Decrypts all encrypted messages
- Shows progress for each message
- More efficient than one-by-one

### Searching Messages

1. **Click search bar** at top
2. **Type search term**
3. **Results filter** in real-time
4. **Clear search** to see all messages

### Viewing Participants

1. **Click participants icon** (👥) in header
2. **Sidebar opens** showing:
   - Host (⭐)
   - Co-hosts (if any)
   - All participants
3. **Click again** to close

### Getting Help

1. **Click help icon** (❓) in header
2. **Read in-app guide** covering:
   - Sending messages
   - Decrypting messages
   - Viewing participants
   - Host controls
   - Privacy & security
3. **Click "Got it!"** to close

### Leaving Meeting

1. **Click "Leave"** button in header
2. **Confirm** in modal
3. **You're removed** from meeting

**Note:** If you're the host, leaving ends the meeting for everyone.

## Host Controls

### Accessing Host Panel

As host or co-host:
1. **Click settings icon** (⚙️) in header
2. **Settings panel** opens on right

### Managing Join Requests

**Viewing Pending Requests:**
1. Open settings panel
2. See "Pending Participants" section
3. Each request shows wallet address

**Approving Participants:**
1. Click "✓ Approve" next to participant
2. Approve transaction
3. Participant can now enter

**Rejecting Participants:**
1. Click "✗ Reject" next to participant
2. Approve transaction
3. Participant is denied access

### Adding Co-hosts

**Why Add Co-hosts?**
- Help manage large meetings
- Approve participants when you're busy
- Share hosting responsibilities

**How to Add:**
1. Open settings panel
2. Find "Add Co-host" section
3. Click "Add" next to participant
4. Approve transaction
5. They now have host powers

**Co-host Permissions:**
- ✅ Approve/reject participants
- ✅ Add other co-hosts
- ✅ End meeting
- ❌ Cannot transfer host role

### Ending Meeting

**For Everyone:**
1. Open settings panel
2. Click "End Meeting for All"
3. Confirm in modal
4. Approve transaction
5. Meeting ends for all participants

**Important:** This action cannot be undone!

## Encryption & Privacy

### How FHE Works

**Fully Homomorphic Encryption (FHE)** means:
- Messages encrypted on your device
- Stored encrypted on blockchain
- Remain encrypted until you decrypt
- Only authorized participants can decrypt
- Even blockchain validators can't read them

### Encryption Process

**When you send a message:**

1. **Client-side Encryption**
   - Message converted to number
   - Encrypted using Zama FHE
   - Zero-knowledge proof generated

2. **Blockchain Storage**
   - Encrypted data submitted
   - Stored in smart contract
   - Immutable and tamper-proof

3. **Access Control**
   - Only meeting participants can request access
   - Zama gateway verifies permissions
   - Decryption keys never exposed

### Privacy Guarantees

**What's Private:**
- ✅ Message content
- ✅ Who sent what message
- ✅ Message timestamps
- ✅ Participant list

**What's Public:**
- ⚠️ Meeting ID
- ⚠️ Meeting exists
- ⚠️ Number of messages
- ⚠️ Wallet addresses of participants

### Security Best Practices

1. **Protect Your Wallet**
   - Never share seed phrase
   - Use hardware wallet for mainnet
   - Enable 2FA where possible

2. **Verify Meeting ID**
   - Confirm ID with host
   - Don't join suspicious meetings
   - Check participant list

3. **Be Careful What You Share**
   - Don't share sensitive info in public meetings
   - Use private meetings for confidential topics
   - Remember: blockchain is permanent

4. **Keep Software Updated**
   - Update wallet regularly
   - Use latest browser version
   - Clear cache if issues occur

## Tips & Best Practices

### For Hosts

**Before Meeting:**
- ✅ Create meeting in advance
- ✅ Share ID with participants
- ✅ Test with co-host first
- ✅ Set appropriate meeting type

**During Meeting:**
- ✅ Approve participants promptly
- ✅ Add co-hosts for large meetings
- ✅ Monitor participant list
- ✅ End meeting when done

**After Meeting:**
- ✅ End meeting properly
- ✅ Save important messages
- ✅ Note meeting ID for records

### For Participants

**Joining:**
- ✅ Get meeting ID from host
- ✅ Join a few minutes early
- ✅ Wait patiently for approval
- ✅ Check you're on correct network

**During Meeting:**
- ✅ Decrypt messages to read
- ✅ Use "Decrypt All" for efficiency
- ✅ Search to find old messages
- ✅ Leave properly when done

**Troubleshooting:**
- ✅ Refresh if messages don't appear
- ✅ Check wallet connection
- ✅ Ensure sufficient ETH for gas
- ✅ Clear cache if persistent issues

### Performance Tips

**Faster Decryption:**
- Use "Decrypt All" instead of individual
- Wait for all to complete
- Don't spam decrypt button

**Reduce Gas Costs:**
- Send fewer, longer messages
- Batch operations when possible
- Wait for lower gas prices

**Better Experience:**
- Use stable internet connection
- Close unnecessary browser tabs
- Keep wallet unlocked
- Use desktop for best performance

## FAQ

### General Questions

**Q: Is Privia free to use?**  
A: Yes! You only pay Ethereum gas fees for transactions (very small on Sepolia testnet).

**Q: Do I need to create an account?**  
A: No! Just connect your Web3 wallet.

**Q: Can anyone read my messages?**  
A: No! Messages are encrypted and only meeting participants can decrypt them.

**Q: What happens if I lose my wallet?**  
A: You'll lose access to your meetings. Always backup your seed phrase!

**Q: Can I use Privia on mobile?**  
A: Yes! Use a mobile wallet browser like MetaMask mobile or Rainbow.

### Meeting Questions

**Q: How long do meetings last?**  
A: Meetings last until the host ends them. No time limit!

**Q: Can I rejoin after leaving?**  
A: Yes! Just enter the meeting ID again.

**Q: What's the participant limit?**  
A: No hard limit, but performance may vary with many participants.

**Q: Can I edit or delete messages?**  
A: No. Messages are immutable once sent to blockchain.

**Q: Do scheduled meetings auto-start?**  
A: No. Host must manually start scheduled meetings.

### Technical Questions

**Q: Which networks are supported?**  
A: Currently Ethereum Sepolia testnet. Mainnet coming soon!

**Q: How much does it cost?**  
A: Gas fees vary but typically:
- Create meeting: ~$0.50-1.00 (mainnet estimate)
- Send message: ~$0.20-0.40
- Decrypt message: ~$0.10-0.20

**Q: Why do I need to approve transactions?**  
A: Every blockchain interaction requires your signature for security.

**Q: What if a transaction fails?**  
A: Try again with higher gas. You're only charged for failed transactions.

**Q: Can I use a different wallet?**  
A: Yes! Any WalletConnect-compatible wallet works.

### Privacy Questions

**Q: Are messages really private?**  
A: Yes! FHE ensures messages stay encrypted even on the blockchain.

**Q: Can the host read my messages?**  
A: Only if they're a meeting participant. Host has no special decryption powers.

**Q: What data is collected?**  
A: None! Everything is on-chain. No servers, no tracking.

**Q: Can I be anonymous?**  
A: Your wallet address is visible, but you can use a fresh wallet for anonymity.

**Q: Is it safe for sensitive conversations?**  
A: Yes, but remember blockchain is permanent. Use private meetings for sensitive topics.

### Troubleshooting

**Q: Wallet won't connect?**  
A: 
- Refresh page
- Check you're on Sepolia network
- Try different wallet
- Clear browser cache

**Q: Transactions failing?**  
A:
- Check ETH balance
- Increase gas limit
- Wait and try again
- Verify contract address

**Q: Messages not appearing?**  
A:
- Wait 15-30 seconds
- Refresh page
- Check transaction on Etherscan
- Verify you're in correct meeting

**Q: Can't decrypt messages?**  
A:
- Ensure you're a participant
- Check wallet connection
- Wait for previous transaction
- Try refreshing page

**Q: App is slow?**  
A:
- Close other tabs
- Use faster internet
- Wait for network congestion to clear
- Try different RPC endpoint

## Getting Support

### Resources

- **Documentation**: [GitHub Repo](https://github.com/...)
- **Architecture**: [ARCHITECTURE.md](./ARCHITECTURE.md)
- **Deployment**: [DEPLOYMENT.md](./DEPLOYMENT.md)

### Contact

- **Twitter**: [@altbright_](https://x.com/altbright_)
- **Issues**: GitHub Issues
- **Community**: Discord (coming soon)

### Reporting Bugs

Found a bug? Please report:
1. Describe the issue
2. Steps to reproduce
3. Expected vs actual behavior
4. Screenshots if possible
5. Browser and wallet used

---

**Welcome to Privia! Enjoy secure, private meetings! 🔐**
