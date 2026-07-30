require('dotenv').config();
const express   = require('express');
const cors      = require('cors');
const rateLimit = require('express-rate-limit');

const app = express();

// app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));

app.use('/api/auth',         require('./routes/auth'));
app.use('/api/coins',        require('./routes/coins'));
app.use('/api/wallet',       require('./routes/wallet'));
app.use('/api/portfolio',    require('./routes/portfolio'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/watchlist',    require('./routes/watchlist'));
app.use('/api/alerts',       require('./routes/alerts'));
app.use('/api/behavior',     require('./routes/behaviorCheck'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));