const express = require('express');
const router  = express.Router();
const pool    = require('../config/db');
const protect = require('../middleware/auth');

// ─── Rule Engine ──────────────────────────────────────────────────────────────

const rules = {

  panicSell: (tradeType, coinId, buyPrice, currentPrice, transactions) => {
    if (tradeType !== 'sell') return null;
    const loss = ((currentPrice - buyPrice) / buyPrice) * 100;
    if (loss >= 0) return null;

    const lastBuy = transactions
      .filter(t => t.type === 'buy' && t.coin_id === coinId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];

    if (!lastBuy) return null;

    const hoursHeld = (Date.now() - new Date(lastBuy.created_at)) / (1000 * 60 * 60);
    if (hoursHeld > 48) return null;

    return {
      type:        'panic_sell',
      severity:    'high',
      score:       -25,
      hoursHeld:   Math.round(hoursHeld),
      lossPercent: Math.abs(loss).toFixed(2),
    };
  },

  fomoBuy: (tradeType, change24h) => {
    if (tradeType !== 'buy') return null;
    if (change24h < 10) return null;
    return {
      type:      'fomo_buy',
      severity:  'medium',
      score:     -20,
      change24h: change24h.toFixed(2),
    };
  },

  overtrading: (transactions) => {
    const last24h = transactions.filter(t => {
      const hrs = (Date.now() - new Date(t.created_at)) / (1000 * 60 * 60);
      return hrs <= 24 && (t.type === 'buy' || t.type === 'sell');
    });
    if (last24h.length <= 5) return null;

    const totalTrades = transactions.filter(t => t.type === 'buy' || t.type === 'sell').length;
    const firstTrade  = transactions[transactions.length - 1];
    const daysSince   = firstTrade
      ? Math.max(1, (Date.now() - new Date(firstTrade.created_at)) / (1000 * 60 * 60 * 24))
      : 1;
    const avgDaily = (totalTrades / daysSince).toFixed(1);

    return {
      type:        'overtrading',
      severity:    'medium',
      score:       -20,
      tradesCount: last24h.length,
      avgDaily,
    };
  },

  concentration: (tradeType, coinId, tradeTotal, portfolioValue, coinCurrentValue) => {
    if (tradeType !== 'buy') return null;
    const newCoinValue  = coinCurrentValue + tradeTotal;
    const newTotalValue = portfolioValue + tradeTotal;
    const concentration = (newCoinValue / newTotalValue) * 100;
    if (concentration < 60) return null;
    return {
      type:          'concentration',
      severity:      'medium',
      score:         -20,
      concentration: concentration.toFixed(1),
    };
  },

  revengeTrading: (transactions) => {
    const recentLoss = transactions.find(t => {
      const hrs = (Date.now() - new Date(t.created_at)) / (1000 * 60 * 60);
      // realized_pnl is stored on every sell: (sell price - avg buy price) * quantity.
      return t.type === 'sell' && hrs <= 2 && parseFloat(t.realized_pnl) < 0;
    });
    if (!recentLoss) return null;
    const hoursAgo = ((Date.now() - new Date(recentLoss.created_at)) / (1000 * 60 * 60)).toFixed(1);
    return {
      type:      'revenge_trading',
      severity:  'high',
      score:     -15,
      hoursAgo,
    };
  },
};

// ─── Template Engine ──────────────────────────────────────────────────────────

const generateMessage = (trigger, coinName, symbol) => {
  const messages = {

    panic_sell: (t) =>
      `You bought ${coinName} (${symbol.toUpperCase()}) ${t.hoursHeld} hour${t.hoursHeld !== 1 ? 's' : ''} ago and are about to sell at a ${t.lossPercent}% loss. Short-term price drops are common in crypto — ask yourself if your original reason for buying has actually changed, or if you are reacting to the number.`,

    fomo_buy: (t) =>
      `${coinName} is up ${t.change24h}% in the last 24 hours. You are buying after a significant rally. Prices often retrace after sharp spikes — make sure this decision is based on your strategy, not the excitement of the move.`,

    overtrading: (t) =>
      `You have made ${t.tradesCount} trades in the last 24 hours. Your usual daily average is ${t.avgDaily} trades. High frequency trading increases your exposure to impulsive decisions. Consider whether each trade has a clear reason behind it.`,

    concentration: (t) =>
      `After this trade, ${t.concentration}% of your portfolio will be in a single asset. High concentration means a single bad move can significantly impact your entire portfolio. Consider whether this level of risk matches your strategy.`,

    revenge_trading: (t) =>
      `You experienced a loss ${t.hoursAgo} hour${parseFloat(t.hoursAgo) !== 1 ? 's' : ''} ago and are making another trade shortly after. Decisions made right after a loss are often driven by emotion rather than logic. Make sure this trade has a clear rationale.`,
  };

  return messages[trigger.type] ? messages[trigger.type](trigger) : null;
};

// ─── Routes ───────────────────────────────────────────────────────────────────

router.post('/check', protect, async (req, res) => {
  try {
    const {
      tradeType,
      coinId,
      coinName,
      symbol,
      quantity,
      currentPrice,
      change24h,
      portfolioValue,
      coinCurrentValue,
    } = req.body;

    // These numbers only drive the warning text, but still make sure they are sane.
    if (!['buy', 'sell'].includes(tradeType) ||
        !Number.isFinite(Number(quantity)) || Number(quantity) <= 0 ||
        !Number.isFinite(Number(currentPrice)) || Number(currentPrice) <= 0) {
      return res.status(400).json({ message: 'Invalid trade details' });
    }

    const txResult = await pool.query(
      'SELECT * FROM transactions WHERE user_id=$1 ORDER BY created_at DESC',
      [req.user.id]
    );
    const transactions = txResult.rows;
    const tradeTotal   = Number(quantity) * Number(currentPrice);

    // The average buy price comes from the database, not from the browser.
    const holding = await pool.query(
      'SELECT avg_buy_price FROM portfolios WHERE user_id=$1 AND coin_id=$2',
      [req.user.id, coinId]
    );
    const avgBuyPrice = holding.rows.length ? parseFloat(holding.rows[0].avg_buy_price) : null;

    const triggered = [
      rules.panicSell(tradeType, coinId, avgBuyPrice || currentPrice, currentPrice, transactions),
      rules.fomoBuy(tradeType, Number(change24h) || 0),
      rules.overtrading(transactions),
      rules.concentration(tradeType, coinId, tradeTotal, Number(portfolioValue) || 0, Number(coinCurrentValue) || 0),
      rules.revengeTrading(transactions),
    ].filter(Boolean);

    const totalDeduction = triggered.reduce((sum, t) => sum + Math.abs(t.score), 0);
    const behaviorScore  = Math.max(0, 100 - totalDeduction);
    const scoreLevel     =
      behaviorScore >= 80 ? 'Low'      :
      behaviorScore >= 60 ? 'Medium'   :
      behaviorScore >= 40 ? 'High'     : 'Very High';

    const warnings = triggered.map(trigger => ({
      ...trigger,
      message: generateMessage(trigger, coinName, symbol),
    }));

    res.json({ safe: triggered.length === 0, behaviorScore, scoreLevel, warnings, tradeType, coinName, symbol });

  } catch (err) {
    console.error('Behavior check error:', err);
    res.status(500).json({ message: 'Behavior check failed' });
  }
});

router.get('/score', protect, async (req, res) => {
  try {
    const txResult = await pool.query(
      'SELECT * FROM transactions WHERE user_id=$1 ORDER BY created_at DESC',
      [req.user.id]
    );
    const transactions = txResult.rows;

    if (transactions.length === 0) {
      return res.json({ behaviorScore: 100, scoreLevel: 'Low', breakdown: [], stats: { totalTrades: 0, panicSells: 0, tradesLast24h: 0 } });
    }

    let totalScore = 100;
    let deductions = [];

    const last24h = transactions.filter(t => {
      const hrs = (Date.now() - new Date(t.created_at)) / (1000 * 60 * 60);
      return hrs <= 24 && (t.type === 'buy' || t.type === 'sell');
    });

    if (last24h.length > 5) {
      deductions.push({ label: 'Overtrading', points: -20 });
      totalScore -= 20;
    }

    const buys  = transactions.filter(t => t.type === 'buy');
    const sells = transactions.filter(t => t.type === 'sell');
    let panicSells = 0;

    sells.forEach(sell => {
      const matchBuy = buys.find(b =>
        b.coin_id === sell.coin_id &&
        new Date(b.created_at) < new Date(sell.created_at) &&
        parseFloat(sell.price) < parseFloat(b.price)
      );
      const hrs = matchBuy
        ? (new Date(sell.created_at) - new Date(matchBuy.created_at)) / (1000 * 60 * 60)
        : 999;
      if (matchBuy && hrs < 48) panicSells++;
    });

    if (panicSells > 0) {
      const deduction = Math.min(30, panicSells * 10);
      deductions.push({ label: `Panic sells (${panicSells}x)`, points: -deduction });
      totalScore -= deduction;
    }

    const finalScore = Math.max(0, totalScore);
    const scoreLevel =
      finalScore >= 80 ? 'Low'      :
      finalScore >= 60 ? 'Medium'   :
      finalScore >= 40 ? 'High'     : 'Very High';

    res.json({
      behaviorScore: finalScore,
      scoreLevel,
      breakdown: deductions,
      stats: {
        totalTrades:   transactions.filter(t => t.type === 'buy' || t.type === 'sell').length,
        panicSells,
        tradesLast24h: last24h.length,
      }
    });

  } catch (err) {
    res.status(500).json({ message: 'Score fetch failed' });
  }
});

module.exports = router;