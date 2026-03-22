import { useState, useEffect } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, ReferenceLine, BarChart, Bar, Cell
} from 'recharts';
import { fetchCandles } from '../finnhub.js';

const RANGES = [
  { label:'1W', days:7  },
  { label:'1M', days:30 },
  { label:'3M', days:90 },
];

const PriceTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:'#0d1117', border:'1px solid #1a2030', borderRadius:'6px', padding:'8px 12px' }}>
      <div style={{ fontSize:'10px', color:'#445', marginBottom:'3px' }}>{label}</div>
      <div style={{ fontSize:'13px', color:'#fff', fontWeight:600 }}>${payload[0].value?.toFixed(2)}</div>
      {payload[0].payload.high > 0 && (
        <div style={{ fontSize:'9px', color:'#445', marginTop:'3px' }}>
          H: ${payload[0].payload.high?.toFixed(2)} · L: ${payload[0].payload.low?.toFixed(2)}
        </div>
      )}
    </div>
  );
};

const VolumeTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:'#0d1117', border:'1px solid #1a2030', borderRadius:'6px', padding:'6px 10px' }}>
      <div style={{ fontSize:'9px', color:'#445' }}>{label}</div>
      <div style={{ fontSize:'10px', color:'#aaa' }}>{(payload[0].value / 1e6).toFixed(1)}M</div>
    </div>
  );
};

export default function StockChart({ stock, color }) {
  const [range,   setRange]   = useState('3M');
  const [candles, setCandles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  useEffect(() => {
    if (!stock) return;
    const days = RANGES.find(r => r.label === range)?.days ?? 90;
    setLoading(true);
    setError(null);
    setCandles([]);
    fetchCandles(stock.symbol, days)
      .then(data => {
        if (!data || data.length === 0) setError('No chart data available');
        else setCandles(data);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [stock?.symbol, range]);

  if (!stock) return null;

  const prices     = candles.map(c => c.price);
  const chartMin   = prices.length ? Math.min(...prices) * 0.995 : 0;
  const chartMax   = prices.length ? Math.max(...prices) * 1.005 : 100;
  const first      = candles[0]?.price ?? 0;
  const last       = candles[candles.length - 1]?.price ?? 0;
  const pctChange  = first ? (((last - first) / first) * 100).toFixed(2) : '0.00';
  const isUp       = parseFloat(pctChange) >= 0;
  const chartColor = isUp ? '#00ff88' : '#ff4466';
  const pct52      = stock.week52Hi && stock.week52Lo
    ? Math.max(0, Math.min(100,
        ((parseFloat(stock.price) - stock.week52Lo) /
        (stock.week52Hi - stock.week52Lo)) * 100
      )).toFixed(0)
    : 50;

  return (
    <div>

      {/* Range selector */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'10px' }}>
        <div>
          <div style={{ fontSize:'12px', fontWeight:600, color:isUp ? '#00ff88' : '#ff4466' }}>
            {isUp ? '▲' : '▼'} {Math.abs(pctChange)}% ({range})
          </div>
          <div style={{ fontSize:'9px', color:'#445', marginTop:'2px' }}>
            ${first.toFixed(2)} → ${last.toFixed(2)}
          </div>
        </div>
        <div style={{ display:'flex', gap:'4px' }}>
          {RANGES.map(r => (
            <button
              key={r.label}
              onClick={() => setRange(r.label)}
              style={{
                padding:'3px 10px',
                fontSize:'9px',
                cursor:'pointer',
                borderRadius:'4px',
                fontFamily:'inherit',
                letterSpacing:'1px',
                background: range === r.label ? 'rgba(0,255,136,0.1)' : 'transparent',
                border: range === r.label ? '1px solid #00ff8844' : '1px solid #1a2030',
                color: range === r.label ? '#00ff88' : '#445',
              }}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Loading state */}
      {loading && (
        <div style={{ height:'190px', display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:'8px' }}>
          <div style={{ display:'flex', gap:'4px' }}>
            {[0,1,2].map(i => (
              <div
                key={i}
                style={{
                  width:'6px', height:'6px', borderRadius:'50%',
                  background:'#00ff88',
                  animation:`pulse 1s ${i * 0.2}s infinite`,
                }}
              />
            ))}
          </div>
          <div style={{ fontSize:'10px', color:'#445' }}>Loading real chart data...</div>
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <div style={{ height:'190px', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div style={{ fontSize:'11px', color:'#ff4466', textAlign:'center', lineHeight:1.8 }}>
            ⚠️ {error}
          </div>
        </div>
      )}

      {/* Chart */}
      {!loading && !error && candles.length > 0 && (
        <div>

          {/* Price area chart */}
          <ResponsiveContainer width="100%" height={190}>
            <AreaChart data={candles} margin={{ top:4, right:4, left:0, bottom:0 }}>
              <defs>
                <linearGradient id={'grad_' + stock.symbol} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor={chartColor} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={chartColor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="date"
                tick={{ fill:'#2a3040', fontSize:8 }}
                axisLine={false}
                tickLine={false}
                interval={Math.floor(candles.length / 4)}
              />
              <YAxis
                domain={[chartMin, chartMax]}
                tick={{ fill:'#2a3040', fontSize:8 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={v => '$' + v.toFixed(0)}
                width={46}
              />
              <Tooltip content={<PriceTooltip />} />
              <ReferenceLine
                y={parseFloat(stock.price)}
                stroke={chartColor}
                strokeDasharray="3 3"
                strokeOpacity={0.35}
              />
              <Area
                type="monotone"
                dataKey="price"
                stroke={chartColor}
                strokeWidth={2}
                fill={'url(#grad_' + stock.symbol + ')'}
                dot={false}
                activeDot={{ r:4, fill:chartColor, stroke:'#080c10', strokeWidth:2 }}
              />
            </AreaChart>
          </ResponsiveContainer>

          {/* Volume chart */}
          <div style={{ fontSize:'7px', color:'#2a3040', letterSpacing:'1.5px', margin:'8px 0 3px' }}>
            VOLUME
          </div>
          <ResponsiveContainer width="100%" height={55}>
            <BarChart data={candles} margin={{ top:0, right:4, left:0, bottom:0 }}>
              <XAxis dataKey="date" hide />
              <YAxis hide />
              <Tooltip content={<VolumeTooltip />} />
              <Bar dataKey="volume" radius={[2,2,0,0]}>
                {candles.map((entry, i) => (
                  <Cell
                    key={i}
                    fill={i === candles.length - 1 ? chartColor : chartColor + '44'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          {/* 52-week range */}
          {stock.week52Hi && stock.week52Lo && (
            <div style={{ background:'#0d1117', border:'1px solid #1a2030', borderRadius:'8px', padding:'10px 12px', marginTop:'10px' }}>
              <div style={{ fontSize:'7px', color:'#334', letterSpacing:'2px', marginBottom:'8px' }}>
                52-WEEK RANGE
              </div>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:'8px', marginBottom:'6px' }}>
                <span style={{ color:'#ff4466' }}>${stock.week52Lo}</span>
                <span style={{ color:'#fff', fontWeight:600 }}>${parseFloat(stock.price).toFixed(2)}</span>
                <span style={{ color:'#00ff88' }}>${stock.week52Hi}</span>
              </div>
              <div style={{ background:'#0a0e14', borderRadius:'4px', height:'6px', position:'relative' }}>
                <div style={{
                  position:'absolute', left:0, top:0, height:'100%',
                  width: pct52 + '%',
                  background: 'linear-gradient(90deg,#ff446633,' + color + ')',
                  borderRadius:'4px',
                }} />
                <div style={{
                  position:'absolute', top:'-4px',
                  left: pct52 + '%',
                  width:'14px', height:'14px',
                  background: color,
                  borderRadius:'50%',
                  transform:'translateX(-50%)',
                  border:'2px solid #0a0e14',
                }} />
              </div>
              <div style={{ textAlign:'center', fontSize:'8px', color:'#445', marginTop:'5px' }}>
                {pct52}% of 52-week range
              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
}
