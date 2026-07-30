import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { getAlerts, deleteAlert } from '../services/api';
import Skeleton from '../components/common/Skeleton';

const fmt = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);

export default function Alerts() {
  const [alerts,  setAlerts]  = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAlerts()
      .then(res => setAlerts(res.data))
      .catch(() => toast.error('Failed to load alerts'))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id) => {
    try {
      await deleteAlert(id);
      setAlerts(a => a.filter(al => al.id !== id));
      toast.success('Alert deleted');
    } catch {
      toast.error('Failed to delete alert');
    }
  };

  return (
    <div className="page container">
      <h1 className="page-title">🔔 Price Alerts</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '24px', fontSize: '14px' }}>
        Set price alerts from any Coin Detail page. You'll see triggered alerts marked here.
      </p>

      {loading ? (
        <div className="card">
          {Array(4).fill(0).map((_, i) => (
            <div key={i} style={{ marginBottom: '16px' }}><Skeleton height="48px" /></div>
          ))}
        </div>
      ) : alerts.length === 0 ? (
        <div className="empty-state">
          <div className="icon">🔔</div>
          <h3>No alerts set</h3>
          <p>Go to any coin's detail page to set a price alert</p>
        </div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Coin</th>
                <th>Direction</th>
                <th>Target Price</th>
                <th>Status</th>
                <th>Created</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {alerts.map(alert => (
                <tr key={alert.id}>
                  <td><strong>{alert.coin_name}</strong></td>
                  <td>
                    <span className={`badge ${alert.direction === 'above' ? 'badge-green' : 'badge-red'}`}>
                      {alert.direction === 'above' ? '▲ Above' : '▼ Below'}
                    </span>
                  </td>
                  <td><strong>{fmt(alert.target_price)}</strong></td>
                  <td>
                    <span className={`badge ${alert.triggered ? 'badge-green' : 'badge-gray'}`}>
                      {alert.triggered ? '✅ Triggered' : '⏳ Watching'}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                    {new Date(alert.created_at).toLocaleDateString()}
                  </td>
                  <td>
                    <button
                      className="btn btn-danger"
                      style={{ padding: '6px 12px', fontSize: '12px' }}
                      onClick={() => handleDelete(alert.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}