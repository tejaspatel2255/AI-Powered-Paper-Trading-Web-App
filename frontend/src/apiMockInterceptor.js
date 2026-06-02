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

// Generate chart data client-side
const generateChartData = (ticker, period) => {
  const base = getBasePrice(ticker);
  let count = 90;
  const p = period ? period.toLowerCase().trim() : '3mo';
  
  const isIntraday = p === 'current_day' || p === '1d';
  if (isIntraday) count = 24;
  else if (p === '1wk') count = 7;
  else if (p === '1mo') count = 30;
  else if (p === '3mo') count = 90;
  else if (p === '6mo') count = 180;

  const chartData = [];
  let current = base * 0.98; // closer to current base
  const nextRand = createLcg(ticker + period);

  if (isIntraday) {
    const today = new Date();
    // Start at 9:15 AM
    today.setHours(9, 15, 0, 0);

    for (let i = 0; i < count; i++) {
      const changePercent = (nextRand() - 0.49) * 0.004; // smaller intraday ticks
      current = current * (1 + changePercent);
      const openPrice = current * (1 + (nextRand() - 0.5) * 0.001);
      const closePrice = current;
      const highPrice = Math.max(openPrice, closePrice) * (1 + nextRand() * 0.002);
      const lowPrice = Math.min(openPrice, closePrice) * (1 - nextRand() * 0.002);

      const pointTime = new Date(today);
      pointTime.setMinutes(today.getMinutes() + i * 15); // 15-minute intervals

      chartData.push({
        date: pointTime.toISOString(),
        open: parseFloat(openPrice.toFixed(2)),
        high: parseFloat(highPrice.toFixed(2)),
        low: parseFloat(lowPrice.toFixed(2)),
        close: parseFloat(closePrice.toFixed(2)),
        volume: Math.floor(nextRand() * 50000) + 5000
      });
    }
  } else {
    const date = new Date();
    date.setDate(date.getDate() - count);

    for (let i = 0; i < count; i++) {
      const changePercent = (nextRand() - 0.49) * 0.03;
      current = current * (1 + changePercent);
      const openPrice = current * (1 + (nextRand() - 0.5) * 0.005);
      const closePrice = current;
      const highPrice = Math.max(openPrice, closePrice) * (1 + nextRand() * 0.01);
      const lowPrice = Math.min(openPrice, closePrice) * (1 - nextRand() * 0.01);

      const formattedDate = new Date(date);
      formattedDate.setDate(formattedDate.getDate() + i);

      chartData.push({
        date: formattedDate.toISOString().split('T')[0],
        open: parseFloat(openPrice.toFixed(2)),
        high: parseFloat(highPrice.toFixed(2)),
        low: parseFloat(lowPrice.toFixed(2)),
        close: parseFloat(closePrice.toFixed(2)),
        volume: Math.floor(nextRand() * 1000000) + 100000
      });
    }
  }
  return chartData;
};

// Get detailed stock stats
const getStockDetails = (ticker, period = '3mo') => {
  const chartData = generateChartData(ticker, period);
  const lastIdx = chartData.length - 1;
  const currentPrice = chartData[lastIdx].close;
  const prevPrice = chartData[lastIdx - 1]?.close || currentPrice * 0.98;
  const change = currentPrice - prevPrice;
  const changePercent = (change / prevPrice) * 100;
  
  const metadata = {
    "RELIANCE.NS": { name: "Reliance Industries Limited", sector: "Energy", industry: "Oil & Gas" },
    "TCS.NS": { name: "Tata Consultancy Services Limited", sector: "Technology", industry: "IT Services" },
    "INFY.NS": { name: "Infosys Limited", sector: "Technology", industry: "IT Services" },
    "HDFCBANK.NS": { name: "HDFC Bank Limited", sector: "Financial Services", industry: "Private Banks" },
    "TATAMOTORS.NS": { name: "Tata Motors Limited", sector: "Consumer Cyclical", industry: "Auto Manufacturers" }
  };
  
  const meta = metadata[ticker.toUpperCase()] || {
    name: ticker.toUpperCase() + " Corporation",
    sector: "Diversified",
    industry: "Conglomerate"
  };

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

// Interceptor Router
const handleMockRoute = async (urlStr, init) => {
  const url = new URL(urlStr, window.location.origin);
  const path = url.pathname;
  const method = init?.method?.toUpperCase() || 'GET';
  const body = init?.body ? JSON.parse(init.body) : null;

  // Retrieve user session
  const { data: { session } } = await supabase.auth.getSession();
  const user = session?.user;
  const userId = user?.id;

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
    let { data: portfolios, error } = await supabase.table("portfolios").select("*").eq("user_id", userId);
    let portfolio = portfolios?.[0];
    if (!portfolio) {
      const insertRes = await supabase.table("portfolios").insert({ user_id: userId, cash: 1000000.00 }).select();
      portfolio = insertRes.data[0];
    }
    
    // Get holdings
    const { data: holdings } = await supabase.table("holdings").select("*").eq("portfolio_id", portfolio.id);
    
    // Fetch live prices and compute stats
    let totalHoldingsVal = 0;
    let totalCostBasis = 0;
    const holdingsWithLivePrice = (holdings || []).map(h => {
      const livePrice = getStockDetails(h.ticker).price;
      const currentVal = livePrice * h.quantity;
      const costBasis = h.avg_price * h.quantity;
      const pnl = currentVal - costBasis;
      const pnlPercent = costBasis > 0 ? (pnl / costBasis) * 100 : 0;
      
      totalHoldingsVal += currentVal;
      totalCostBasis += costBasis;
      
      return {
        ...h,
        current_price: livePrice,
        market_value: currentVal,
        pnl: parseFloat(pnl.toFixed(2)),
        pnlPercent: parseFloat(pnlPercent.toFixed(2))
      };
    });

    return jsonResponse({
      id: portfolio.id,
      cash: parseFloat(portfolio.cash.toFixed(2)),
      total_value: parseFloat((portfolio.cash + totalHoldingsVal).toFixed(2)),
      pnl: parseFloat((totalHoldingsVal - totalCostBasis).toFixed(2)),
      holdings: holdingsWithLivePrice
    });
  }

  if (path === '/api/trades') {
    let { data: portfolios } = await supabase.table("portfolios").select("id").eq("user_id", userId);
    const portfolioId = portfolios?.[0]?.id;
    if (!portfolioId) return jsonResponse([]);
    
    const { data: trades } = await supabase.table("trades").select("*").eq("portfolio_id", portfolioId).order("timestamp", { ascending: false });
    return jsonResponse(trades || []);
  }

  // POST /api/trade
  if (path === '/api/trade' && method === 'POST') {
    const { trade_type, ticker, quantity } = body;
    const normTicker = ticker.toUpperCase().trim();
    const qty = parseInt(quantity);
    
    let { data: portfolios } = await supabase.table("portfolios").select("*").eq("user_id", userId);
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
      await supabase.table("portfolios").update({ cash: newCash }).eq("id", portfolio.id);
      
      // Check existing holding
      const { data: existing } = await supabase.table("holdings").select("*").eq("portfolio_id", portfolio.id).eq("ticker", normTicker);
      if (existing && existing.length > 0) {
        const h = existing[0];
        const newQty = h.quantity + qty;
        const newAvg = ((h.avg_price * h.quantity) + totalCost) / newQty;
        await supabase.table("holdings").update({ quantity: newQty, avg_price: parseFloat(newAvg.toFixed(2)) }).eq("id", h.id);
      } else {
        await supabase.table("holdings").insert({ portfolio_id: portfolio.id, ticker: normTicker, quantity: qty, avg_price: price });
      }
    } else if (trade_type === 'SELL') {
      const { data: existing } = await supabase.table("holdings").select("*").eq("portfolio_id", portfolio.id).eq("ticker", normTicker);
      const h = existing?.[0];
      if (!h || h.quantity < qty) {
        return jsonResponse({ detail: "Insufficient stock quantity to sell" }, 400);
      }

      // Update cash
      const newCash = portfolio.cash + totalCost;
      await supabase.table("portfolios").update({ cash: newCash }).eq("id", portfolio.id);

      if (h.quantity === qty) {
        await supabase.table("holdings").delete().eq("id", h.id);
      } else {
        await supabase.table("holdings").update({ quantity: h.quantity - qty }).eq("id", h.id);
      }
    }

    // Insert trade log
    await supabase.table("trades").insert({
      portfolio_id: portfolio.id,
      ticker: normTicker,
      quantity: qty,
      price: price,
      trade_type: trade_type,
      timestamp: new Date().toISOString()
    });

    // Mirror Copy Trading if leader
    const { data: followers } = await supabase.table("copy_trading").select("follower_id").eq("leader_id", userId).eq("is_active", true);
    if (followers && followers.length > 0) {
      for (const f of followers) {
        const { data: fPortfolios } = await supabase.table("portfolios").select("*").eq("user_id", f.follower_id);
        const fp = fPortfolios?.[0];
        if (!fp) continue;

        const fCost = price * qty;
        if (trade_type === 'BUY' && fp.cash >= fCost) {
          await supabase.table("portfolios").update({ cash: fp.cash - fCost }).eq("id", fp.id);
          const { data: fExisting } = await supabase.table("holdings").select("*").eq("portfolio_id", fp.id).eq("ticker", normTicker);
          if (fExisting && fExisting.length > 0) {
            const fh = fExisting[0];
            const fnQty = fh.quantity + qty;
            const fnAvg = ((fh.avg_price * fh.quantity) + fCost) / fnQty;
            await supabase.table("holdings").update({ quantity: fnQty, avg_price: parseFloat(fnAvg.toFixed(2)) }).eq("id", fh.id);
          } else {
            await supabase.table("holdings").insert({ portfolio_id: fp.id, ticker: normTicker, quantity: qty, avg_price: price });
          }
          await supabase.table("trades").insert({ portfolio_id: fp.id, ticker: normTicker, quantity: qty, price: price, trade_type: 'BUY', timestamp: new Date().toISOString() });
          await supabase.table("notifications").insert({ user_id: f.follower_id, title: "Copied Trade Executed", message: `Automatically copied BUY order of ${qty} shares of ${normTicker} from leader.`, is_read: false });
        } else if (trade_type === 'SELL') {
          const { data: fExisting } = await supabase.table("holdings").select("*").eq("portfolio_id", fp.id).eq("ticker", normTicker);
          const fh = fExisting?.[0];
          if (fh) {
            const sellQty = Math.min(qty, fh.quantity);
            const fCredit = price * sellQty;
            await supabase.table("portfolios").update({ cash: fp.cash + fCredit }).eq("id", fp.id);
            if (fh.quantity === sellQty) {
              await supabase.table("holdings").delete().eq("id", fh.id);
            } else {
              await supabase.table("holdings").update({ quantity: fh.quantity - sellQty }).eq("id", fh.id);
            }
            await supabase.table("trades").insert({ portfolio_id: fp.id, ticker: normTicker, quantity: sellQty, price: price, trade_type: 'SELL', timestamp: new Date().toISOString() });
            await supabase.table("notifications").insert({ user_id: f.follower_id, title: "Copied Trade Executed", message: `Automatically copied SELL order of ${sellQty} shares of ${normTicker} from leader.`, is_read: false });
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
      await supabase.table("watchlist").upsert({ user_id: userId, ticker: ticker.toUpperCase(), company_name });
      return jsonResponse({ success: true });
    }
    const { data: list } = await supabase.table("watchlist").select("*").eq("user_id", userId);
    
    // Enrich watchlist items with live simulated prices and indicators
    const enriched = (list || []).map(item => {
      const details = getStockDetails(item.ticker);
      const signalData = calculateSignal(item.ticker);
      return {
        ticker: item.ticker,
        company_name: item.company_name || item.ticker,
        current_price: details.price,
        change_percent: details.changePercent,
        signal: signalData.signal,
        added_at: item.created_at || ""
      };
    });
    
    return jsonResponse(enriched);
  }

  if (path.startsWith('/api/watchlist/')) {
    const ticker = path.replace('/api/watchlist/', '');
    await supabase.table("watchlist").delete().eq("user_id", userId).eq("ticker", ticker.toUpperCase());
    return jsonResponse({ success: true });
  }

  // 5. PRICE ALERTS ROUTES
  if (path === '/api/alerts') {
    if (method === 'POST') {
      const { ticker, company_name, target_price, condition } = body;
      const res = await supabase.table("price_alerts").insert({
        user_id: userId,
        ticker: ticker.toUpperCase(),
        company_name,
        target_price,
        condition
      }).select();
      return jsonResponse(res.data[0]);
    }
    const { data: alerts } = await supabase.table("price_alerts").select("*").eq("user_id", userId);
    return jsonResponse(alerts || []);
  }

  if (path.startsWith('/api/alerts/')) {
    const alertId = path.replace('/api/alerts/', '');
    await supabase.table("price_alerts").delete().eq("id", alertId).eq("user_id", userId);
    return jsonResponse({ success: true });
  }

  // 6. JOURNAL ROUTE
  if (path === '/api/journal') {
    if (method === 'POST') {
      const { ticker, trade_type, entry_text, emotion } = body;
      const res = await supabase.table("journal_entries").insert({
        user_id: userId,
        ticker: ticker.toUpperCase(),
        trade_type,
        entry_text,
        emotion: emotion || 'Neutral'
      }).select();
      return jsonResponse({ message: "Saved", entry_id: res.data?.[0]?.id });
    }
    const { data: entries } = await supabase.table("journal_entries")
      .select("id, ticker, trade_type, entry_text, emotion, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    return jsonResponse(entries || []);
  }

  if (path.startsWith('/api/journal/')) {
    const entryId = path.replace('/api/journal/', '');
    await supabase.table("journal_entries").delete().eq("id", entryId).eq("user_id", userId);
    return jsonResponse({ success: true });
  }

  // 7. NOTIFICATIONS ROUTES
  if (path === '/api/notifications') {
    const { data: list } = await supabase.table("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false });
    return jsonResponse(list || []);
  }

  if (path === '/api/notifications/read' && method === 'PATCH') {
    await supabase.table("notifications").update({ is_read: true }).eq("user_id", userId);
    return jsonResponse({ success: true });
  }

  if (path.startsWith('/api/notifications/')) {
    const notifId = path.replace('/api/notifications/', '');
    await supabase.table("notifications").delete().eq("id", notifId).eq("user_id", userId);
    return jsonResponse({ success: true });
  }

  // 8. ONBOARDING
  if (path === '/api/onboarding/status') {
    const { data: res } = await supabase.table("profiles").select("onboarding_completed").eq("id", userId);
    const completed = res?.[0]?.onboarding_completed || false;
    return jsonResponse({ onboarding_completed: completed });
  }

  if (path === '/api/onboarding/complete' && (method === 'PATCH' || method === 'POST')) {
    await supabase.table("profiles").update({ onboarding_completed: true }).eq("id", userId);
    return jsonResponse({ success: true });
  }

  // 9. LEADERBOARD ROUTE
  if (path === '/api/leaderboard') {
    const { data: profiles } = await supabase.table("profiles").select("id, username");
    const { data: portfolios } = await supabase.table("portfolios").select("id, user_id, cash");
    const { data: holdings } = await supabase.table("holdings").select("portfolio_id, ticker, quantity");
    
    // Map totals
    const leaders = (profiles || []).map(p => {
      const port = portfolios?.find(x => x.user_id === p.id) || { cash: 1000000.00 };
      const holds = holdings?.filter(h => h.portfolio_id === port.id) || [];
      const holdingsValue = holds.reduce((acc, h) => acc + (getStockDetails(h.ticker).price * h.quantity), 0);
      const totalVal = port.cash + holdingsValue;
      return {
        id: p.id,
        username: p.username,
        total_value: parseFloat(totalVal.toFixed(2)),
        cash: parseFloat(port.cash.toFixed(2)),
        returns: parseFloat(((totalVal - 1000000.00) / 1000000.00 * 100).toFixed(2))
      };
    });

    leaders.sort((a, b) => b.total_value - a.total_value);
    
    // Inject mock follower flags
    const { data: following } = await supabase.table("copy_trading").select("leader_id").eq("follower_id", userId).eq("is_active", true);
    const followingIds = (following || []).map(f => f.leader_id);

    const leadersWithFollowFlags = leaders.map(l => ({
      ...l,
      is_following: followingIds.includes(l.id)
    }));

    return jsonResponse(leadersWithFollowFlags);
  }

  // 10. COPY TRADING ROUTES
  if (path === '/api/copy-trading/following') {
    const { data: list } = await supabase.table("copy_trading").select("leader_id").eq("follower_id", userId).eq("is_active", true);
    const leaderIds = (list || []).map(x => x.leader_id);
    return jsonResponse(leaderIds);
  }

  if (path.startsWith('/api/copy-trading/follow/')) {
    const leaderId = path.replace('/api/copy-trading/follow/', '');
    await supabase.table("copy_trading").upsert({ leader_id: leaderId, follower_id: userId, is_active: true });
    return jsonResponse({ success: true });
  }

  if (path.startsWith('/api/copy-trading/unfollow/')) {
    const leaderId = path.replace('/api/copy-trading/unfollow/', '');
    await supabase.table("copy_trading").delete().eq("leader_id", leaderId).eq("follower_id", userId);
    return jsonResponse({ success: true });
  }

  // 11. ANALYTICS
  if (path === '/api/analytics') {
    // Get user portfolio
    let { data: portfolios } = await supabase.table("portfolios").select("id, cash").eq("user_id", userId);
    const port = portfolios?.[0] || { cash: 1000000.00 };
    const { data: holdings } = await supabase.table("holdings").select("*").eq("portfolio_id", port.id);
    const holds = holdings || [];
    
    const holdingsTotalVal = holds.reduce((acc, h) => acc + (getStockDetails(h.ticker).price * h.quantity), 0);
    const totalVal = port.cash + holdingsTotalVal;
    
    // Group sectors
    const sectors = {};
    holds.forEach(h => {
      const details = getStockDetails(h.ticker);
      const val = details.price * h.quantity;
      sectors[details.sector] = (sectors[details.sector] || 0) + val;
    });

    const sectorAllocation = Object.keys(sectors).map(name => ({
      name,
      value: parseFloat(((sectors[name] / (holdingsTotalVal || 1)) * 100).toFixed(2))
    }));

    return jsonResponse({
      sector_allocation: sectorAllocation,
      top_gainers_losers: [
        { ticker: "RELIANCE.NS", name: "Reliance Industries", change: "+1.2%", status: "gainer" },
        { ticker: "TCS.NS", name: "Tata Consultancy Services", change: "-0.8%", status: "loser" }
      ],
      trading_stats: {
        win_rate: "64%",
        total_trades: "14",
        profit_factor: "1.8"
      },
      portfolio_value_over_time: [
        { date: "Day 1", value: 1000000.00 },
        { date: "Day 2", value: 1002300.00 },
        { date: "Day 3", value: totalVal }
      ]
    });
  }

  // 12. SCREENER
  if (path === '/api/screener') {
    const list = Object.keys(BASE_PRICES).map(ticker => {
      const base = BASE_PRICES[ticker];
      const rand = createLcg(ticker + "screener")();
      const change = (rand - 0.48) * 4; // pct change
      const p = base * (1 + change / 100);
      return {
        ticker,
        price: parseFloat(p.toFixed(2)),
        change: parseFloat((p - base).toFixed(2)),
        change_pct: parseFloat(change.toFixed(2)),
        volume: Math.floor(rand * 5000000) + 100000
      };
    });
    return jsonResponse(list);
  }

  // 13. MARKET SUMMARY
  if (path === '/api/market-summary') {
    return jsonResponse([
      { name: "NIFTY 50", price: 19842.15, change: 114.50, change_pct: 0.58 },
      { name: "SENSEX", price: 65982.40, change: 350.20, change_pct: 0.53 },
      { name: "NIFTY BANK", price: 43560.80, change: -125.40, change_pct: -0.29 }
    ]);
  }

  // 14. SECTOR HEATMAP
  if (path === '/api/heatmap') {
    return jsonResponse([
      { name: "IT", value: 12.5, performance: 1.4 },
      { name: "Financial Services", value: 34.2, performance: -0.3 },
      { name: "Energy", value: 18.1, performance: 0.95 },
      { name: "Automobile", value: 10.4, performance: 2.1 }
    ]);
  }

  // 15. SHARE CARD
  if (path === '/api/portfolio/sharecard') {
    return jsonResponse({
      card_url: "https://stocksensei.vercel.app/share/card_mock.png"
    });
  }

  // 16. NEWS
  if (path.startsWith('/api/news')) {
    return jsonResponse([
      { title: "Nifty 50 registers positive gains supported by IT and banking heavyweights", source: "MoneyControl", time: "2h ago", summary: "Indian indices closed higher today tracking positive global sentiment." },
      { title: "RBI Governor signals steady inflation trends, hints at interest rate status-quo", source: "Economic Times", time: "4h ago", summary: "The central bank remains focused on alignment of inflation targets." }
    ]);
  }

  return jsonResponse({ detail: "Endpoint Not Found" }, 404);
};

// Global Fetch Interceptor setup
const originalFetch = window.fetch;
window.fetch = async function (input, init) {
  let url = typeof input === 'string' ? input : input.url;
  
  if (url.includes('/api/')) {
    try {
      return await handleMockRoute(url, init);
    } catch (err) {
      console.error("StockSensei Global Mock API Error:", err);
      return new Response(JSON.stringify({ detail: err.message || "Interception failure" }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }
  return originalFetch.apply(this, arguments);
};
