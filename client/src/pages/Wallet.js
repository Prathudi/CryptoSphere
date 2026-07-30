import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { getWallet, deposit, withdraw } from '../services/api';
import Skeleton from '../components/common/Skeleton';
import './Wallet.css';

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);

export default function Wallet() {
  const [balance, setBalance] = useState(null);
  const [amount,  setAmount]  = useState('');
  const [loading, setLoading] = useState(true);
  const [acting,  setActing]  = useState(false);

  useEffect(() => { fetchWallet(); }, []);

  const fetchWallet = async () => {
    try {
      const res = await getWallet();
      setBalance(res.data.balance);
    } catch {
      toast.error('Failed to load wallet');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (type) => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) { toast.error('Enter a valid amount'); return; }
    setActing(true);
    try {
      const fn  = type === 'deposit' ? deposit : withdraw;
      const res = await fn(amt);
      setBalance(res.data.balance);
      setAmount('');
      toast.success(`${type === 'deposit' ? 'Deposited' : 'Withdrawn'} ${fmt(amt)} successfully`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Transaction failed');
    } finally {
      setActing(false);
    }
  };

  return (
    <div className="page container">
      <h1 className="page-title">Wallet</h1>

      <div className="wallet-grid">
        {/* Balance Card */}
        <div className="card wallet-balance-card">
          <div className="wallet-label">Available Balance</div>
          {loading
            ? <Skeleton height="48px" style={{ margin: '12px 0' }} />
            : <div className="wallet-balance">{fmt(balance)}</div>
          }
          <div className="wallet-sub">Virtual trading balance</div>
        </div>

        {/* Actions Card */}
        <div className="card">
          <h2 className="wallet-section-title">Add / Withdraw Funds</h2>

          <div className="form-group">
            <label>Amount (USD)</label>
            <input
              type="number"
              placeholder="Enter amount"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              min="0"
            />
          </div>

          <div className="wallet-actions">
            <button
              className="btn btn-green btn-full"
              onClick={() => handleAction('deposit')}
              disabled={acting}
            >
              {acting ? '...' : '➕ Deposit'}
            </button>
            <button
              className="btn btn-danger btn-full"
              onClick={() => handleAction('withdraw')}
              disabled={acting}
            >
              {acting ? '...' : '➖ Withdraw'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}