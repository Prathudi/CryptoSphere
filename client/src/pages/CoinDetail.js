import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { getCoin, buyCoin, sellCoin, createAlert, getWallet, getPortfolio } from '../services/api';
import { checkBehavior } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Skeleton from '../components/common/Skeleton';
import TradeWarningModal from '../components/common/TradeWarningModal';
import './CoinDetail.css';

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);

export default function CoinDetail() {
  const { id }   = useParams();
  const { user } = useAuth();

  const [coin,           setCoin]           = useState(null);
  const [loading,        setLoading]        = useState(true);
  const [balance,        setBalance]        = useState(0);
  const [portfolio,      setPortfolio]      = useState([]);
  const [qty,            setQty]            = useState('');
  const [alertTarget,    setAlertTarget]    = useState('');
  const [alertDirection, setAlertDirection] = useState('above');
  const [acting,         setActing]         = useState(false);

  const [warningData,  setWarningData]  = useState(null);
  const [pendingTrade, setPendingTrade] = useState(null);
  const [checking,     setChecking]     = useState(false);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    fetchCoin();
    if (user) { fetchBalance(); fetchPortfolio(); }
  }, [id]);

  const fetchCoin = async () => {
    try {
      const res = await getCoin(id);
      setCoin(res.data);
    } catch {
      toast.error('Failed to load coin data');
    } finally {
      setLoading(false);
    }
  };

  const fetchBalance = async () => {
    try {
      const res = await getWallet();
      setBalance(parseFloat(res.data.balance));
    } catch {}
  };

  const fetchPortfolio = async () => {
    try {
      const res = await getPortfolio();
      setPortfolio(res.data);
    } catch {}
  };

  const price     = coin?.market_data?.current_price?.usd || 0;
  const change24h = coin?.market_data?.price_change_percentage_24h || 0;

  const holding      = portfolio.find(h => h.coin_id === id);
  const coinValue    = holding ? parseFloat(holding.quantity) * price : 0;
  const totalPortVal = portfolio.reduce((sum, h) => sum + (parseFloat(h.quantity) * price), 0);

  const initiateTrade = async (tradeType) => {
    if (!qty || qty <= 0) { toast.error('Enter a valid quantity'); return; }
    if (tradeType === 'buy' && qty * price > balance) {
      toast.error('Insufficient funds'); return;
    }
    if (tradeType === 'sell' && (!holding || parseFloat(holding.quantity) < parseFloat(qty))) {
      toast.error('Not enough holdings to sell'); return;
    }

    setChecking(true);
    try {
      const res = await checkBehavior({
        tradeType,
        coinId:           id,
        coinName:         coin.name,
        symbol:           coin.symbol,
        quantity:         parseFloat(qty),
        currentPrice:     price,
        change24h,
        portfolioValue:   totalPortVal,
        coinCurrentValue: coinValue,
        avgBuyPrice:      holding ? parseFloat(holding.avg_buy_price) : price,
      });

      if (res.data.safe) {
        await executeTrade(tradeType);
      } else {
        setWarningData(res.data);
        setPendingTrade(tradeType);
      }
    } catch {
      await executeTrade(tradeType);
    } finally {
      setChecking(false);
    }
  };

  const executeTrade = async (tradeType) => {
    setWarningData(null);
    setPendingTrade(null);
    setActing(true);
    try {
      if (tradeType === 'buy') {
        await buyCoin({
          coin_id:   id,
          coin_name: coin.name,
          symbol:    coin.symbol,
          image:     coin.image?.small,
          quantity:  parseFloat(qty),
          price,
        });
        setBalance(b => b - qty * price);
        toast.success(`Bought ${qty} ${coin.symbol.toUpperCase()} 🎉`);
      } else {
        await sellCoin({
          coin_id:   id,
          coin_name: coin.name,
          symbol:    coin.symbol,
          quantity:  parseFloat(qty),
          price,
        });
        setBalance(b => b + qty * price);
        toast.success(`Sold ${qty} ${coin.symbol.toUpperCase()}`);
      }
      setQty('');
      fetchPortfolio();
      fetchBalance();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Trade failed');
    } finally {
      setActing(false);
    }
  };

  const handleAlert = async () => {
    if (!alertTarget || alertTarget <= 0) { toast.error('Enter a valid target price'); return; }
    try {
      await createAlert({
        coin_id:      id,
        coin_name:    coin.name,
        target_price: parseFloat(alertTarget),
        direction:    alertDirection,
      });
      setAlertTarget('');
      toast.success(`Alert set for ${coin.name} ${alertDirection} ${fmt(alertTarget)} 🔔`);
    } catch {
      toast.error('Failed to set alert');
    }
  };

  if (loading) return (
    <div className="page container">
      <Skeleton height="40px" style={{ marginBottom: '16px' }} />
      <Skeleton height="300px" />
    </div>
  );

  if (!coin) return <div className="page container"><p>Coin not found.</p></div>;

  const isLoading = acting || checking;

  return (
    <div className="page container">

      {/* Behavioral Warning Modal */}
      {warningData && (
        <TradeWarningModal
          data={warningData}
          onProceed={() => executeTrade(pendingTrade)}
          onCancel={() => { setWarningData(null); setPendingTrade(null); }}
        />
      )}

      {/* Header */}
      <div className="coin-header">
        <div className="coin-header-left">
          <img src={coin.image?.large} alt={coin.name} width={56} height={56} />
          <div>
            <h1>{coin.name} <span className="coin-symbol-tag">{coin.symbol?.toUpperCase()}</span></h1>
            <div style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
              Rank #{coin.market_cap_rank}
            </div>
          </div>
        </div>
        <div className="coin-header-right">
          <div className="coin-price">{fmt(price)}</div>
          <div className={change24h >= 0 ? 'green' : 'red'}>
            {change24h >= 0 ? '▲' : '▼'} {Math.abs(change24h).toFixed(2)}% (24h)
          </div>
        </div>
      </div>

      <div className="coin-grid">

        {/* Chart */}
        <div className="card coin-chart-card">
          <h2 style={{ marginBottom: '16px', fontSize: '16px' }}>Price Chart</h2>
          <iframe
            title="TradingView"
            src={`https://s.tradingview.com/widgetembed/?symbol=${coin.symbol?.toUpperCase()}USD&interval=D&theme=dark&style=1&locale=en&toolbar_bg=%23f1f3f6&hide_side_toolbar=0&allow_symbol_change=1`}
            width="100%"
            height="360"
            frameBorder="0"
            style={{ borderRadius: '8px' }}
          />
        </div>

        {/* Side Panel */}
        {user && (
          <div className="coin-side">

            {/* Trade Panel */}
            <div className="card">
              <h2 style={{ fontSize: '16px', marginBottom: '4px' }}>Trade</h2>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                Balance: <strong>{fmt(balance)}</strong>
              </p>

              {holding && (
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px', padding: '8px 12px', background: 'var(--surface-2)', borderRadius: '8px' }}>
                  Holding: <strong>{parseFloat(holding.quantity).toFixed(6)} {coin.symbol?.toUpperCase()}</strong>
                </div>
              )}

              <div className="form-group">
                <label>Quantity ({coin.symbol?.toUpperCase()})</label>
                <input
                  type="number"
                  placeholder="0.00"
                  value={qty}
                  onChange={e => setQty(e.target.value)}
                  min="0"
                />
              </div>

              {qty > 0 && (
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px' }}>
                  Total: <strong>{fmt(qty * price)}</strong>
                </p>
              )}

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  className="btn btn-green btn-full"
                  onClick={() => initiateTrade('buy')}
                  disabled={isLoading}
                >
                  {checking ? '🧠 Checking...' : acting ? '...' : '🟢 Buy'}
                </button>
                <button
                  className="btn btn-danger btn-full"
                  onClick={() => initiateTrade('sell')}
                  disabled={isLoading}
                >
                  {checking ? '🧠 Checking...' : acting ? '...' : '🔴 Sell'}
                </button>
              </div>

              {checking && (
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', marginTop: '8px' }}>
                  🧠 Analyzing your trading behavior...
                </p>
              )}
            </div>

            {/* Price Alert */}
            <div className="card">
              <h2 style={{ fontSize: '16px', marginBottom: '16px' }}>🔔 Set Price Alert</h2>
              <div className="form-group">
                <label>Direction</label>
                <select value={alertDirection} onChange={e => setAlertDirection(e.target.value)}>
                  <option value="above">Above target</option>
                  <option value="below">Below target</option>
                </select>
              </div>
              <div className="form-group">
                <label>Target Price (USD)</label>
                <input
                  type="number"
                  placeholder="e.g. 70000"
                  value={alertTarget}
                  onChange={e => setAlertTarget(e.target.value)}
                  min="0"
                />
              </div>
              <button className="btn btn-primary btn-full" onClick={handleAlert}>
                Set Alert
              </button>
            </div>

          </div>
        )}
      </div>

      {/* Stats */}
      <div className="stats-grid" style={{ marginTop: '24px' }}>
        <div className="stat-card">
          <div className="stat-label">Market Cap</div>
          <div className="stat-value" style={{ fontSize: '18px' }}>
            {fmt(coin.market_data?.market_cap?.usd || 0)}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">24h High</div>
          <div className="stat-value green" style={{ fontSize: '18px' }}>
            {fmt(coin.market_data?.high_24h?.usd || 0)}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">24h Low</div>
          <div className="stat-value red" style={{ fontSize: '18px' }}>
            {fmt(coin.market_data?.low_24h?.usd || 0)}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">All Time High</div>
          <div className="stat-value" style={{ fontSize: '18px' }}>
            {fmt(coin.market_data?.ath?.usd || 0)}
          </div>
        </div>
      </div>

    </div>
  );
}