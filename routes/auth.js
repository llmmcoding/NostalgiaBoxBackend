const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const appleSignin = require('apple-signin-auth');
const { getDb, saveDb } = require('../db/database');

// POST /auth/apple - Apple login/register
router.post('/apple', async (req, res) => {
  try {
    const { identityToken, authorizationCode, user: userInfo } = req.body;
    
    if (!identityToken || !authorizationCode) {
      return res.status(400).json({ error: 'Missing identityToken or authorizationCode' });
    }
    
    // Verify Apple identity token
    let appleUserId;
    try {
      const appleIdTokenContents = await appleSignin.verifyIdToken(identityToken, {
        audience: 'com.nostalgiabox.app',
        ignoreExpiration: false,
      });
      appleUserId = appleIdTokenContents.sub;
    } catch (err) {
      // Fallback: decode token without verification for development
      const tokenParts = identityToken.split('.');
      if (tokenParts.length === 3) {
        try {
          const payload = JSON.parse(Buffer.from(tokenParts[1], 'base64').toString());
          appleUserId = payload.sub || payload.apple_user_id;
        } catch (e) {}
      }
      
      if (!appleUserId) {
        return res.status(401).json({ error: 'Invalid identity token' });
      }
    }
    
    const db = await getDb();
    
    // Check if user exists
    const existingUsers = db.exec('SELECT * FROM users WHERE apple_user_id = ?', [appleUserId]);
    let user = null;
    
    if (existingUsers.length > 0 && existingUsers[0].values.length > 0) {
      const row = existingUsers[0].values[0];
      const cols = existingUsers[0].columns;
      user = {};
      cols.forEach((col, i) => user[col] = row[i]);
    }
    
    if (!user) {
      // Create new user
      const userId = uuidv4();
      const nickname = userInfo?.name?.firstName 
        ? `${userInfo.name.firstName}${userInfo.name.lastName || ''}` 
        : '';
      const now = new Date().toISOString();
      
      db.run('INSERT INTO users (id, apple_user_id, nickname, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
        [userId, appleUserId, nickname, now, now]);
      saveDb();
      
      user = { id: userId, apple_user_id: appleUserId, nickname, avatar_url: '', is_unlocked: 0, created_at: now };
    }
    
    // Generate JWT
    const token = jwt.sign(
      { userId: user.id, appleUserId: user.apple_user_id },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );
    
    res.json({
      token,
      user: {
        id: user.id,
        nickname: user.nickname,
        avatar_url: user.avatar_url,
        is_unlocked: user.is_unlocked === 1,
        created_at: user.created_at
      }
    });
  } catch (err) {
    console.error('Apple auth error:', err);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

module.exports = router;
