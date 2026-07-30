const express = require('express');
const router  = express.Router();
const pool    = require('../config/db');
const protect = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  const result = await pool.query(
    'SELECT * FROM transactions WHERE user_id=$1 ORDER BY created_at DESC',
    [req.user.id]
  );
  res.json(result.rows);
});

module.exports = router;