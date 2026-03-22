// Yahoo Finance proxy — free, no API key, no rate limits
const PROXY = 'https://corsproxy.io/?url=';
const yahoo = (path) => `${PROXY}${encodeURIComponent('https://query1.finance.yahoo.com' + path)}`;

// ── Real-time quote ──────────────────────────────────────────
export const fetchQuote = async (symbol) => {
  const res  = await fetch(yahoo(`/v8/finance/chart/${symbol}?interval=1d&range=1d`));
  if (!res.ok) throw new Error(`${symbol}: ${res.status}`);
  const json = await res.json();
  const meta = json?.chart?.result?.[0]?.meta;
  if (!meta)  throw new Error(`No data for ${symbol}`);
  const price     = meta.regularMarketPrice      ?? 0;
  const prevClose = meta.chartPreviousClose       ?? meta.previousClose ?? price;
  const change    = prevClose ? ((price - prevClose) / prevClose) * 100 : 0;
  return {
    price,
    change:    parseFloat(change.toFixed(2)),
    open:      meta.regularMarketOpen    ?? price,
    high:      meta.regularMarketDayHigh ?? price,
    low:       meta.regularMarketDayLow  ?? price,
    prevClose,
  };
};

// ── Full company profile + financials from Yahoo ─────────────
export const fetchProfile = async (symbol) => {
  try {
    const res  = await fetch(yahoo(`/v10/finance/quoteSummary/${symbol}?modules=assetProfile,summaryDetail,defaultKeyStatistics,financialData,price`));
    if (!res.ok) throw new Error(`Profile fetch failed: ${res.status}`);
    const json   = await res.json();
    const result = json?.quoteSummary?.result?.[0];
    if (!result) throw new Error('No profile data');

    const profile  = result.assetProfile      ?? {};
    const summary  = result.summaryDetail      ?? {};
    const keyStats = result.defaultKeyStatistics ?? {};
    const price    = result.price              ?? {};

    // Format large numbers
    const fmt = (n) => {
      if (!n || n === 0) return '—';
      if (n >= 1e12) return (n / 1e12).toFixed(1) + 'T';
      if (n >= 1e9)  return (n / 1e9).toFixed(1)  + 'B';
      if (n >= 1e6)  return (n / 1e6).toFixed(1)  + 'M';
      return n.toFixed(2);
    };

    const fmtVol = (n) => {
      if (!n) return '—';
      if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
      if (n >= 1e6) return (n / 1e6).toFixed(0) + 'M';
      if (n >= 1e3) return (n / 1e3).toFixed(0) + 'K';
      return n.toString();
    };

    return {
      // Company info
      name:        price.longName           ?? price.shortName  ?? symbol,
      sector:      profile.sector           ?? 'Unknown',
      industry:    profile.industry         ?? '—',
      description: profile.longBusinessSummary ?? 'No description available.',
      ceo:         profile.companyOfficers?.[0]?.name ?? '—',
      employees:   profile.fullTimeEmployees ? profile.fullTimeEmployees.toLocaleString() + '+' : '—',
      hq:          [profile.city, profile.state, profile.country].filter(Boolean).join(', ') || '—',
      website:     profile.website          ?? '—',
      founded:     '—', // not available from Yahoo

      // Financials
      mktCap:      fmt(price.marketCap?.raw),
      pe:          summary.trailingPE?.raw   ? parseFloat(summary.trailingPE.raw.toFixed(1)) : null,
      forwardPE:   summary.forwardPE?.raw    ? parseFloat(summary.forwardPE.raw.toFixed(1))  : null,
      eps:         keyStats.trailingEps?.raw ? parseFloat(keyStats.trailingEps.raw.toFixed(2)) : null,
      week52Hi:    summary.fiftyTwoWeekHigh?.raw ?? null,
      week52Lo:    summary.fiftyTwoWeekLow?.raw  ?? null,
      avgVol:      fmtVol(summary.averageVolume?.raw),
      divYield:    summary.dividendYield?.raw
                     ? (summary.dividendYield.raw * 100).toFixed(1) + '%'
                     : '0.0%',
      beta:        summary.beta?.raw         ? parseFloat(summary.beta.raw.toFixed(2)) : null,
      roe:         keyStats.returnOnEquity?.raw
                     ? (keyStats.returnOnEquity.raw * 100).toFixed(1) + '%'
                     : '—',
      revenueGrowth: keyStats.revenueGrowth?.raw
                     ? (keyStats.revenueGrowth.raw * 100).toFixed(1) + '%'
                     : '—',
      cap: price.marketCap?.raw >= 10e9 ? 'Large'
         : price.marketCap?.raw >= 2e9  ? 'Mid'
         : 'Small',
    };
  } catch (err) {
    console.warn(`Profile failed for ${symbol}:`, err.message);
    return null;
  }
};

// ── Historical candles ───────────────────────────────────────
export const fetchCandles = async (symbol, days = 90) => {
  try {
    const to   = Math.floor(Date.now() / 1000);
    const from = to - days * 24 * 60 * 60;
    const res  = await fetch(yahoo(`/v8/finance/chart/${symbol}?interval=1d&period1=${from}&period2=${to}`));
    if (!res.ok) throw new Error(`Chart failed: ${res.status}`);
    const json   = await res.json();
    const result = json?.chart?.result?.[0];
    if (!result)  throw new Error('No chart data');
    const { timestamp, indicators } = result;
    const { close, open, high, low, volume } = indicators.quote[0];
    return timestamp.map((t, i) => ({
      date:   new Date(t * 1000).toLocaleDateString('en-US', { month:'short', day:'numeric' }),
      price:  parseFloat((close[i]  ?? 0).toFixed(2)),
      open:   parseFloat((open[i]   ?? 0).toFixed(2)),
      high:   parseFloat((high[i]   ?? 0).toFixed(2)),
      low:    parseFloat((low[i]    ?? 0).toFixed(2)),
      volume: volume[i] ?? 0,
    })).filter(d => d.price > 0);
  } catch (err) {
    console.warn(`Chart failed for ${symbol}:`, err.message);
    return [];
  }
};

// ── VIX ─────────────────────────────────────────────────────
export const fetchVIX = async () => {
  try {
    const res  = await fetch(yahoo('/v8/finance/chart/%5EVIX?interval=1d&range=1d'));
    const json = await res.json();
    const vix  = json?.chart?.result?.[0]?.meta?.regularMarketPrice;
    return vix ? parseFloat(vix.toFixed(1)) : 20.0;
  } catch {
    return 20.0;
  }
};

// ── Batch quote fetcher ──────────────────────────────────────
export const fetchAllQuotes = async (symbols, onProgress) => {
  const BATCH   = 10;
  const DELAY   = 300;
  const results = {};
  const vix     = await fetchVIX();
  const batches = [];

  for (let i = 0; i < symbols.length; i += BATCH) {
    batches.push(symbols.slice(i, i + BATCH));
  }

  let done = 0;
  for (const batch of batches) {
    const settled = await Promise.allSettled(batch.map(sym => fetchQuote(sym)));
    settled.forEach((result, i) => {
      const sym = batch[i];
      done++;
      if (onProgress) onProgress(sym, done, symbols.length);
      results[sym] = result.status === 'fulfilled' ? result.value : null;
    });
    if (done < symbols.length) {
      await new Promise(r => setTimeout(r, DELAY));
    }
  }
  return { quotes: results, vix };
};

// ── Search any symbol on Yahoo Finance ──────────────────────
export const searchSymbol = async (query) => {
  try {
    const res  = await fetch(yahoo(`/v1/finance/search?q=${encodeURIComponent(query)}&quotesCount=8&newsCount=0`));
    const json = await res.json();
    return (json?.quotes ?? [])
      .filter(q => q.quoteType === 'EQUITY')
      .map(q => ({
        symbol:   q.symbol,
        name:     q.longname ?? q.shortname ?? q.symbol,
        exchange: q.exchange ?? '—',
      }));
  } catch {
    return [];
  }
};