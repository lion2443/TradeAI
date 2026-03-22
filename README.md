# 🎯 DipRadar — Buy The Dip Stock Tracker

Real-time stock dip detector powered by Finnhub live market data.

---

## ⚡ Setup (5 minutes)

### Step 1 — Open the project in VS Code
1. Copy the `dipradar` folder to your Desktop
2. Open VS Code
3. Click **File → Open Folder** → select the `dipradar` folder

### Step 2 — Add your Finnhub API key
1. In VS Code, open `src/stocks.js`
2. Find line 2:
   ```js
   export const FINNHUB_API_KEY = "YOUR_FINNHUB_API_KEY";
   ```
3. Replace `YOUR_FINNHUB_API_KEY` with your real key from finnhub.io/dashboard

### Step 3 — Open the terminal in VS Code
Press **Ctrl + `** (backtick key, top-left of keyboard)

### Step 4 — Install and run
Type these two commands one at a time:
```bash
npm install
npm run dev
```

### Step 5 — Done!
Your browser will automatically open at **http://localhost:5173**

---

## 🔄 How to use

| Action | How |
|--------|-----|
| **Refresh prices** | Click ↻ Refresh button |
| **View stock profile** | Click any row in the table |
| **See real chart** | Click stock → Chart tab |
| **Enable alerts** | Click 🔕 bell → toggle ON |
| **Auto-refresh** | Bell panel → Start Auto-Refresh |
| **Filter by sector** | Use the sector dropdown |
| **See only dips** | Click 📉 DIPS ONLY button |

---

## 📊 Features

- ✅ **Live prices** from Finnhub API (real-time)
- ✅ **Real price charts** with 1W / 1M / 3M views
- ✅ **Volume chart** below price chart
- ✅ **Dip score** — automatically scores each stock 0-100
- ✅ **AI trade analysis** — click any stock → Dip Analysis tab
- ✅ **Desktop notifications** when dips are detected
- ✅ **Auto-refresh** every 1-30 minutes
- ✅ **Filter** by sector, market cap, dips only
- ✅ **Group** by sector or market cap
- ✅ **Sort** by biggest drop, dip score, or name
- ✅ **50 top stocks** — S&P 500 + Nasdaq

---

## 🔑 Finnhub Free Tier Limits

- 60 API calls per minute
- Real-time US stock quotes ✅
- Historical daily candles ✅
- VIX index ✅

Loading all 50 stocks takes ~30 seconds due to rate limiting.

---

## 🛠️ Tech Stack

- **React 18** + **Vite** — fast frontend
- **Recharts** — interactive charts
- **Finnhub API** — real-time stock data
- **Anthropic Claude API** — AI trade analysis

---

## ⚠️ Disclaimer

This tool is for educational purposes only.
Not financial advice. Always do your own research before investing.
