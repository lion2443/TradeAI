import { useState, useEffect } from 'react';
import StockChart from './StockChart.jsx';
import { getDipScore, getSignal, getSectorColor } from '../stocks.js';
import { fetchProfile } from '../finnhub.js';

const TABS = ['Chart', 'Financials', 'Dip Analysis'];

export default function StockProfile({ stock, onClose }) {
  const [activeTab, setActiveTab] = useState('Chart');
  const [profile,   setProfile]   = useState(null);
  const [profLoad,  setProfLoad]  = useState(true);
  const [analysis,  setAnalysis]  = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const score  = getDipScore(stock.change, stock.vix);
  const signal = getSignal(score);
  const isNeg  = parseFloat(stock.change) < 0;

  // Fetch profile automatically from Yahoo Finance
  useEffect(() => {
    setProfile(null);
    setProfLoad(true);
    setAnalysis('');
    setActiveTab('Chart');
    fetchProfile(stock.symbol)
      .then(data => setProfile(data))
      .finally(() => setProfLoad(false));
  }, [stock.symbol]);

  // Fetch AI analysis when Dip Analysis tab opened
  useEffect(() => {
    if (activeTab !== 'Dip Analysis' || analysis) return;
    setAiLoading(true);
    const p = profile;
    fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 600,
        messages: [{
          role: 'user',
          content: `You are a professional stock trader. Analyze ${stock.symbol} (${p?.name ?? stock.name}) for a buy-the-dip overnight trade:
- Today's Change: ${stock.change}% | Price: $${stock.price}
- High: $${stock.high ?? 'N/A'} | Low: $${stock.low ?? 'N/A'} | Prev Close: $${stock.prevClose ?? 'N/A'}
- Sector: ${p?.sector ?? 'N/A'} | Industry: ${p?.industry ?? 'N/A'}
- Market Cap: ${p?.mktCap ?? 'N/A'} | P/E: ${p?.pe ?? 'N/A'} | Beta: ${p?.beta ?? 'N/A'}
- VIX: ${stock.vix} | Dip Score: ${score}/100 | Signal: ${signal.label}
- Revenue Growth: ${p?.revenueGrowth ?? 'N/A'} | ROE: ${p?.roe ?? 'N/A'}

Provide SHORT direct analysis (max 150 words):
1. BUY tonight? Yes/No/Maybe
2. Key reason why
3. Entry price & exit target
4. Risk level (Low/Medium/High)
5. Stop-loss level
Be direct like a trader.`
        }]
      })
    })
    .then(r => r.json())
    .then(d => setAnalysis(d.content?.map(b => b.text || '').join('') || 'Unavailable.'))
    .catch(() => setAnalysis('⚠️ Could not load analysis.'))
    .finally(() => setAiLoading(false));
  }, [activeTab, stock.symbol]);

  const sc   = getSectorColor(profile?.sector ?? 'Unknown');
  const pct52 = profile?.week52Hi && profile?.week52Lo
    ? Math.max(0, Math.min(100,
        ((parseFloat(stock.price) - profile.week52Lo) /
        (profile.week52Hi - profile.week52Lo)) * 100
      )).toFixed(0)
    : null;

  const C = { card: { background:'#0d1117', border:'1px solid #1a2030', borderRadius:'8px', padding:'11px 13px', marginBottom:'10px' } };

  return (
    <div style={{ background:'#0a0e14', borderLeft:'1px solid #0d1117', display:'flex', flexDirection:'column', height:'100%', overflow:'hidden' }}>

      {/* Header */}
      <div style={{ padding:'14px 14px 0', borderBottom:'1px solid #0d1117', flexShrink:0 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'8px' }}>
          <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
            <div style={{ width:'36px', height:'36px', borderRadius:'8px', background:`${sc}22`,
              border:`1px solid ${sc}33`, display:'flex', alignItems:'center', justifyContent:'center',
              fontFamily:'Syne,sans-serif', fontSize:'11px', fontWeight:800, color:sc, flexShrink:0 }}>
              {stock.symbol.slice(0,2)}
            </div>
            <div>
              <div style={{ fontFamily:'Syne,sans-serif', fontSize:'20px', fontWeight:800, color:'#fff', lineHeight:1 }}>
                {stock.symbol}
              </div>
              <div style={{ fontSize:'9px', color:'#3a4050', marginTop:'2px' }}>
                {profLoad ? 'Loading...' : (profile?.name ?? stock.name)}
              </div>
            </div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={{ fontSize:'20px', fontWeight:700, color:'#fff', fontFamily:'Syne,sans-serif' }}>
              ${parseFloat(stock.price).toFixed(2)}
            </div>
            <div style={{ fontSize:'13px', fontWeight:600, color:isNeg ? '#ff4466' : '#00ff88' }}>
              {isNeg ? '' : '+'}{stock.change}%
            </div>
            <button onClick={onClose} style={{ marginTop:'4px', background:'transparent',
              border:'1px solid #1a2030', color:'#445', fontSize:'8px', padding:'2px 8px',
              borderRadius:'4px', cursor:'pointer', fontFamily:'inherit' }}>✕ Close</button>
          </div>
        </div>

        {/* Tags — auto loaded from Yahoo */}
        <div style={{ display:'flex', gap:'4px', marginBottom:'8px', flexWrap:'wrap' }}>
          {profLoad ? (
            <span style={{ fontSize:'7px', color:'#334', background:'#0d1117', padding:'2px 8px', borderRadius:'3px', border:'1px solid #1a2030' }}>
              Loading profile...
            </span>
          ) : profile ? (
            <>
              <span style={{ fontSize:'7px', color:sc, background:`${sc}11`, padding:'2px 6px', borderRadius:'3px', border:`1px solid ${sc}22` }}>
                {profile.sector}
              </span>
              <span style={{ fontSize:'7px', color:'#334', background:'rgba(255,255,255,0.02)', padding:'2px 6px', borderRadius:'3px', border:'1px solid #1a2030' }}>
                {profile.industry}
              </span>
              <span style={{ fontSize:'7px', color:'#334', background:'rgba(255,255,255,0.02)', padding:'2px 6px', borderRadius:'3px', border:'1px solid #1a2030' }}>
                {profile.cap} Cap
              </span>
              <span style={{ fontSize:'7px', color:'#334', background:'rgba(255,255,255,0.02)', padding:'2px 6px', borderRadius:'3px', border:'1px solid #1a2030' }}>
                Mkt: {profile.mktCap}
              </span>
            </>
          ) : (
            <span style={{ fontSize:'7px', color:'#ff4466' }}>Could not load profile</span>
          )}
        </div>

        {/* Tabs */}
        <div style={{ display:'flex', borderTop:'1px solid #0d1117' }}>
          {TABS.map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{
              padding:'6px 12px', fontSize:'9px', cursor:'pointer', letterSpacing:'1px',
              fontFamily:'inherit', background:'transparent',
              borderTop:'none', borderLeft:'none', borderRight:'none',
              borderBottom: activeTab === tab ? '2px solid #00ff88' : '2px solid transparent',
              color: activeTab === tab ? '#00ff88' : '#445',
              transition:'all 0.15s',
            }}>{tab}</button>
          ))}
        </div>
      </div>

      {/* Scrollable content */}
      <div style={{ overflowY:'auto', flex:1, padding:'14px 14px' }}>

        {/* ── CHART TAB ── */}
        {activeTab === 'Chart' && (
          <div>
            <StockChart stock={{ ...stock, ...profile }} color={sc} />

            {/* Company Overview — auto loaded */}
            <div style={{ borderTop:'1px solid #0d1117', marginTop:'14px', paddingTop:'14px' }}>
              <div style={{ fontSize:'7px', color:'#334', letterSpacing:'2px', marginBottom:'10px' }}>
                COMPANY OVERVIEW
              </div>

              {profLoad ? (
                <div style={{ padding:'20px 0', textAlign:'center' }}>
                  <div style={{ display:'flex', justifyContent:'center', gap:'4px', marginBottom:'6px' }}>
                    {[0,1,2].map(i => (
                      <div key={i} style={{ width:'5px', height:'5px', borderRadius:'50%', background:'#00ff88',
                        animation:`pulse 1s ${i*0.2}s infinite` }}/>
                    ))}
                  </div>
                  <div style={{ fontSize:'9px', color:'#445' }}>Fetching company data from Yahoo Finance...</div>
                </div>
              ) : profile ? (
                <>
                  <div style={C.card}>
                    <div style={{ fontSize:'10px', color:'#667', lineHeight:1.8 }}>{profile.description}</div>
                  </div>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'6px', marginBottom:'10px' }}>
                    {[
                      { l:'CEO',       v: profile.ceo       },
                      { l:'HQ',        v: profile.hq        },
                      { l:'EMPLOYEES', v: profile.employees },
                      { l:'WEBSITE',   v: profile.website !== '—'
                          ? <a href={profile.website} target="_blank" rel="noreferrer"
                              style={{ color:'#6366f1', fontSize:'9px' }}>{profile.website.replace('https://','')}</a>
                          : '—' },
                    ].map(item => (
                      <div key={item.l} style={C.card}>
                        <div style={{ fontSize:'7px', color:'#334', letterSpacing:'1.5px', marginBottom:'3px' }}>{item.l}</div>
                        <div style={{ fontSize:'10px', color:'#778' }}>{item.v}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'6px' }}>
                    {[
                      { l:'AVG VOL',   v: profile.avgVol   },
                      { l:'BETA',      v: profile.beta ?? '—' },
                      { l:'DIV YIELD', v: profile.divYield  },
                    ].map(item => (
                      <div key={item.l} style={{ ...C.card, textAlign:'center', marginBottom:0 }}>
                        <div style={{ fontSize:'7px', color:'#334', letterSpacing:'1px', marginBottom:'3px' }}>{item.l}</div>
                        <div style={{ fontSize:'13px', fontWeight:600, color:'#889' }}>{item.v}</div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div style={{ fontSize:'11px', color:'#ff4466', textAlign:'center', padding:'20px 0' }}>
                  ⚠️ Could not load company profile
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── FINANCIALS TAB ── */}
        {activeTab === 'Financials' && (
          <div>
            {profLoad ? (
              <div style={{ padding:'40px 0', textAlign:'center' }}>
                <div style={{ display:'flex', justifyContent:'center', gap:'4px', marginBottom:'6px' }}>
                  {[0,1,2].map(i => (
                    <div key={i} style={{ width:'5px', height:'5px', borderRadius:'50%', background:'#00ff88',
                      animation:`pulse 1s ${i*0.2}s infinite` }}/>
                  ))}
                </div>
                <div style={{ fontSize:'9px', color:'#445' }}>Loading financials...</div>
              </div>
            ) : profile ? (
              <>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'7px', marginBottom:'10px' }}>
                  {[
                    { l:'CURRENT PRICE',   v:`$${parseFloat(stock.price).toFixed(2)}`,           c:'#fff'    },
                    { l:"TODAY'S CHANGE",  v:`${isNeg?'':'+'}${stock.change}%`,                  c:isNeg?'#ff4466':'#00ff88' },
                    { l:'MARKET CAP',      v: profile.mktCap,                                     c:'#aaa'    },
                    { l:'P/E RATIO',       v: profile.pe      ?? 'N/A',                           c: profile.pe ? '#ffd700' : '#445' },
                    { l:'FORWARD P/E',     v: profile.forwardPE ?? 'N/A',                         c:'#aaa'    },
                    { l:'EPS',             v: profile.eps ? `$${profile.eps}` : 'N/A',            c:'#aaa'    },
                    { l:'52W HIGH',        v: profile.week52Hi ? `$${profile.week52Hi}` : '—',    c:'#00ff88' },
                    { l:'52W LOW',         v: profile.week52Lo ? `$${profile.week52Lo}` : '—',    c:'#ff4466' },
                    { l:'DAY HIGH',        v: stock.high ? `$${parseFloat(stock.high).toFixed(2)}`:'—', c:'#aaa' },
                    { l:'DAY LOW',         v: stock.low  ? `$${parseFloat(stock.low).toFixed(2)}`:'—',  c:'#aaa' },
                    { l:'REVENUE GROWTH',  v: profile.revenueGrowth,                              c:'#aaa'    },
                    { l:'ROE',             v: profile.roe,                                         c:'#aaa'    },
                    { l:'BETA',            v: profile.beta ?? '—',                                 c: profile.beta && profile.beta > 1.5 ? '#ffd700' : '#aaa' },
                    { l:'DIV YIELD',       v: profile.divYield,                                    c: profile.divYield !== '0.0%' ? '#06b6d4' : '#445' },
                  ].map(item => (
                    <div key={item.l} style={C.card}>
                      <div style={{ fontSize:'7px', color:'#2a3040', letterSpacing:'1.5px', marginBottom:'4px' }}>{item.l}</div>
                      <div style={{ fontSize:'15px', fontWeight:600, color:item.c }}>{item.v}</div>
                    </div>
                  ))}
                </div>

                {/* 52W range visual */}
                {pct52 !== null && (
                  <div style={C.card}>
                    <div style={{ fontSize:'7px', color:'#334', letterSpacing:'2px', marginBottom:'8px' }}>
                      PRICE IN 52-WEEK RANGE
                    </div>
                    <div style={{ display:'flex', justifyContent:'space-between', fontSize:'8px', color:'#334', marginBottom:'5px' }}>
                      <span style={{ color:'#ff4466' }}>Low ${profile.week52Lo}</span>
                      <span style={{ color:'#00ff88' }}>High ${profile.week52Hi}</span>
                    </div>
                    <div style={{ background:'#0a0e14', borderRadius:'6px', height:'8px', position:'relative', marginBottom:'5px' }}>
                      <div style={{ position:'absolute', left:0, top:0, height:'100%', width:`${pct52}%`,
                        background:`linear-gradient(90deg,#ff446633,${sc}88)`, borderRadius:'6px' }}/>
                      <div style={{ position:'absolute', top:'-4px', left:`${pct52}%`, width:'16px', height:'16px',
                        background:sc, borderRadius:'50%', transform:'translateX(-50%)', border:'2px solid #0a0e14' }}/>
                    </div>
                    <div style={{ textAlign:'center', fontSize:'9px', color:sc }}>{pct52}% of 52-week range</div>
                  </div>
                )}
              </>
            ) : (
              <div style={{ fontSize:'11px', color:'#ff4466', textAlign:'center', padding:'20px 0' }}>
                ⚠️ Could not load financials
              </div>
            )}
          </div>
        )}

        {/* ── DIP ANALYSIS TAB ── */}
        {activeTab === 'Dip Analysis' && (
          <div>
            {/* Signal */}
            <div style={{ background:signal.bg, border:`1px solid ${signal.color}33`, borderRadius:'10px',
              padding:'14px', marginBottom:'12px', textAlign:'center' }}>
              <div style={{ fontSize:'7px', color:signal.color, letterSpacing:'2px', marginBottom:'4px' }}>DIP SIGNAL</div>
              <div style={{ fontFamily:'Syne,sans-serif', fontSize:'24px', fontWeight:800, color:signal.color }}>
                {signal.label}
              </div>
              <div style={{ marginTop:'8px', background:'#0d1117', borderRadius:'3px', padding:'3px', height:'5px' }}>
                <div style={{ height:'100%', width:`${score}%`,
                  background:`linear-gradient(90deg,${signal.color}44,${signal.color})`,
                  borderRadius:'3px', transition:'width 1s' }}/>
              </div>
              <div style={{ fontSize:'8px', color:'#334', marginTop:'4px' }}>Score: {score}/100</div>
            </div>

            {/* Score breakdown */}
            <div style={{ ...C.card, marginBottom:'12px' }}>
              <div style={{ fontSize:'7px', color:'#334', letterSpacing:'2px', marginBottom:'10px' }}>
                SCORE BREAKDOWN
              </div>
              {[
                { l:'Drop ≥ 1%',   pts:30, met: parseFloat(stock.change) <= -1.0 },
                { l:'Drop ≥ 1.5%', pts:20, met: parseFloat(stock.change) <= -1.5 },
                { l:'Drop ≥ 2%',   pts:20, met: parseFloat(stock.change) <= -2.0 },
                { l:'VIX ≥ 20',    pts:15, met: parseFloat(stock.vix) >= 20 },
                { l:'VIX ≥ 25',    pts:10, met: parseFloat(stock.vix) >= 25 },
                { l:'VIX ≥ 30',    pts:5,  met: parseFloat(stock.vix) >= 30 },
              ].map(item => (
                <div key={item.l} style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'7px' }}>
                  <div style={{ width:'14px', height:'14px', borderRadius:'3px', flexShrink:0,
                    background: item.met ? 'rgba(0,255,136,0.1)' : 'rgba(255,255,255,0.02)',
                    border: `1px solid ${item.met ? '#00ff8833' : '#1a2030'}`,
                    display:'flex', alignItems:'center', justifyContent:'center',
                    fontSize:'9px', color: item.met ? '#00ff88' : '#2a3040' }}>
                    {item.met ? '✓' : '—'}
                  </div>
                  <div style={{ flex:1, fontSize:'9px', color: item.met ? '#778' : '#2a3040' }}>{item.l}</div>
                  <div style={{ fontSize:'9px', fontWeight:600, color: item.met ? '#00ff88' : '#1a2030' }}>
                    +{item.pts}
                  </div>
                </div>
              ))}
            </div>

            {/* AI Analysis */}
            <div style={C.card}>
              <div style={{ fontSize:'7px', color:'#334', letterSpacing:'2px', marginBottom:'10px' }}>
                🤖 AI TRADE RECOMMENDATION
              </div>
              {aiLoading ? (
                <div style={{ padding:'16px 0', textAlign:'center' }}>
                  <div style={{ display:'flex', justifyContent:'center', gap:'4px', marginBottom:'6px' }}>
                    {[0,1,2].map(i => (
                      <div key={i} style={{ width:'5px', height:'5px', borderRadius:'50%', background:'#00ff88',
                        animation:`pulse 1s ${i*0.2}s infinite` }}/>
                    ))}
                  </div>
                  <div style={{ fontSize:'9px', color:'#334' }}>Analyzing market conditions...</div>
                </div>
              ) : analysis ? (
                <div style={{ fontSize:'10px', color:'#778', lineHeight:1.9, whiteSpace:'pre-wrap' }}>{analysis}</div>
              ) : (
                <div style={{ fontSize:'9px', color:'#223', fontStyle:'italic', textAlign:'center', padding:'10px 0' }}>
                  Loading...
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div style={{ padding:'7px 14px', borderTop:'1px solid #0d1117', fontSize:'7px',
        color:'#1a2030', textAlign:'center', flexShrink:0 }}>
        ⚠️ Educational only · Not financial advice · Data: Yahoo Finance
      </div>
    </div>
  );
}