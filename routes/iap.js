const express = require('express');
const router = express.Router();
const { getDb, saveDb } = require('../db/database');
const authMiddleware = require('../middleware/auth');

// POST /iap/verify - Verify IAP receipt and unlock
router.post('/verify', authMiddleware, async (req, res) => {
  try {
    const { receiptData } = req.body;
    
    if (!receiptData) {
      return res.status(400).json({ error: 'receiptData is required' });
    }
    
    // Simple mode: just mark user as unlocked
    // In production, you would verify with App Store Server API
    const db = await getDb();
    const now = new Date().toISOString();
    
    const result = db.exec('SELECT * FROM users WHERE id = ?', [req.user.userId]);
    
    if (!result || result.length === 0 || result[0].values.length === 0) {
      db.close();
      return res.status(404).json({ error: 'User not found' });
    }
    
    const cols = result[0].columns;
    const user = {};
    cols.forEach((col, i) => user[col] = result[0].values[0][i]);
    
    if (user.is_unlocked) {
      db.close();
      return res.json({ 
        success: true, 
        message: 'Already unlocked',
        is_unlocked: true 
      });
    }
    
    // Update user to unlocked
    db.run('UPDATE users SET is_unlocked = 1, updated_at = ? WHERE id = ?', [now, req.user.userId]);
    saveDb();
    db.close();
    
    res.json({ 
      success: true, 
      message: 'Unlocked successfully',
      is_unlocked: true 
    });
  } catch (err) {
    console.error('IAP verify error:', err);
    res.status(500).json({ error: 'Failed to verify receipt' });
  }
});

module.exports = router;
