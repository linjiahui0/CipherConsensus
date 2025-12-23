import { FhevmType } from "@fhevm/hardhat-plugin";
import { task } from "hardhat/config";
import type { TaskArguments } from "hardhat/types";

const ASSET_MAP: Record<string, number> = {
  ETH: 0,
  BTC: 1,
};

function parseAsset(assetInput: string): number {
  const key = assetInput.trim().toUpperCase();
  if (!(key in ASSET_MAP)) {
    throw new Error(`Invalid asset '${assetInput}'. Use ETH or BTC.`);
  }
  return ASSET_MAP[key];
}

task("task:address", "Prints the CipherConsensus address").setAction(async function (_taskArguments: TaskArguments, hre) {
  const { deployments } = hre;

  const deployment = await deployments.get("CipherConsensus");
  console.log("CipherConsensus address is " + deployment.address);
});

task("task:update-price", "Updates today's price for an asset")
  .addParam("asset", "ETH or BTC")
  .addParam("price", "Price as an integer")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments } = hre;

    const asset = parseAsset(taskArguments.asset);
    const price = BigInt(taskArguments.price);
    if (price <= 0n) {
      throw new Error("Price must be greater than 0");
    }

    const deployment = await deployments.get("CipherConsensus");
    const signers = await ethers.getSigners();
    const contract = await ethers.getContractAt("CipherConsensus", deployment.address);

    const tx = await contract.connect(signers[0]).updateDailyPrice(asset, price);
    console.log(`Wait for tx:${tx.hash}...`);
    await tx.wait();
    console.log(`Updated daily price for asset=${taskArguments.asset}`);
  });

task("task:submit-prediction", "Submits a new encrypted prediction")
  .addParam("asset", "ETH or BTC")
  .addParam("price", "Predicted price as an integer")
  .addOptionalParam("direction", "1 for greater, 2 for less", "1")
  .addOptionalParam("day", "Target day index (defaults to current day + 1)")
  .addOptionalParam("stake", "Stake in ETH", "0.01")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments, fhevm } = hre;

    const asset = parseAsset(taskArguments.asset);
    const price = BigInt(taskArguments.price);
    const direction = BigInt(taskArguments.direction);

    if (price <= 0n) {
      throw new Error("Price must be greater than 0");
    }
    if (direction !== 1n && direction !== 2n) {
      throw new Error("Direction must be 1 (greater) or 2 (less)");
    }

    await fhevm.initializeCLIApi();

    const deployment = await deployments.get("CipherConsensus");
    const signers = await ethers.getSigners();
    const contract = await ethers.getContractAt("CipherConsensus", deployment.address);

    const onchainDay = await contract.currentDay();
    const targetDay = taskArguments.day ? Number(taskArguments.day) : Number(onchainDay) + 1;

    const encryptedInput = await fhevm
      .createEncryptedInput(deployment.address, signers[0].address)
      .add64(price)
      .add8(direction)
      .encrypt();

    const stake = ethers.parseEther(taskArguments.stake);
    const tx = await contract.connect(signers[0]).submitPrediction(
      asset,
      targetDay,
      encryptedInput.handles[0],
      encryptedInput.handles[1],
      encryptedInput.inputProof,
      { value: stake },
    );

    console.log(`Wait for tx:${tx.hash}...`);
    await tx.wait();
    console.log(`Submitted prediction for day ${targetDay}`);
  });

task("task:confirm", "Confirms a prediction for a given day")
  .addParam("asset", "ETH or BTC")
  .addParam("day", "Target day index")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments } = hre;

    const asset = parseAsset(taskArguments.asset);
    const day = Number(taskArguments.day);

    const deployment = await deployments.get("CipherConsensus");
    const signers = await ethers.getSigners();
    const contract = await ethers.getContractAt("CipherConsensus", deployment.address);

    const tx = await contract.connect(signers[0]).confirmPrediction(asset, day);
    console.log(`Wait for tx:${tx.hash}...`);
    await tx.wait();
    console.log(`Confirmed prediction for day ${day}`);
  });

task("task:decrypt-points", "Decrypts your encrypted points balance")
  .setAction(async function (_taskArguments: TaskArguments, hre) {
    const { ethers, deployments, fhevm } = hre;

    await fhevm.initializeCLIApi();

    const deployment = await deployments.get("CipherConsensus");
    const signers = await ethers.getSigners();
    const contract = await ethers.getContractAt("CipherConsensus", deployment.address);

    const encryptedPoints = await contract.getPoints(signers[0].address);
    if (encryptedPoints === ethers.ZeroHash) {
      console.log("Encrypted points are not initialized yet.");
      return;
    }

    const clearPoints = await fhevm.userDecryptEuint(
      FhevmType.euint128,
      encryptedPoints,
      deployment.address,
      signers[0],
    );
    console.log(`Clear points: ${clearPoints}`);
  });

task("task:decrypt-prediction", "Decrypts your prediction for a given day")
  .addParam("asset", "ETH or BTC")
  .addParam("day", "Target day index")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments, fhevm } = hre;

    await fhevm.initializeCLIApi();

    const asset = parseAsset(taskArguments.asset);
    const day = Number(taskArguments.day);

    const deployment = await deployments.get("CipherConsensus");
    const signers = await ethers.getSigners();
    const contract = await ethers.getContractAt("CipherConsensus", deployment.address);

    const prediction = await contract.getPrediction(signers[0].address, asset, day);
    const encryptedPrice = prediction[0];
    const encryptedDirection = prediction[1];

    if (encryptedPrice === ethers.ZeroHash) {
      console.log("Prediction is not initialized.");
      return;
    }

    const clearPrice = await fhevm.userDecryptEuint(
      FhevmType.euint64,
      encryptedPrice,
      deployment.address,
      signers[0],
    );
    const clearDirection = await fhevm.userDecryptEuint(
      FhevmType.euint8,
      encryptedDirection,
      deployment.address,
      signers[0],
    );

    console.log(`Clear prediction: price=${clearPrice}, direction=${clearDirection}`);
  });
