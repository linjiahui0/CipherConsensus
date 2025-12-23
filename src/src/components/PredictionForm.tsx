import { useState } from 'react';
import { Contract, parseEther } from 'ethers';
import type { Address } from 'viem';
import type { JsonRpcSigner } from 'ethers';

import { CONTRACT_ABI } from '../config/contracts';
import '../styles/PredictionForm.css';

type AssetOption = {
  id: number;
  symbol: string;
  name: string;
};

interface PredictionFormProps {
  assets: readonly AssetOption[];
  asset: number;
  onAssetChange: (asset: number) => void;
  targetDay: string;
  onTargetDayChange: (value: string) => void;
  currentDay?: number;
  contractAddress?: Address;
  account?: Address;
  instance: any;
  signerPromise?: Promise<JsonRpcSigner>;
  isZamaLoading: boolean;
}

export function PredictionForm({
  assets,
  asset,
  onAssetChange,
  targetDay,
  onTargetDayChange,
  currentDay,
  contractAddress,
  account,
  instance,
  signerPromise,
  isZamaLoading,
}: PredictionFormProps) {
  const [price, setPrice] = useState('');
  const [direction, setDirection] = useState<'1' | '2'>('1');
  const [stake, setStake] = useState('0.01');
  const [status, setStatus] = useState<{ tone: 'error' | 'success'; message: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const assetLabel = assets.find((option) => option.id === asset)?.symbol ?? 'Asset';

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus(null);

    if (!contractAddress) {
      setStatus({ tone: 'error', message: 'Enter a valid contract address first.' });
      return;
    }
    if (!account) {
      setStatus({ tone: 'error', message: 'Connect your wallet to submit a prediction.' });
      return;
    }
    if (!instance || isZamaLoading) {
      setStatus({ tone: 'error', message: 'Encryption service is still loading.' });
      return;
    }
    if (!signerPromise) {
      setStatus({ tone: 'error', message: 'Signer unavailable. Check wallet connection.' });
      return;
    }

    if (targetDay.trim() === '') {
      setStatus({ tone: 'error', message: 'Target day is required.' });
      return;
    }

    const targetDayNumber = Number(targetDay);
    if (!Number.isInteger(targetDayNumber) || targetDayNumber < 0) {
      setStatus({ tone: 'error', message: 'Enter a valid UTC day index.' });
      return;
    }
    if (currentDay !== undefined && targetDayNumber < currentDay) {
      setStatus({ tone: 'error', message: 'Target day must be today or in the future.' });
      return;
    }

    const priceNumber = Number(price);
    if (!Number.isFinite(priceNumber) || !Number.isInteger(priceNumber) || priceNumber <= 0) {
      setStatus({ tone: 'error', message: 'Prediction price must be a positive integer.' });
      return;
    }

    let stakeValue: bigint;
    try {
      stakeValue = parseEther(stake);
    } catch (error) {
      setStatus({ tone: 'error', message: 'Stake must be a valid ETH amount.' });
      return;
    }

    if (stakeValue <= 0n) {
      setStatus({ tone: 'error', message: 'Stake must be greater than zero.' });
      return;
    }

    setIsSubmitting(true);

    try {
      const encryptedInput = await instance
        .createEncryptedInput(contractAddress, account)
        .add64(BigInt(priceNumber))
        .add8(BigInt(direction))
        .encrypt();

      const signer = await signerPromise;
      const contract = new Contract(contractAddress, CONTRACT_ABI, signer);

      const tx = await contract.submitPrediction(
        asset,
        targetDayNumber,
        encryptedInput.handles[0],
        encryptedInput.handles[1],
        encryptedInput.inputProof,
        { value: stakeValue },
      );
      await tx.wait();

      setStatus({ tone: 'success', message: 'Prediction secured on-chain.' });
      setPrice('');
    } catch (error) {
      console.error('Prediction submission failed:', error);
      setStatus({ tone: 'error', message: 'Submission failed. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="panel prediction-panel reveal">
      <h3>Encrypted prediction</h3>
      <p>Lock in a price and direction. Your stake converts to points if the prediction is correct.</p>

      <form onSubmit={handleSubmit} className="prediction-form">
        <div className="field">
          <label className="field-label">Asset</label>
          <div className="asset-toggle">
            {assets.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`toggle-pill ${asset === option.id ? 'active' : ''}`}
                onClick={() => onAssetChange(option.id)}
              >
                <span>{option.symbol}</span>
                <small>{option.name}</small>
              </button>
            ))}
          </div>
        </div>

        <div className="field split">
          <div>
            <label className="field-label" htmlFor="targetDay">
              Target UTC day
            </label>
            <input
              id="targetDay"
              type="number"
              min={0}
              value={targetDay}
              onChange={(event) => onTargetDayChange(event.target.value)}
              className="text-input"
              placeholder="e.g. 20341"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="stake">
              Stake (ETH)
            </label>
            <input
              id="stake"
              type="text"
              value={stake}
              onChange={(event) => setStake(event.target.value)}
              className="text-input"
              placeholder="0.01"
            />
          </div>
        </div>

        <div className="field split">
          <div>
            <label className="field-label" htmlFor="priceInput">
              Predicted {assetLabel} price
            </label>
            <input
              id="priceInput"
              type="number"
              min={0}
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              className="text-input"
              placeholder="e.g. 2450"
            />
          </div>
          <div>
            <label className="field-label">Direction</label>
            <div className="direction-toggle">
              <button
                type="button"
                className={`toggle-pill ${direction === '1' ? 'active' : ''}`}
                onClick={() => setDirection('1')}
              >
                Above
              </button>
              <button
                type="button"
                className={`toggle-pill ${direction === '2' ? 'active' : ''}`}
                onClick={() => setDirection('2')}
              >
                Below
              </button>
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="primary-button"
          disabled={isSubmitting || isZamaLoading || !contractAddress}
        >
          {isSubmitting ? 'Encrypting & submitting...' : 'Submit encrypted prediction'}
        </button>
      </form>

      {status ? <div className={`status-banner ${status.tone}`}>{status.message}</div> : null}
    </section>
  );
}
