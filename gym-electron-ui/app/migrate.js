const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, 'gym.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  console.log('Running migrations...');

  db.run(`CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    start_date TEXT,
    end_date TEXT,
    plan TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER,
    amount REAL,
    date TEXT,
    FOREIGN KEY(member_id) REFERENCES members(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER,
    date TEXT,
    FOREIGN KEY(member_id) REFERENCES members(id)
  )`);

  console.log('Migrations complete.');
});

db.close();
