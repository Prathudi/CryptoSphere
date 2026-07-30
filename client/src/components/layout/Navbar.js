import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth }  from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import './Navbar.css';

export default function Navbar() {
  const { user, logout }       = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => { logout(); navigate('/login'); };
  const isActive = (path) => location.pathname === path ? 'active' : '';

  return (
    <nav className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="nav-logo">💎 CryptoSphere</Link>

        <div className="nav-links">
          <Link to="/market" className={isActive('/market')}>Market</Link>
          {user && <>
            <Link to="/portfolio"    className={isActive('/portfolio')}>Portfolio</Link>
            <Link to="/wallet"       className={isActive('/wallet')}>Wallet</Link>
            <Link to="/transactions" className={isActive('/transactions')}>Transactions</Link>
            <Link to="/watchlist"    className={isActive('/watchlist')}>Watchlist</Link>
            <Link to="/alerts"       className={isActive('/alerts')}>Alerts</Link>
          </>}
        </div>

        <div className="nav-actions">
          <button className="theme-btn" onClick={toggleTheme}>
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          {user ? (
            <div className="nav-user">
              <span className="nav-avatar">{user.username.charAt(0).toUpperCase()}</span>
              <span className="nav-username">{user.username}</span>
              <button className="btn btn-outline" onClick={handleLogout}>Logout</button>
            </div>
          ) : (
            <div className="nav-auth">
              <Link to="/login"    className="btn btn-outline">Login</Link>
              <Link to="/register" className="btn btn-primary">Register</Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}