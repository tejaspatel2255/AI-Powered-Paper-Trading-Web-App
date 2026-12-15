import React, { useState, useEffect } from 'react';
import { Newspaper, ExternalLink, Globe } from 'lucide-react';
import { API_BASE_URL } from '../config';
import { fetchWithTimeout } from '../utils/api';
import { supabase } from '../supabaseClient';

const SkeletonCard = () => (
  <div className="bg-[#1a2234]/60 border border-[#1e2d45] rounded-xl p-5 animate-pulse flex flex-col justify-between h-64 w-full md:w-[360px] flex-shrink-0">
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <div className="h-3 w-16 bg-[#1e2d45] rounded"></div>
        <div className="h-3 w-12 bg-[#1e2d45] rounded"></div>
      </div>
      <div className="h-4 w-full bg-[#1e2d45] rounded"></div>
      <div className="h-4 w-3/4 bg-[#1e2d45] rounded"></div>
      <div className="h-3 w-full bg-[#1e2d45]/40 rounded mt-4"></div>
      <div className="h-3 w-5/6 bg-[#1e2d45]/40 rounded"></div>
    </div>
    <div className="h-3 w-20 bg-[#1e2d45] rounded mt-2"></div>
  </div>
);

export default function NewsSection({ ticker }) {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNews = async () => {
    if (!ticker) return;
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const cleanTicker = ticker.replace('.NS', '').replace('.BO', '');
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/news/${cleanTicker}`, { headers });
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
    // eslint-disable-next-line react-hooks/set-state-in-effect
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

  return (
    <div className="p-6 bg-[#111827] border border-[#1e2d45] rounded-2xl shadow-xl hover:border-[#00d4a8]/30 transition-all duration-300">
      <h3 className="text-lg font-bold text-[#f1f5f9] mb-4 flex items-center gap-2 font-heading">
        <Newspaper size={16} className="text-[#00d4a8]" />
        Latest Market Intelligence
      </h3>

      {loading ? (
        <div className="flex gap-4 overflow-hidden pb-2">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : articles.length === 0 ? (
        <div className="text-center py-10 text-[#475569] text-sm flex flex-col items-center justify-center gap-2">
          <span className="text-3xl">📰</span>
          <span className="font-semibold text-[#94a3b8]">No recent news found for this stock</span>
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
          {articles.map((article, idx) => (
            <div 
              key={idx} 
              className="w-full md:w-[360px] p-5 rounded-2xl bg-[#1a2234]/40 border border-[#1e2d45] flex-shrink-0 hover:border-[#00d4a8]/30 transition-all duration-300 flex flex-col justify-between h-64 shadow-xl hover:-translate-y-1"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-[#94a3b8] mb-2 font-medium">
                  <span className="flex items-center gap-1.5 bg-[#00d4a8]/10 text-[#00d4a8] px-2 py-0.5 rounded-full font-mono font-semibold">
                    <Globe size={11} />
                    {article.source || 'Market News'}
                  </span>
                  <span>{timeAgo(article.published_at)}</span>
                </div>
                <h4 className="font-heading font-semibold text-[#f1f5f9] text-sm line-clamp-2 leading-snug hover:text-[#00d4a8] transition-colors">
                  {article.title}
                </h4>
                {article.summary && (
                  <p className="text-xs text-[#94a3b8] line-clamp-3 mt-2 leading-relaxed">
                    {article.summary}
                  </p>
                )}
              </div>
              
              {article.url ? (
                <a 
                  href={article.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-[#00d4a8] hover:text-[#00f5c4] font-medium pt-3 border-t border-[#1e2d45]/60 transition-colors w-fit group"
                >
                  Read full article
                  <ExternalLink size={12} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </a>
              ) : (
                <div className="pt-3 border-t border-[#1e2d45]/60 text-xs text-[#475569]">
                  Verified report
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
