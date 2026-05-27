import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  ResponsiveContainer, 
  PieChart, Pie, Cell, Legend,
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  LineChart, Line
} from 'recharts';
import { BarChart3, Target, Rocket, Skull, Loader2, RefreshCcw } from 'lucide-react';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#f43f5e', '#14b8a6'];

export default function AnalyticsPage() {
  const { user, getToken } = useAuth();
  const [data, setData] = useState(null);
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
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/analytics`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error('Failed to load portfolio analytics.');
      const result = await response.json();
      setData(result);
    } catch (err) {
      setError(err.message || 'Failed to fetch analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchAnalytics();
    } else {
      setLoading(false);
    }
  }, [user]);

  if (!user && !loading) {
    return (
      <div className="max-w-md mx-auto my-12 text-center p-8 bg-slate-900 border border-white/5 rounded-2xl">
        <p className="text-slate-300 font-semibold mb-4">Please log in to view analytics.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-[500px] flex flex-col justify-center items-center gap-3">
        <Loader2 className="animate-spin text-emerald-400" size={36} />
        <span className="text-slate-400 text-sm font-semibold">Computing analytics and building diagrams...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 flex flex-col items-center gap-4">
        <div className="p-6 bg-rose-950/20 border border-rose-500/30 rounded-xl text-rose-400 text-sm font-semibold text-center w-full max-w-md">
          ⚠️ {error}
        </div>
        <button
          onClick={fetchAnalytics}
          className="flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all border border-white/10 hover:border-emerald-500/20 cursor-pointer"
        >
          <RefreshCcw size={14} /> Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { sector_allocation, top_gainers_losers, trading_stats, portfolio_value_over_time } = data;

  // Detect "new user" — no holdings, no trades, single data point
  const hasNoData = (
    sector_allocation.length === 0 &&
    top_gainers_losers.length === 0 &&
    trading_stats.total_trades === 0
  );

  const formatDate = (dateStr) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
    } catch (e) {
      return dateStr;
    }
  };

  const CustomLegend = ({ payload }) => {
    return (
      <div className="flex flex-wrap justify-center gap-4 mt-4">
        {payload.map((entry, index) => (
          <div key={`item-${index}`} className="flex items-center gap-1.5 text-[10px] text-slate-300 font-bold">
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

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <BarChart3 className="text-emerald-400" size={28} />
            Portfolio Analytics
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Gain deeper insights into your trading behaviors, performance, and asset allocations
          </p>
        </div>
        <button
          onClick={fetchAnalytics}
          className="flex items-center gap-2 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg text-xs font-semibold transition-all border border-white/5 hover:border-white/10 cursor-pointer"
        >
          <RefreshCcw size={13} /> Refresh
        </button>
      </div>

      {/* Empty state for new users */}
      {hasNoData ? (
        <div className="glass-panel p-16 text-center bg-slate-900/50 rounded-2xl border border-white/5 flex flex-col items-center gap-4">
          <div className="w-16 h-16 bg-slate-800/50 rounded-full flex items-center justify-center border border-white/10 text-2xl">
            📊
          </div>
          <div>
            <h3 className="text-white font-bold text-lg">No trading data yet</h3>
            <p className="text-slate-400 text-sm mt-2 max-w-sm mx-auto leading-relaxed">
              Make your first trade on the Dashboard to see your analytics, win rate, sector allocation, and portfolio history here.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* 4 Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Total Trades */}
            <div className="glass-panel p-5 bg-gradient-to-br from-slate-900 to-slate-950 border-t-2 border-t-blue-500 border-x-white/5 border-b-white/5 rounded-2xl flex items-center justify-between shadow-xl">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Trades</span>
                <span className="text-2xl font-extrabold text-white mt-1 block">{trading_stats.total_trades}</span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20 text-blue-400 shrink-0">
                <BarChart3 size={20} />
              </div>
            </div>

            {/* Win Rate */}
            <div className={`glass-panel p-5 bg-gradient-to-br from-slate-900 to-slate-950 border-t-2 border-x-white/5 border-b-white/5 rounded-2xl flex items-center justify-between shadow-xl ${
              trading_stats.win_rate_percent >= 50 ? 'border-t-emerald-500' : 'border-t-rose-500'
            }`}>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Win Rate</span>
                <span className={`text-2xl font-extrabold mt-1 block ${
                  trading_stats.win_rate_percent >= 50 ? 'text-emerald-400' : 'text-rose-400'
                }`}>{trading_stats.win_rate_percent}%</span>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${
                trading_stats.win_rate_percent >= 50 
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                  : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
              }`}>
                <Target size={20} />
              </div>
            </div>

            {/* Best Trade */}
            <div className="glass-panel p-5 bg-gradient-to-br from-slate-900 to-slate-950 border-t-2 border-t-emerald-500 border-x-white/5 border-b-white/5 rounded-2xl flex items-center justify-between shadow-xl">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Best Trade</span>
                {trading_stats.best_trade ? (
                  <>
                    <span className="text-xs font-semibold text-slate-400 truncate max-w-[120px] block mt-1">
                      {trading_stats.best_trade.ticker}
                    </span>
                    <span className="text-lg font-extrabold text-emerald-400 block">
                      +{trading_stats.best_trade.gain_percent}%
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-slate-500 mt-1 block">No closed trades yet</span>
                )}
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 text-emerald-400 shrink-0">
                <Rocket size={20} />
              </div>
            </div>

            {/* Worst Trade */}
            <div className="glass-panel p-5 bg-gradient-to-br from-slate-900 to-slate-950 border-t-2 border-t-rose-500 border-x-white/5 border-b-white/5 rounded-2xl flex items-center justify-between shadow-xl">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Worst Trade</span>
                {trading_stats.worst_trade ? (
                  <>
                    <span className="text-xs font-semibold text-slate-400 truncate max-w-[120px] block mt-1">
                      {trading_stats.worst_trade.ticker}
                    </span>
                    <span className="text-lg font-extrabold text-rose-400 block">
                      {trading_stats.worst_trade.loss_percent}%
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-slate-500 mt-1 block">No closed trades yet</span>
                )}
              </div>
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 flex items-center justify-center border border-rose-500/20 text-rose-400 shrink-0">
                <Skull size={20} />
              </div>
            </div>
          </div>

          {/* Portfolio Value History Line Chart */}
          {portfolio_value_over_time && portfolio_value_over_time.length > 1 && (
            <div className="glass-panel p-6 bg-gradient-to-br from-slate-900 to-slate-950 border border-white/5 rounded-2xl">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-6">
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
                        backgroundColor: '#090d16', 
                        borderColor: 'rgba(255,255,255,0.08)',
                        borderRadius: '12px',
                        color: '#fff'
                      }}
                      labelFormatter={(label) => formatDate(label)}
                      formatter={(val) => [`₹${val.toLocaleString('en-IN')}`, 'Portfolio Value']}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="value" 
                      stroke="#10b981" 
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
            <div className="glass-panel p-6 bg-gradient-to-br from-slate-900 to-slate-950 border border-white/5 rounded-2xl flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-4">
                  Sector Allocation
                </h3>
                {sector_allocation.length === 0 ? (
                  <div className="h-64 flex items-center justify-center text-slate-500 text-xs">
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
                          contentStyle={{ backgroundColor: '#090d16', borderColor: 'rgba(255,255,255,0.08)', borderRadius: '12px' }}
                          formatter={(val, name) => [`₹${val.toLocaleString('en-IN')}`, name]}
                        />
                        <Legend 
                          verticalAlign="bottom" 
                          height={36} 
                          content={<CustomLegend />}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {/* Bar Chart: Best & Worst Performers */}
            <div className="glass-panel p-6 bg-gradient-to-br from-slate-900 to-slate-950 border border-white/5 rounded-2xl flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-4">
                  Best & Worst Performers
                </h3>
                {top_gainers_losers.length === 0 ? (
                  <div className="h-64 flex items-center justify-center text-slate-500 text-xs">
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
                          contentStyle={{ backgroundColor: '#090d16', borderColor: 'rgba(255,255,255,0.08)', borderRadius: '12px' }}
                          formatter={(val) => [`${val}%`, 'Return']}
                        />
                        <Bar dataKey="gain_loss_percent" radius={[0, 4, 4, 0]}>
                          {top_gainers_losers.map((entry, index) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={entry.gain_loss_percent >= 0 ? '#10b981' : '#ef4444'} 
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
