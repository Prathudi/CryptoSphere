import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Home.css';

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="home">

      {/* Hero */}
      <section className="hero">
        <div className="hero-content">
          <h1>Track & Trade <span>Crypto</span><br />Like a Pro</h1>
          <p>Get $10,000 virtual money to practice crypto trading. Track your portfolio, set price alerts, and build your strategy — risk free.</p>
          <div className="hero-btns">
            {user ? (
              <Link to="/market" className="btn btn-primary">Go to Market →</Link>
            ) : (
              <>
                <Link to="/register" className="btn btn-primary">Get Started Free</Link>
                <Link to="/market"   className="btn btn-outline">View Market</Link>
              </>
            )}
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-card">
            <div className="hero-card-row">
              <span>₿ Bitcoin</span>
              <span className="green">+2.4%</span>
            </div>
            <div className="hero-price">$67,234</div>
            <div className="hero-chart">📈</div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="features container">
        <h2>Everything you need to trade smarter</h2>
        <div className="features-grid">
          <div className="feature-card card">
            <div className="feature-icon">💰</div>
            <h3>$10,000 Virtual Balance</h3>
            <p>Every new account starts with $10,000 to practice trading without any real money risk.</p>
          </div>
          <div className="feature-card card">
            <div className="feature-icon">📊</div>
            <h3>Live Market Data</h3>
            <p>Real-time prices for top 100 cryptocurrencies powered by CoinGecko API.</p>
          </div>
          <div className="feature-card card">
            <div className="feature-icon">📈</div>
            <h3>Portfolio P&L</h3>
            <p>Track your profit and loss on every holding with average buy price calculations.</p>
          </div>
          <div className="feature-card card">
            <div className="feature-icon">🔔</div>
            <h3>Price Alerts</h3>
            <p>Set alerts for when a coin goes above or below your target price.</p>
          </div>
          <div className="feature-card card">
            <div className="feature-icon">⭐</div>
            <h3>Watchlist</h3>
            <p>Save coins you're interested in and monitor them all in one place.</p>
          </div>
          <div className="feature-card card">
            <div className="feature-icon">📋</div>
            <h3>Transaction History</h3>
            <p>Full log of every buy, sell, deposit and withdrawal with timestamps.</p>
          </div>
        </div>
      </section>

    </div>
  );
}