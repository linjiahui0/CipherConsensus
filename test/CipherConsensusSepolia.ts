import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { ethers, fhevm, deployments } from "hardhat";
import { CipherConsensus } from "../types";
import { expect } from "chai";

type Signers = {
  alice: HardhatEthersSigner;
};

describe("CipherConsensusSepolia", function () {
  let signers: Signers;
  let contract: CipherConsensus;
  let contractAddress: string;

  before(async function () {
    if (fhevm.isMock) {
      console.warn(`This hardhat test suite can only run on Sepolia Testnet`);
      this.skip();
    }

    try {
      const deployment = await deployments.get("CipherConsensus");
      contractAddress = deployment.address;
      contract = await ethers.getContractAt("CipherConsensus", deployment.address);
    } catch (e) {
      (e as Error).message += ". Call 'npx hardhat deploy --network sepolia'";
      throw e;
    }

    const ethSigners: HardhatEthersSigner[] = await ethers.getSigners();
    signers = { alice: ethSigners[0] };
  });

  it("submits a future-day prediction", async function () {
    this.timeout(4 * 40000);

    const currentDay = Number(await contract.currentDay());
    const targetDay = currentDay + 5;

    const existing = await contract.getPrediction(signers.alice.address, 0, targetDay);
    if (existing[4]) {
      this.skip();
    }

    const encryptedInput = await fhevm
      .createEncryptedInput(contractAddress, signers.alice.address)
      .add64(1800n)
      .add8(1n)
      .encrypt();

    const stake = ethers.parseEther("0.01");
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

    const prediction = await contract.getPrediction(signers.alice.address, 0, targetDay);
    expect(prediction[2]).to.eq(stake);
    expect(prediction[4]).to.eq(true);
  });
});
