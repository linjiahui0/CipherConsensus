import { useEffect, useMemo, useState } from 'react';
import { Contract } from 'ethers';
import type { Address } from 'viem';
import { formatEther } from 'viem';
import type { JsonRpcSigner } from 'ethers';
import { useReadContract } from 'wagmi';

import { CONTRACT_ABI } from '../config/contracts';
import '../styles/StatusPanel.css';

type AssetOption = {
  id: number;
  symbol: string;
  name: string;
};

interface StatusPanelProps {
  assets: readonly AssetOption[];
  asset: number;
  targetDay: string;
  currentDay?: number;
  contractAddress?: Address;
  account?: Address;
  instance: any;
  signerPromise?: Promise<JsonRpcSigner>;
  isZamaLoading: boolean;
}

type PredictionData = readonly [string, string, bigint, boolean, boolean];
type DailyPriceData = readonly [bigint, boolean];
const ZERO_HASH = `0x${'0'.repeat(64)}`;

export function StatusPanel({
  assets,
  asset,
  targetDay,
  currentDay,
  contractAddress,
  account,
  instance,
  signerPromise,
  isZamaLoading,
}: StatusPanelProps) {
  const [predictionReveal, setPredictionReveal] = useState<{ price?: string; direction?: string } | null>(null);
  const [pointsReveal, setPointsReveal] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);

  useEffect(() => {
    setPredictionReveal(null);
    setStatusMessage(null);
  }, [asset, targetDay]);

  const dayNumber = Number(targetDay);
  const hasDay = targetDay !== '' && Number.isInteger(dayNumber);
  const canQuery = !!contractAddress && !!account && hasDay;

  const { data: predictionData } = useReadContract({
    address: contractAddress,
    abi: CONTRACT_ABI,
    functionName: 'getPrediction',
    args: canQuery ? [account as Address, asset, dayNumber] : undefined,
    query: { enabled: canQuery },
  });

  const { data: pointsData } = useReadContract({
    address: contractAddress,
    abi: CONTRACT_ABI,
    functionName: 'getPoints',
    args: account ? [account] : undefined,
    query: { enabled: !!contractAddress && !!account },
  });

  const { data: dailyPriceData } = useReadContract({
    address: contractAddress,
    abi: CONTRACT_ABI,
    functionName: 'getDailyPrice',
    args: canQuery ? [dayNumber, asset] : undefined,
    query: { enabled: canQuery },
  });

  const prediction = predictionData as PredictionData | undefined;
  const priceSnapshot = dailyPriceData as DailyPriceData | undefined;

  const assetLabel = assets.find((option) => option.id === asset)?.symbol ?? 'Asset';
  const hasPrediction = prediction ? prediction[4] : false;
  const confirmed = prediction ? prediction[3] : false;
  const stake = prediction ? prediction[2] : 0n;
  const priceSet = priceSnapshot ? priceSnapshot[1] : false;

  const canConfirm =
    hasPrediction && !confirmed && priceSet && currentDay !== undefined && dayNumber < currentDay;

  const statusLabel = useMemo(() => {
    if (!hasPrediction) return 'No prediction submitted yet.';
    if (confirmed) return 'Prediction confirmed. Points processed.';
    if (!priceSet) return 'Waiting for the daily price update.';
    if (currentDay !== undefined && dayNumber >= currentDay) return 'Confirmation opens tomorrow.';
    return 'Ready to confirm.';
  }, [confirmed, currentDay, dayNumber, hasPrediction, priceSet]);

  const pointsDisplay = useMemo(() => {
    if (!pointsReveal) return 'Hidden';
    try {
      return `${formatEther(BigInt(pointsReveal))} ETH`;
    } catch {
      return pointsReveal;
    }
  }, [pointsReveal]);

  const decryptHandles = async (handles: string[]) => {
    if (!instance || !signerPromise || !contractAddress || !account) {
      throw new Error('Missing dependencies for decryption.');
    }

    const keypair = instance.generateKeypair();
    const handleContractPairs = handles.map((handle) => ({ handle, contractAddress }));
    const startTimeStamp = Math.floor(Date.now() / 1000).toString();
    const durationDays = '3';
    const contractAddresses = [contractAddress];

    const eip712 = instance.createEIP712(keypair.publicKey, contractAddresses, startTimeStamp, durationDays);
    const signer = await signerPromise;
    const signature = await signer.signTypedData(
      eip712.domain,
      { UserDecryptRequestVerification: eip712.types.UserDecryptRequestVerification },
      eip712.message,
    );

    return instance.userDecrypt(
      handleContractPairs,
      keypair.privateKey,
      keypair.publicKey,
      signature.replace('0x', ''),
      contractAddresses,
      account,
      startTimeStamp,
      durationDays,
    );
  };

  const handleDecryptPrediction = async () => {
    if (!prediction || !prediction[4]) {
      setStatusMessage('Submit a prediction to decrypt it.');
      return;
    }

    setIsDecrypting(true);
    setStatusMessage(null);
    try {
      const result = await decryptHandles([prediction[0], prediction[1]]);
      const priceValue = result[prediction[0]] ?? '0';
      const directionValue = result[prediction[1]] ?? '0';

      setPredictionReveal({
        price: priceValue.toString(),
        direction: directionValue.toString(),
      });
    } catch (error) {
      console.error('Failed to decrypt prediction:', error);
      setStatusMessage('Unable to decrypt prediction.');
    } finally {
      setIsDecrypting(false);
    }
  };

  const handleDecryptPoints = async () => {
    if (!pointsData || pointsData === ZERO_HASH) {
      setPointsReveal('0');
      return;
    }

    setIsDecrypting(true);
    setStatusMessage(null);
    try {
      const result = await decryptHandles([pointsData as string]);
      const value = result[pointsData as string] ?? '0';
      setPointsReveal(value.toString());
    } catch (error) {
      console.error('Failed to decrypt points:', error);
      setStatusMessage('Unable to decrypt points.');
    } finally {
      setIsDecrypting(false);
    }
  };

  const handleConfirm = async () => {
    if (!contractAddress || !signerPromise) {
      setStatusMessage('Connect your wallet to confirm.');
      return;
    }

    setIsConfirming(true);
    setStatusMessage(null);
    try {
      const signer = await signerPromise;
      const contract = new Contract(contractAddress, CONTRACT_ABI, signer);
      const tx = await contract.confirmPrediction(asset, dayNumber);
      await tx.wait();
      setStatusMessage('Confirmation submitted.');
    } catch (error) {
      console.error('Failed to confirm prediction:', error);
      setStatusMessage('Confirmation failed. Please retry.');
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <section className="panel status-panel reveal delay-1">
      <div className="panel-header">
        <div>
          <h3>Prediction status</h3>
          <p>Track encrypted data, confirmation windows, and points.</p>
        </div>
        <div className="asset-chip">{assetLabel}</div>
      </div>

      <div className="status-grid">
        <div>
          <span className="metric-label">Stake</span>
          <p className="metric-value">{stake > 0n ? `${formatEther(stake)} ETH` : '--'}</p>
        </div>
        <div>
          <span className="metric-label">Target day</span>
          <p className="metric-value">{Number.isInteger(dayNumber) ? dayNumber : '--'}</p>
        </div>
        <div>
          <span className="metric-label">Daily price</span>
          <p className="metric-value">{priceSet ? priceSnapshot?.[0].toString() : 'Not posted'}</p>
        </div>
      </div>

      <div className="status-line">
        <span>Status</span>
        <strong>{statusLabel}</strong>
      </div>

      <div className="action-row">
        <button
          type="button"
          className="secondary-button"
          onClick={handleDecryptPrediction}
          disabled={isDecrypting || isZamaLoading || !hasPrediction}
        >
          {isDecrypting ? 'Decrypting...' : 'Decrypt prediction'}
        </button>
        <button
          type="button"
          className="primary-button"
          onClick={handleConfirm}
          disabled={!canConfirm || isConfirming}
        >
          {isConfirming ? 'Confirming...' : 'Confirm prediction'}
        </button>
      </div>

      {predictionReveal ? (
        <div className="reveal-card">
          <div>
            <span className="metric-label">Predicted price</span>
            <p className="metric-value">{predictionReveal.price}</p>
          </div>
          <div>
            <span className="metric-label">Direction</span>
            <p className="metric-value">
              {predictionReveal.direction === '1' ? 'Above' : predictionReveal.direction === '2' ? 'Below' : 'Unknown'}
            </p>
          </div>
        </div>
      ) : null}

      <div className="points-card">
        <div>
          <span className="metric-label">Encrypted points</span>
          <p className="metric-value">{pointsDisplay}</p>
        </div>
        <button
          type="button"
          className="ghost-button"
          onClick={handleDecryptPoints}
          disabled={isDecrypting || isZamaLoading}
        >
          Reveal points
        </button>
      </div>

      {statusMessage ? <div className="status-banner info">{statusMessage}</div> : null}
    </section>
  );
}
