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
    <div className="bg-slate-900/60 border border-white/5 rounded-xl p-5 animate-pulse flex flex-col justify-between h-64 w-full md:w-[360px] flex-shrink-0">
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
    <div className="glass-panel p-6 bg-gradient-to-br from-slate-900 to-slate-950 mt-6 border border-white/5 rounded-2xl shadow-xl">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
        <Newspaper size={16} className="text-emerald-400" />
        Latest Market Intelligence
      </h3>

      {loading ? (
        <div className="flex gap-4 overflow-hidden pb-2">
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
        <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
          {articles.map((article, idx) => (
            <div 
              key={idx} 
              className="w-full md:w-[360px] p-5 rounded-xl bg-slate-900/40 border border-white/5 flex-shrink-0 hover:border-emerald-500/30 transition-all duration-300 flex flex-col justify-between h-64 shadow-lg hover:-translate-y-1"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-gray-500 mt-2 mb-2 font-semibold">
                  <span className="truncate max-w-[120px]" title={article.source_name}>{article.source_name}</span>
                  <span className="shrink-0">{timeAgo(article.published_at)}</span>
                </div>
                <h4 className="text-sm font-semibold text-white line-clamp-2 mb-2">
                  {article.title}
                </h4>
                <p className="text-xs text-gray-400 mt-2 line-clamp-3 leading-relaxed">
                  {article.description}
                </p>
              </div>
              <div>
                <a
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-green-400 text-xs mt-3 font-medium hover:text-green-300 block cursor-pointer"
                >
                  Read More
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
