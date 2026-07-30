import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { getWatchlist, removeFromWatchlist, getMarkets } from '../services/api';
import Skeleton from '../components/common/Skeleton';

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);

export default function Watchlist() {
  const [watchlist, setWatchlist] = useState([]);
  const [prices,    setPrices]    = useState({});
  const [loading,   setLoading]   = useState(true);
  const navigate = useNavigate();

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [wRes, mRes] = await Promise.all([getWatchlist(), getMarkets()]);
      setWatchlist(wRes.data);
      const priceMap = {};
      mRes.data.forEach(c => { priceMap[c.id] = c; });
      setPrices(priceMap);
    } catch {
      toast.error('Failed to load watchlist');
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (coinId, coinName) => {
    try {
      await removeFromWatchlist(coinId);
      setWatchlist(w => w.filter(c => c.coin_id !== coinId));
      toast.success(`${coinName} removed from watchlist`);
    } catch {
      toast.error('Failed to remove');
    }
  };

  return (
    <div className="page container">
      <h1 className="page-title">⭐ Watchlist</h1>

      {loading ? (
        <div className="card">
          {Array(5).fill(0).map((_, i) => (
            <div key={i} style={{ marginBottom: '16px' }}>
              <Skeleton height="48px" />
            </div>
          ))}
        </div>
      ) : watchlist.length === 0 ? (
        <div className="empty-state">
          <div className="icon">⭐</div>
          <h3>Your watchlist is empty</h3>
          <p>Go to Market and click ☆ to add coins</p>
        </div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Coin</th>
                <th>Price</th>
                <th>24h %</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {watchlist.map(item => {
                const market = prices[item.coin_id];
                return (
                  <tr key={item.id} onClick={() => navigate(`/coin/${item.coin_id}`)} style={{ cursor: 'pointer' }}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {item.image && <img src={item.image} alt={item.coin_name} width={28} height={28} style={{ borderRadius: '50%' }} />}
                        <div>
                          <div style={{ fontWeight: 500 }}>{item.coin_name}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{item.symbol?.toUpperCase()}</div>
                        </div>
                      </div>
                    </td>
                    <td><strong>{market ? fmt(market.current_price) : '—'}</strong></td>
                    <td>
                      {market ? (
                        <span className={market.price_change_percentage_24h >= 0 ? 'green' : 'red'}>
                          {market.price_change_percentage_24h >= 0 ? '▲' : '▼'} {Math.abs(market.price_change_percentage_24h).toFixed(2)}%
                        </span>
                      ) : '—'}
                    </td>
                    <td>
                      <button
                        className="btn btn-danger"
                        style={{ padding: '6px 12px', fontSize: '12px' }}
                        onClick={e => { e.stopPropagation(); handleRemove(item.coin_id, item.coin_name); }}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}