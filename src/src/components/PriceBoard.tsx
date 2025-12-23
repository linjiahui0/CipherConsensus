import type { Address } from 'viem';
import { useReadContract } from 'wagmi';

import { CONTRACT_ABI } from '../config/contracts';
import '../styles/PriceBoard.css';

type AssetOption = {
  id: number;
  symbol: string;
  name: string;
};

interface PriceBoardProps {
  assets: readonly AssetOption[];
  contractAddress?: Address;
  currentDay?: number;
}

type DailyPriceData = readonly [bigint, boolean];

export function PriceBoard({ assets, contractAddress, currentDay }: PriceBoardProps) {
  const day = currentDay ?? 0;
  const previousDay = currentDay !== undefined ? Math.max(day - 1, 0) : undefined;

  const [ethOption, btcOption] = assets;

  const { data: ethTodayData } = useReadContract({
    address: contractAddress,
    abi: CONTRACT_ABI,
    functionName: 'getDailyPrice',
    args: currentDay !== undefined && ethOption ? [day, ethOption.id] : undefined,
    query: { enabled: !!contractAddress && currentDay !== undefined && !!ethOption },
  });

  const { data: ethYesterdayData } = useReadContract({
    address: contractAddress,
    abi: CONTRACT_ABI,
    functionName: 'getDailyPrice',
    args: previousDay !== undefined && ethOption ? [previousDay, ethOption.id] : undefined,
    query: { enabled: !!contractAddress && previousDay !== undefined && !!ethOption },
  });

  const { data: btcTodayData } = useReadContract({
    address: contractAddress,
    abi: CONTRACT_ABI,
    functionName: 'getDailyPrice',
    args: currentDay !== undefined && btcOption ? [day, btcOption.id] : undefined,
    query: { enabled: !!contractAddress && currentDay !== undefined && !!btcOption },
  });

  const { data: btcYesterdayData } = useReadContract({
    address: contractAddress,
    abi: CONTRACT_ABI,
    functionName: 'getDailyPrice',
    args: previousDay !== undefined && btcOption ? [previousDay, btcOption.id] : undefined,
    query: { enabled: !!contractAddress && previousDay !== undefined && !!btcOption },
  });

  const rows = [
    ethOption && {
      option: ethOption,
      today: ethTodayData as DailyPriceData | undefined,
      yesterday: ethYesterdayData as DailyPriceData | undefined,
    },
    btcOption && {
      option: btcOption,
      today: btcTodayData as DailyPriceData | undefined,
      yesterday: btcYesterdayData as DailyPriceData | undefined,
    },
  ].filter(Boolean) as { option: AssetOption; today?: DailyPriceData; yesterday?: DailyPriceData }[];

  return (
    <section className="panel price-panel reveal delay-2">
      <h3>Daily price board</h3>
      <p>Live record of UTC0 price updates for the current and previous day.</p>

      <div className="price-grid">
        {rows.map(({ option, today, yesterday }) => (
          <div key={option.id} className="price-card">
            <div>
              <span className="asset-label">{option.symbol}</span>
              <p className="asset-name">{option.name}</p>
            </div>
            <div className="price-values">
              <div>
                <span className="metric-label">Today</span>
                <p className="metric-value">{today && today[1] ? today[0].toString() : 'Pending'}</p>
              </div>
              <div>
                <span className="metric-label">Yesterday</span>
                <p className="metric-value">{yesterday && yesterday[1] ? yesterday[0].toString() : '--'}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
