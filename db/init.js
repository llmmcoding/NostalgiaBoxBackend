const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const games = require('../seed/games');

const dbPath = path.join(__dirname, 'database.sqlite');

async function initDb() {
  const SQL = await initSqlJs();
  
  // Load existing database or create new one
  let db;
  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      apple_user_id TEXT UNIQUE NOT NULL,
      nickname TEXT DEFAULT '',
      avatar_url TEXT DEFAULT '',
      is_unlocked INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS games (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      emoji TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      description TEXT DEFAULT '',
      thumbnail_url TEXT DEFAULT '',
      game_url TEXT DEFAULT '',
      color TEXT DEFAULT '#FF6B6B',
      is_featured INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS user_progress (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      game_id TEXT NOT NULL,
      progress TEXT DEFAULT '{}',
      completed INTEGER DEFAULT 0,
      completed_at TEXT,
      last_played_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (game_id) REFERENCES games(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS daily_content (
      id TEXT PRIMARY KEY,
      date TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      emoji TEXT DEFAULT '📅',
      year INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);

  // Seed games
  for (const game of games) {
    db.run(`
      INSERT OR IGNORE INTO games (id, title, category, emoji, difficulty, description, thumbnail_url, game_url, color, is_featured)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [game.id, game.title, game.category, game.emoji, game.difficulty, game.description, game.thumbnail_url, game.game_url, game.color, game.is_featured]);
  }

  // Generate daily content for last 30 days
  const today = new Date();
  const nostalgiaEvents = [
    { title: 'FC红白机发售', description: '1983年7月15日，任天堂FC红白机在日本发售，开启了游戏机时代', emoji: '🎮', year: 1983 },
    { title: '《超级马里奥兄弟》发布', description: '1985年9月13日，超级马里奥兄弟正式发布，成为游戏史上的传奇', emoji: '🍄', year: 1985 },
    { title: 'Game Boy诞生', description: '1989年4月21日，任天堂Game Boy掌机发布，陪伴无数人度过童年', emoji: '🕹️', year: 1989 },
    { title: '《俄罗斯方块》登陆Game Boy', description: '1989年，俄罗斯方块在Game Boy上发售，成为最畅销的游戏之一', emoji: '🧱', year: 1989 },
    { title: '《塞尔达传说》初代发售', description: '1986年2月21日，塞尔达传说初代发售，开创了动作冒险游戏新时代', emoji: '🗡️', year: 1986 },
    { title: 'FC游戏《魂斗罗》发售', description: '1987年，魂斗罗发售，无数玩家难忘的经典射击游戏', emoji: '💪', year: 1987 },
    { title: '《勇者斗恶龙》初代发售', description: '1986年5月27日，勇者斗恶龙初代发售，日本RPG的起点', emoji: '🐉', year: 1986 },
    { title: '《吞食天地》发售', description: '1989年，吞食天地发售，三国志系列游戏的经典之作', emoji: '📜', year: 1989 },
    { title: 'Game Boy Color发布', description: '1998年10月21日，Game Boy Color发布，掌机进入彩色时代', emoji: '🌈', year: 1998 },
    { title: '《口袋妖怪》红绿版发售', description: '1996年2月27日，宝可梦红绿版在日本发售，掀起全球热潮', emoji: '⚡', year: 1996 },
    { title: 'FC《双截龙》发售', description: '1987年，双截龙发售，经典横版格斗游戏', emoji: '🥊', year: 1987 },
    { title: '《冒险岛》发售', description: '1986年，冒险岛发售，滑雪类游戏的经典代表', emoji: '⛷️', year: 1986 },
    { title: '《沙罗曼蛇》发售', description: '1988年，沙罗曼蛇发售，横向射击游戏的巅峰之作', emoji: '🚀', year: 1988 },
    { title: 'FC《忍者神龟》发售', description: '1989年，忍者神龟街机游戏移植FC平台，风靡一时', emoji: '🐢', year: 1989 },
    { title: '《星际争霸》发布', description: '1998年3月31日，星际争霸正式发布，即时战略游戏巅峰', emoji: '⭐', year: 1998 },
    { title: 'PlayStation发布', description: '1994年12月3日，索尼PlayStation在日本发售，开启3D游戏时代', emoji: '🎯', year: 1994 },
    { title: '《最终幻想7》发售', description: '1997年1月31日，最终幻想7发售，RPG游戏的里程碑', emoji: '⚔️', year: 1997 },
    { title: 'N64主机发售', description: '1996年6月23日，任天堂N64发售，3D游戏时代的先驱', emoji: '🕹️', year: 1996 },
    { title: '《恶魔城月下夜想曲》发售', description: '1997年3月20日，恶魔城月下夜想曲发售，银河战士类游戏的巅峰', emoji: '🧛', year: 1997 },
    { title: 'GameCube发售', description: '2001年9月14日，任天堂GameCube发售', emoji: '📀', year: 2001 },
    { title: '《生化危机2》发售', description: '1998年1月28日，生化危机2发售，恐怖生存游戏经典', emoji: '🧟', year: 1998 },
    { title: '《实况足球》初代发售', description: '1995年7月，实况足球初代发售，足球游戏的传奇起点', emoji: '⚽', year: 1995 },
    { title: '《拳皇97》发售', description: '1997年7月28日，拳皇97发售，格斗游戏的集大成之作', emoji: '🔥', year: 1997 },
    { title: '《合金装备》初代发售', description: '1998年8月24日，合金装备发售，潜行游戏的鼻祖', emoji: '🕶️', year: 1998 },
    { title: '《寂静岭》发售', description: '1999年1月，寂静岭发售，心理恐怖游戏的标杆', emoji: '🌫️', year: 1999 },
    { title: '《幻想水浒传》发售', description: '1995年12月15日，幻想水浒传发售，水浒传题材RPG经典', emoji: '📯', year: 1995 },
    { title: '《恐龙危机》发售', description: '1999年3月，恐龙危机发售，恐龙题材生存恐怖游戏', emoji: '🦖', year: 1999 },
    { title: '《GT赛车》发售', description: '1997年12月23日，GT赛车发售，最真实的赛车模拟游戏', emoji: '🏎️', year: 1997 },
    { title: '《女神异闻录》发售', description: '1996年9月20日，女神异闻录初代发售，ATLUS经典RPG', emoji: '🎭', year: 1996 },
    { title: '《月华剑士》发售', description: '1997年，侍魂晓月华剑士发售，SNK剑道格斗巅峰', emoji: '🌙', year: 1997 }
  ];

  for (let i = 0; i < 30; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    
    const event = nostalgiaEvents[i % nostalgiaEvents.length];
    const yearsAgo = i % 10;
    const adjustedYear = event.year - yearsAgo;
    
    db.run(`
      INSERT OR IGNORE INTO daily_content (id, date, title, description, emoji, year)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [uuidv4(), dateStr, event.title, event.description, event.emoji, adjustedYear]);
  }

  // Save database to file
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(dbPath, buffer);

  console.log('Database initialized successfully!');
  console.log(`- ${games.length} games seeded`);
  console.log(`- 30 daily content entries created`);

  db.close();
}

initDb().catch(err => {
  console.error('Database init error:', err);
  process.exit(1);
});
