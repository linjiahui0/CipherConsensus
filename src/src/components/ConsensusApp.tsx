import { useEffect, useState } from 'react';
import { useAccount, useReadContract } from 'wagmi';

import { Header } from './Header';
import { PredictionForm } from './PredictionForm';
import { StatusPanel } from './StatusPanel';
import { PriceBoard } from './PriceBoard';
import { CONTRACT_ABI } from '../config/contracts';
import { useZamaInstance } from '../hooks/useZamaInstance';
import { useEthersSigner } from '../hooks/useEthersSigner';
import '../styles/ConsensusApp.css';

const ASSETS = [
  { id: 0, symbol: 'ETH', name: 'Ethereum' },
  { id: 1, symbol: 'BTC', name: 'Bitcoin' },
] as const;

export function ConsensusApp() {
  const { address } = useAccount();
  const { instance, isLoading: zamaLoading, error: zamaError } = useZamaInstance();
  const signerPromise = useEthersSigner();

  const [contractInput, setContractInput] = useState('');
  const [asset, setAsset] = useState<number>(ASSETS[0].id);
  const [targetDay, setTargetDay] = useState('');

  const contractAddress = "0xA51A97665eA3A64F3F404237aBD1510F454E542A"

  const { data: currentDayData } = useReadContract({
    address: contractAddress,
    abi: CONTRACT_ABI,
    functionName: 'currentDay',
    query: {
      enabled: !!contractAddress,
    },
  });

  const currentDay = currentDayData !== undefined ? Number(currentDayData) : undefined;

  useEffect(() => {
    if (currentDay !== undefined && targetDay === '') {
      setTargetDay(String(currentDay + 1));
    }
  }, [currentDay, targetDay]);

  const isAddressReady = !!contractAddress;

  return (
    <div className="consensus-app">
      <Header />

      <section className="hero">
        <div className="hero-text">
          <span className="hero-kicker">Daily UTC consensus</span>
          <h2 className="hero-title">Predict ETH &amp; BTC with encrypted conviction.</h2>
          <p className="hero-description">
            Submit your forecast and direction using Zama FHE. Each day&apos;s price is locked at UTC0, and
            confirmations the next day award encrypted points equal to your stake.
          </p>
          <div className="hero-status">
            <div>
              <span className="status-label">Wallet</span>
              <p className="status-value">{address ?? 'Connect to begin'}</p>
            </div>
            <div>
              <span className="status-label">Zama</span>
              <p className="status-value">{zamaLoading ? 'Initializing...' : zamaError ?? 'Ready'}</p>
            </div>
          </div>
        </div>

        <div className="panel contract-panel reveal delay-1">
          <h3>Contract checkpoint</h3>
          <p>Paste the deployed CipherConsensus address to activate predictions.</p>
          <label className="field-label" htmlFor="contractAddress">
            Contract Address
          </label>
          <input
            id="contractAddress"
            value={contractInput}
            onChange={(event) => setContractInput(event.target.value.trim())}
            placeholder="0xA51A97665eA3A64F3F404237aBD1510F454E542A"
            className="text-input"
          />
          <div className={`address-pill ${isAddressReady ? 'valid' : 'invalid'}`}>
            {isAddressReady ? 'Contract ready' : 'Awaiting address'}
          </div>
          {currentDay !== undefined ? (
            <div className="day-indicator">
              <span>Current UTC day</span>
              <strong>{currentDay}</strong>
            </div>
          ) : (
            <div className="day-indicator placeholder">
              <span>Current UTC day</span>
              <strong>--</strong>
            </div>
          )}
        </div>
      </section>

      <section className="grid">
        <PredictionForm
          asset={asset}
          assets={ASSETS}
          onAssetChange={setAsset}
          targetDay={targetDay}
          onTargetDayChange={setTargetDay}
          currentDay={currentDay}
          contractAddress={contractAddress}
          account={address}
          instance={instance}
          signerPromise={signerPromise}
          isZamaLoading={zamaLoading}
        />

        <StatusPanel
          asset={asset}
          assets={ASSETS}
          targetDay={targetDay}
          currentDay={currentDay}
          contractAddress={contractAddress}
          account={address}
          instance={instance}
          signerPromise={signerPromise}
          isZamaLoading={zamaLoading}
        />

        <PriceBoard
          assets={ASSETS}
          contractAddress={contractAddress}
          currentDay={currentDay}
        />
      </section>
    </div>
  );
}
