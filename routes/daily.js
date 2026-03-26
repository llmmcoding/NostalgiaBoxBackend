const express = require('express');
const router = express.Router();
const { getDb } = require('../db/database');

function rowToObj(columns, values) {
  const obj = {};
  columns.forEach((col, i) => obj[col] = values[i]);
  return obj;
}

// GET /content/daily - Get daily nostalgia content
router.get('/daily', async (req, res) => {
  try {
    const { date } = req.query;
    
    let targetDate;
    if (date) {
      targetDate = date;
    } else {
      targetDate = new Date().toISOString().split('T')[0];
    }
    
    const db = await getDb();
    const result = db.exec('SELECT * FROM daily_content WHERE date = ?', [targetDate]);
    db.close();
    
    if (!result || result.length === 0 || result[0].values.length === 0) {
      return res.status(404).json({ error: 'No content for this date' });
    }
    
    const content = rowToObj(result[0].columns, result[0].values[0]);
    
    res.json({
      id: content.id,
      date: content.date,
      title: content.title,
      description: content.description,
      emoji: content.emoji,
      year: content.year,
      created_at: content.created_at
    });
  } catch (err) {
    console.error('Get daily content error:', err);
    res.status(500).json({ error: 'Failed to get daily content' });
  }
});

module.exports = router;
