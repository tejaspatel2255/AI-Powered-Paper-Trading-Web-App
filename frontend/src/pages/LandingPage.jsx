import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { TrendingUp, ArrowRight, ShieldCheck, Zap, BarChart3, Bell, Users, Trophy, Star } from 'lucide-react'

export default function LandingPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (user) {
      navigate('/dashboard')
    }
  }, [user, navigate])

  const scrollToFeatures = () => {
    const element = document.getElementById('features-section')
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0f1e] text-[#f1f5f9] font-sans selection:bg-[#00d4a8]/30 selection:text-[#00d4a8]">
      {/* Navbar for Landing Page */}
      <nav className="fixed top-0 left-0 right-0 z-50 w-full bg-[#0a0f1e]/90 backdrop-blur-md border-b border-[#1e2d45]">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
            <img src="/stocksensei_logo.png" alt="StockSensei Logo" className="h-9 w-9 object-contain" />
            <span className="text-xl font-extrabold text-[#f1f5f9] tracking-tight">StockSensei</span>
          </div>

          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate('/guide')}
              className="text-[#94a3b8] hover:text-[#00d4a8] text-sm font-semibold transition-colors cursor-pointer px-3 py-2"
            >
              User Guide 🎓
            </button>
            <button 
              onClick={() => navigate('/login')}
              className="text-[#94a3b8] hover:text-[#f1f5f9] text-sm font-semibold transition-colors cursor-pointer px-3 py-2"
            >
              Login
            </button>
            <button 
              onClick={() => navigate('/register')}
              className="bg-[#00d4a8] text-[#0a0f1e] font-bold px-5 py-2 rounded-xl text-sm hover:bg-[#00c896] transition-colors shadow-lg shadow-[#00d4a8]/20 cursor-pointer"
            >
              Start Free →
            </button>
          </div>
        </div>
      </nav>

      {/* SECTION 1 — Hero */}
      <header className="relative pt-32 pb-20 overflow-hidden min-h-[90vh] flex flex-col justify-center" style={{ background: 'radial-gradient(ellipse at 50% 0%, #0d2040 0%, #0a0f1e 60%)' }}>
        <div className="max-w-7xl mx-auto px-4 text-center z-10">
          <div className="inline-flex items-center gap-2 bg-[#00d4a8]/10 border border-[#00d4a8]/30 text-[#00d4a8] text-xs px-4 py-1.5 rounded-full font-semibold uppercase tracking-wider mb-6 animate-pulse">
            <span>🇮🇳</span> Built for Indian Markets
          </div>

          <h1 className="flex flex-col gap-1 tracking-tight">
            <span className="text-4xl sm:text-5xl md:text-7xl font-extrabold text-[#f1f5f9]">Master the Stock Market</span>
            <span className="text-4xl sm:text-5xl md:text-7xl font-extrabold text-[#00d4a8]">Without Risking a Rupee</span>
          </h1>

          <p className="text-base sm:text-lg md:text-xl text-[#94a3b8] max-w-2xl mx-auto mt-6 leading-relaxed">
            Practice NSE/BSE trading with ₹10,00,000 virtual money. AI-powered signals. Real market prices. Zero financial risk.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10">
            <button 
              onClick={() => navigate('/register')}
              className="w-full sm:w-auto bg-[#00d4a8] text-[#0a0f1e] font-extrabold px-8 py-4 rounded-xl text-lg hover:bg-[#00c896] transition-colors shadow-xl shadow-[#00d4a8]/10 cursor-pointer flex items-center justify-center gap-2"
            >
              Start Trading Free <ArrowRight size={20} />
            </button>
            <button 
              onClick={scrollToFeatures}
              className="w-full sm:w-auto bg-transparent border border-[#1e2d45] text-[#94a3b8] px-8 py-4 rounded-xl text-lg hover:border-[#00d4a8] hover:text-[#00d4a8] transition-colors cursor-pointer flex items-center justify-center"
            >
              Watch How It Works
            </button>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl mx-auto mt-20 pt-10 border-t border-[#1e2d45]/50">
            <div className="p-4 bg-[#111827]/40 rounded-2xl border border-[#1e2d45]/30">
              <div className="text-3xl font-extrabold text-[#f1f5f9]">₹10,00,000+</div>
              <div className="text-xs text-[#94a3b8] uppercase tracking-wider font-semibold mt-1">Virtual Cash</div>
            </div>
            <div className="p-4 bg-[#111827]/40 rounded-2xl border border-[#1e2d45]/30">
              <div className="text-3xl font-extrabold text-[#f1f5f9]">50+</div>
              <div className="text-xs text-[#94a3b8] uppercase tracking-wider font-semibold mt-1">NSE Stocks</div>
            </div>
            <div className="p-4 bg-[#111827]/40 rounded-2xl border border-[#1e2d45]/30">
              <div className="text-3xl font-extrabold text-[#f1f5f9]">AI Signals</div>
              <div className="text-xs text-[#94a3b8] uppercase tracking-wider font-semibold mt-1">Buy/Hold/Sell</div>
            </div>
          </div>
        </div>
      </header>

      {/* SECTION 2 — How It Works */}
      <section className="py-24 bg-[#0a0f1e] border-t border-[#1e2d45]/40">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#f1f5f9] tracking-tight">How StockSensei Works</h2>
            <p className="text-sm sm:text-base text-[#94a3b8] mt-3">From zero to your first trade in 2 minutes</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Step 1 */}
            <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-8 relative hover:border-[#00d4a8]/20 transition-all group">
              <div className="absolute top-4 right-6 text-4xl font-extrabold text-[#00d4a8]/10 group-hover:text-[#00d4a8]/20 transition-colors">01</div>
              <div className="text-4xl mb-4">📝</div>
              <h3 className="text-lg font-bold text-[#f1f5f9] mt-3">Create Free Account</h3>
              <p className="text-[#94a3b8] text-sm mt-2 leading-relaxed">Sign up in 30 seconds. No credit card. No KYC required.</p>
            </div>
            {/* Step 2 */}
            <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-8 relative hover:border-[#00d4a8]/20 transition-all group">
              <div className="absolute top-4 right-6 text-4xl font-extrabold text-[#00d4a8]/10 group-hover:text-[#00d4a8]/20 transition-colors">02</div>
              <div className="text-4xl mb-4">🔍</div>
              <h3 className="text-lg font-bold text-[#f1f5f9] mt-3">Search Any Stock</h3>
              <p className="text-[#94a3b8] text-sm mt-2 leading-relaxed">Browse 50+ NSE stocks with live prices and AI signals.</p>
            </div>
            {/* Step 3 */}
            <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-8 relative hover:border-[#00d4a8]/20 transition-all group">
              <div className="absolute top-4 right-6 text-4xl font-extrabold text-[#00d4a8]/10 group-hover:text-[#00d4a8]/20 transition-colors">03</div>
              <div className="text-4xl mb-4">📈</div>
              <h3 className="text-lg font-bold text-[#f1f5f9] mt-3">Trade & Learn</h3>
              <p className="text-[#94a3b8] text-sm mt-2 leading-relaxed">Buy, sell, track your portfolio. Learn without losing money.</p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 — Features Grid */}
      <section id="features-section" className="py-24 bg-[#111827]/40 border-t border-[#1e2d45]/40">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#f1f5f9] tracking-tight">Everything You Need to Learn Trading</h2>
            <p className="text-sm sm:text-base text-[#94a3b8] mt-3">Equipped with state-of-the-art tools and indicators</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-6 hover:border-[#00d4a8]/30 transition-colors">
              <div className="bg-[#00d4a8]/10 w-12 h-12 rounded-xl flex items-center justify-center text-[#00d4a8]">
                <Zap size={22} />
              </div>
              <h3 className="text-base font-bold text-[#f1f5f9] mt-4 flex items-center gap-2">🤖 AI-Powered Signals</h3>
              <p className="text-[#94a3b8] text-sm mt-2 leading-relaxed">
                Random Forest AI analyzes RSI, MACD, and moving averages to give BUY/HOLD/SELL signals with confidence scores.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-6 hover:border-[#00d4a8]/30 transition-colors">
              <div className="bg-[#00d4a8]/10 w-12 h-12 rounded-xl flex items-center justify-center text-[#00d4a8]">
                <ShieldCheck size={22} />
              </div>
              <h3 className="text-base font-bold text-[#f1f5f9] mt-4 flex items-center gap-2">📰 Live News Feed</h3>
              <p className="text-[#94a3b8] text-sm mt-2 leading-relaxed">
                Get the latest market news for every stock you search. Stay informed before making trading decisions.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-6 hover:border-[#00d4a8]/30 transition-colors">
              <div className="bg-[#00d4a8]/10 w-12 h-12 rounded-xl flex items-center justify-center text-[#00d4a8]">
                <BarChart3 size={22} />
              </div>
              <h3 className="text-base font-bold text-[#f1f5f9] mt-4 flex items-center gap-2">📊 Portfolio Analytics</h3>
              <p className="text-[#94a3b8] text-sm mt-2 leading-relaxed">
                Deep insights into your trading performance. Win rate, sector allocation, P&L charts and more.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-6 hover:border-[#00d4a8]/30 transition-colors">
              <div className="bg-[#00d4a8]/10 w-12 h-12 rounded-xl flex items-center justify-center text-[#00d4a8]">
                <Bell size={22} />
              </div>
              <h3 className="text-base font-bold text-[#f1f5f9] mt-4 flex items-center gap-2">🔔 Price Alerts</h3>
              <p className="text-[#94a3b8] text-sm mt-2 leading-relaxed">
                Set price targets and get instant in-app notifications when your stocks hit your target.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-6 hover:border-[#00d4a8]/30 transition-colors">
              <div className="bg-[#00d4a8]/10 w-12 h-12 rounded-xl flex items-center justify-center text-[#00d4a8]">
                <Users size={22} />
              </div>
              <h3 className="text-base font-bold text-[#f1f5f9] mt-4 flex items-center gap-2">👥 Copy Trading</h3>
              <p className="text-[#94a3b8] text-sm mt-2 leading-relaxed">
                Follow top-performing traders on the leaderboard and auto-mirror their trades into your portfolio.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-6 hover:border-[#00d4a8]/30 transition-colors">
              <div className="bg-[#00d4a8]/10 w-12 h-12 rounded-xl flex items-center justify-center text-[#00d4a8]">
                <Trophy size={22} />
              </div>
              <h3 className="text-base font-bold text-[#f1f5f9] mt-4 flex items-center gap-2">🏆 Weekly Challenges</h3>
              <p className="text-[#94a3b8] text-sm mt-2 leading-relaxed">
                Compete in weekly trading challenges. Best return wins bragging rights on the leaderboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4 — Social Proof */}
      <section className="py-24 bg-[#0a0f1e] border-t border-[#1e2d45]/40">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#f1f5f9] tracking-tight">Join Thousands of Learners</h2>
            <p className="text-sm sm:text-base text-[#94a3b8] mt-3">What our active virtual traders say about StockSensei</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Testimonial 1 */}
            <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex gap-0.5 text-[#ffa502] mb-4">
                  {[...Array(5)].map((_, i) => <Star key={i} size={16} fill="#ffa502" className="stroke-none" />)}
                </div>
                <p className="text-[#94a3b8] text-sm leading-relaxed italic">
                  "Finally understood how to read AI signals after using StockSensei for 2 weeks. Made 18% virtual returns in my first month!"
                </p>
              </div>
              <p className="text-[#f1f5f9] text-sm font-semibold mt-4">— Priya S., Mumbai</p>
            </div>

            {/* Testimonial 2 */}
            <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex gap-0.5 text-[#ffa502] mb-4">
                  {[...Array(5)].map((_, i) => <Star key={i} size={16} fill="#ffa502" className="stroke-none" />)}
                </div>
                <p className="text-[#94a3b8] text-sm leading-relaxed italic">
                  "The copy trading feature is genius. I followed the top trader and learned exactly when to buy and sell NIFTY IT stocks."
                </p>
              </div>
              <p className="text-[#f1f5f9] text-sm font-semibold mt-4">— Rahul M., Bangalore</p>
            </div>

            {/* Testimonial 3 */}
            <div className="bg-[#111827] border border-[#1e2d45] rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex gap-0.5 text-[#ffa502] mb-4">
                  {[...Array(5)].map((_, i) => <Star key={i} size={16} fill="#ffa502" className="stroke-none" />)}
                </div>
                <p className="text-[#94a3b8] text-sm leading-relaxed italic">
                  "Best free tool to practice before investing real money. The AI explainer taught me more than any YouTube video."
                </p>
              </div>
              <p className="text-[#f1f5f9] text-sm font-semibold mt-4">— Amit K., Ahmedabad</p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5 — CTA Banner */}
      <section className="py-12 bg-[#0a0f1e]">
        <div className="max-w-4xl mx-auto px-4">
          <div className="bg-[#111827] border border-[#1e2d45] rounded-3xl p-8 sm:p-12 text-center shadow-2xl relative overflow-hidden">
            <div className="absolute -top-16 -left-16 w-32 h-32 bg-[#00d4a8]/5 rounded-full blur-2xl pointer-events-none" />
            <h2 className="text-3xl font-extrabold text-[#f1f5f9] tracking-tight">Ready to Start Your Trading Journey?</h2>
            <p className="text-[#94a3b8] mt-3 max-w-md mx-auto text-sm sm:text-base">Join for free. No credit card required.</p>
            <button 
              onClick={() => navigate('/register')}
              className="mt-8 bg-[#00d4a8] text-[#0a0f1e] font-extrabold px-8 py-4 rounded-xl text-lg hover:bg-[#00c896] transition-colors shadow-lg shadow-[#00d4a8]/10 cursor-pointer inline-flex items-center gap-2"
            >
              Start Trading Free <ArrowRight size={20} />
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 6 — Footer */}
      <footer className="bg-[#0a0f1e] border-t border-[#1e2d45] pt-16 pb-12 mt-12">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-10 border-b border-[#1e2d45]/60">
            <div>
              <div className="flex items-center gap-2 cursor-pointer mb-4" onClick={() => navigate('/')}>
                <img src="/stocksensei_logo.png" alt="StockSensei Logo" className="h-8 w-8 object-contain" />
                <span className="text-lg font-bold text-[#f1f5f9] tracking-tight">StockSensei</span>
              </div>
              <p className="text-[#475569] text-sm max-w-xs leading-relaxed">Practice trading. Learn markets. Grow wealth.</p>
            </div>
            
            <div className="flex flex-row gap-6 md:justify-center items-center">
              <button onClick={() => navigate('/dashboard')} className="text-[#94a3b8] hover:text-[#00d4a8] text-sm transition-colors cursor-pointer">Dashboard</button>
              <span className="text-[#1e2d45]">|</span>
              <button onClick={() => navigate('/guide')} className="text-[#94a3b8] hover:text-[#00d4a8] text-sm transition-colors cursor-pointer">User Guide</button>
              <span className="text-[#1e2d45]">|</span>
              <button onClick={() => navigate('/login')} className="text-[#94a3b8] hover:text-[#00d4a8] text-sm transition-colors cursor-pointer">Login</button>
              <span className="text-[#1e2d45]">|</span>
              <button onClick={() => navigate('/register')} className="text-[#94a3b8] hover:text-[#00d4a8] text-sm transition-colors cursor-pointer">Register</button>
            </div>

            <div className="md:text-right flex flex-col justify-center">
              <p className="text-[#475569] text-xs font-semibold">Built with ❤️ for Indian investors</p>
              <p className="text-[#475569] text-xs mt-1">NSE/BSE data via Yahoo Finance</p>
            </div>
          </div>

          <div className="text-center pt-8">
            <p className="text-[#475569] text-xs leading-relaxed">
              © {new Date().getFullYear()} StockSensei. For educational purposes only. Not financial advice.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
