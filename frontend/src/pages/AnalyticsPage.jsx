import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchWithTimeout } from '../utils/api';
import { 
  ResponsiveContainer, 
  PieChart, Pie, Cell, Legend,
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  LineChart, Line
} from 'recharts';
import { BarChart3, Target, Rocket, Skull, Loader2, RefreshCcw } from 'lucide-react';
import { API_BASE_URL } from '../config';
import { PAGE_CONTAINER_CLASS } from '../components/ui/Primitives';

const COLORS = ['#00d4a8', '#3b82f6', '#ffa502', '#8b5cf6', '#ff4757', '#06b6d4', '#ec4899', '#14b8a6'];

const SectorLegend = ({ payload }) => {
  return (
    <div className="flex flex-wrap justify-center gap-4 mt-4">
      {payload.map((entry, index) => (
        <div key={`item-${index}`} className="flex items-center gap-1.5 text-[10px] text-[#94a3b8] font-bold font-mono">
          <span 
            className="w-2.5 h-2.5 rounded-full shrink-0" 
            style={{ backgroundColor: entry.color }} 
          />
          <span>{entry.payload.sector} ({entry.payload.percentage}%)</span>
        </div>
      ))}
    </div>
  );
};

export default function AnalyticsPage() {
  const { user, getToken } = useAuth();
  const [data, setData] = useState(null);
  const [riskData, setRiskData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = async () => {
    setLoading(true);
    setError('');
    setData(null);
    try {
      const token = await getToken();
      if (!token) {
        setLoading(false);
        return;
      }
      const [res1, res2] = await Promise.all([
        fetchWithTimeout(`${API_BASE_URL}/api/analytics`, { headers: { Authorization: `Bearer ${token}` } }),
        fetchWithTimeout(`${API_BASE_URL}/api/analytics/risk`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      if (!res1.ok) throw new Error('Failed to load portfolio analytics.');
      const result1 = await res1.json();
      const result2 = res2.ok ? await res2.json() : null;
      setData(result1);
      setRiskData(result2);
    } catch (err) {
      setError(err.message || 'Failed to fetch analytics.');
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchAnalytics();
    } else {
      setLoading(false);
    }
  }, [user]);

  if (!user && !loading) {
    return (
      <div className="max-w-md mx-auto my-12 text-center p-8 bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl">
        <p className="text-[#f1f5f9] font-semibold mb-4">Please log in to view analytics.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-[500px] flex flex-col justify-center items-center gap-3">
        <Loader2 className="animate-spin text-[#00d4a8]" size={36} />
        <span className="text-[#94a3b8] text-sm font-semibold">Computing analytics and building diagrams...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 flex flex-col items-center gap-4">
        <div className="p-6 bg-[#ff4757]/10 border border-[#ff4757]/20 rounded-xl text-[#ff4757] text-sm font-semibold text-center w-full max-w-md">
          ⚠️ {error}
        </div>
        <button
          onClick={fetchAnalytics}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#1a2234] border border-[#1e2d45] text-[#f1f5f9] rounded-xl text-xs font-bold transition-colors hover:bg-[#1e2d45] hover:border-[#00d4a8]/30 cursor-pointer"
        >
          <RefreshCcw size={14} /> Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const {
    sector_allocation = [],
    top_gainers_losers = [],
    trading_stats = {},
    portfolio_value_over_time = []
  } = data;

  // Detect "new user" — no holdings, no trades, single data point
  const hasNoData = (
    (sector_allocation || []).length === 0 &&
    (top_gainers_losers || []).length === 0 &&
    (trading_stats?.total_trades ?? 0) === 0
  );

  const formatDate = (dateStr) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
    } catch (e) {
      return dateStr;
    }
  };



  return (
    <div className={`${PAGE_CONTAINER_CLASS} pt-6 pb-16 space-y-8`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#f1f5f9] tracking-tight flex items-center gap-2.5 font-heading">
            <BarChart3 className="text-[#00d4a8]" size={28} />
            Portfolio Analytics
          </h1>
          <p className="text-[#94a3b8] text-sm mt-1">
            Gain deeper insights into your trading behaviors, performance, and asset allocations
          </p>
        </div>
        <button
          onClick={fetchAnalytics}
          className="flex items-center gap-2 px-3 py-2 bg-[#1a2234] border border-[#1e2d45] text-[#94a3b8] hover:text-[#f1f5f9] rounded-lg text-xs font-semibold transition-colors hover:bg-[#1e2d45] hover:border-[#00d4a8]/30 cursor-pointer"
        >
          <RefreshCcw size={13} /> Refresh
        </button>
      </div>

      {/* Empty state for new users */}
      {hasNoData ? (
        <div className="p-16 text-center bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl flex flex-col items-center gap-4">
          <div className="w-16 h-16 bg-[#1a2234] rounded-full flex items-center justify-center border border-[#1e2d45] text-2xl">
            📊
          </div>
          <div>
            <h3 className="text-[#f1f5f9] font-bold text-lg">No trading data yet</h3>
            <p className="text-[#94a3b8] text-sm mt-2 max-w-sm mx-auto leading-relaxed">
              Make your first trade on the Dashboard to see your analytics, win rate, sector allocation, and portfolio history here.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* 4 Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Total Trades */}
            <div className="p-5 bg-[#111827] border border-[#1e2d45] border-t-2 border-t-[#3b82f6] rounded-2xl flex items-center justify-between shadow-xl hover:border-[#00d4a8]/30 transition-all duration-300">
              <div>
                <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider block">Total Trades</span>
                <span className="text-2xl font-extrabold text-[#f1f5f9] mt-1 block font-mono">{trading_stats.total_trades}</span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#3b82f6]/10 flex items-center justify-center border border-[#3b82f6]/20 text-[#3b82f6] shrink-0">
                <BarChart3 size={20} />
              </div>
            </div>

            {/* Win Rate */}
            <div className={`p-5 bg-[#111827] border border-[#1e2d45] border-t-2 rounded-2xl flex items-center justify-between shadow-xl hover:border-[#00d4a8]/30 transition-all duration-300 ${
              trading_stats.win_rate_percent >= 50 ? 'border-t-[#00d4a8]' : 'border-t-[#ff4757]'
            }`}>
              <div>
                <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider block">Win Rate</span>
                <span className={`text-2xl font-extrabold mt-1 block ${
                  trading_stats.win_rate_percent >= 50 ? 'text-[#00d4a8]' : 'text-[#ff4757]'
                } font-mono`}>{trading_stats.win_rate_percent}%</span>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${
                trading_stats.win_rate_percent >= 50 
                  ? 'bg-[#00d4a8]/10 border-[#00d4a8]/20 text-[#00d4a8]' 
                  : 'bg-[#ff4757]/10 border-[#ff4757]/20 text-[#ff4757]'
              }`}>
                <Target size={20} />
              </div>
            </div>

            {/* Best Trade */}
            <div className="p-5 bg-[#111827] border border-[#1e2d45] border-t-2 border-t-[#00d4a8] rounded-2xl flex items-center justify-between shadow-xl hover:border-[#00d4a8]/30 transition-all duration-300">
              <div>
                <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider block">Best Trade</span>
                {trading_stats?.best_trade?.ticker ? (
                  <>
                    <span className="text-xs font-semibold text-[#94a3b8] truncate max-w-[120px] block mt-1 font-mono">
                      {trading_stats.best_trade.ticker}
                    </span>
                    <span className="text-lg font-extrabold text-[#00d4a8] block font-mono">
                      +{trading_stats.best_trade.gain_percent}%
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-[#475569] mt-1 block">No closed trades yet</span>
                )}
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#00d4a8]/10 flex items-center justify-center border border-[#00d4a8]/20 text-[#00d4a8] shrink-0">
                <Rocket size={20} />
              </div>
            </div>

            {/* Worst Trade */}
            <div className="p-5 bg-[#111827] border border-[#1e2d45] border-t-2 border-t-[#ff4757] rounded-2xl flex items-center justify-between shadow-xl hover:border-[#00d4a8]/30 transition-all duration-300">
              <div>
                <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider block">Worst Trade</span>
                {trading_stats?.worst_trade?.ticker ? (
                  <>
                    <span className="text-xs font-semibold text-[#94a3b8] truncate max-w-[120px] block mt-1 font-mono">
                      {trading_stats.worst_trade.ticker}
                    </span>
                    <span className="text-lg font-extrabold text-[#ff4757] block font-mono">
                      {trading_stats.worst_trade.loss_percent}%
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-[#475569] mt-1 block">No closed trades yet</span>
                )}
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#ff4757]/10 flex items-center justify-center border border-[#ff4757]/20 text-[#ff4757] shrink-0">
                <Skull size={20} />
              </div>
            </div>
          </div>

          {/* Quantitative Risk & Sharpe Analysis Grid */}
          {riskData && (
            <div className="p-6 bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1e2d45] pb-3">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#f1f5f9] flex items-center gap-2">
                    🛡️ Quantitative Risk & Sharpe Analysis
                  </h3>
                  <p className="text-xs text-[#94a3b8]">Institutional risk-adjusted performance metrics vs Nifty 50 benchmark</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold w-fit ${
                  riskData.risk_rating === 'Low Risk' ? 'bg-[#00d4a8]/10 text-[#00d4a8] border border-[#00d4a8]/30' :
                  riskData.risk_rating === 'Moderate Risk' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30' :
                  'bg-[#ff4757]/10 text-[#ff4757] border border-[#ff4757]/30'
                }`}>
                  {riskData.risk_rating}
                </span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
                {/* Sharpe Ratio */}
                <div className="p-4 bg-[#1a2234]/80 border border-[#1e2d45] rounded-xl">
                  <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wide block">Sharpe Ratio</span>
                  <span className="text-xl font-extrabold text-[#00d4a8] mt-1 block font-mono">{riskData.sharpe_ratio}</span>
                  <span className="text-[10px] text-[#64748b] block mt-1">Target: &gt; 1.0 (Good)</span>
                </div>

                {/* Sortino Ratio */}
                <div className="p-4 bg-[#1a2234]/80 border border-[#1e2d45] rounded-xl">
                  <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wide block">Sortino Ratio</span>
                  <span className="text-xl font-extrabold text-[#3b82f6] mt-1 block font-mono">{riskData.sortino_ratio}</span>
                  <span className="text-[10px] text-[#64748b] block mt-1">Downside risk-adjusted</span>
                </div>

                {/* Max Drawdown */}
                <div className="p-4 bg-[#1a2234]/80 border border-[#1e2d45] rounded-xl">
                  <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wide block">Max Drawdown</span>
                  <span className="text-xl font-extrabold text-[#ff4757] mt-1 block font-mono">-{riskData.max_drawdown_percent}%</span>
                  <span className="text-[10px] text-[#64748b] block mt-1">Peak-to-trough decline</span>
                </div>

                {/* Beta */}
                <div className="p-4 bg-[#1a2234]/80 border border-[#1e2d45] rounded-xl">
                  <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wide block">Portfolio Beta</span>
                  <span className="text-xl font-extrabold text-amber-400 mt-1 block font-mono">{riskData.beta}</span>
                  <span className="text-[10px] text-[#64748b] block mt-1">vs Nifty 50 (^NSEI)</span>
                </div>
              </div>
            </div>
          )}


          {/* Portfolio Value History Line Chart */}
          {portfolio_value_over_time && portfolio_value_over_time.length > 1 && (
            <div className="p-6 bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl hover:border-[#00d4a8]/30 transition-all duration-300">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[#94a3b8] mb-6">
                Portfolio Value History
              </h3>
              <div className="h-80 w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={portfolio_value_over_time} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                    <XAxis 
                      dataKey="date" 
                      stroke="#475569" 
                      tickLine={false} 
                      tickFormatter={formatDate}
                      dy={10}
                    />
                    <YAxis 
                      stroke="#475569" 
                      tickLine={false} 
                      tickFormatter={(v) => `₹${(v/100000).toFixed(1)}L`}
                      dx={-10}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#111827', 
                        borderColor: '#1e2d45',
                        borderRadius: '12px',
                        color: '#f1f5f9'
                      }}
                      labelFormatter={(label) => formatDate(label)}
                      formatter={(val) => [`₹${val.toLocaleString('en-IN')}`, 'Portfolio Value']}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="value" 
                      stroke="#00d4a8" 
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Grid: Sector Allocation & Gainers/Losers */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pie Chart: Sector Allocation */}
            <div className="p-6 bg-[#111827] border border-[#1e2d45] rounded-2xl flex flex-col justify-between shadow-xl hover:border-[#00d4a8]/30 transition-all duration-300">
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[#94a3b8] mb-4">
                  Sector Allocation
                </h3>
                {sector_allocation.length === 0 ? (
                  <div className="h-64 flex items-center justify-center text-[#475569] text-xs">
                    No active equity holdings to display.
                  </div>
                ) : (
                  <div className="h-64 w-full text-xs">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={sector_allocation}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={3}
                          dataKey="value"
                          nameKey="sector"
                        >
                          {sector_allocation.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#111827', borderColor: '#1e2d45', borderRadius: '12px', color: '#f1f5f9' }}
                          formatter={(val, name) => [`₹${val.toLocaleString('en-IN')}`, name]}
                        />
                        <Legend 
                          verticalAlign="bottom" 
                          height={36} 
                          content={<SectorLegend />}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {/* Bar Chart: Best & Worst Performers */}
            <div className="p-6 bg-[#111827] border border-[#1e2d45] rounded-2xl flex flex-col justify-between shadow-xl hover:border-[#00d4a8]/30 transition-all duration-300">
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[#94a3b8] mb-4">
                  Best & Worst Performers
                </h3>
                {top_gainers_losers.length === 0 ? (
                  <div className="h-64 flex items-center justify-center text-[#475569] text-xs font-semibold">
                    No active equity holdings to compare.
                  </div>
                ) : (
                  <div className="h-64 w-full text-xs">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        layout="vertical"
                        data={top_gainers_losers}
                        margin={{ top: 5, right: 10, left: 10, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" horizontal={true} vertical={false} />
                        <XAxis type="number" stroke="#475569" tickLine={false} tickFormatter={(v) => `${v}%`} />
                        <YAxis type="category" dataKey="ticker" stroke="#475569" tickLine={false} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#111827', borderColor: '#1e2d45', borderRadius: '12px', color: '#f1f5f9' }}
                          formatter={(val) => [`${val}%`, 'Return']}
                        />
                        <Bar dataKey="gain_loss_percent" radius={[0, 4, 4, 0]}>
                          {top_gainers_losers.map((entry, index) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={entry.gain_loss_percent >= 0 ? '#00d4a8' : '#ff4757'} 
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
