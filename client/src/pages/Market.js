import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { getMarkets, addToWatchlist, removeFromWatchlist, getWatchlist } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Skeleton from '../components/common/Skeleton';
import './Market.css';

const fmt  = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
const fmtB = (n) => {
  if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
  return '$' + n;
};

export default function Market() {
  const [coins,     setCoins]     = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [search,    setSearch]    = useState('');
  const [loading,   setLoading]   = useState(true);
  const { user }   = useAuth();
  const navigate   = useNavigate();

//   useEffect(() => {
//     fetchData();
//   }, []);
// eslint-disable-next-line react-hooks/exhaustive-deps
// eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await getMarkets();
      setCoins(res.data);
      if (user) {
        const wRes = await getWatchlist();
        setWatchlist(wRes.data.map(w => w.coin_id));
      }
    } catch {
      toast.error('Failed to load market data');
    } finally {
      setLoading(false);
    }
  };

  const toggleWatchlist = async (e, coin) => {
    e.stopPropagation();
    if (!user) { toast.info('Login to use watchlist'); return; }
    try {
      if (watchlist.includes(coin.id)) {
        await removeFromWatchlist(coin.id);
        setWatchlist(w => w.filter(id => id !== coin.id));
        toast.success(`${coin.name} removed from watchlist`);
      } else {
        await addToWatchlist({ coin_id: coin.id, coin_name: coin.name, symbol: coin.symbol, image: coin.image });
        setWatchlist(w => [...w, coin.id]);
        toast.success(`${coin.name} added to watchlist ⭐`);
      }
    } catch {
      toast.error('Failed to update watchlist');
    }
  };

  const filtered = coins.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.symbol.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page container">
      <div className="market-header">
        <h1 className="page-title">Live Market</h1>
        <input
          className="market-search"
          type="text"
          placeholder="🔍  Search coins..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Coin</th>
              <th>Price</th>
              <th>24h %</th>
              <th>Market Cap</th>
              <th>Volume (24h)</th>
              {user && <th>Watch</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array(10).fill(0).map((_, i) => (
                <tr key={i}>
                  {Array(user ? 7 : 6).fill(0).map((_, j) => (
                    <td key={j}><Skeleton height="18px" /></td>
                  ))}
                </tr>
              ))
            ) : (
              filtered.map((coin) => (
                <tr key={coin.id} onClick={() => navigate(`/coin/${coin.id}`)}>
                  <td style={{ color: 'var(--text-muted)' }}>{coin.market_cap_rank}</td>
                  <td>
                    <div className="coin-cell">
                      <img src={coin.image} alt={coin.name} width={28} height={28} />
                      <div>
                        <div className="coin-name">{coin.name}</div>
                        <div className="coin-symbol">{coin.symbol.toUpperCase()}</div>
                      </div>
                    </div>
                  </td>
                  <td><strong>{fmt(coin.current_price)}</strong></td>
                  <td>
                    <span className={coin.price_change_percentage_24h >= 0 ? 'green' : 'red'}>
                      {coin.price_change_percentage_24h >= 0 ? '▲' : '▼'} {Math.abs(coin.price_change_percentage_24h).toFixed(2)}%
                    </span>
                  </td>
                  <td>{fmtB(coin.market_cap)}</td>
                  <td>{fmtB(coin.total_volume)}</td>
                  {user && (
                    <td>
                      <button
                        className={`watch-btn ${watchlist.includes(coin.id) ? 'watched' : ''}`}
                        onClick={(e) => toggleWatchlist(e, coin)}
                      >
                        {watchlist.includes(coin.id) ? '⭐' : '☆'}
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
        {!loading && filtered.length === 0 && (
          <div className="empty-state">
            <div className="icon">🔍</div>
            <h3>No coins found</h3>
            <p>Try searching with a different term</p>
          </div>
        )}
      </div>
    </div>
  );
}