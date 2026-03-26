const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { getDb, saveDb } = require('../db/database');
const authMiddleware = require('../middleware/auth');

function rowToObj(columns, values) {
  const obj = {};
  columns.forEach((col, i) => obj[col] = values[i]);
  return obj;
}

// GET /user/profile - Get current user info
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const result = db.exec('SELECT * FROM users WHERE id = ?', [req.user.userId]);
    db.close();
    
    if (result.length === 0 || result[0].values.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const user = rowToObj(result[0].columns, result[0].values[0]);
    
    res.json({
      id: user.id,
      nickname: user.nickname,
      avatar_url: user.avatar_url,
      is_unlocked: user.is_unlocked === 1,
      created_at: user.created_at
    });
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ error: 'Failed to get profile' });
  }
});

// PUT /user/profile - Update user info
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { nickname } = req.body;
    const now = new Date().toISOString();
    
    const db = await getDb();
    db.run('UPDATE users SET nickname = ?, updated_at = ? WHERE id = ?', [nickname || '', now, req.user.userId]);
    saveDb();
    
    const result = db.exec('SELECT * FROM users WHERE id = ?', [req.user.userId]);
    db.close();
    
    if (result.length === 0 || result[0].values.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const user = rowToObj(result[0].columns, result[0].values[0]);
    
    res.json({
      id: user.id,
      nickname: user.nickname,
      avatar_url: user.avatar_url,
      is_unlocked: user.is_unlocked === 1,
      created_at: user.created_at
    });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// GET /user/progress - Get all game progress for current user
router.get('/progress', authMiddleware, async (req, res) => {
  try {
    const db = await getDb();
    const result = db.exec(`
      SELECT up.*, g.title, g.emoji, g.category
      FROM user_progress up
      JOIN games g ON up.game_id = g.id
      WHERE up.user_id = ?
      ORDER BY up.last_played_at DESC
    `, [req.user.userId]);
    db.close();
    
    if (result.length === 0) {
      return res.json([]);
    }
    
    const progress = result[0].values.map(row => {
      const p = rowToObj(result[0].columns, row);
      return {
        id: p.id,
        game_id: p.game_id,
        title: p.title,
        emoji: p.emoji,
        category: p.category,
        progress: JSON.parse(p.progress),
        completed: p.completed === 1,
        completed_at: p.completed_at,
        last_played_at: p.last_played_at
      };
    });
    
    res.json(progress);
  } catch (err) {
    console.error('Get progress error:', err);
    res.status(500).json({ error: 'Failed to get progress' });
  }
});

// POST /user/progress - Save game progress
router.post('/progress', authMiddleware, async (req, res) => {
  try {
    const { gameId, progress, completed } = req.body;
    
    if (!gameId) {
      return res.status(400).json({ error: 'gameId is required' });
    }
    
    const db = await getDb();
    const now = new Date().toISOString();
    
    // Check if progress exists
    const existing = db.exec('SELECT * FROM user_progress WHERE user_id = ? AND game_id = ?', [req.user.userId, gameId]);
    
    if (existing.length > 0 && existing[0].values.length > 0) {
      const row = rowToObj(existing[0].columns, existing[0].values[0]);
      const completedAt = completed && !row.completed ? now : row.completed_at;
      
      db.run(`
        UPDATE user_progress 
        SET progress = ?, completed = ?, completed_at = ?, last_played_at = ?
        WHERE user_id = ? AND game_id = ?
      `, [JSON.stringify(progress || {}), completed ? 1 : 0, completedAt, now, req.user.userId, gameId]);
      saveDb();
      
      const updated = db.exec('SELECT * FROM user_progress WHERE user_id = ? AND game_id = ?', [req.user.userId, gameId]);
      db.close();
      
      const p = rowToObj(updated[0].columns, updated[0].values[0]);
      res.json({
        id: p.id,
        game_id: p.game_id,
        progress: JSON.parse(p.progress),
        completed: p.completed === 1,
        completed_at: p.completed_at,
        last_played_at: p.last_played_at
      });
    } else {
      const id = uuidv4();
      const completedAt = completed ? now : null;
      
      db.run(`
        INSERT INTO user_progress (id, user_id, game_id, progress, completed, completed_at, last_played_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [id, req.user.userId, gameId, JSON.stringify(progress || {}), completed ? 1 : 0, completedAt, now]);
      saveDb();
      
      res.json({
        id,
        game_id: gameId,
        progress: progress || {},
        completed: !!completed,
        completed_at: completedAt,
        last_played_at: now
      });
    }
  } catch (err) {
    console.error('Save progress error:', err);
    res.status(500).json({ error: 'Failed to save progress' });
  }
});

module.exports = router;
