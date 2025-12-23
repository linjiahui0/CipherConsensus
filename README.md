# CipherConsensus

CipherConsensus is an encrypted daily price prediction market for ETH and BTC built on Zama FHEVM. Users submit
price forecasts and direction (greater or less) with an ETH stake. Predictions, directions, and reward points are
kept private via fully homomorphic encryption while settlement remains on-chain.

## Overview

CipherConsensus focuses on privacy and fairness in short-horizon price prediction markets:

- Two assets: ETH and BTC.
- Prices are recorded once per day at UTC 00:00.
- Users submit encrypted predictions for a future day with an ETH stake.
- After the day passes, users confirm their prediction to claim encrypted points equal to their stake if correct.

The protocol balances transparency (public price records and on-chain settlement) with confidentiality (encrypted
user inputs and balances).

## Problem Statement

Typical on-chain prediction markets leak user beliefs and trading intent. This creates problems such as:

- Front-running and copy-trading based on public predictions.
- Loss of privacy for user strategies and risk preferences.
- Reduced willingness to participate in public markets.

CipherConsensus solves these issues by encrypting the price and direction while keeping verification on-chain.

## Solution Summary

CipherConsensus uses Zama FHEVM to allow the smart contract to compare encrypted predictions against a recorded
daily price without revealing user inputs. Rewards are computed on-chain and stored as encrypted points.

## Key Advantages

- Privacy-first predictions: price and direction never appear in plaintext on-chain.
- On-chain verification: correctness is computed inside the contract.
- Simple user flow: submit, wait for the day to pass, then confirm.
- Deterministic rewards: correct predictions earn points equal to the original ETH stake.
- Minimal data leakage: only asset, day, and stake value are public.

## Functional Requirements (Implemented)

1. Two supported assets: ETH and BTC.
2. Daily price update at UTC 00:00, recorded once per asset and day.
3. Encrypted user prediction:
   - Encrypted price (euint64).
   - Encrypted direction: 1 = greater, 2 = less (euint8).
   - ETH stake as msg.value.
4. Daily price records stored on-chain for future confirmation.
5. User-driven confirmation after the day passes:
   - If prediction is correct, user earns encrypted points equal to the stake.
   - Points are stored and can be decrypted by the user.

## How the Daily Cycle Works

1. **Price Update (Owner)**
   - At UTC 00:00, the owner calls `updateDailyPrice` for ETH and BTC.
   - Each day and asset can only be set once.

2. **Prediction Submission (User)**
   - User encrypts price and direction via the Zama relayer.
   - User submits encrypted inputs and stakes ETH.
   - Predictions target a future day and cannot be overwritten.

3. **Confirmation (User)**
   - Once the day has passed, user calls `confirmPrediction`.
   - The contract compares encrypted prediction to recorded price.
   - Correct predictions yield encrypted points equal to stake.

## Architecture

- **Smart Contract**
  - Stores daily prices, encrypted predictions, and encrypted points.
  - Ensures only owner can post the daily price.
  - Validates the confirmation window and prevents double confirmation.

- **Off-chain Scheduler**
  - A simple script or job triggers the daily price update task at UTC 00:00.
  - Price data source can be centralized initially and upgraded later.

- **Frontend**
  - Collects user input, encrypts it via the Zama relayer, and sends transactions.
  - Reads public data via viem and writes via ethers.
  - Uses the ABI generated in `deployments/sepolia`.

## Tech Stack

- **Smart Contracts**: Solidity 0.8.24, Zama FHEVM libraries
- **Framework**: Hardhat + hardhat-deploy
- **Frontend**: React + Vite + RainbowKit
- **Blockchain I/O**: viem (read), ethers (write)
- **Language**: TypeScript
- **Package Manager**: npm

## Repository Structure

```
contracts/          Smart contract source code
deploy/             Deployment scripts
tasks/              Hardhat tasks (price update, submit, confirm, decrypt)
test/               Contract tests
docs/               Zama docs references
src/                Frontend app (separate Vite project)
deployments/        Contract artifacts by network (ABI source for frontend)
```

## Key Hardhat Tasks

Use these tasks for contract interaction and operations:

- `npx hardhat accounts`
- `npx hardhat task:address`
- `npx hardhat task:update-price --asset ETH --price 3000`
- `npx hardhat task:submit-prediction --asset BTC --price 62000 --direction 1 --stake 0.01`
- `npx hardhat task:confirm --asset ETH --day 20123`
- `npx hardhat task:decrypt-points`
- `npx hardhat task:decrypt-prediction --asset ETH --day 20123`

## Local Development Flow

1. Install dependencies:
   - `npm install`
2. Configure deployment environment:
   - Create a `.env` with `INFURA_API_KEY`, `PRIVATE_KEY`, `ETHERSCAN_API_KEY`.
3. Compile contracts:
   - `npm run compile`
4. Run tests:
   - `npm run test`
5. Deploy to a local node for development:
   - `npx hardhat node`
   - `npx hardhat deploy --network localhost`
6. Deploy to Sepolia:
   - `npx hardhat deploy --network sepolia`
7. Verify if needed:
   - `npx hardhat verify --network sepolia <CONTRACT_ADDRESS>`

## Frontend Integration Notes

- The frontend consumes the ABI generated by the deployment in `deployments/sepolia`.
- Contract reads use viem; contract writes use ethers.
- Store configuration in code (no frontend environment variables).
- Avoid browser local storage for state persistence.

## Security and Trust Model

- **Owner role**: Only the owner can post daily prices. This is the primary trust assumption.
- **Encrypted inputs**: Price, direction, and points are encrypted with Zama FHEVM.
- **Public data**: Asset, day, and stake amount are visible by design.
- **User confirmation**: Users must confirm after the day passes to claim rewards.

## Known Limitations

- Price updates are centralized until an oracle is integrated.
- Points are not transferable; they are an internal score.
- Users must actively confirm to realize rewards.

## Future Roadmap

- Decentralized oracle integration for daily prices.
- Multi-asset expansion beyond ETH and BTC.
- Automated confirmations or batched confirmations.
- Point redemption mechanics or on-chain reward programs.
- More granular time windows and flexible prediction horizons.
- Analytics dashboard for aggregated, privacy-preserving insights.

## License

BSD-3-Clause-Clear. See `LICENSE`.
