import React, { useState, useEffect } from 'react';
import { Newspaper, ExternalLink } from 'lucide-react';

export default function NewsSection({ ticker }) {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchNews = async () => {
    if (!ticker) return;
    setLoading(true);
    try {
      const cleanTicker = ticker.replace('.NS', '').replace('.BO', '');
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/news/${cleanTicker}`);
      if (!response.ok) throw new Error();
      const data = await response.json();
      setArticles(data);
    } catch (e) {
      setArticles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNews();
  }, [ticker]);

  const timeAgo = (dateString) => {
    if (!dateString) return '';
    try {
      const now = new Date();
      const date = new Date(dateString);
      const seconds = Math.floor((now - date) / 1000);
      
      if (isNaN(seconds) || seconds < 0) return 'Just now';
      
      const intervals = {
        year: 31536000,
        month: 2592000,
        week: 604800,
        day: 86400,
        hour: 3600,
        minute: 60
      };
      
      for (const [key, value] of Object.entries(intervals)) {
        const count = Math.floor(seconds / value);
        if (count >= 1) {
          return `${count} ${key}${count > 1 ? 's' : ''} ago`;
        }
      }
      return 'Just now';
    } catch (e) {
      return 'Just now';
    }
  };

  const SkeletonCard = () => (
    <div className="bg-slate-900/60 border border-white/5 rounded-2xl p-5 animate-pulse flex flex-col justify-between h-48">
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <div className="h-3 w-16 bg-slate-800 rounded"></div>
          <div className="h-3 w-12 bg-slate-800 rounded"></div>
        </div>
        <div className="h-4 w-full bg-slate-800 rounded"></div>
        <div className="h-4 w-3/4 bg-slate-800 rounded"></div>
        <div className="h-3 w-full bg-slate-800/40 rounded mt-4"></div>
        <div className="h-3 w-5/6 bg-slate-800/40 rounded"></div>
      </div>
      <div className="h-3 w-20 bg-slate-800 rounded mt-2"></div>
    </div>
  );

  return (
    <div className="glass-panel p-5 bg-gradient-to-br from-slate-900 to-slate-950 mt-6 border border-white/5 rounded-2xl">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
        <Newspaper size={16} className="text-emerald-400" />
        Latest Market Intelligence
      </h3>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : articles.length === 0 ? (
        <div className="text-center py-10 text-slate-500 text-sm flex flex-col items-center justify-center gap-2">
          <span className="text-3xl">📰</span>
          <span className="font-semibold text-slate-400">No recent news found for this stock</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {articles.map((article, idx) => (
            <div 
              key={idx} 
              className="flex flex-col justify-between p-5 bg-slate-950/40 rounded-2xl border border-white/5 hover:border-emerald-500/20 transition-all hover:bg-slate-950/80 hover:-translate-y-1 hover:shadow-lg group duration-300 h-64"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 font-semibold mb-2">
                  <span className="truncate max-w-[80px]" title={article.source_name}>{article.source_name}</span>
                  <span className="shrink-0">{timeAgo(article.published_at)}</span>
                </div>
                <h4 className="text-xs font-bold text-slate-200 line-clamp-2 leading-snug group-hover:text-white transition-colors mb-2">
                  {article.title}
                </h4>
                <p className="text-[11px] text-slate-400 line-clamp-3 leading-relaxed">
                  {article.description}
                </p>
              </div>
              <div>
                <a
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 hover:text-emerald-300 transition-colors uppercase cursor-pointer"
                >
                  Read More <ExternalLink size={10} />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
