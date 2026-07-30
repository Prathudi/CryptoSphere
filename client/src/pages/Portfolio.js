import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { getPortfolio, getMarkets } from '../services/api';
import Skeleton from '../components/common/Skeleton';
import './Portfolio.css';

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);

export default function Portfolio() {
  const [portfolio, setPortfolio] = useState([]);
  const [prices,    setPrices]    = useState({});
  const [loading,   setLoading]   = useState(true);
  const navigate = useNavigate();

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [pRes, mRes] = await Promise.all([getPortfolio(), getMarkets()]);
      setPortfolio(pRes.data);
      const priceMap = {};
      mRes.data.forEach(c => { priceMap[c.id] = c.current_price; });
      setPrices(priceMap);
    } catch {
      toast.error('Failed to load portfolio');
    } finally {
      setLoading(false);
    }
  };

  // Calculate totals
  const totalValue = portfolio.reduce((sum, h) => {
    const price = prices[h.coin_id] || 0;
    return sum + (price * parseFloat(h.quantity));
  }, 0);

  const totalCost = portfolio.reduce((sum, h) => {
    return sum + (parseFloat(h.avg_buy_price) * parseFloat(h.quantity));
  }, 0);

  const totalPnL    = totalValue - totalCost;
  const totalPnLPct = totalCost > 0 ? ((totalPnL / totalCost) * 100) : 0;

  return (
    <div className="page container">
      <h1 className="page-title">Portfolio</h1>

      {/* Summary Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Value</div>
          {loading
            ? <Skeleton height="32px" style={{ marginTop: '8px' }} />
            : <div className="stat-value">{fmt(totalValue)}</div>
          }
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Cost</div>
          {loading
            ? <Skeleton height="32px" style={{ marginTop: '8px' }} />
            : <div className="stat-value">{fmt(totalCost)}</div>
          }
        </div>
        <div className="stat-card">
          <div className="stat-label">Total P&L</div>
          {loading
            ? <Skeleton height="32px" style={{ marginTop: '8px' }} />
            : <div className={`stat-value ${totalPnL >= 0 ? 'green' : 'red'}`}>
                {totalPnL >= 0 ? '+' : ''}{fmt(totalPnL)} ({totalPnLPct.toFixed(2)}%)
              </div>
          }
        </div>
        <div className="stat-card">
          <div className="stat-label">Holdings</div>
          {loading
            ? <Skeleton height="32px" style={{ marginTop: '8px' }} />
            : <div className="stat-value">{portfolio.length} coins</div>
          }
        </div>
      </div>

      {/* Holdings Table */}
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Coin</th>
              <th>Quantity</th>
              <th>Avg Buy Price</th>
              <th>Current Price</th>
              <th>Current Value</th>
              <th>P&L</th>
              <th>P&L %</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array(5).fill(0).map((_, i) => (
                <tr key={i}>
                  {Array(7).fill(0).map((_, j) => (
                    <td key={j}><Skeleton height="16px" /></td>
                  ))}
                </tr>
              ))
            ) : portfolio.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <div className="empty-state">
                    <div className="icon">📊</div>
                    <h3>No holdings yet</h3>
                    <p>Go to Market and buy your first coin</p>
                  </div>
                </td>
              </tr>
            ) : (
              portfolio.map(h => {
                const currentPrice = prices[h.coin_id] || 0;
                const currentValue = currentPrice * parseFloat(h.quantity);
                const cost         = parseFloat(h.avg_buy_price) * parseFloat(h.quantity);
                const pnl          = currentValue - cost;
                const pnlPct       = cost > 0 ? ((pnl / cost) * 100) : 0;

                return (
                  <tr key={h.id} onClick={() => navigate(`/coin/${h.coin_id}`)} style={{ cursor: 'pointer' }}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {h.image && <img src={h.image} alt={h.coin_name} width={28} height={28} style={{ borderRadius: '50%' }} />}
                        <div>
                          <div style={{ fontWeight: 500 }}>{h.coin_name}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{h.symbol?.toUpperCase()}</div>
                        </div>
                      </div>
                    </td>
                    <td>{parseFloat(h.quantity).toFixed(6)}</td>
                    <td>{fmt(h.avg_buy_price)}</td>
                    <td>{currentPrice ? fmt(currentPrice) : '—'}</td>
                    <td><strong>{fmt(currentValue)}</strong></td>
                    <td className={pnl >= 0 ? 'green' : 'red'}>
                      {pnl >= 0 ? '+' : ''}{fmt(pnl)}
                    </td>
                    <td>
                      <span className={`badge ${pnl >= 0 ? 'badge-green' : 'badge-red'}`}>
                        {pnl >= 0 ? '▲' : '▼'} {Math.abs(pnlPct).toFixed(2)}%
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}