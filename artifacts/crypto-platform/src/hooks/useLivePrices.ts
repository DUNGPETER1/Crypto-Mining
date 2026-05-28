import { useState, useEffect } from "react";

interface CryptoPrices {
  btc: { usd: number; usd_24h_change: number };
  eth: { usd: number; usd_24h_change: number };
  usdt: { usd: number; usd_24h_change: number };
}

const FALLBACK: CryptoPrices = {
  btc:  { usd: 83241.50, usd_24h_change: 2.34 },
  eth:  { usd: 3241.80,  usd_24h_change: 1.18 },
  usdt: { usd: 1.00,     usd_24h_change: 0.00 },
};

export function useLivePrices() {
  const [prices, setPrices] = useState<CryptoPrices>(FALLBACK);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchPrices = async () => {
      try {
        const res = await fetch(
          "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether&vs_currencies=usd&include_24hr_change=true",
          { signal: AbortSignal.timeout(8000) }
        );
        if (!res.ok) throw new Error("fetch failed");
        const data = await res.json();
        if (!mounted) return;
        setPrices({
          btc:  { usd: data.bitcoin?.usd ?? FALLBACK.btc.usd,  usd_24h_change: data.bitcoin?.usd_24h_change ?? FALLBACK.btc.usd_24h_change },
          eth:  { usd: data.ethereum?.usd ?? FALLBACK.eth.usd,  usd_24h_change: data.ethereum?.usd_24h_change ?? FALLBACK.eth.usd_24h_change },
          usdt: { usd: data.tether?.usd ?? FALLBACK.usdt.usd,   usd_24h_change: data.tether?.usd_24h_change ?? FALLBACK.usdt.usd_24h_change },
        });
        setLastUpdated(new Date());
      } catch {
        // keep fallback on error
      }
    };

    fetchPrices();
    const id = setInterval(fetchPrices, 60_000);
    return () => { mounted = false; clearInterval(id); };
  }, []);

  return { prices, lastUpdated };
}
