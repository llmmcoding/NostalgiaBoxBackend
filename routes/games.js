const express = require('express');
const router = express.Router();
const { getDb } = require('../db/database');

function rowsToList(result) {
  if (!result || result.length === 0) return [];
  return result[0].values.map(row => {
    const obj = {};
    result[0].columns.forEach((col, i) => obj[col] = row[i]);
    return obj;
  });
}

// GET /games - Get all games
router.get('/', async (req, res) => {
  try {
    const db = await getDb();
    const result = db.exec('SELECT * FROM games ORDER BY created_at');
    db.close();
    
    const games = rowsToList(result).map(g => ({
      id: g.id,
      title: g.title,
      category: g.category,
      emoji: g.emoji,
      difficulty: g.difficulty,
      description: g.description,
      thumbnail_url: g.thumbnail_url,
      game_url: g.game_url,
      color: g.color,
      is_featured: g.is_featured === 1,
      created_at: g.created_at
    }));
    
    res.json(games);
  } catch (err) {
    console.error('Get games error:', err);
    res.status(500).json({ error: 'Failed to get games' });
  }
});

// GET /games/featured - Get featured games
router.get('/featured', async (req, res) => {
  try {
    const db = await getDb();
    const result = db.exec('SELECT * FROM games WHERE is_featured = 1 ORDER BY created_at');
    db.close();
    
    const games = rowsToList(result).map(g => ({
      id: g.id,
      title: g.title,
      category: g.category,
      emoji: g.emoji,
      difficulty: g.difficulty,
      description: g.description,
      thumbnail_url: g.thumbnail_url,
      game_url: g.game_url,
      color: g.color,
      is_featured: true,
      created_at: g.created_at
    }));
    
    res.json(games);
  } catch (err) {
    console.error('Get featured games error:', err);
    res.status(500).json({ error: 'Failed to get featured games' });
  }
});

// GET /games/:id - Get single game
router.get('/:id', async (req, res) => {
  try {
    const db = await getDb();
    const result = db.exec('SELECT * FROM games WHERE id = ?', [req.params.id]);
    db.close();
    
    if (!result || result.length === 0 || result[0].values.length === 0) {
      return res.status(404).json({ error: 'Game not found' });
    }
    
    const g = rowsToList(result)[0];
    res.json({
      id: g.id,
      title: g.title,
      category: g.category,
      emoji: g.emoji,
      difficulty: g.difficulty,
      description: g.description,
      thumbnail_url: g.thumbnail_url,
      game_url: g.game_url,
      color: g.color,
      is_featured: g.is_featured === 1,
      created_at: g.created_at
    });
  } catch (err) {
    console.error('Get game error:', err);
    res.status(500).json({ error: 'Failed to get game' });
  }
});

module.exports = router;
