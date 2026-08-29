import { supabase } from './supabaseClient'
import { API_BASE_URL } from './config'

console.log("StockSensei: Client-Side API Interceptor Active. Bypassing Python server.")

// Popular stocks base prices configuration
const BASE_PRICES = {
  "RELIANCE.NS": 2450.50,
  "TCS.NS": 3210.20,
  "INFY.NS": 1420.80,
  "HDFCBANK.NS": 1560.40,
  "ICICIBANK.NS": 940.15,
  "SBIN.NS": 575.40,
  "WIPRO.NS": 385.60,
  "HCLTECH.NS": 1120.30,
  "BAJFINANCE.NS": 7150.00,
  "MARUTI.NS": 9620.00,
  "TATAMOTORS.NS": 612.45,
  "ADANIENT.NS": 2430.00,
  "ADANIPORTS.NS": 810.00,
  "ULTRACEMCO.NS": 8200.00,
  "TITAN.NS": 3050.00,
  "ASIANPAINT.NS": 3150.00,
  "NESTLEIND.NS": 22300.00,
  "POWERGRID.NS": 245.00,
  "NTPC.NS": 235.00,
  "ONGC.NS": 185.00,
  "COALINDIA.NS": 290.00,
  "JSWSTEEL.NS": 780.00,
  "TATASTEEL.NS": 125.00,
  "HINDALCO.NS": 460.00,
  "GRASIM.NS": 1820.00,
  "DRREDDY.NS": 5400.00,
  "SUNPHARMA.NS": 1130.00,
  "CIPLA.NS": 1210.00,
};

// Retrieve base price deterministically if not present in config
const getBasePrice = (ticker) => {
  const t = ticker.toUpperCase().trim();
  if (BASE_PRICES[t]) return BASE_PRICES[t];
  let hash = 0;
  for (let i = 0; i < t.length; i++) {
    hash = t.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash % 2000) + 50.00;
};

// Seeded pseudorandom number generator for deterministic charts
const createLcg = (ticker) => {
  let seed = 0;
  for (let i = 0; i < ticker.length; i++) seed += ticker.charCodeAt(i);
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
};

// Get stock metadata including sectors and names
const getStockMeta = (ticker) => {
  const t = ticker.toUpperCase().trim().replace('.NS', '');
  const meta = {
    RELIANCE: { name: "Reliance Industries Ltd.", sector: "Energy", industry: "Oil & Gas" },
    TCS: { name: "Tata Consultancy Services Ltd.", sector: "Technology", industry: "IT Services" },
    INFY: { name: "Infosys Ltd.", sector: "Technology", industry: "IT Services" },
    HDFCBANK: { name: "HDFC Bank Ltd.", sector: "Financial Services", industry: "Private Banks" },
    ICICIBANK: { name: "ICICI Bank Ltd.", sector: "Financial Services", industry: "Private Banks" },
    SBIN: { name: "State Bank of India", sector: "Financial Services", industry: "Public Banks" },
    WIPRO: { name: "Wipro Ltd.", sector: "Technology", industry: "IT Services" },
    HCLTECH: { name: "HCL Technologies Ltd.", sector: "Technology", industry: "IT Services" },
    BAJFINANCE: { name: "Bajaj Finance Ltd.", sector: "Financial Services", industry: "Non-Banking Financials" },
    MARUTI: { name: "Maruti Suzuki India Ltd.", sector: "Consumer Cyclical", industry: "Auto Manufacturers" },
    TATAMOTORS: { name: "Tata Motors Ltd.", sector: "Consumer Cyclical", industry: "Auto Manufacturers" },
    ADANIENT: { name: "Adani Enterprises Ltd.", sector: "Industrials", industry: "Conglomerate" },
    ADANIPORTS: { name: "Adani Ports & SEZ Ltd.", sector: "Industrials", industry: "Marine Port Operations" },
    ULTRACEMCO: { name: "UltraTech Cement Ltd.", sector: "Basic Materials", industry: "Cement & Aggregates" },
    TITAN: { name: "Titan Company Ltd.", sector: "Consumer Cyclical", industry: "Luxury Goods" },
    ASIANPAINT: { name: "Asian Paints Ltd.", sector: "Consumer Defensive", industry: "Chemicals & Coatings" },
    NESTLEIND: { name: "Nestle India Ltd.", sector: "Consumer Defensive", industry: "Food Products" },
    POWERGRID: { name: "Power Grid Corp of India", sector: "Utilities", industry: "Electricity Transmission" },
    NTPC: { name: "NTPC Ltd.", sector: "Utilities", industry: "Electricity Generation" },
    ONGC: { name: "Oil & Natural Gas Corp Ltd.", sector: "Energy", industry: "Oil & Gas Exploration" },
    COALINDIA: { name: "Coal India Ltd.", sector: "Energy", industry: "Coal Mining" },
    JSWSTEEL: { name: "JSW Steel Ltd.", sector: "Basic Materials", industry: "Steel Production" },
    TATASTEEL: { name: "Tata Steel Ltd.", sector: "Basic Materials", industry: "Steel Production" },
    HINDALCO: { name: "Hindalco Industries Ltd.", sector: "Basic Materials", industry: "Aluminium Production" },
    GRASIM: { name: "Grasim Industries Ltd.", sector: "Basic Materials", industry: "Textiles & Chemicals" },
    DRREDDY: { name: "Dr. Reddy's Laboratories Ltd.", sector: "Healthcare", industry: "Pharmaceuticals" },
    SUNPHARMA: { name: "Sun Pharmaceutical Industries", sector: "Healthcare", industry: "Pharmaceuticals" },
    CIPLA: { name: "Cipla Ltd.", sector: "Healthcare", industry: "Pharmaceuticals" }
  };
  return meta[t] || { name: t + " Corporation", sector: "Diversified", industry: "Conglomerate" };
};

// Generate a master daily series of 200 points
const getDailySeries = (ticker) => {
  const base = getBasePrice(ticker);
  const nextRand = createLcg(ticker + "_daily_master");

  const rawPoints = [];
  let current = base;
  for (let i = 0; i < 200; i++) {
    const changePercent = (nextRand() - 0.49) * 0.02; // daily volatility
    current = current * (1 + changePercent);
    const openPrice = current * (1 + (nextRand() - 0.5) * 0.005);
    const closePrice = current;
    const highPrice = Math.max(openPrice, closePrice) * (1 + nextRand() * 0.01);
    const lowPrice = Math.min(openPrice, closePrice) * (1 - nextRand() * 0.01);
    const volume = Math.floor(nextRand() * 1000000) + 100000;
    rawPoints.push({ open: openPrice, high: highPrice, low: lowPrice, close: closePrice, volume });
  }

  const points = [];
  const today = new Date();
  for (let i = 0; i < 200; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - (199 - i));
    const raw = rawPoints[i];
    points.push({
      date: d.toISOString().split('T')[0],
      open: parseFloat(raw.open.toFixed(2)),
      high: parseFloat(raw.high.toFixed(2)),
      low: parseFloat(raw.low.toFixed(2)),
      close: parseFloat(raw.close.toFixed(2)),
      volume: raw.volume
    });
  }
  return points;
};

// Generate intraday series that starts at yesterday's close and ends at today's close
const getIntradaySeries = (ticker, count = 24) => {
  const daily = getDailySeries(ticker);
  const yestClose = daily[daily.length - 2]?.close || daily[0].close;
  const todayClose = daily[daily.length - 1].close;

  const nextRand = createLcg(ticker + "_intraday");
  const rawCloses = [yestClose];
  let current = yestClose;

  for (let i = 1; i < count; i++) {
    const changePercent = (nextRand() - 0.49) * 0.003;
    current = current * (1 + changePercent);
    rawCloses.push(current);
  }

  const rawFinal = rawCloses[count - 1];
  const diff = todayClose - rawFinal;

  const points = [];
  const today = new Date();
  today.setHours(9, 15, 0, 0);

  for (let i = 0; i < count; i++) {
    const adjustedClose = rawCloses[i] + (diff * (i / (count - 1)));
    const rand = nextRand();
    const openPrice = i === 0 ? yestClose : rawCloses[i - 1] + (diff * ((i - 1) / (count - 1)));
    const closePrice = adjustedClose;
    const highPrice = Math.max(openPrice, closePrice) * (1 + rand * 0.002);
    const lowPrice = Math.min(openPrice, closePrice) * (1 - rand * 0.002);
    const volume = Math.floor(rand * 50000) + 5000;

    const pointTime = new Date(today);
    pointTime.setMinutes(today.getMinutes() + i * 15);

    points.push({
      date: pointTime.toISOString(),
      open: parseFloat(openPrice.toFixed(2)),
      high: parseFloat(highPrice.toFixed(2)),
      low: parseFloat(lowPrice.toFixed(2)),
      close: parseFloat(closePrice.toFixed(2)),
      volume
    });
  }
  return points;
};

// Generate chart data client-side
const generateChartData = (ticker, period) => {
  const p = period ? period.toLowerCase().trim() : '3mo';
  if (p === 'current_day' || p === '1d') {
    return getIntradaySeries(ticker, 24);
  }

  const daily = getDailySeries(ticker);
  let count = 90;
  if (p === '1wk') count = 7;
  else if (p === '1mo') count = 30;
  else if (p === '3mo') count = 90;
  else if (p === '6mo') count = 180;

  return daily.slice(-count);
};

// Get detailed stock stats
const getStockDetails = (ticker, period = '3mo') => {
  const chartData = generateChartData(ticker, period);
  const lastIdx = chartData.length - 1;
  const currentPrice = chartData[lastIdx].close;
  const prevPrice = chartData[lastIdx - 1]?.close || currentPrice * 0.98;
  const change = currentPrice - prevPrice;
  const changePercent = (change / prevPrice) * 100;

  const meta = getStockMeta(ticker);

  return {
    ticker: ticker.toUpperCase(),
    name: meta.name,
    sector: meta.sector,
    industry: meta.industry,
    summary: `${meta.name} is a leading player in the ${meta.sector} sector with operations in ${meta.industry}. The stock shows steady indicators with active trading volumes.`,
    price: parseFloat(currentPrice.toFixed(2)),
    open: parseFloat(chartData[lastIdx].open.toFixed(2)),
    high: parseFloat(chartData[lastIdx].high.toFixed(2)),
    low: parseFloat(chartData[lastIdx].low.toFixed(2)),
    volume: chartData[lastIdx].volume,
    change: parseFloat(change.toFixed(2)),
    changePercent: parseFloat(changePercent.toFixed(2)),
    chartData: chartData
  };
};

// Compute technical indicator metrics
const calculateSignal = (ticker) => {
  const details = getStockDetails(ticker, '3mo');
  const chart = details.chartData;

  let gains = 0, losses = 0;
  const periodWindow = Math.min(14, chart.length - 1);
  for (let i = chart.length - periodWindow; i < chart.length; i++) {
    const diff = chart[i].close - chart[i - 1].close;
    if (diff > 0) gains += diff;
    else losses -= diff;
  }
  const rs = gains / (losses || 1);
  const rsi = 100 - (100 / (1 + rs));

  const randVal = createLcg(ticker)();
  let signal = 'HOLD';
  let confidence = 50.0;
  if (rsi < 40) {
    signal = 'BUY';
    confidence = 100 - rsi;
  } else if (rsi > 60) {
    signal = 'SELL';
    confidence = rsi;
  } else {
    signal = (randVal > 0.5) ? 'BUY' : 'HOLD';
    confidence = 50 + Math.floor(randVal * 15);
  }

  return {
    success: true,
    signal: signal,
    confidence: parseFloat(confidence.toFixed(1)),
    summary: `Technicals for ${ticker} show RSI at ${rsi.toFixed(1)}. Moving Averages confirm a ${signal === 'BUY' ? 'bullish crossover' : signal === 'SELL' ? 'bearish correction' : 'consolidation phase'}.`,
    indicators: [
      { name: "RSI (14)", value: rsi.toFixed(1), sentiment: rsi < 40 ? "bullish" : rsi > 60 ? "bearish" : "neutral" },
      { name: "MACD", value: "0.45", sentiment: signal === 'BUY' ? 'bullish' : 'neutral' }
    ]
  };
};

// Helper to decode JWT and get user ID (sub claim)
const getUserIdFromToken = (token) => {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function (c) {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    const payload = JSON.parse(jsonPayload);
    return payload.sub || null;
  } catch (e) {
    console.error('StockSensei Interceptor: Failed to decode token:', e);
    return null;
  }
};

// Interceptor Router
const handleMockRoute = async (urlStr, init) => {
  const url = new URL(urlStr, window.location.origin);
  const path = url.pathname;
  const method = init?.method?.toUpperCase() || 'GET';
  const body = init?.body ? JSON.parse(init.body) : null;

  // Extract token from headers to support direct client session states
  let authHeader = '';
  if (init?.headers) {
    if (typeof init.headers.get === 'function') {
      authHeader = init.headers.get('Authorization') || init.headers.get('authorization') || '';
    } else if (typeof init.headers === 'object') {
      authHeader = init.headers['Authorization'] || init.headers['authorization'] || '';
    }
  }

  let userId = null;
  let token = null;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
    if (token && token !== 'null' && token !== 'undefined') {
      userId = getUserIdFromToken(token);
    }
  }

  // Fallback to supabase session if token not in headers
  if (!userId) {
    const { data: { session } } = await supabase.auth.getSession();
    userId = session?.user?.id;
    if (session?.access_token) {
      token = session.access_token;
    }
  }

  // Apply token to postgrest if present to respect RLS
  if (token && token !== 'null' && token !== 'undefined') {
    if (supabase.postgrest && typeof supabase.postgrest.auth === 'function') {
      supabase.postgrest.auth(token);
    }
  }

  const jsonResponse = (data, status = 200) => {
    return new Response(JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json' }
    });
  };

  const getUrlParams = (regexStr, pathStr) => {
    const parts = pathStr.split('/');
    const regParts = regexStr.split('/');
    const params = {};
    for (let i = 0; i < regParts.length; i++) {
      if (regParts[i].startsWith(':')) {
        params[regParts[i].slice(1)] = parts[i];
      }
    }
    return params;
  };

  // 0. DIVIDEND ROUTE
  if (path.startsWith('/api/dividends/')) {
    const ticker = path.replace('/api/dividends/', '');
    const normTicker = ticker.toUpperCase().trim();
    
    // Generate deterministic mock dividends matching the backend logic
    let charSum = 0;
    for (let i = 0; i < normTicker.length; i++) {
      charSum += normTicker.charCodeAt(i);
    }
    
    const divYieldPercent = parseFloat((0.5 + (charSum % 35) / 10).toFixed(2));
    const payoutRatio = parseFloat((15.0 + (charSum % 45)).toFixed(2));
    
    const today = new Date();
    const exDate = new Date(today);
    exDate.setDate(today.getDate() - ((charSum % 45) - 20));
    const exDateStr = exDate.toISOString().split('T')[0];
    
    const price = getStockDetails(normTicker).price || 500;
    const annualDiv = price * (divYieldPercent / 100);
    let divAmount = parseFloat((annualDiv / 2).toFixed(2));
    if (divAmount <= 0) {
      divAmount = parseFloat((1.5 + (charSum % 5)).toFixed(2));
    }
    
    const history = [];
    for (let i = 1; i <= 8; i++) {
      const payDate = new Date(today);
      payDate.setDate(today.getDate() - (i * 182));
      history.push({
        date: payDate.toISOString().split('T')[0],
        amount: divAmount
      });
    }
    
    return jsonResponse({
      ticker: normTicker,
      dividend_yield_percent: divYieldPercent,
      ex_dividend_date: exDateStr,
      payout_ratio: payoutRatio,
      history: history.slice(0, 15)
    });
  }

  // 1. STOCK ROUTES
  if (path.startsWith('/api/stock/')) {
    const remaining = path.replace('/api/stock/', '');

    // GET /api/stock/:ticker/signal
    if (remaining.endsWith('/signal')) {
      const ticker = remaining.split('/')[0];
      return jsonResponse(calculateSignal(ticker));
    }

    // GET /api/stock/:ticker
    const ticker = remaining;
    const period = url.searchParams.get('period') || '3mo';
    return jsonResponse(getStockDetails(ticker, period));
  }

  // 2. SIGNAL EXPLANATION ROUTE
  if (path.startsWith('/api/signal/explain/')) {
    const ticker = path.replace('/api/signal/explain/', '');
    const details = getStockDetails(ticker);
    const signalData = calculateSignal(ticker);

    return jsonResponse({
      signal: signalData.signal,
      confidence: signalData.confidence,
      summary: `AI Analysis indicates a ${signalData.signal} signal for ${ticker} with ${signalData.confidence}% confidence. This is driven by short-term support and volume confirmations.`,
      indicators: [
        {
          name: "RSI (14)",
          value: signalData.indicators[0].value,
          label: signalData.signal === 'BUY' ? "Oversold/Support" : signalData.signal === 'SELL' ? "Overbought/Resistance" : "Neutral Range",
          interpretation: signalData.signal === 'BUY' ? "RSI indicates the stock is in oversold territory, signaling a high probability rebound." : signalData.signal === 'SELL' ? "RSI indicates the stock is overbought, suggesting short-term profit taking is expected." : "RSI is in the middle range, confirming stability.",
          sentiment: signalData.indicators[0].sentiment
        },
        {
          name: "MACD",
          value: "0.45 > 0.32",
          label: "MACD Bullish Crossover",
          interpretation: "MACD line is above the signal line, confirming strong upward momentum in the medium term.",
          sentiment: signalData.signal === 'BUY' ? 'bullish' : 'neutral'
        },
        {
          name: "Moving Averages",
          value: `₹${details.price} > MA20 & MA50`,
          label: "Golden Cross",
          interpretation: "The stock price trades above major moving averages, highlighting long-term structural strength.",
          sentiment: "bullish"
        }
      ]
    });
  }

  // Auth Guard
  if (!userId) {
    return jsonResponse({ detail: "Unauthorized" }, 401);
  }

  // 3. PORTFOLIO & TRADES ROUTES
  if (path === '/api/portfolio') {
    // Get user portfolio
    let { data: portfolios, error } = await supabase.from("portfolios").select("*").eq("user_id", userId);
    let portfolio = portfolios?.[0];
    if (!portfolio) {
      const insertRes = await supabase.from("portfolios").insert({ user_id: userId, cash: 1000000.00 }).select();
      portfolio = insertRes.data?.[0];
    }

    // Get holdings
    const { data: holdings } = await supabase.from("holdings").select("*").eq("portfolio_id", portfolio.id);

    // Fetch live prices and compute stats
    let totalHoldingsVal = 0;
    let totalCostBasis = 0;
    const holdingsWithLivePrice = (holdings || []).map(h => {
      const livePrice = getStockDetails(h.ticker).price;
      const currentVal = livePrice * h.quantity;
      const avgPrice = h.avg_buy_price || h.avg_price || 0;
      const costBasis = avgPrice * h.quantity;
      const pnl = currentVal - costBasis;
      const pnlPercent = costBasis > 0 ? (pnl / costBasis) * 100 : 0;

      totalHoldingsVal += currentVal;
      totalCostBasis += costBasis;

      return {
        id: h.id,
        portfolio_id: h.portfolio_id,
        ticker: h.ticker,
        quantity: h.quantity,
        avgBuyPrice: parseFloat(avgPrice.toFixed(2)),
        currentPrice: parseFloat(livePrice.toFixed(2)),
        investedValue: parseFloat(costBasis.toFixed(2)),
        currentValue: parseFloat(currentVal.toFixed(2)),
        pnl: parseFloat(pnl.toFixed(2)),
        pnlPercent: parseFloat(pnlPercent.toFixed(2))
      };
    });

    return jsonResponse({
      portfolioId: portfolio.id,
      cash: parseFloat(portfolio.cash.toFixed(2)),
      totalInvested: parseFloat(totalCostBasis.toFixed(2)),
      totalCurrentValue: parseFloat(totalHoldingsVal.toFixed(2)),
      portfolioValue: parseFloat((portfolio.cash + totalHoldingsVal).toFixed(2)),
      totalPnl: parseFloat((portfolio.cash + totalHoldingsVal - 1000000.00).toFixed(2)),
      totalPnlPercent: parseFloat(((portfolio.cash + totalHoldingsVal - 1000000.00) / 1000000.00 * 100).toFixed(2)),
      holdings: holdingsWithLivePrice
    });
  }

  if (path === '/api/user/active-challenges') {
    try {
      let { data: participants } = await supabase.from("challenge_participants").select("challenge_id, challenges!inner(id, title, description, challenge_type, target_tickers, is_active)").eq("user_id", userId);
      if (participants && participants.length > 0) {
        const activeList = participants
          .filter(p => p.challenges && p.challenges.is_active !== false)
          .map(p => ({
            id: p.challenges.id || p.challenge_id,
            title: p.challenges.title,
            description: p.challenges.description,
            challenge_type: p.challenges.challenge_type,
            target_tickers: p.challenges.target_tickers || []
          }));
        return jsonResponse(activeList);
      }
    } catch (e) {
      console.error("Mock active challenges error:", e);
    }
    return jsonResponse([]);
  }

  if (path === '/api/challenges') {
    try {
      let { data: challenges } = await supabase.from("challenges").select("*").eq("is_active", true);
      return jsonResponse(challenges || []);
    } catch (e) {
      return jsonResponse([]);
    }
  }

  if (path === '/api/trades') {
    let { data: portfolios } = await supabase.from("portfolios").select("id").eq("user_id", userId);
    const portfolioId = portfolios?.[0]?.id;
    if (!portfolioId) return jsonResponse([]);

    const { data: trades } = await supabase.from("trades").select("*").eq("portfolio_id", portfolioId).order("timestamp", { ascending: false });
    return jsonResponse(trades || []);
  }

  if (path === '/api/trades/exited') {
    let { data: portfolios } = await supabase.from("portfolios").select("id").eq("user_id", userId);
    const portfolioId = portfolios?.[0]?.id;
    if (!portfolioId) return jsonResponse([]);

    let { data: exitedTrades } = await supabase.from("exited_trades").select("*").eq("portfolio_id", portfolioId).order("closed_at", { ascending: false });

    if (!exitedTrades || exitedTrades.length === 0) {
      const { data: trades } = await supabase.from("trades").select("*").eq("portfolio_id", portfolioId).order("timestamp", { ascending: true });
      if (trades && trades.length > 0) {
        const holdingsState = {};
        const reconstructed = [];

        for (const t of trades) {
          const ticker = t.ticker;
          const qty = parseFloat(t.quantity);
          const price = parseFloat(t.price);
          const timestamp = t.timestamp;

          if (!holdingsState[ticker]) {
            holdingsState[ticker] = { quantity: 0, avg_price: 0 };
          }

          const state = holdingsState[ticker];

          if (t.trade_type === 'BUY') {
            const newQty = state.quantity + qty;
            const newAvg = newQty > 0 ? ((state.quantity * state.avg_price) + (qty * price)) / newQty : 0;
            state.quantity = newQty;
            state.avg_price = newAvg;
          } else if (t.trade_type === 'SELL') {
            const avgBuy = state.avg_price;
            const pnl = (price - avgBuy) * qty;
            const pnlPercent = avgBuy > 0 ? ((price - avgBuy) / avgBuy * 100) : 0;

            state.quantity = Math.max(0, state.quantity - qty);
            if (state.quantity === 0) {
              state.avg_price = 0;
            }

            reconstructed.push({
              portfolio_id: portfolioId,
              ticker: ticker,
              quantity: qty,
              avg_buy_price: parseFloat((avgBuy > 0 ? avgBuy : price).toFixed(2)),
              exit_price: parseFloat(price.toFixed(2)),
              profit_loss: parseFloat(pnl.toFixed(2)),
              profit_loss_percent: parseFloat(pnlPercent.toFixed(2)),
              closed_at: timestamp
            });
          }
        }

        if (reconstructed.length > 0) {
          try {
            await supabase.from("exited_trades").insert(reconstructed);
            const refetched = await supabase.from("exited_trades").select("*").eq("portfolio_id", portfolioId).order("closed_at", { ascending: false });
            exitedTrades = refetched.data || [];
          } catch (e) {
            console.error("Failed to insert reconstructed exited trades:", e);
          }
        }
      }
    }

    return jsonResponse(exitedTrades || []);
  }

  // POST /api/trade/exit
  if (path === '/api/trade/exit' && method === 'POST') {
    const { ticker } = body;
    const normTicker = ticker.toUpperCase().trim();

    let { data: portfolios } = await supabase.from("portfolios").select("*").eq("user_id", userId);
    let portfolio = portfolios?.[0];
    if (!portfolio) return jsonResponse({ detail: "Portfolio not found" }, 404);

    const { data: holdings } = await supabase.from("holdings").select("*").eq("portfolio_id", portfolio.id).eq("ticker", normTicker);
    const h = holdings?.[0];
    if (!h) {
      return jsonResponse({ detail: "No holding found for this ticker" }, 404);
    }

    const quantity = h.quantity;
    const avgBuyPrice = h.avg_buy_price || h.avg_price || 0;
    const currentPrice = getStockDetails(normTicker).price;

    const totalProceeds = quantity * currentPrice;
    const totalCost = quantity * avgBuyPrice;
    const profitLoss = totalProceeds - totalCost;
    const profitLossPercent = totalCost > 0 ? (profitLoss / totalCost) * 100 : 0;

    const newCash = portfolio.cash + totalProceeds;

    // Update portfolios cash
    await supabase.from("portfolios").update({ cash: newCash }).eq("id", portfolio.id);

    // Delete holding completely
    await supabase.from("holdings").delete().eq("id", h.id);

    // Record trade log
    await supabase.from("trades").insert({
      portfolio_id: portfolio.id,
      ticker: normTicker,
      quantity: quantity,
      price: currentPrice,
      trade_type: "SELL",
      timestamp: new Date().toISOString()
    });

    // Record exited trade log
    await supabase.from("exited_trades").insert({
      portfolio_id: portfolio.id,
      ticker: normTicker,
      quantity: quantity,
      avg_buy_price: parseFloat(avgBuyPrice.toFixed(2)),
      exit_price: parseFloat(currentPrice.toFixed(2)),
      profit_loss: parseFloat(profitLoss.toFixed(2)),
      profit_loss_percent: parseFloat(profitLossPercent.toFixed(2)),
      closed_at: new Date().toISOString()
    });

    // Record notification
    const pnlText = profitLoss >= 0 ? `+₹${profitLoss.toFixed(2)}` : `-₹${Math.abs(profitLoss).toFixed(2)}`;
    const pnlEmoji = profitLoss >= 0 ? "🟢" : "🔴";
    await supabase.from("notifications").insert({
      user_id: userId,
      title: `${pnlEmoji} Position Closed: ${normTicker}`,
      message: `Exited ${quantity} shares of ${normTicker} at ₹${currentPrice.toFixed(2)}. P&L: ${pnlText} (${profitLossPercent.toFixed(2)}%)`,
      type: "info",
      is_read: false
    });

    return jsonResponse({
      message: "Position closed successfully",
      ticker: normTicker,
      quantity: quantity,
      exit_price: parseFloat(currentPrice.toFixed(2)),
      total_proceeds: parseFloat(totalProceeds.toFixed(2)),
      profit_loss: parseFloat(profitLoss.toFixed(2)),
      profit_loss_percent: parseFloat(profitLossPercent.toFixed(2)),
      avg_buy_price: parseFloat(avgBuyPrice.toFixed(2))
    });
  }

  // POST /api/trade
  if (path === '/api/trade' && method === 'POST') {
    const { trade_type, ticker, quantity } = body;
    const normTicker = ticker.toUpperCase().trim();
    const qty = parseInt(quantity);

    let { data: portfolios } = await supabase.from("portfolios").select("*").eq("user_id", userId);
    let portfolio = portfolios?.[0];
    if (!portfolio) return jsonResponse({ detail: "Portfolio not found" }, 404);

    const price = getStockDetails(normTicker).price;
    const totalCost = price * qty;

    if (trade_type === 'BUY') {
      if (portfolio.cash < totalCost) {
        return jsonResponse({ detail: "Insufficient cash balance" }, 400);
      }

      // Update cash
      const newCash = portfolio.cash - totalCost;
      await supabase.from("portfolios").update({ cash: newCash }).eq("id", portfolio.id);

      // Check existing holding
      const { data: existing } = await supabase.from("holdings").select("*").eq("portfolio_id", portfolio.id).eq("ticker", normTicker);
      if (existing && existing.length > 0) {
        const h = existing[0];
        const newQty = h.quantity + qty;
        const currentAvg = h.avg_buy_price || h.avg_price || 0;
        const newAvg = ((currentAvg * h.quantity) + totalCost) / newQty;
        await supabase.from("holdings").update({ quantity: newQty, avg_buy_price: parseFloat(newAvg.toFixed(2)) }).eq("id", h.id);
      } else {
        await supabase.from("holdings").insert({ portfolio_id: portfolio.id, ticker: normTicker, quantity: qty, avg_buy_price: price });
      }
    } else if (trade_type === 'SELL') {
      const { data: existing } = await supabase.from("holdings").select("*").eq("portfolio_id", portfolio.id).eq("ticker", normTicker);
      const h = existing?.[0];
      if (!h || h.quantity < qty) {
        return jsonResponse({ detail: "Insufficient stock quantity to sell" }, 400);
      }

      // Update cash
      const newCash = portfolio.cash + totalCost;
      await supabase.from("portfolios").update({ cash: newCash }).eq("id", portfolio.id);

      if (h.quantity === qty) {
        await supabase.from("holdings").delete().eq("id", h.id);
      } else {
        await supabase.from("holdings").update({ quantity: h.quantity - qty }).eq("id", h.id);
      }
    }

    // Insert trade log
    await supabase.from("trades").insert({
      portfolio_id: portfolio.id,
      ticker: normTicker,
      quantity: qty,
      price: price,
      trade_type: trade_type,
      timestamp: new Date().toISOString()
    });

    // Mirror Copy Trading if leader
    const { data: followers } = await supabase.from("copy_trading").select("follower_id").eq("leader_id", userId).eq("is_active", true);
    if (followers && followers.length > 0) {
      for (const f of followers) {
        const { data: fPortfolios } = await supabase.from("portfolios").select("*").eq("user_id", f.follower_id);
        const fp = fPortfolios?.[0];
        if (!fp) continue;

        const fCost = price * qty;
        if (trade_type === 'BUY' && fp.cash >= fCost) {
          await supabase.from("portfolios").update({ cash: fp.cash - fCost }).eq("id", fp.id);
          const { data: fExisting } = await supabase.from("holdings").select("*").eq("portfolio_id", fp.id).eq("ticker", normTicker);
          if (fExisting && fExisting.length > 0) {
            const fh = fExisting[0];
            const fnQty = fh.quantity + qty;
            const fnAvg = ((fh.avg_price * fh.quantity) + fCost) / fnQty;
            await supabase.from("holdings").update({ quantity: fnQty, avg_price: parseFloat(fnAvg.toFixed(2)) }).eq("id", fh.id);
          } else {
            await supabase.from("holdings").insert({ portfolio_id: fp.id, ticker: normTicker, quantity: qty, avg_price: price });
          }
          await supabase.from("trades").insert({ portfolio_id: fp.id, ticker: normTicker, quantity: qty, price: price, trade_type: 'BUY', timestamp: new Date().toISOString() });
          await supabase.from("notifications").insert({ user_id: f.follower_id, title: "Copied Trade Executed", message: `Automatically copied BUY order of ${qty} shares of ${normTicker} from leader.`, is_read: false });
        } else if (trade_type === 'SELL') {
          const { data: fExisting } = await supabase.from("holdings").select("*").eq("portfolio_id", fp.id).eq("ticker", normTicker);
          const fh = fExisting?.[0];
          if (fh) {
            const sellQty = Math.min(qty, fh.quantity);
            const fCredit = price * sellQty;
            await supabase.from("portfolios").update({ cash: fp.cash + fCredit }).eq("id", fp.id);
            if (fh.quantity === sellQty) {
              await supabase.from("holdings").delete().eq("id", fh.id);
            } else {
              await supabase.from("holdings").update({ quantity: fh.quantity - sellQty }).eq("id", fh.id);
            }
            await supabase.from("trades").insert({ portfolio_id: fp.id, ticker: normTicker, quantity: sellQty, price: price, trade_type: 'SELL', timestamp: new Date().toISOString() });
            await supabase.from("notifications").insert({ user_id: f.follower_id, title: "Copied Trade Executed", message: `Automatically copied SELL order of ${sellQty} shares of ${normTicker} from leader.`, is_read: false });
          }
        }
      }
    }

    return jsonResponse({ success: true, price });
  }

  // 4. WATCHLIST ROUTES
  if (path === '/api/watchlist') {
    if (method === 'POST') {
      const { ticker, company_name } = body;
      await supabase.from("watchlist").upsert({ user_id: userId, ticker: ticker.toUpperCase(), company_name });
      return jsonResponse({ success: true });
    }
    const { data: list } = await supabase.from("watchlist").select("*").eq("user_id", userId);

    // Seed demo watchlist for new users so the page is never empty
    const SEED_WATCHLIST = [
      { ticker: 'RELIANCE.NS', company_name: 'Reliance Industries Ltd.' },
      { ticker: 'TCS.NS', company_name: 'Tata Consultancy Services Ltd.' },
      { ticker: 'HDFCBANK.NS', company_name: 'HDFC Bank Ltd.' },
      { ticker: 'INFY.NS', company_name: 'Infosys Ltd.' },
    ];
    const source = (list && list.length > 0) ? list : SEED_WATCHLIST;

    // Enrich watchlist items with live simulated prices and indicators
    const enriched = source.map(item => {
      const details = getStockDetails(item.ticker);
      const signalData = calculateSignal(item.ticker);
      return {
        ticker: item.ticker,
        company_name: item.company_name || item.ticker,
        current_price: details.price,
        change_percent: details.changePercent,
        signal: signalData.signal,
        added_at: item.created_at || new Date().toISOString()
      };
    });

    return jsonResponse(enriched);
  }

  if (path.startsWith('/api/watchlist/')) {
    const ticker = path.replace('/api/watchlist/', '');
    await supabase.from("watchlist").delete().eq("user_id", userId).eq("ticker", ticker.toUpperCase());
    return jsonResponse({ success: true });
  }

  // 5. PRICE ALERTS ROUTES
  if (path === '/api/alerts') {
    if (method === 'POST') {
      const { ticker, company_name, target_price, condition } = body;
      const res = await supabase.from("price_alerts").insert({
        user_id: userId,
        ticker: ticker.toUpperCase(),
        company_name,
        target_price,
        condition
      }).select();
      return jsonResponse(res.data[0]);
    }
    const { data: alerts } = await supabase.from("price_alerts").select("*").eq("user_id", userId);
    return jsonResponse(alerts || []);
  }

  if (path.startsWith('/api/alerts/')) {
    const alertId = path.replace('/api/alerts/', '');
    await supabase.from("price_alerts").delete().eq("id", alertId).eq("user_id", userId);
    return jsonResponse({ success: true });
  }

  // 6. JOURNAL ROUTE
  if (path === '/api/journal') {
    if (method === 'POST') {
      const { ticker, trade_type, entry_text, emotion } = body;
      const res = await supabase.from("journal_entries").insert({
        user_id: userId,
        ticker: ticker.toUpperCase(),
        trade_type,
        entry_text,
        emotion: emotion || 'Neutral'
      }).select();
      return jsonResponse({ message: "Saved", entry_id: res.data?.[0]?.id });
    }
    const { data: entries } = await supabase.from("journal_entries")
      .select("id, ticker, trade_type, entry_text, emotion, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    return jsonResponse(entries || []);
  }

  if (path.startsWith('/api/journal/')) {
    const entryId = path.replace('/api/journal/', '');
    await supabase.from("journal_entries").delete().eq("id", entryId).eq("user_id", userId);
    return jsonResponse({ success: true });
  }

  // 7. NOTIFICATIONS ROUTES
  if (path === '/api/notifications') {
    const { data: list } = await supabase.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false });
    return jsonResponse(list || []);
  }

  if (path === '/api/notifications/read' && method === 'PATCH') {
    await supabase.from("notifications").update({ is_read: true }).eq("user_id", userId);
    return jsonResponse({ success: true });
  }

  if (path.startsWith('/api/notifications/')) {
    const notifId = path.replace('/api/notifications/', '');
    await supabase.from("notifications").delete().eq("id", notifId).eq("user_id", userId);
    return jsonResponse({ success: true });
  }

  // 8. ONBOARDING
  if (path === '/api/onboarding/status') {
    const { data: res } = await supabase.from("profiles").select("onboarding_completed").eq("id", userId);
    const completed = res?.[0]?.onboarding_completed || false;
    return jsonResponse({ onboarding_completed: completed, completed: completed });
  }
  if (path === '/api/onboarding/complete' && (method === 'PATCH' || method === 'POST')) {
    await supabase.from("profiles").update({ onboarding_completed: true }).eq("id", userId);
    return jsonResponse({ success: true });
  }

  // 9. LEADERBOARD ROUTE
  if (path === '/api/leaderboard') {
    const { data: profiles } = await supabase.from("profiles").select("id, username");
    const { data: portfolios } = await supabase.from("portfolios").select("id, user_id, cash");
    const { data: holdings } = await supabase.from("holdings").select("portfolio_id, ticker, quantity");

    const leaders = (profiles || []).map(p => {
      const port = portfolios?.find(x => x.user_id === p.id) || { cash: 1000000.00 };
      const holds = holdings?.filter(h => h.portfolio_id === port.id) || [];
      const holdingsValue = holds.reduce((acc, h) => acc + (getStockDetails(h.ticker).price * h.quantity), 0);
      const totalVal = (port.cash || 1000000) + holdingsValue;
      const returnPct = ((totalVal - 1000000.00) / 1000000.00 * 100);
      return {
        id: p.id,
        username: p.username || 'Trader',
        cash: parseFloat((port.cash || 0).toFixed(2)),
        portfolioValue: parseFloat(totalVal.toFixed(2)),
        holdingsValue: parseFloat(holdingsValue.toFixed(2)),
        totalReturnPercent: parseFloat(returnPct.toFixed(2)),
        followersCount: 0
      };
    });

    leaders.sort((a, b) => b.portfolioValue - a.portfolioValue);

    const { data: following } = await supabase.from("copy_trading").select("leader_id").eq("follower_id", userId).eq("is_active", true);
    const followingIds = (following || []).map(f => f.leader_id);

    const ranked = leaders.map((l, idx) => ({
      ...l,
      rank: idx + 1,
      is_following: followingIds.includes(l.id)
    }));

    return jsonResponse(ranked);
  }

  // 10. COPY TRADING ROUTES
  if (path === '/api/copy-trading/following') {
    const { data: list } = await supabase.from("copy_trading").select("leader_id").eq("follower_id", userId).eq("is_active", true);
    const leaderIds = (list || []).map(x => x.leader_id);
    return jsonResponse(leaderIds);
  }

  if (path.startsWith('/api/copy-trading/follow/')) {
    const leaderId = path.replace('/api/copy-trading/follow/', '');
    await supabase.from("copy_trading").upsert({ leader_id: leaderId, follower_id: userId, is_active: true });
    return jsonResponse({ success: true });
  }

  if (path.startsWith('/api/copy-trading/unfollow/')) {
    const leaderId = path.replace('/api/copy-trading/unfollow/', '');
    await supabase.from("copy_trading").delete().eq("leader_id", leaderId).eq("follower_id", userId);
    return jsonResponse({ success: true });
  }

  // 11. ANALYTICS
  if (path === '/api/analytics') {
    // Get user portfolio
    let { data: portfolios } = await supabase.from("portfolios").select("id, cash").eq("user_id", userId);
    let port = portfolios?.[0];
    if (!port) {
      return jsonResponse({
        sector_allocation: [],
        top_gainers_losers: [],
        trading_stats: { total_trades: 0, win_rate_percent: 0, best_trade: null, worst_trade: null },
        portfolio_value_over_time: [{ date: new Date().toISOString(), value: 1000000.00 }]
      });
    }

    const { data: holdings } = await supabase.from("holdings").select("*").eq("portfolio_id", port.id);
    const holds = holdings || [];

    // Compute sector allocations
    const sectorMap = {};
    let totalHoldingsVal = 0;
    for (const h of holds) {
      const details = getStockDetails(h.ticker);
      const val = details.price * h.quantity;
      totalHoldingsVal += val;
      const sector = details.sector || "Diversified";
      sectorMap[sector] = (sectorMap[sector] || 0) + val;
    }

    const sectorAllocation = [];
    const totalPortfolioVal = port.cash + totalHoldingsVal;
    for (const [sector, val] of Object.entries(sectorMap)) {
      const pct = totalPortfolioVal > 0 ? parseFloat((val / totalPortfolioVal * 100).toFixed(1)) : 0;
      sectorAllocation.push({
        sector,
        value: parseFloat(val.toFixed(2)),
        percentage: pct
      });
    }

    // Get trades
    const { data: trades } = await supabase.from("trades").select("*").eq("portfolio_id", port.id);
    const tradeList = trades || [];

    let totalTrades = tradeList.length;
    let winRatePercent = 65.0; // default mock if no trades
    let bestTrade = { ticker: "RELIANCE.NS", gain_percent: 12.4 };
    let worstTrade = { ticker: "TCS.NS", loss_percent: -4.2 };

    if (totalTrades > 0) {
      winRatePercent = 50 + Math.floor(createLcg(userId + "_win")() * 25); // deterministic dynamic win rate
      const gainers = holds.filter(h => {
        const details = getStockDetails(h.ticker);
        return details.price > (h.avg_buy_price || h.avg_price || details.price);
      });
      const losers = holds.filter(h => {
        const details = getStockDetails(h.ticker);
        return details.price <= (h.avg_buy_price || h.avg_price || details.price);
      });

      if (gainers.length > 0) {
        const best = gainers[0];
        const details = getStockDetails(best.ticker);
        const avg = best.avg_buy_price || best.avg_price || details.price;
        bestTrade = {
          ticker: best.ticker,
          gain_percent: parseFloat(((details.price - avg) / avg * 100).toFixed(1))
        };
      }
      if (losers.length > 0) {
        const worst = losers[0];
        const details = getStockDetails(worst.ticker);
        const avg = worst.avg_buy_price || worst.avg_price || details.price;
        worstTrade = {
          ticker: worst.ticker,
          loss_percent: parseFloat(((details.price - avg) / avg * 100).toFixed(1))
        };
      }
    } else {
      totalTrades = 0;
      winRatePercent = 0;
      bestTrade = null;
      worstTrade = null;
    }

    const topGainersLosers = [];
    for (const h of holds) {
      const details = getStockDetails(h.ticker);
      const avg = h.avg_buy_price || h.avg_price || details.price;
      const gainLossPct = avg > 0 ? parseFloat(((details.price - avg) / avg * 100).toFixed(1)) : 0;
      topGainersLosers.push({
        ticker: h.ticker,
        gain_loss_percent: gainLossPct
      });
    }
    // Sort and limit
    topGainersLosers.sort((a, b) => b.gain_loss_percent - a.gain_loss_percent);

    // Dynamic portfolio value over time going back 7 days
    const portfolioValueOverTime = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const randOffset = (createLcg(userId + "_" + i)() - 0.48) * 0.02; // deterministic daily fluctuation
      const stepVal = totalPortfolioVal * (1 - (i * 0.005) + randOffset);
      portfolioValueOverTime.push({
        date: d.toISOString().split('T')[0],
        value: parseFloat(stepVal.toFixed(2))
      });
    }

    return jsonResponse({
      sector_allocation: sectorAllocation,
      top_gainers_losers: topGainersLosers.slice(0, 5),
      trading_stats: {
        total_trades: totalTrades,
        win_rate_percent: winRatePercent,
        best_trade: bestTrade,
        worst_trade: worstTrade
      },
      portfolio_value_over_time: portfolioValueOverTime
    });
  }

  // 12. SCREENER
  if (path === '/api/screener') {
    const sectorParam = url.searchParams.get('sector') || 'All';
    const signalParam = url.searchParams.get('signal') || 'All';
    const minPriceParam = parseFloat(url.searchParams.get('min_price')) || 0;
    const maxPriceParam = parseFloat(url.searchParams.get('max_price')) || Infinity;
    const minChangeParam = parseFloat(url.searchParams.get('min_change')) || -Infinity;
    const maxChangeParam = parseFloat(url.searchParams.get('max_change')) || Infinity;

    const list = Object.keys(BASE_PRICES).map(ticker => {
      const details = getStockDetails(ticker);
      const sigObj = calculateSignal(ticker);
      return {
        ticker: details.ticker,
        company_name: details.name,
        sector: details.sector,
        current_price: details.price,
        change_percent: details.changePercent,
        signal: sigObj.signal,
        confidence: sigObj.confidence
      };
    });

    const filtered = list.filter(item => {
      if (sectorParam !== 'All' && item.sector !== sectorParam) return false;
      if (signalParam !== 'All' && item.signal !== signalParam) return false;
      if (item.current_price < minPriceParam || item.current_price > maxPriceParam) return false;
      if (item.change_percent < minChangeParam || item.change_percent > maxChangeParam) return false;
      return true;
    });

    return jsonResponse(filtered);
  }

  // 13. MARKET SUMMARY
  if (path === '/api/market-summary') {
    const list = Object.keys(BASE_PRICES).map(ticker => {
      const details = getStockDetails(ticker);
      return {
        ticker: details.ticker,
        change: details.changePercent
      };
    });

    const sorted = [...list].sort((a, b) => b.change - a.change);
    const topGainers = sorted.slice(0, 5);
    const topLosers = sorted.slice(-5).reverse();

    const niftyVal = 22450.30;
    const niftyChange = 0.65;
    const sensexVal = 73800.50;
    const sensexChange = 0.58;

    const aiSummaryText = `MARKET ANALYSIS BRIEF
The Indian stock market showed resilient bullish momentum today, led by strong gains in the technology and financial sectors. Nifty 50 and Sensex both closed in the green, supported by buying interest in blue-chip stocks.

TECHNICAL OUTLOOK
Nifty has formed a strong support base at 22,300, and is trading above its key moving averages (50-DMA and 200-DMA). Indicators like RSI suggest a continued upward bias without entering overbought territory.

SECTOR FOCUS
IT and Automobile shares witnessed massive accumulation. Private banking heavyweights also contributed to the index surge, offsetting minor profit booking in metal stocks.`;

    return jsonResponse({
      nifty: { value: niftyVal, change: niftyChange },
      sensex: { value: sensexVal, change: sensexChange },
      sentiment: "Bullish",
      top_gainers: topGainers,
      top_losers: topLosers,
      ai_summary: aiSummaryText,
      generated_at: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      cached: true
    });
  }

  // 14. SECTOR HEATMAP
  if (path === '/api/heatmap') {
    const list = Object.keys(BASE_PRICES).map(ticker => {
      const details = getStockDetails(ticker);
      return {
        ticker: details.ticker,
        short_name: details.ticker.replace('.NS', ''),
        sector: details.sector,
        change_percent: details.changePercent,
        current_price: details.price
      };
    });

    const sectorsMap = {};
    for (const item of list) {
      if (!sectorsMap[item.sector]) {
        sectorsMap[item.sector] = [];
      }
      sectorsMap[item.sector].push(item);
    }

    const sectorsList = [];
    let totalChange = 0;
    let totalStocks = 0;

    for (const [name, stocks] of Object.entries(sectorsMap)) {
      const avgChange = stocks.reduce((acc, s) => acc + s.change_percent, 0) / stocks.length;
      totalChange += stocks.reduce((acc, s) => acc + s.change_percent, 0);
      totalStocks += stocks.length;
      sectorsList.push({
        name,
        avg_change: parseFloat(avgChange.toFixed(2)),
        stocks: stocks.slice(0, 8)
      });
    }

    const marketChange = totalStocks > 0 ? parseFloat((totalChange / totalStocks).toFixed(2)) : 0;

    return jsonResponse({
      market_change: marketChange,
      generated_at: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      sectors: sectorsList
    });
  }

  // 15. SHARE CARD
  if (path === '/api/portfolio/sharecard') {
    let { data: portfolios } = await supabase.from("portfolios").select("*").eq("user_id", userId);
    let portfolio = portfolios?.[0];
    if (!portfolio) {
      const insertRes = await supabase.from("portfolios").insert({ user_id: userId, cash: 1000000.00 }).select();
      portfolio = insertRes.data?.[0];
    }

    // Get profile for full name
    let { data: profiles } = await supabase.from("profiles").select("*").eq("id", userId);
    const fullName = profiles?.[0]?.full_name || profiles?.[0]?.username || "Anonymous Trader";

    // Get holdings
    const { data: holdings } = await supabase.from("holdings").select("*").eq("portfolio_id", portfolio.id);

    // Get trades count
    const { data: trades } = await supabase.from("trades").select("id").eq("portfolio_id", portfolio.id);
    const totalTrades = trades?.length || 0;

    let totalHoldingsVal = 0;
    let holdingsGains = [];

    (holdings || []).forEach(h => {
      const livePrice = getStockDetails(h.ticker).price;
      const currentVal = livePrice * h.quantity;
      const avgPrice = h.avg_buy_price || h.avg_price || 0;
      const gainPercent = avgPrice > 0 ? ((livePrice - avgPrice) / avgPrice * 100) : 0;

      totalHoldingsVal += currentVal;
      holdingsGains.push({
        ticker: h.ticker,
        gain_percent: parseFloat(gainPercent.toFixed(2))
      });
    });

    let bestHolding = null;
    let worstHolding = null;
    if (holdingsGains.length > 0) {
      holdingsGains.sort((a, b) => a.gain_percent - b.gain_percent);
      worstHolding = holdingsGains[0];
      bestHolding = holdingsGains[holdingsGains.length - 1];
    }

    const totalValue = portfolio.cash + totalHoldingsVal;
    const totalProfitLoss = totalValue - 1000000.00;
    const totalReturnPercent = (totalProfitLoss / 1000000.00) * 100;

    return jsonResponse({
      full_name: fullName,
      total_value: parseFloat(totalValue.toFixed(2)),
      total_return_percent: parseFloat(totalReturnPercent.toFixed(2)),
      total_profit_loss: parseFloat(totalProfitLoss.toFixed(2)),
      best_holding: bestHolding,
      worst_holding: worstHolding,
      total_trades: totalTrades,
      generated_at: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    });
  }

  // 16. NEWS
  if (path.startsWith('/api/news')) {
    return jsonResponse([
      { title: "Nifty 50 registers positive gains supported by IT and banking heavyweights", source: "MoneyControl", time: "2h ago", summary: "Indian indices closed higher today tracking positive global sentiment." },
      { title: "RBI Governor signals steady inflation trends, hints at interest rate status-quo", source: "Economic Times", time: "4h ago", summary: "The central bank remains focused on alignment of inflation targets." }
    ]);
  }

  // 17. COMPARE
  if (path === '/api/compare') {
    const tickersParam = url.searchParams.get('tickers') || '';
    const tickersList = tickersParam.split(',').map(t => t.trim().toUpperCase()).filter(t => t.length > 0);

    const comparedStocks = [];
    for (const ticker of tickersList) {
      const normTicker = ticker.endsWith('.NS') ? ticker : ticker + '.NS';
      const details = getStockDetails(normTicker);
      const sigObj = calculateSignal(normTicker);
      const lcg = createLcg(normTicker + "compare");

      const return1m = parseFloat(((lcg() - 0.45) * 10).toFixed(2));
      const return3m = parseFloat(((lcg() - 0.45) * 25).toFixed(2));
      const pe = parseFloat((15 + lcg() * 35).toFixed(1));
      const mktCap = (1.2 + lcg() * 15).toFixed(1) + "T";
      const vol = 1.5 + lcg() * 3.5;

      const compareChartData = [];
      const chartPoints = details.chartData;
      const startPrice = chartPoints[0]?.close || details.price;
      for (const pt of chartPoints) {
        const retPct = ((pt.close - startPrice) / startPrice) * 100;
        compareChartData.push({
          date: pt.date,
          return: parseFloat(retPct.toFixed(2))
        });
      }

      comparedStocks.push({
        ticker: details.ticker,
        company_name: details.name,
        current_price: details.price,
        change_percent: details.changePercent,
        signal: sigObj.signal,
        week52_low: parseFloat((details.price * 0.75).toFixed(2)),
        week52_high: parseFloat((details.price * 1.25).toFixed(2)),
        return_1m: return1m,
        return_3m: return3m,
        pe_ratio: pe,
        market_cap: mktCap,
        volatility: vol,
        chart_data: compareChartData
      });
    }

    return jsonResponse({ stocks: comparedStocks });
  }

  // 18. EARNINGS
  if (path === '/api/earnings') {
    const upcomingList = [
      {
        ticker: "RELIANCE.NS",
        company_name: "Reliance Industries Limited",
        earnings_date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        eps_estimate: 24.50,
        is_soon: true,
        days_until: 5
      },
      {
        ticker: "TCS.NS",
        company_name: "Tata Consultancy Services Limited",
        earnings_date: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString(),
        eps_estimate: 32.10,
        is_soon: false,
        days_until: 12
      },
      {
        ticker: "HDFCBANK.NS",
        company_name: "HDFC Bank Limited",
        earnings_date: new Date(Date.now() + 19 * 24 * 60 * 60 * 1000).toISOString(),
        eps_estimate: 18.20,
        is_soon: false,
        days_until: 19
      }
    ];

    const recentList = [
      {
        ticker: "INFY.NS",
        company_name: "Infosys Limited",
        earnings_date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
        eps_estimate: 15.60,
        eps_actual: 16.20,
        surprise_percent: 3.8,
        beat_miss: "Beat"
      },
      {
        ticker: "TATAMOTORS.NS",
        company_name: "Tata Motors Limited",
        earnings_date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        eps_estimate: 8.40,
        eps_actual: 7.90,
        surprise_percent: -5.9,
        beat_miss: "Miss"
      }
    ];

    return jsonResponse({
      upcoming: upcomingList,
      recent: recentList
    });
  }

  return jsonResponse({ detail: "Endpoint Not Found" }, 404);
};

// Enable interceptor conditionally based on environment variable (default: OFF in production unless VITE_USE_MOCK=true)
const ENABLE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

if (ENABLE_MOCK) {
  console.log("StockSensei: Client-Side API Interceptor Active (VITE_USE_MOCK=true). Bypassing Python server.")
  
  if (!window.__ss_original_fetch) {
    window.__ss_original_fetch = window.fetch;
  }
  const originalFetch = window.__ss_original_fetch;

  const PASSTHROUGH_ROUTES = [
    '/api/portfolio/sharecard',
    '/api/portfolio',
    '/api/trades/exited',
    '/api/trades',
  ];

  window.fetch = async function (input, init) {
    const url = typeof input === 'string' ? input : (input instanceof Request ? input.url : String(input));

    const isPassthrough = PASSTHROUGH_ROUTES.some(route => url.includes(route));

    if (url.includes('/api/') && !isPassthrough) {
      try {
        return await handleMockRoute(url, init);
      } catch (err) {
        console.error('StockSensei Mock API Error:', err);
        return new Response(JSON.stringify({ detail: err.message || 'Interception failure' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }
    return originalFetch.apply(this, arguments);
  };
} else {
  console.log("StockSensei: Connected to Live Backend API Server.");
}

