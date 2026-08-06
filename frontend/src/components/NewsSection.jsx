import React, { useState, useEffect } from 'react';
import { Newspaper, ExternalLink } from 'lucide-react';
import { API_BASE_URL } from '../config';
import { fetchWithTimeout } from '../utils/api';

export default function NewsSection({ ticker }) {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchNews = async () => {
    if (!ticker) return;
    setLoading(true);
    try {
      const cleanTicker = ticker.replace('.NS', '').replace('.BO', '');
      const response = await fetchWithTimeout(`${API_BASE_URL}/api/news/${cleanTicker}`);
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
                <div className="flex items-center justify-between gap-2 text-xs text-[#475569] mt-2 mb-2 font-bold font-mono">
                  <span className="truncate max-w-[120px]" title={article.source_name}>{article.source_name}</span>
                  <span className="shrink-0">{timeAgo(article.published_at)}</span>
                </div>
                <h4 className="text-sm font-bold text-[#f1f5f9] line-clamp-2 mb-2">
                  {article.title}
                </h4>
                <p className="text-xs text-[#94a3b8] mt-2 line-clamp-3 leading-relaxed">
                  {article.description}
                </p>
              </div>
              <div>
                <a
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#00d4a8] text-xs mt-3 font-bold hover:text-[#00c896] block cursor-pointer"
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
