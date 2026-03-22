import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import StockProfile from './components/StockProfile.jsx';
import { ALL_STOCKS, SECTOR_COLORS, getSectorColor, getDipScore, getSignal } from './stocks.js';
import { fetchAllQuotes, fetchProfile, searchSymbol } from './finnhub.js';

const Spark = ({ change }) => {
  const s = Math.abs(parseFloat(change) * 17);
  const vals = Array.from({ length:7 }, (_,i) =>
    i === 6 ? parseFloat(change) : Math.sin(s + i * 1.7) * 1.5
  );
  const max = Math.max(...vals), min = Math.min(...vals), range = max - min || 1;
  const w = 80, h = 28, p = 3;
  const pts = vals.map((v,i) => `${p+(i/6)*(w-p*2)},${p+((max-v)/range)*(h-p*2)}`).join(' ');
  const color = parseFloat(change) >= 0 ? '#00ff88' : '#ff4466';
  return (
    <svg width={w} height={h}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" opacity="0.7"/>
      <circle cx={p+(6/6)*(w-p*2)} cy={p+((max-parseFloat(change))/range)*(h-p*2)} r="2.5" fill={color}/>
    </svg>
  );
};

export default function App() {
  const [stocks,       setStocks]       = useState([]);
  const [profiles,     setProfiles]     = useState({});   // cached profiles by symbol
  const [vix,          setVix]          = useState('—');
  const [selected,     setSelected]     = useState(null);
  const [loading,      setLoading]      = useState(false);
  const [loadingMsg,   setLoadingMsg]   = useState('');
  const [error,        setError]        = useState(null);
  const [lastUpdate,   setLastUpdate]   = useState(null);

  // Search
  const [search,       setSearch]       = useState('');
  const [searchResults,setSearchResults]= useState([]);
  const [searching,    setSearching]    = useState(false);
  const [showSearch,   setShowSearch]   = useState(false);
  const searchRef = useRef(null);

  // Filters
  const [sectorFilter, setSectorFilter] = useState('ALL');
  const [capFilter,    setCapFilter]    = useState('ALL');
  const [groupBy,      setGroupBy]      = useState('sector');
  const [showDipsOnly, setShowDipsOnly] = useState(false);
  const [sortBy,       setSortBy]       = useState('change');

  // Notifications
  const [notifEnabled,   setNotifEnabled]   = useState(false);
  const [notifThreshold, setNotifThreshold] = useState('STRONG BUY');
  const [autoRefresh,    setAutoRefresh]    = useState(false);
  const [refreshMins,    setRefreshMins]    = useState(5);
  const [notifLog,       setNotifLog]       = useState([]);
  const [showNotif,      setShowNotif]      = useState(false);
  const [toasts,         setToasts]         = useState([]);
  const alertedRef  = useRef(new Set());
  const intervalRef = useRef(null);

  const addToast = (msg, color = '#00ff88') => {
    const id = Date.now();
    setToasts(p => [...p, { id, msg, color }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 5000);
  };

  const sendNotif = (stock, score, signal) => {
    if (Notification.permission === 'granted') {
      try {
        new Notification(`DipRadar 🚨 ${stock.symbol}`, {
          body: `${stock.name} dropped ${stock.change}% | ${signal.label} | Score: ${score}/100`,
          tag: stock.symbol,
          requireInteraction: true,
        });
      } catch {}
    }
  };

  const checkDips = useCallback((list) => {
    if (!notifEnabled) return;
    list.forEach(s => {
      const score  = getDipScore(s.change, s.vix);
      const signal = getSignal(score);
      const meets  = notifThreshold === 'WATCH' ? score >= 45 : score >= 70;
      const key    = `${s.symbol}-${s.change}`;
      if (meets && !alertedRef.current.has(key)) {
        alertedRef.current.add(key);
        sendNotif(s, score, signal);
        addToast(`🚨 ${s.symbol} ${s.change}% — ${signal.label}`, signal.color);
        setNotifLog(p => [{
          time: new Date().toLocaleTimeString(),
          symbol: s.symbol, name: s.name,
          change: s.change, signal: signal.label,
          score, color: signal.color,
        }, ...p].slice(0, 30));
      }
    });
  }, [notifEnabled, notifThreshold]);

  // Load quotes + fetch profiles in background
  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setLoadingMsg('Fetching live prices...');
    try {
      const symbols = ALL_STOCKS.map(s => s.symbol);
      const { quotes, vix: liveVix } = await fetchAllQuotes(symbols, (sym, i, total) => {
        setLoadingMsg(`Loading ${sym}... (${i}/${total})`);
      });
      setVix(liveVix.toFixed(1));

      const result = ALL_STOCKS.map(s => {
        const q = quotes[s.symbol];
        const cached = profiles[s.symbol];
        return {
          ...s,
          price:     q ? q.price.toFixed(2)  : '—',
          change:    q ? q.change.toFixed(2) : '0.00',
          high:      q?.high      ?? null,
          low:       q?.low       ?? null,
          prevClose: q?.prevClose ?? null,
          open:      q?.open      ?? null,
          vix:       liveVix.toFixed(1),
          // Use cached profile data for table display
          sector:    cached?.sector   ?? 'Unknown',
          cap:       cached?.cap      ?? 'Large',
          mktCap:    cached?.mktCap   ?? '—',
        };
      });

      setStocks(result);
      setLastUpdate(new Date());
      setLoadingMsg('');
      checkDips(result);

      // Fetch profiles in background for any not yet cached
      const uncached = ALL_STOCKS.filter(s => !profiles[s.symbol]);
      if (uncached.length > 0) {
        setLoadingMsg(`Loading company profiles...`);
        for (let i = 0; i < uncached.length; i += 5) {
          const batch = uncached.slice(i, i + 5);
          const settled = await Promise.allSettled(
            batch.map(s => fetchProfile(s.symbol))
          );
          const newProfiles = {};
          settled.forEach((res, j) => {
            if (res.status === 'fulfilled' && res.value) {
              newProfiles[batch[j].symbol] = res.value;
            }
          });
          setProfiles(prev => ({ ...prev, ...newProfiles }));
          // Update stocks with new sector/cap info
          setStocks(prev => prev.map(s => ({
            ...s,
            sector: newProfiles[s.symbol]?.sector ?? s.sector,
            cap:    newProfiles[s.symbol]?.cap    ?? s.cap,
            mktCap: newProfiles[s.symbol]?.mktCap ?? s.mktCap,
          })));
          await new Promise(r => setTimeout(r, 300));
        }
        setLoadingMsg('');
      }
    } catch (err) {
      setError(`❌ ${err.message}`);
      setLoadingMsg('');
    } finally {
      setLoading(false);
    }
  }, [checkDips, profiles]);

  useEffect(() => { loadData(); }, []);

  // Auto-refresh
  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (autoRefresh) {
      intervalRef.current = setInterval(loadData, refreshMins * 60 * 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [autoRefresh, refreshMins, loadData]);

  // Search any symbol on Yahoo Finance
  useEffect(() => {
    if (search.length < 1) { setSearchResults([]); setShowSearch(false); return; }
    const timer = setTimeout(async () => {
      setSearching(true);
      const results = await searchSymbol(search);
      setSearchResults(results);
      setShowSearch(results.length > 0);
      setSearching(false);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Add any stock from search
  const addStock = async (sym, name) => {
    setShowSearch(false);
    setSearch('');
    // Check if already in list
    if (stocks.find(s => s.symbol === sym)) {
      addToast(`${sym} is already in your list`, '#ffd700');
      return;
    }
    addToast(`➕ Adding ${sym}...`, '#00ff88');
    try {
      const [quote, prof] = await Promise.all([
        fetchAllQuotes([sym], null).then(r => r.quotes[sym]),
        fetchProfile(sym),
      ]);
      const vixNum = parseFloat(vix) || 20;
      const newStock = {
        symbol:    sym,
        name:      prof?.name ?? name,
        sector:    prof?.sector ?? 'Unknown',
        cap:       prof?.cap    ?? 'Large',
        mktCap:    prof?.mktCap ?? '—',
        price:     quote ? quote.price.toFixed(2)  : '—',
        change:    quote ? quote.change.toFixed(2) : '0.00',
        high:      quote?.high      ?? null,
        low:       quote?.low       ?? null,
        prevClose: quote?.prevClose ?? null,
        vix:       vixNum.toFixed(1),
      };
      if (prof) setProfiles(p => ({ ...p, [sym]: prof }));
      setStocks(p => [newStock, ...p]);
      addToast(`✅ ${sym} added!`, '#00ff88');
    } catch {
      addToast(`❌ Could not add ${sym}`, '#ff4466');
    }
  };

  const requestNotif = async () => {
    const perm = await Notification.requestPermission();
    if (perm === 'granted') { setNotifEnabled(true); addToast('✅ Notifications enabled!', '#00ff88'); }
    else addToast('❌ Blocked. Allow in browser settings.', '#ff4466');
  };

  // Get unique sectors from loaded profiles
  const sectors = useMemo(() => {
    const s = new Set(stocks.map(st => st.sector).filter(s => s && s !== 'Unknown'));
    return ['ALL', ...Array.from(s).sort()];
  }, [stocks]);

  const caps = ['ALL', 'Large', 'Mid', 'Small'];

  // Filtering & sorting
  const filtered = useMemo(() => {
    let list = stocks
      .filter(s => {
        const q = search.toLowerCase();
        return !showSearch && (
          s.symbol.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          search === ''
        );
      })
      .filter(s => sectorFilter === 'ALL' || s.sector === sectorFilter)
      .filter(s => capFilter === 'ALL' || s.cap === capFilter)
      .filter(s => !showDipsOnly || parseFloat(s.change) <= -1.0);

    return [...list].sort((a, b) => {
      if (sortBy === 'change') return parseFloat(a.change) - parseFloat(b.change);
      if (sortBy === 'score')  return getDipScore(b.change, b.vix) - getDipScore(a.change, a.vix);
      return a.symbol.localeCompare(b.symbol);
    });
  }, [stocks, search, showSearch, sectorFilter, capFilter, showDipsOnly, sortBy]);

  const grouped = useMemo(() => {
    if (groupBy === 'none') return [{ label:'ALL', items:filtered }];
    const key   = groupBy === 'sector' ? 'sector' : 'cap';
    const order = groupBy === 'sector'
      ? [...new Set(filtered.map(s => s.sector))].sort()
      : caps.slice(1);
    return order
      .map(g => ({ label:g, items:filtered.filter(s => s[key] === g) }))
      .filter(g => g.items.length > 0);
  }, [filtered, groupBy]);

  const dips = stocks.filter(s => parseFloat(s.change) <= -1.0);

  return (
    <div style={{ minHeight:'100vh', background:'#080c10', color:'#e0e6ef',
      fontFamily:"'DM Mono','Courier New',monospace", display:'flex', flexDirection:'column' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@700;800&display=swap');
        * { box-sizing:border-box; margin:0; padding:0; }
        ::-webkit-scrollbar{width:4px} ::-webkit-scrollbar-track{background:#0a0e14} ::-webkit-scrollbar-thumb{background:#1a2030;border-radius:2px}
        .row{transition:background 0.1s;cursor:pointer;border-bottom:1px solid #0a0e14}
        .row:hover{background:rgba(255,255,255,0.04)!important}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}} .pulse{animation:pulse 2s infinite}
        @keyframes fadeIn{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}} .fi{animation:fadeIn 0.2s ease}
        @keyframes toastIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        input[type=text]{background:#0d1117;color:#bbb;border:1px solid #1a2030;border-radius:6px;
          padding:5px 8px 5px 26px;font-size:10px;font-family:inherit;outline:none;width:200px}
        input[type=text]:focus{border-color:#00ff8855}
        input[type=range]{accent-color:#00ff88;width:100%}
        select{background:#0d1117;color:#888;border:1px solid #1a2030;border-radius:6px;
          padding:5px 7px;font-size:10px;font-family:inherit;cursor:pointer}
      `}</style>

      {/* Toasts */}
      <div style={{ position:'fixed', bottom:'20px', right:'20px', zIndex:9999,
        display:'flex', flexDirection:'column', gap:'6px', pointerEvents:'none' }}>
        {toasts.map(t => (
          <div key={t.id} style={{ background:'#0d1117', border:`1px solid ${t.color}44`,
            borderLeft:`3px solid ${t.color}`, borderRadius:'8px', padding:'10px 14px',
            fontSize:'11px', color:t.color, maxWidth:'260px', animation:'toastIn 0.2s ease' }}>
            {t.msg}
          </div>
        ))}
      </div>

      {/* Header */}
      <div style={{ background:'#0a0e14', borderBottom:'1px solid #0d1117', padding:'11px 20px',
        display:'flex', alignItems:'center', justifyContent:'space-between',
        position:'sticky', top:0, zIndex:100 }}>
        <div style={{ display:'flex', alignItems:'center', gap:'12px' }}>
          <div>
            <span style={{ fontFamily:'Syne,sans-serif', fontSize:'20px', fontWeight:800, color:'#fff' }}>DIP</span>
            <span style={{ fontFamily:'Syne,sans-serif', fontSize:'20px', fontWeight:800, color:'#00ff88' }}>RADAR</span>
          </div>
          <div style={{ borderLeft:'1px solid #1a2030', paddingLeft:'12px', fontSize:'9px', color:'#334', lineHeight:1.7 }}>
            <div style={{ color:'#00ff88' }}>● LIVE · Yahoo Finance</div>
            <div>VIX <span style={{ color:'#ffd700' }}>{vix}</span> · {dips.length} dips · {stocks.length} stocks</div>
          </div>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
          {loadingMsg && (
            <div style={{ fontSize:'9px', color:'#ffd700', maxWidth:'220px',
              overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
              {loadingMsg}
            </div>
          )}
          {dips.length > 0 && !loading && (
            <div style={{ background:'rgba(255,68,102,0.1)', border:'1px solid rgba(255,68,102,0.2)',
              borderRadius:'5px', padding:'4px 10px', fontSize:'9px', color:'#ff4466',
              display:'flex', alignItems:'center', gap:'5px' }}>
              <span className="pulse" style={{ width:'5px', height:'5px', background:'#ff4466',
                borderRadius:'50%', display:'inline-block' }}/>
              {dips.length} DIPS NOW
            </div>
          )}
          <button onClick={() => { setShowNotif(p => !p); setSelected(null); }} style={{
            background: showNotif ? 'rgba(0,255,136,0.1)' : 'rgba(255,255,255,0.04)',
            border:`1px solid ${showNotif ? '#00ff8833' : '#1a2030'}`,
            borderRadius:'6px', padding:'6px 10px', color:notifEnabled?'#00ff88':'#555',
            fontSize:'13px', cursor:'pointer', position:'relative', fontFamily:'inherit' }}>
            {notifEnabled ? '🔔' : '🔕'}
            {notifLog.length > 0 && (
              <span style={{ position:'absolute', top:'-5px', right:'-5px', background:'#ff4466',
                color:'#fff', borderRadius:'10px', padding:'1px 4px', fontSize:'8px', fontWeight:700 }}>
                {notifLog.length}
              </span>
            )}
          </button>
          <div style={{ fontSize:'9px', color:'#334' }}>{lastUpdate ? lastUpdate.toLocaleTimeString() : '—'}</div>
          <button onClick={loadData} disabled={loading} style={{
            background:'rgba(255,255,255,0.04)', border:'1px solid #1a2030', borderRadius:'6px',
            padding:'6px 14px', color:loading?'#334':'#aaa', fontSize:'11px',
            cursor:loading?'not-allowed':'pointer', fontFamily:'inherit' }}>
            {loading ? '↻ ...' : '↻ Refresh'}
          </button>
        </div>
      </div>

      {loading && (
        <div style={{ height:'2px', background:'#0d1117' }}>
          <div style={{ height:'100%', width:'100%',
            background:'linear-gradient(90deg,transparent,#00ff88,transparent)',
            animation:'pulse 1.5s infinite' }}/>
        </div>
      )}

      {error && (
        <div style={{ background:'rgba(255,68,102,0.08)', padding:'10px 20px',
          fontSize:'11px', color:'#ff4466', borderBottom:'1px solid rgba(255,68,102,0.2)' }}>
          {error}
        </div>
      )}

      {/* Filter Bar */}
      <div style={{ padding:'7px 20px', background:'#0a0e14', borderBottom:'1px solid #0d1117',
        display:'flex', flexWrap:'wrap', gap:'6px', alignItems:'center' }}>

        {/* Search with dropdown */}
        <div style={{ position:'relative' }} ref={searchRef}>
          <span style={{ position:'absolute', left:'7px', top:'50%', transform:'translateY(-50%)',
            fontSize:'9px', color:'#334', zIndex:1 }}>
            {searching ? '⟳' : '🔍'}
          </span>
          <input type="text" placeholder="Search or add any stock..."
            value={search} onChange={e => setSearch(e.target.value)}
            onFocus={() => searchResults.length > 0 && setShowSearch(true)}
            style={{ width:'220px' }}/>

          {/* Search dropdown */}
          {showSearch && searchResults.length > 0 && (
            <div style={{ position:'absolute', top:'100%', left:0, width:'320px',
              background:'#0d1117', border:'1px solid #1a2030', borderRadius:'8px',
              zIndex:200, marginTop:'4px', overflow:'hidden',
              boxShadow:'0 8px 32px rgba(0,0,0,0.5)' }}>
              <div style={{ padding:'6px 10px', fontSize:'8px', color:'#334', letterSpacing:'1px',
                borderBottom:'1px solid #1a2030' }}>
                SEARCH RESULTS — CLICK TO ADD
              </div>
              {searchResults.map(r => (
                <div key={r.symbol} onClick={() => addStock(r.symbol, r.name)}
                  style={{ padding:'8px 12px', cursor:'pointer', display:'flex',
                    justifyContent:'space-between', alignItems:'center',
                    borderBottom:'1px solid #0a0e14', transition:'background 0.1s' }}
                  onMouseEnter={e => e.currentTarget.style.background='rgba(255,255,255,0.04)'}
                  onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                  <div>
                    <div style={{ fontSize:'12px', fontWeight:600, color:'#fff' }}>{r.symbol}</div>
                    <div style={{ fontSize:'9px', color:'#445', marginTop:'1px' }}>{r.name}</div>
                  </div>
                  <div style={{ display:'flex', alignItems:'center', gap:'6px' }}>
                    <span style={{ fontSize:'8px', color:'#334' }}>{r.exchange}</span>
                    <span style={{ fontSize:'10px', color:'#00ff88' }}>➕</span>
                  </div>
                </div>
              ))}
              <div onClick={() => setShowSearch(false)}
                style={{ padding:'6px 12px', fontSize:'8px', color:'#334', textAlign:'center', cursor:'pointer' }}>
                ✕ Close
              </div>
            </div>
          )}
        </div>

        <select value={sectorFilter} onChange={e => setSectorFilter(e.target.value)}>
          {sectors.map(s => <option key={s} value={s}>{s === 'ALL' ? 'All Sectors' : s}</option>)}
        </select>
        <select value={capFilter} onChange={e => setCapFilter(e.target.value)}>
          {caps.map(c => <option key={c} value={c}>{c === 'ALL' ? 'All Cap' : c + ' Cap'}</option>)}
        </select>
        <select value={groupBy} onChange={e => setGroupBy(e.target.value)}>
          <option value="sector">Group: Sector</option>
          <option value="cap">Group: Market Cap</option>
          <option value="none">No Grouping</option>
        </select>
        <select value={sortBy} onChange={e => setSortBy(e.target.value)}>
          <option value="change">Biggest Drop First</option>
          <option value="score">Best Dip Score</option>
          <option value="name">A–Z</option>
        </select>
        <div onClick={() => setShowDipsOnly(p => !p)} style={{
          display:'inline-flex', alignItems:'center', padding:'3px 9px', borderRadius:'4px',
          fontSize:'9px', letterSpacing:'1px', cursor:'pointer',
          background: showDipsOnly ? 'rgba(255,68,102,0.1)' : 'rgba(255,255,255,0.03)',
          border:`1px solid ${showDipsOnly ? 'rgba(255,68,102,0.3)' : '#1a2030'}`,
          color: showDipsOnly ? '#ff4466' : '#445' }}>
          📉 DIPS ONLY
        </div>
        <div style={{ marginLeft:'auto', fontSize:'9px', color:'#223' }}>
          {filtered.length} / {stocks.length} stocks
        </div>
      </div>

      {/* Main Layout */}
      <div style={{ display:'grid', gridTemplateColumns:(selected || showNotif) ? '1fr 420px' : '1fr',
        flex:1, overflow:'hidden' }}>

        {/* Stock Table */}
        <div style={{ overflowY:'auto', padding:'0 20px 20px' }}>

          {stocks.length === 0 && !error && (
            <div style={{ padding:'80px 0', textAlign:'center' }}>
              <div style={{ fontSize:'32px', marginBottom:'16px' }}>📡</div>
              <div style={{ fontSize:'13px', color:'#445', marginBottom:'6px' }}>
                Fetching live prices from Yahoo Finance...
              </div>
              <div style={{ fontSize:'11px', color:'#334' }}>Takes ~10 seconds</div>
            </div>
          )}

          {dips.length > 0 && stocks.length > 0 && (
            <div className="fi" style={{ background:'rgba(255,68,102,0.07)',
              border:'1px solid rgba(255,68,102,0.2)', borderRadius:'10px',
              padding:'12px 16px', margin:'12px 0',
              display:'flex', alignItems:'center', gap:'12px' }}>
              <div style={{ fontSize:'20px' }}>🎯</div>
              <div>
                <div style={{ fontSize:'11px', fontWeight:500, color:'#ff4466', marginBottom:'2px' }}>
                  LIVE DIP OPPORTUNITIES
                </div>
                <div style={{ fontSize:'10px', color:'#667' }}>
                  {dips.slice(0,8).map(d => d.symbol).join(', ')}
                  {dips.length > 8 ? ` +${dips.length - 8} more` : ''} dropped 1%+ · Click any row to analyze
                </div>
              </div>
            </div>
          )}

          {stocks.length > 0 && (
            <>
              <div style={{ display:'grid',
                gridTemplateColumns:'60px 1fr 50px 80px 85px 45px 80px 90px',
                gap:'4px', padding:'7px 4px', fontSize:'8px', color:'#2a3040',
                letterSpacing:'1.5px', borderBottom:'1px solid #0d1117',
                marginTop:'8px', position:'sticky', top:0, background:'#080c10', zIndex:10 }}>
                <div>SYMBOL</div><div>NAME</div><div>CAP</div>
                <div style={{ textAlign:'right' }}>PRICE</div>
                <div style={{ textAlign:'right' }}>CHANGE</div>
                <div style={{ textAlign:'right' }}>VIX</div>
                <div style={{ textAlign:'center' }}>TREND</div>
                <div style={{ textAlign:'center' }}>SIGNAL</div>
              </div>

              {filtered.length === 0 ? (
                <div style={{ padding:'50px 0', textAlign:'center', color:'#334', fontSize:'12px' }}>
                  No stocks match your filters
                </div>
              ) : grouped.map(group => (
                <div key={group.label}>
                  {groupBy !== 'none' && (
                    <div style={{ padding:'9px 4px 4px', fontSize:'8px', letterSpacing:'2px',
                      color: getSectorColor(group.label),
                      display:'flex', alignItems:'center', gap:'5px',
                      marginTop:'6px', borderBottom:'1px solid #0d1117' }}>
                      <div style={{ width:'4px', height:'4px', borderRadius:'50%',
                        background: getSectorColor(group.label) }}/>
                      {group.label.toUpperCase()}
                      <span style={{ color:'#1a2030' }}>({group.items.length})</span>
                    </div>
                  )}
                  {group.items.map(stock => {
                    const score  = getDipScore(stock.change, stock.vix);
                    const signal = getSignal(score);
                    const isNeg  = parseFloat(stock.change) < 0;
                    const isSel  = selected?.symbol === stock.symbol && !showNotif;
                    const isDip  = parseFloat(stock.change) <= -1.0;
                    const sc     = getSectorColor(stock.sector);
                    return (
                      <div key={stock.symbol} className="row fi"
                        onClick={() => { setSelected(stock); setShowNotif(false); }}
                        style={{ display:'grid',
                          gridTemplateColumns:'60px 1fr 50px 80px 85px 45px 80px 90px',
                          gap:'4px', padding:'8px 4px', alignItems:'center',
                          background: isSel ? 'rgba(0,255,136,0.04)' : isDip ? 'rgba(255,68,102,0.015)' : 'transparent',
                          borderLeft: isSel ? '2px solid #00ff88' : isDip ? '2px solid #ff446633' : '2px solid transparent' }}>
                        <div style={{ fontSize:'11px', fontWeight:600, color:isSel?'#00ff88':'#bbb' }}>
                          {stock.symbol}
                        </div>
                        <div style={{ fontSize:'9px', color:'#3a4050', overflow:'hidden',
                          textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{stock.name}</div>
                        <div style={{ fontSize:'8px', color:'#334' }}>{stock.cap}</div>
                        <div style={{ textAlign:'right', fontSize:'11px', color:'#555' }}>${stock.price}</div>
                        <div style={{ textAlign:'right', fontSize:'12px', fontWeight:600,
                          color:isNeg?'#ff4466':'#00ff88' }}>
                          {isNeg?'':'+'}{stock.change}%
                        </div>
                        <div style={{ textAlign:'right', fontSize:'9px',
                          color:parseFloat(stock.vix)>25?'#ffd700':'#2a3040' }}>{stock.vix}</div>
                        <div style={{ display:'flex', justifyContent:'center' }}>
                          <Spark change={stock.change}/>
                        </div>
                        <div style={{ display:'flex', justifyContent:'center' }}>
                          {score >= 45 ? (
                            <div style={{ background:signal.bg, border:`1px solid ${signal.color}33`,
                              borderRadius:'4px', padding:'3px 7px', fontSize:'8px',
                              color:signal.color, letterSpacing:'0.8px', fontWeight:600,
                              whiteSpace:'nowrap' }}>
                              {signal.label}
                            </div>
                          ) : <span style={{ fontSize:'9px', color:'#1a2030' }}>—</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </>
          )}
        </div>

        {/* Stock Profile Panel */}
        {selected && !showNotif && (
          <StockProfile
            stock={selected}
            onClose={() => setSelected(null)}
          />
        )}

        {/* Notifications Panel */}
        {showNotif && (
          <div style={{ background:'#0a0e14', borderLeft:'1px solid #0d1117',
            padding:'18px 16px', overflowY:'auto' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'16px' }}>
              <div style={{ fontFamily:'Syne,sans-serif', fontSize:'16px', fontWeight:800, color:'#fff' }}>
                🔔 ALERTS
              </div>
              <button onClick={() => setShowNotif(false)} style={{ background:'transparent',
                border:'none', color:'#334', fontSize:'16px', cursor:'pointer' }}>✕</button>
            </div>

            <div style={{ background:notifEnabled?'rgba(0,255,136,0.06)':'rgba(255,255,255,0.02)',
              border:`1px solid ${notifEnabled?'#00ff8822':'#1a2030'}`,
              borderRadius:'10px', padding:'12px', marginBottom:'12px' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'8px' }}>
                <div style={{ fontSize:'11px', color:notifEnabled?'#00ff88':'#444', fontWeight:500 }}>
                  {notifEnabled ? '🔔 ACTIVE' : '🔕 OFF'}
                </div>
                <div onClick={() => notifEnabled ? setNotifEnabled(false) : requestNotif()}
                  style={{ width:'38px', height:'20px', background:notifEnabled?'#00ff88':'#1a2030',
                    borderRadius:'20px', position:'relative', cursor:'pointer', border:'1px solid #333' }}>
                  <div style={{ position:'absolute', top:'2px', left:notifEnabled?'19px':'2px',
                    width:'14px', height:'14px', background:notifEnabled?'#000':'#444',
                    borderRadius:'50%', transition:'left 0.3s' }}/>
                </div>
              </div>
              <div style={{ fontSize:'9px', color:'#334', lineHeight:1.7 }}>
                Get desktop alerts when a dip is detected.
              </div>
            </div>

            <div style={{ background:'#0d1117', border:'1px solid #1a2030',
              borderRadius:'10px', padding:'12px', marginBottom:'10px' }}>
              <div style={{ fontSize:'8px', color:'#334', letterSpacing:'2px', marginBottom:'10px' }}>SETTINGS</div>
              <div style={{ marginBottom:'12px' }}>
                <div style={{ fontSize:'9px', color:'#445', marginBottom:'5px' }}>NOTIFY WHEN</div>
                <select value={notifThreshold} onChange={e => setNotifThreshold(e.target.value)}
                  style={{ width:'100%', padding:'6px 8px', fontSize:'10px' }}>
                  <option value="STRONG BUY">STRONG BUY only (score ≥ 70)</option>
                  <option value="WATCH">WATCH or above (score ≥ 45)</option>
                </select>
              </div>
              <div>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:'9px', color:'#445', marginBottom:'5px' }}>
                  <span>AUTO REFRESH</span>
                  <span style={{ color:'#00ff88' }}>{refreshMins} min</span>
                </div>
                <input type="range" min="1" max="30" step="1" value={refreshMins}
                  onChange={e => setRefreshMins(Number(e.target.value))}/>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:'8px', color:'#223', marginTop:'2px' }}>
                  <span>1m</span><span>30m</span>
                </div>
              </div>
            </div>

            <button onClick={() => { setAutoRefresh(p => !p); addToast(autoRefresh?'⏸ Stopped':'▶ Monitoring started', autoRefresh?'#888':'#00ff88'); }}
              style={{ display:'block', width:'100%', marginBottom:'8px', padding:'9px',
                background:autoRefresh?'rgba(0,255,136,0.1)':'rgba(255,255,255,0.03)',
                border:`1px solid ${autoRefresh?'#00ff8833':'#1a2030'}`,
                borderRadius:'8px', color:autoRefresh?'#00ff88':'#445',
                fontSize:'10px', letterSpacing:'1px', cursor:'pointer', fontFamily:'inherit' }}>
              {autoRefresh ? `⏸ STOP (every ${refreshMins}min)` : '▶ START AUTO-REFRESH'}
            </button>

            <div style={{ background:'#0d1117', border:'1px solid #1a2030', borderRadius:'10px', padding:'12px' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'10px' }}>
                <div style={{ fontSize:'8px', color:'#334', letterSpacing:'2px' }}>ALERT LOG</div>
                {notifLog.length > 0 && (
                  <button onClick={() => { setNotifLog([]); alertedRef.current.clear(); }}
                    style={{ background:'transparent', border:'none', color:'#334',
                      fontSize:'9px', cursor:'pointer', fontFamily:'inherit' }}>CLEAR</button>
                )}
              </div>
              {notifLog.length === 0 ? (
                <div style={{ fontSize:'10px', color:'#1a2030', textAlign:'center', padding:'14px 0' }}>
                  No alerts yet
                </div>
              ) : notifLog.map((l, i) => (
                <div key={i} style={{ display:'flex', justifyContent:'space-between', padding:'6px 0',
                  borderBottom: i < notifLog.length-1 ? '1px solid #0d1117' : 'none' }}>
                  <div>
                    <div style={{ fontSize:'11px', color:l.color, fontWeight:500 }}>{l.symbol}</div>
                    <div style={{ fontSize:'9px', color:'#334', marginTop:'1px' }}>{l.signal} · {l.score}/100</div>
                  </div>
                  <div style={{ textAlign:'right' }}>
                    <div style={{ fontSize:'11px', color:'#ff4466' }}>{l.change}%</div>
                    <div style={{ fontSize:'8px', color:'#223', marginTop:'1px' }}>{l.time}</div>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ marginTop:'12px', fontSize:'8px', color:'#1a2030', textAlign:'center' }}>
              ⚠️ Educational only · Not financial advice
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
