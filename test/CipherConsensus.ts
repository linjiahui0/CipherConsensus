import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { time } from "@nomicfoundation/hardhat-network-helpers";
import { ethers, fhevm } from "hardhat";
import { CipherConsensus, CipherConsensus__factory } from "../types";
import { expect } from "chai";
import { FhevmType } from "@fhevm/hardhat-plugin";

type Signers = {
  deployer: HardhatEthersSigner;
  alice: HardhatEthersSigner;
  bob: HardhatEthersSigner;
};

const DAY_SECONDS = 24 * 60 * 60;

async function deployFixture() {
  const factory = (await ethers.getContractFactory("CipherConsensus")) as CipherConsensus__factory;
  const contract = (await factory.deploy()) as CipherConsensus;
  const address = await contract.getAddress();
  return { contract, address };
}

describe("CipherConsensus", function () {
  let signers: Signers;
  let contract: CipherConsensus;
  let contractAddress: string;

  before(async function () {
    const ethSigners: HardhatEthersSigner[] = await ethers.getSigners();
    signers = { deployer: ethSigners[0], alice: ethSigners[1], bob: ethSigners[2] };
  });

  beforeEach(async function () {
    if (!fhevm.isMock) {
      console.warn(`This hardhat test suite cannot run on Sepolia Testnet`);
      this.skip();
    }

    ({ contract, contractAddress } = await deployFixture());
  });

  it("rewards points when the prediction is correct", async function () {
    const currentDay = Number(await contract.currentDay());
    const targetDay = currentDay + 1;

    const encryptedInput = await fhevm
      .createEncryptedInput(contractAddress, signers.alice.address)
      .add64(2000n)
      .add8(1n)
      .encrypt();

    const stake = ethers.parseEther("1");
    await (
      await contract.connect(signers.alice).submitPrediction(
        0,
        targetDay,
        encryptedInput.handles[0],
        encryptedInput.handles[1],
        encryptedInput.inputProof,
        { value: stake },
      )
    ).wait();

    await time.increaseTo(BigInt(targetDay * DAY_SECONDS + 5));
    await (await contract.connect(signers.deployer).updateDailyPrice(0, 2400)).wait();

    await time.increaseTo(BigInt((targetDay + 1) * DAY_SECONDS + 5));
    await (await contract.connect(signers.alice).confirmPrediction(0, targetDay)).wait();

    const encryptedPoints = await contract.getPoints(signers.alice.address);
    const clearPoints = await fhevm.userDecryptEuint(
      FhevmType.euint128,
      encryptedPoints,
      contractAddress,
      signers.alice,
    );

    expect(BigInt(clearPoints)).to.eq(stake);

    const prediction = await contract.getPrediction(signers.alice.address, 0, targetDay);
    expect(prediction[3]).to.eq(true);
  });

  it("does not reward points when the prediction is wrong", async function () {
    const currentDay = Number(await contract.currentDay());
    const targetDay = currentDay + 1;

    const encryptedInput = await fhevm
      .createEncryptedInput(contractAddress, signers.bob.address)
      .add64(3000n)
      .add8(2n)
      .encrypt();

    const stake = ethers.parseEther("0.5");
    await (
      await contract.connect(signers.bob).submitPrediction(
        1,
        targetDay,
        encryptedInput.handles[0],
        encryptedInput.handles[1],
        encryptedInput.inputProof,
        { value: stake },
      )
    ).wait();

    await time.increaseTo(BigInt(targetDay * DAY_SECONDS + 5));
    await (await contract.connect(signers.deployer).updateDailyPrice(1, 3800)).wait();

    await time.increaseTo(BigInt((targetDay + 1) * DAY_SECONDS + 5));
    await (await contract.connect(signers.bob).confirmPrediction(1, targetDay)).wait();

    const encryptedPoints = await contract.getPoints(signers.bob.address);
    const clearPoints = await fhevm.userDecryptEuint(
      FhevmType.euint128,
      encryptedPoints,
      contractAddress,
      signers.bob,
    );

    expect(BigInt(clearPoints)).to.eq(0n);
  });
});
