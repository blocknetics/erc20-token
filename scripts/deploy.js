const hre = require("hardhat");

async function main() {
    // ── Configuration ─────────────────────────────────────────────
    const INITIAL_SUPPLY = 1_000_000; // 1 million PURPLE tokens

    // ── Deploy ────────────────────────────────────────────────────
    console.log("Deploying PURPLE token...");
    console.log(`  Network : ${hre.network.name}`);
    console.log(`  Supply  : ${INITIAL_SUPPLY.toLocaleString()} PRPL`);

    const MyToken = await hre.ethers.getContractFactory("MyToken");
    const token = await MyToken.deploy(INITIAL_SUPPLY);
    await token.waitForDeployment();

    const address = await token.getAddress();
    const [deployer] = await hre.ethers.getSigners();

    // ── Summary ───────────────────────────────────────────────────
    console.log("\n✅ Deployment successful!");
    console.log(`  Contract : ${address}`);
    console.log(`  Deployer : ${deployer.address}`);
    console.log(`  Supply   : ${hre.ethers.formatEther(await token.totalSupply())} PRPL`);

    // ── Verification hint ─────────────────────────────────────────
    if (hre.network.name !== "hardhat" && hre.network.name !== "localhost") {
        console.log("\nTo verify on Etherscan:");
        console.log(
            `  npx hardhat verify --network ${hre.network.name} ${address} ${INITIAL_SUPPLY}`
        );
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
