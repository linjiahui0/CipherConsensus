import { ConnectButton } from '@rainbow-me/rainbowkit';
import '../styles/Header.css';

export function Header() {
  return (
    <header className="header">
      <div className="header-content">
        <div className="header-left">
          <div className="brand-mark">CC</div>
          <div>
            <h1 className="header-title">CipherConsensus</h1>
            <p className="header-subtitle">Encrypted forecasts for ETH &amp; BTC, updated daily at UTC0.</p>
          </div>
        </div>
        <div className="header-actions">
          <ConnectButton />
        </div>
      </div>
    </header>
  );
}
