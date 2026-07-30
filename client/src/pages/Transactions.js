import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { getTransactions } from '../services/api';
import Skeleton from '../components/common/Skeleton';

const fmt    = (n) => n ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n) : '—';
const fmtDate = (d) => new Date(d).toLocaleString();

const typeBadge = (type) => {
  const map = {
    buy:      'badge-green',
    sell:     'badge-red',
    deposit:  'badge-blue',
    withdraw: 'badge-gray',
  };
  return map[type] || 'badge-gray';
};

export default function Transactions() {
  const [txns,    setTxns]    = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getTransactions()
      .then(res => setTxns(res.data))
      .catch(() => toast.error('Failed to load transactions'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page container">
      <h1 className="page-title">Transaction History</h1>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Coin</th>
              <th>Quantity</th>
              <th>Price</th>
              <th>Total</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array(8).fill(0).map((_, i) => (
                <tr key={i}>
                  {Array(6).fill(0).map((_, j) => (
                    <td key={j}><Skeleton height="16px" /></td>
                  ))}
                </tr>
              ))
            ) : txns.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <div className="empty-state">
                    <div className="icon">📋</div>
                    <h3>No transactions yet</h3>
                    <p>Your trade history will appear here</p>
                  </div>
                </td>
              </tr>
            ) : (
              txns.map(tx => (
                <tr key={tx.id}>
                  <td><span className={`badge ${typeBadge(tx.type)}`}>{tx.type.toUpperCase()}</span></td>
                  <td>{tx.coin_name ? `${tx.coin_name} (${tx.symbol?.toUpperCase()})` : '—'}</td>
                  <td>{tx.quantity ? Number(tx.quantity).toFixed(6) : '—'}</td>
                  <td>{tx.price ? fmt(tx.price) : '—'}</td>
                  <td><strong>{fmt(tx.total)}</strong></td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{fmtDate(tx.created_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}