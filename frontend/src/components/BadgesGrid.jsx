import React, { useState, useEffect } from 'react';
import { Award, Lock, CheckCircle2 } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { API_BASE_URL } from '../config';
import { fetchWithTimeout } from '../utils/api';

export default function BadgesGrid() {
  const [badges, setBadges] = useState([]);
  const [unlockedCount, setUnlockedCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBadges = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token;
        if (!token) return;

        const res = await fetchWithTimeout(`${API_BASE_URL}/api/user/badges`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setBadges(data.badges || []);
          setUnlockedCount(data.total_unlocked || 0);
        }
      } catch (err) {
        console.error("Badges error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchBadges();
  }, []);

  if (loading || badges.length === 0) return null;

  return (
    <div className="p-6 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl space-y-4">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-400" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-100">
            Trader Badges & Achievements
          </h3>
        </div>
        <span className="text-xs font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30 px-3 py-1 rounded-full">
          {unlockedCount} / {badges.length} Unlocked
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5 pt-1">
        {badges.map((b) => (
          <div
            key={b.id}
            className={`p-3.5 rounded-xl border flex flex-col items-center text-center transition-all duration-300 relative group ${
              b.unlocked
                ? 'bg-slate-800/80 border-amber-500/30 hover:border-amber-400 hover:shadow-lg hover:shadow-amber-500/10'
                : 'bg-slate-950/40 border-slate-800/60 opacity-60'
            }`}
          >
            <div className="text-2xl mb-1.5 relative">
              {b.icon}
              {b.unlocked ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 absolute -bottom-1 -right-1 bg-slate-950 rounded-full" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-slate-500 absolute -bottom-1 -right-1 bg-slate-950 rounded-full" />
              )}
            </div>
            <h4 className={`text-xs font-bold ${b.unlocked ? 'text-slate-100' : 'text-slate-400'}`}>
              {b.title}
            </h4>
            <p className="text-[10px] text-slate-400 mt-1 line-clamp-2 leading-tight">
              {b.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
