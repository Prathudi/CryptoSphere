import './TradeWarningModal.css';

const severityIcon = {
  panic_sell:      '😰',
  fomo_buy:        '🚀',
  overtrading:     '⚡',
  concentration:   '⚠️',
  revenge_trading: '😤',
};

const severityLabel = {
  panic_sell:      'Panic Sell Detected',
  fomo_buy:        'FOMO Buy Detected',
  overtrading:     'Overtrading Detected',
  concentration:   'Concentration Risk',
  revenge_trading: 'Revenge Trading Detected',
};

const scoreColor = (level) => {
  if (level === 'Low')       return '#10b981';
  if (level === 'Medium')    return '#f59e0b';
  if (level === 'High')      return '#ef4444';
  if (level === 'Very High') return '#dc2626';
  return '#6c63ff';
};

export default function TradeWarningModal({ data, onProceed, onCancel }) {
  if (!data) return null;

  const color = scoreColor(data.scoreLevel);

  return (
    <div className="modal-overlay">
      <div className="modal-box">

        {/* Header */}
        <div className="modal-header">
          <div className="modal-title">🧠 Behavioral Trading Coach</div>
          <div className="modal-subtitle">
            We detected {data.warnings.length} concern{data.warnings.length !== 1 ? 's' : ''} with this trade
          </div>
        </div>

        {/* Behavior Score */}
        <div className="score-row">
          <div className="score-label">Your Behavior Score</div>
          <div className="score-display">
            <div className="score-bar-wrap">
              <div
                className="score-bar-fill"
                style={{ width: `${data.behaviorScore}%`, background: color }}
              />
            </div>
            <div className="score-number" style={{ color }}>
              {data.behaviorScore}/100
            </div>
            <div className="score-level" style={{ color }}>
              {data.scoreLevel} Emotional Risk
            </div>
          </div>
        </div>

        {/* Warnings */}
        <div className="warnings-list">
          {data.warnings.map((w, i) => (
            <div key={i} className={`warning-item severity-${w.severity}`}>
              <div className="warning-header">
                <span className="warning-icon">{severityIcon[w.type]}</span>
                <span className="warning-label">{severityLabel[w.type]}</span>
                <span className={`warning-badge ${w.severity}`}>{w.severity}</span>
              </div>
              <p className="warning-message">{w.message}</p>
            </div>
          ))}
        </div>

        {/* Reminder */}
        <div className="modal-reminder">
          💡 This is not financial advice. The final decision is always yours.
        </div>

        {/* Actions */}
        <div className="modal-actions">
          <button className="btn btn-outline" onClick={onCancel}>
            ← Reconsider
          </button>
          <button className="btn btn-danger" onClick={onProceed}>
            Proceed Anyway →
          </button>
        </div>

      </div>
    </div>
  );
}