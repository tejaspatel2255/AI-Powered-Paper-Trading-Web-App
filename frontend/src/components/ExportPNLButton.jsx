import React, { useState } from 'react';
import { Download, FileText, Loader2 } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { API_BASE_URL } from '../config';
import { fetchWithTimeout } from '../utils/api';
import { useFeedback } from '../context/FeedbackContext';

export default function ExportPNLButton({ className = "" }) {
  const [exporting, setExporting] = useState(false);
  const { showToast } = useFeedback();

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      
      const userEmail = session?.user?.email || 'Trader Account';

      // Fetch trades and portfolio stats from API
      const [tradesRes, portfolioRes] = await Promise.all([
        fetchWithTimeout(`${API_BASE_URL}/api/trades`, { headers: { Authorization: `Bearer ${token}` } }),
        fetchWithTimeout(`${API_BASE_URL}/api/portfolio/summary`, { headers: { Authorization: `Bearer ${token}` } })
      ]);

      const trades = tradesRes.ok ? await tradesRes.json() : [];
      const summary = portfolioRes.ok ? await portfolioRes.json() : {};

      const todayStr = new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });

      // Construct a clean, printable HTML document in an isolated iframe
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        showToast('Please allow popups to download your P&L statement PDF.', 'error');
        setExporting(false);
        return;
      }

      const totalValue = summary.total_portfolio_value || 1000000;
      const cash = summary.cash || 1000000;
      const totalPnl = totalValue - 1000000;
      const pnlColor = totalPnl >= 0 ? '#10b981' : '#ef4444';

      const tradeRowsHTML = trades.length > 0 ? trades.map((t, idx) => `
        <tr style="border-bottom: 1px solid #e2e8f0; font-size: 11px;">
          <td style="padding: 8px;">${idx + 1}</td>
          <td style="padding: 8px; font-weight: bold;">${t.ticker}</td>
          <td style="padding: 8px;">
            <span style="color: ${t.trade_type === 'BUY' ? '#10b981' : '#ef4444'}; font-weight: bold;">
              ${t.trade_type}
            </span>
          </td>
          <td style="padding: 8px;">${t.quantity}</td>
          <td style="padding: 8px;">₹${Number(t.price).toFixed(2)}</td>
          <td style="padding: 8px;">₹${(Number(t.quantity) * Number(t.price)).toFixed(2)}</td>
          <td style="padding: 8px; color: #64748b;">${t.timestamp ? new Date(t.timestamp).toLocaleDateString('en-IN') : '-'}</td>
        </tr>
      `).join('') : `<tr><td colspan="7" style="padding: 16px; text-align: center; color: #94a3b8;">No trade history found</td></tr>`;

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>StockSensei_PNL_Report_${todayStr.replace(/ /g, '_')}</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 30px; color: #0f172a; background: #ffffff; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 24px; }
            .logo { font-size: 24px; font-weight: 800; color: #0f172a; }
            .logo span { color: #10b981; }
            .doc-title { font-size: 14px; text-transform: uppercase; letter-spacing: 1px; color: #64748b; font-weight: 600; }
            .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 30px; }
            .card { background: #f8fafc; border: 1px solid #e2e8f0; padding: 14px; rounded-radius: 8px; border-radius: 8px; }
            .card-label { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700; margin-bottom: 4px; }
            .card-value { font-size: 16px; font-weight: 800; font-family: monospace; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th { background: #0f172a; color: #ffffff; font-size: 11px; text-transform: uppercase; text-align: left; padding: 10px 8px; }
            .footer { margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 10px; color: #94a3b8; text-align: center; }
            @media print {
              body { padding: 0; }
              @page { margin: 1.5cm; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="logo">Stock<span>Sensei</span></div>
              <div style="font-size: 11px; color: #64748b; margin-top: 2px;">Official Trading & P&L Statement</div>
            </div>
            <div style="text-align: right;">
              <div class="doc-title">Performance Audit</div>
              <div style="font-size: 11px; color: #475569;">Date: <b>${todayStr}</b></div>
              <div style="font-size: 11px; color: #475569;">Account: <b>${userEmail}</b></div>
            </div>
          </div>

          <div class="grid">
            <div class="card">
              <div class="card-label">Portfolio Value</div>
              <div class="card-value">₹${Number(totalValue).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
            </div>
            <div class="card">
              <div class="card-label">Available Cash</div>
              <div class="card-value">₹${Number(cash).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
            </div>
            <div class="card">
              <div class="card-label">Net Profit / Loss</div>
              <div class="card-value" style="color: ${pnlColor};">
                ${totalPnl >= 0 ? '+' : ''}₹${Number(totalPnl).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div class="card">
              <div class="card-label">Total Executed Trades</div>
              <div class="card-value">${trades.length}</div>
            </div>
          </div>

          <h3 style="font-size: 13px; text-transform: uppercase; color: #334155; margin-bottom: 8px;">Executed Transactions Audit Log</h3>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Ticker</th>
                <th>Action</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Total Value</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              ${tradeRowsHTML}
            </tbody>
          </table>

          <div class="footer">
            StockSensei AI Paper Trading Platform • Verified Educational Statement • Not a financial tax document
          </div>

          <script>
            window.onload = function() {
              window.print();
            }
          </script>
        </body>
        </html>
      `;

      printWindow.document.write(htmlContent);
      printWindow.document.close();
    } catch (err) {
      console.error("Export P&L Error:", err);
      showToast("Failed to export P&L report. Please try again.", 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <button
      onClick={handleExportPDF}
      disabled={exporting}
      className={`flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-xl text-xs font-semibold transition-all shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer ${className}`}
    >
      {exporting ? (
        <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
      ) : (
        <Download className="w-4 h-4 text-emerald-400" />
      )}
      <span>Export P&L Report</span>
    </button>
  );
}
