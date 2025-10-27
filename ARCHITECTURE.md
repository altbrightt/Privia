# 🏗️ Privia Architecture

> Technical architecture and system design documentation

## Table of Contents
- [Overview](#overview)
- [System Architecture](#system-architecture)
- [Smart Contract Design](#smart-contract-design)
- [Frontend Architecture](#frontend-architecture)
- [Encryption Flow](#encryption-flow)
- [Data Models](#data-models)
- [Security Considerations](#security-considerations)

## Overview

Privia is built on a decentralized architecture combining Ethereum smart contracts with Zama's Fully Homomorphic Encryption (FHE) technology. The system ensures that messages remain encrypted even when stored on the blockchain, providing true end-to-end privacy.

### Key Components

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (React)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   UI Layer   │  │  Web3 Layer  │  │  FHE Client  │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│              Ethereum Sepolia Network                    │
│  ┌──────────────────────────────────────────────────┐  │
│  │         SecureChat Smart Contract                 │  │
│  │  - Meeting Management                             │  │
│  │  - Participant Control                            │  │
│  │  - Encrypted Message Storage (FHE)                │  │
│  └──────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│                  Zama FHE Network                        │
│  - Key Generation                                        │
│  - Encryption/Decryption Services                        │
│  - Access Control                                        │
└─────────────────────────────────────────────────────────┘
```

## System Architecture

### Layer 1: Frontend Application

**Technology Stack:**
- React 18 with TypeScript
- Vite for build tooling
- TailwindCSS for styling
- Wagmi + RainbowKit for Web3 integration

**Key Responsibilities:**
- User interface and interaction
- Wallet connection management
- FHE encryption/decryption on client-side
- Real-time data polling and updates
- State management

### Layer 2: Blockchain Layer

**Smart Contract: SecureChat.sol**
- Deployed on Ethereum Sepolia testnet
- Manages meeting lifecycle
- Stores encrypted messages using FHE
- Handles participant permissions
- Enforces access control

**Key Features:**
- Gas-optimized operations
- Event emission for off-chain indexing
- Modular function design
- Role-based access control

### Layer 3: Encryption Layer

**Zama FHE Integration:**
- Client-side encryption using fhevmjs
- Server-side key management
- Homomorphic operations on encrypted data
- Decryption only for authorized participants

## Smart Contract Design

### Contract Structure

```solidity
contract SecureChat is SepoliaConfig {
    // State variables
    mapping(uint256 => Meeting) public meetings;
    mapping(uint256 => mapping(uint256 => Message)) private meetingMessages;
    
    // Encrypted message storage - euint128 for FHE encrypted content
    // Maps: meetingId => messageId => encrypted content
    mapping(uint256 => mapping(uint256 => euint128)) private encryptedMessages;
    
    mapping(uint256 => mapping(address => Participant)) public participants;
    mapping(uint256 => address[]) private meetingParticipants;
    mapping(address => uint256[]) public userMeetings;
    mapping(uint256 => address[]) private pendingRequests;
    
    // Counters
    uint256 public meetingCounter;
    uint256 private messageIdCounter;
}
```

### Key Functions

#### Meeting Management
```solidity
function createInstantMeeting(
    string memory _title,
    MeetingType _meetingType,
    bool _requiresApproval
) external returns (uint256)

function scheduleMeeting(
    string memory _title,
    uint256 _scheduledTime,
    MeetingType _meetingType,
    bool _requiresApproval
) external returns (uint256)

function startMeeting(uint256 _meetingId) external
function endMeeting(uint256 _meetingId) external
function cancelMeeting(uint256 _meetingId) external
```

#### Participant Management
```solidity
function joinMeeting(uint256 _meetingId) external
function approveParticipant(uint256 _meetingId, address _participant) external
function rejectParticipant(uint256 _meetingId, address _participant) external
function leaveMeeting(uint256 _meetingId) external
function addCoHost(uint256 _meetingId, address _coHost) external
```

#### Message Operations
```solidity
function sendMessage(
    uint256 meetingId,
    externalEuint128 encryptedContent,
    bytes calldata inputProof
) external returns (uint256)

function getEncryptedMessage(
    uint256 meetingId,
    uint256 messageId
) external view returns (euint128)

function requestMessageAccess(
    uint256 meetingId,
    uint256 messageId
) external

function getMessage(
    uint256 meetingId,
    uint256 messageId
) external view returns (Message memory)

function getMessages(
    uint256 meetingId,
    uint256 offset,
    uint256 limit
) external view returns (Message[] memory)
```

### Access Control

**Role Hierarchy:**
1. **Host** - Full control over meeting
2. **Co-host** - Can approve participants and manage meeting
3. **Participant** - Can send/receive messages
4. **Pending** - Waiting for approval

**Permission Checks:**
```solidity
modifier onlyHost(uint256 _meetingId) {
    require(meetings[_meetingId].host == msg.sender, "Only host");
    _;
}

modifier onlyHostOrCoHost(uint256 _meetingId) {
    require(
        meetings[_meetingId].host == msg.sender || 
        participants[_meetingId][msg.sender].isCoHost,
        "Only host or co-host"
    );
    _;
}

modifier onlyApprovedParticipant(uint256 _meetingId) {
    require(
        participants[_meetingId][msg.sender].status == ParticipantStatus.Approved,
        "Not approved"
    );
    _;
}
```

## Frontend Architecture

### Directory Structure

```
frontend/src/
├── pages/
│   ├── ChatHomePage.tsx           # Landing page & meeting list
│   ├── ScheduleMeetingPage.tsx    # Schedule new meetings
│   ├── MeetingLobbyPage.tsx       # Pre-meeting waiting room
│   └── ActiveMeetingPage.tsx      # Active meeting interface
├── hooks/
│   └── useSecureChat.ts           # Contract interaction hook
├── components/
│   └── ChainGuard.tsx             # Network validation component
├── config/
│   └── wagmi.ts                   # Web3 configuration
├── abi/
│   └── SecureChat.json            # Contract ABI
└── utils/
    └── chatEncryption.ts          # FHE encryption utilities
```

### Component Hierarchy

```
App
├── ChainGuard
│   └── AppContent
│       ├── ChatHomePage
│       │   ├── ConnectButton
│       │   ├── MeetingCard (multiple)
│       │   └── Footer
│       ├── ScheduleMeetingPage
│       │   ├── DateTimePicker
│       │   └── MeetingForm
│       ├── MeetingLobbyPage
│       │   ├── ParticipantList
│       │   ├── WaitingRoom
│       │   └── MeetingInfo
│       └── ActiveMeetingPage
│           ├── Header
│           ├── ParticipantsSidebar
│           ├── SettingsPanel
│           ├── MessageList
│           ├── MessageInput
│           ├── ProgressModal
│           └── GuideModal
```

### State Management

**Local State (useState):**
- UI state (modals, sidebars)
- Form inputs
- Loading states
- Search/filter states

**Contract State (useSecureChat):**
- Meeting data
- Participant lists
- Message history
- User permissions

**Web3 State (Wagmi):**
- Wallet connection
- Account address
- Network status
- Transaction states

### Data Flow

```
User Action
    ↓
Component Handler
    ↓
useSecureChat Hook
    ↓
FHE Encryption (if needed)
    ↓
Contract Call (Wagmi)
    ↓
Transaction Submission
    ↓
Blockchain Confirmation
    ↓
Event Emission
    ↓
State Update (Polling)
    ↓
UI Re-render
```

## Encryption Flow

### Message Encryption Process

```typescript
// 1. Initialize FHE instance
const instance = await createInstance({
  chainId: SEPOLIA_CHAIN_ID,
  publicKey: await getPublicKey()
});

// 2. Convert message to number
const messageValue = convertMessageToNumber(message);

// 3. Encrypt with FHE
const encrypted = await instance.encrypt128(messageValue);

// 4. Send to contract
await contract.sendMessage(meetingId, encrypted.data, encrypted.proof);
```

### Message Decryption Process

```typescript
// 1. Request access permission
await contract.requestMessageAccess(meetingId, messageId);

// 2. Wait for gateway callback
// (Zama gateway verifies permissions)

// 3. Fetch encrypted message
const encryptedHandle = await contract.getEncryptedMessage(
  meetingId,
  messageId
);

// 4. Decrypt (only works if authorized)
const decrypted = await instance.decrypt(
  contractAddress,
  encryptedHandle
);

// 5. Convert back to string
const message = convertNumberToMessage(decrypted);
```

### Message Storage Architecture

**Dual Storage Pattern:**

The contract uses a dual-mapping structure to separate message metadata from encrypted content:

```solidity
// Message metadata (public, on-chain)
mapping(uint256 => mapping(uint256 => Message)) private meetingMessages;

// Encrypted content (FHE encrypted, access-controlled)
mapping(uint256 => mapping(uint256 => euint128)) private encryptedMessages;
```

**Why Separate Storage?**

1. **Gas Optimization**: Metadata queries don't need to touch encrypted data
2. **Access Control**: Encrypted content has separate FHE permissions
3. **Type Safety**: `euint128` is a special FHE type that can't be mixed with regular data
4. **Flexibility**: Can query message list without decryption overhead

**Storage Flow:**

```solidity
// When sending a message:
function sendMessage(uint256 meetingId, externalEuint128 encryptedContent, bytes calldata inputProof) {
    uint256 messageId = messageIdCounter++;
    
    // 1. Store metadata
    meetingMessages[meetingId][messageId] = Message({
        id: messageId,
        sender: msg.sender,
        timestamp: block.timestamp,
        // ... other metadata
    });
    
    // 2. Store encrypted content separately
    euint128 content = FHE.fromExternal(encryptedContent, inputProof);
    encryptedMessages[meetingId][messageId] = content;
    
    // 3. Grant access to participants
    FHE.allow(content, participant);
}
```

**euint128 Type:**

- **Size**: 128-bit encrypted integer (larger than euint32 for longer messages)
- **Operations**: Supports homomorphic operations while encrypted
- **Access**: Controlled by Zama's FHE access control system
- **Decryption**: Only possible with proper permissions via `FHE.allow()`

### FHE Security Model

**Encryption Properties:**
- **Homomorphic**: Operations on encrypted data
- **Deterministic**: Same input → same output
- **Verifiable**: Zero-knowledge proofs
- **Access-controlled**: Only authorized addresses can decrypt

**Key Management:**
- Public key shared for encryption
- Private keys never leave Zama network
- Per-user decryption keys
- Automatic key rotation

## Data Models

### Meeting Model

```typescript
interface Meeting {
  id: bigint;
  host: string;
  title: string;
  scheduledTime: bigint;
  startedAt: bigint;
  endedAt: bigint;
  status: MeetingStatus;
  meetingType: MeetingType;
  requiresApproval: boolean;
  participantCount: bigint;
  messageCount: bigint;
}

enum MeetingStatus {
  Scheduled,
  Active,
  Ended,
  Cancelled
}

enum MeetingType {
  Public,
  Private
}
```

### Participant Model

```typescript
interface Participant {
  participantAddress: string;
  status: ParticipantStatus;
  joinedAt: bigint;
  isCoHost: boolean;
  messagesRead: bigint;
}

enum ParticipantStatus {
  Pending,
  Approved,
  Rejected,
  Left
}
```

### Message Model

```typescript
interface Message {
  id: bigint;
  meetingId: bigint;
  sender: string;
  timestamp: bigint;
  content?: string;  // Decrypted content (client-side only)
  isActive: boolean;
  isRead: boolean;
}
```

## Security Considerations

### Smart Contract Security

**Access Control:**
- Role-based permissions
- Function modifiers for authorization
- Owner-only administrative functions

**Input Validation:**
- Parameter bounds checking
- Address validation
- Status verification

**Reentrancy Protection:**
- Checks-Effects-Interactions pattern
- State updates before external calls

### Frontend Security

**Wallet Security:**
- Never store private keys
- Use secure wallet providers
- Verify transaction details

**Data Validation:**
- Sanitize user inputs
- Validate contract responses
- Type checking with TypeScript

**Network Security:**
- HTTPS only
- CSP headers
- XSS prevention

### Encryption Security

**FHE Guarantees:**
- Messages encrypted before leaving client
- Blockchain stores only ciphertext
- Decryption requires authorization
- No plaintext exposure

**Attack Vectors:**
- ✅ Protected: Man-in-the-middle
- ✅ Protected: Blockchain analysis
- ✅ Protected: Unauthorized access
- ⚠️ Consider: Client-side key management

## Performance Considerations

### Gas Optimization

**Storage Patterns:**
- Packed structs for efficiency
- Minimal on-chain storage
- Event emission for indexing

**Function Optimization:**
- Batch operations where possible
- Early returns for validation
- Efficient loops and mappings

### Frontend Optimization

**Data Fetching:**
- Polling interval: 3 seconds
- Cached contract reads
- Incremental message loading

**Rendering:**
- React.memo for expensive components
- Virtual scrolling for long lists
- Debounced search inputs

**Bundle Size:**
- Code splitting by route
- Tree shaking unused code
- Lazy loading components

## Scalability

### Current Limitations

- Sepolia testnet only
- Polling-based updates (no WebSocket)
- Client-side decryption overhead
- Gas costs for message storage

### Future Improvements

- Layer 2 deployment (Optimism, Arbitrum)
- Event-based real-time updates
- Batch decryption optimization
- IPFS for message content
- Subgraph for efficient querying

## Monitoring & Debugging

### Contract Events

```solidity
event MeetingCreated(uint256 indexed meetingId, address indexed host);
event ParticipantJoined(uint256 indexed meetingId, address indexed participant);
event MessageSent(uint256 indexed meetingId, uint256 indexed messageId);
event MeetingEnded(uint256 indexed meetingId);
```

### Frontend Logging

- Console logs for development
- Error boundaries for crash recovery
- Transaction status tracking
- Performance metrics

### Tools

- **Hardhat**: Contract testing and deployment
- **Etherscan**: Transaction verification
- **React DevTools**: Component debugging
- **Wagmi DevTools**: Web3 state inspection

---

**For deployment instructions, see [DEPLOYMENT.md](./DEPLOYMENT.md)**  
**For user documentation, see [USER_GUIDE.md](./USER_GUIDE.md)**
