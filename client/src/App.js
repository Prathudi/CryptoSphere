import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider }  from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import Navbar       from './components/layout/Navbar';
import PrivateRoute from './components/common/PrivateRoute';

import Home         from './pages/Home';
import Login        from './pages/Login';
import Register     from './pages/Register';
import Market       from './pages/Market';
import CoinDetail   from './pages/CoinDetail';
import Portfolio    from './pages/Portfolio';
import Wallet       from './pages/Wallet';
import Transactions from './pages/Transactions';
import Watchlist    from './pages/Watchlist';
import Alerts       from './pages/Alerts';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Navbar />
          <Routes>
            <Route path="/"          element={<Home />} />
            <Route path="/login"     element={<Login />} />
            <Route path="/register"  element={<Register />} />
            <Route path="/market"    element={<Market />} />
            <Route path="/coin/:id"  element={<CoinDetail />} />
            <Route path="/portfolio"    element={<PrivateRoute><Portfolio /></PrivateRoute>} />
            <Route path="/wallet"       element={<PrivateRoute><Wallet /></PrivateRoute>} />
            <Route path="/transactions" element={<PrivateRoute><Transactions /></PrivateRoute>} />
            <Route path="/watchlist"    element={<PrivateRoute><Watchlist /></PrivateRoute>} />
            <Route path="/alerts"       element={<PrivateRoute><Alerts /></PrivateRoute>} />
          </Routes>
          <ToastContainer position="bottom-right" theme="colored" autoClose={3000} />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}