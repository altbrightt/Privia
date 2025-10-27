const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
  console.log("🚀 Deploying SecureChat contract...");

  const SecureChat = await hre.ethers.getContractFactory("SecureChat");
  const secureChat = await SecureChat.deploy();

  await secureChat.waitForDeployment();
  const address = await secureChat.getAddress();

  console.log("✅ SecureChat deployed to:", address);

  // Save deployment info
  const deploymentInfo = {
    contract: "SecureChat",
    address: address,
    network: hre.network.name,
    deployer: (await hre.ethers.getSigners())[0].address,
    deployedAt: new Date().toISOString(),
    blockNumber: await hre.ethers.provider.getBlockNumber()
  };

  // Save to JSON file
  const deploymentsDir = path.join(__dirname, '..', 'deployments', hre.network.name);
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  fs.writeFileSync(
    path.join(deploymentsDir, 'SecureChat.json'),
    JSON.stringify(deploymentInfo, null, 2)
  );

  // Save to root deployment file
  fs.writeFileSync(
    path.join(__dirname, '..', 'deployment-securechat.json'),
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log("📝 Deployment info saved to deployment-securechat.json");
  console.log("\n📋 Next steps:");
  console.log("1. Copy the contract address to frontend/.env:");
  console.log(`   VITE_SECURECHAT_CONTRACT_ADDRESS=${address}`);
  console.log("2. Generate ABI: npx hardhat compile");
  console.log("3. Copy ABI to frontend/src/abi/SecureChat.json");
  console.log("\n✨ Deployment complete!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
