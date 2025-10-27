import {
  initSDK,
  createInstance,
  SepoliaConfig
} from "https://cdn.zama.ai/relayer-sdk-js/0.2.0/relayer-sdk-js.js";

let fheInstance: any = null;

/**
 * Convert string to Uint8Array
 */
function stringToBytes(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

/**
 * Convert Uint8Array to string
 */
function bytesToString(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

/**
 * Initialize Zama FHE SDK
 */
export async function initializeFHE() {
  if (fheInstance) return fheInstance;

  console.log("🔐 Initializing Zama FHE SDK for SecureChat...");
  await initSDK();

  const config = {
    ...SepoliaConfig,
    relayerUrl: "https://relayer.testnet.zama.cloud",
    network: window.ethereum
  };

  fheInstance = await createInstance(config);
  console.log("✅ Zama FHE initialized successfully");
  return fheInstance;
}

/**
 * Encrypt a message for SecureChat (euint128 - up to 16 characters)
 */
export async function encryptMessage(
  contractAddress: string,
  userAddress: string,
  message: string
): Promise<{ data: `0x${string}`; proof: `0x${string}` }> {
  const fhe = await initializeFHE();
  
  console.log("🔒 Encrypting message:", message);
  
  // Create encrypted input
  const input = fhe.createEncryptedInput(contractAddress, userAddress);
  
  // Convert message to bytes (limit to 16 bytes for euint128)
  const msgBytes = stringToBytes(message.slice(0, 16));
  
  // Pack into uint128 (as BigInt)
  let value = 0n;
  for (let i = 0; i < msgBytes.length; i++) {
    value |= BigInt(msgBytes[i]) << BigInt(i * 8);
  }
  
  console.log(`📦 Packed message into euint128: ${value}`);
  
  input.add128(value);
  
  const encrypted = await input.encrypt();
  
  // Convert handles and proof to hex strings
  const handleBytes = encrypted.handles[0] as Uint8Array;
  const handleHex = '0x' + Array.from(handleBytes).map(b => (b as number).toString(16).padStart(2, '0')).join('');
  
  const proofBytes = encrypted.inputProof as Uint8Array;
  const proofHex = '0x' + Array.from(proofBytes).map(b => (b as number).toString(16).padStart(2, '0')).join('');
  
  return {
    data: handleHex as `0x${string}`,
    proof: proofHex as `0x${string}`
  };
}

/**
 * Decrypt a message from SecureChat with chunked decoding
 */
export async function decryptMessage(
  contractAddress: string,
  handle: Uint8Array,
  userAddress: string,
  signer: any
): Promise<string> {
  const fhe = await initializeFHE();
  
  console.log("🔓 Decrypting message...");
  
  // Generate keypair
  const keypair = fhe.generateKeypair();
  
  const startTimeStamp = Math.floor(Date.now() / 1000).toString();
  const durationDays = '365';  // 1 year expiration
  const contractAddresses = [contractAddress];
  
  // Create EIP-712 signature
  const eip712 = fhe.createEIP712(
    keypair.publicKey,
    contractAddresses,
    startTimeStamp,
    durationDays
  );
  
  const signature = await signer.signTypedData({
    account: userAddress as `0x${string}`,
    domain: eip712.domain,
    types: {
      UserDecryptRequestVerification: eip712.types.UserDecryptRequestVerification,
    },
    primaryType: 'UserDecryptRequestVerification',
    message: eip712.message
  });
  
  // Request decryption from relayer
  const handleContractPairs = [{ handle, contractAddress }];
  
  const result = await fhe.userDecrypt(
    handleContractPairs,
    keypair.privateKey,
    keypair.publicKey,
    signature.replace("0x", ""),
    contractAddresses,
    userAddress,
    startTimeStamp,
    durationDays
  );
  
  // Extract decrypted value
  console.log("📦 Relayer response:", result);
  console.log("📦 Response type:", typeof result);
  console.log("📦 Response keys:", Object.keys(result || {}));
  
  // The relayer returns the key without the 0x00 prefix issue
  // Just use the first (and only) key from the result
  const resultKeys = Object.keys(result);
  if (resultKeys.length === 0) {
    throw new Error("Failed to decrypt message - empty relayer response");
  }
  
  const handleKey = resultKeys[0];
  console.log("🔑 Using handle key:", handleKey);
  
  const decryptedChunks = result[handleKey];
  
  if (!decryptedChunks) {
    throw new Error("Failed to decrypt message - no data in relayer response");
  }
  
  console.log("📦 Decrypted value:", decryptedChunks);
  console.log("📦 Value type:", typeof decryptedChunks);
  
  // Handle BigInt from relayer (euint128 returns BigInt)
  const value = typeof decryptedChunks === 'bigint' ? decryptedChunks : BigInt(decryptedChunks);
  
  console.log("📦 BigInt value:", value);
  
  // Extract 16 bytes from uint128
  const bytes: number[] = [];
  for (let i = 0; i < 16; i++) {
    const byte = Number((value >> BigInt(i * 8)) & 0xFFn);
    bytes.push(byte);
  }
  
  // Remove padding zeros at the end
  while (bytes.length > 0 && bytes[bytes.length - 1] === 0) {
    bytes.pop();
  }
  
  // Convert bytes to string
  const messageBytes = new Uint8Array(bytes);
  const plaintext = bytesToString(messageBytes);
  
  console.log("✅ Decrypted message:", plaintext);
  return plaintext;
}
