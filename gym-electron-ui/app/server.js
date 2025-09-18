const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const dbPath = path.join(__dirname, 'gym.db');
const db = new sqlite3.Database(dbPath);

// ensure tables exist by running migrate at start
require('./migrate');

const app = express();
app.use(bodyParser.urlencoded({ extended: false }));
app.use('/static', express.static(path.join(__dirname, 'static')));

// Simple routing and handlers
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'views', 'index.html')));

// Members
app.get('/members', (req, res) => {
  db.all('SELECT * FROM members ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).send('DB error');
    // send simple HTML with rows injected
    const list = rows.map(r => `<tr><td>${r.id}</td><td>${r.name}</td><td>${r.plan||''}</td><td>${r.start_date||''}</td><td>${r.end_date||''}</td><td><a href="/members/${r.id}">View</a></td></tr>`).join('');
    const html = require('fs').readFileSync(path.join(__dirname, 'views', 'members.html'), 'utf8').replace('<!--MEMBERS_ROWS-->', list);
    res.send(html);
  });
});

app.get('/members/new', (req, res) => res.sendFile(path.join(__dirname, 'views', 'new-member.html')));

app.post('/members', (req, res) => {
  const { name, phone, email, plan, start_date, end_date } = req.body;
  db.run('INSERT INTO members (name, phone, email, plan, start_date, end_date) VALUES (?, ?, ?, ?, ?, ?)', [name, phone, email, plan, start_date, end_date], function(err) {
    if (err) return res.status(500).send('Insert error');
    res.redirect('/members');
  });
});

app.get('/members/:id', (req, res) => {
  const id = req.params.id;
  db.get('SELECT * FROM members WHERE id = ?', [id], (err, member) => {
    if (err || !member) return res.status(404).send('Member not found');
    // payments and attendance
    db.all('SELECT * FROM payments WHERE member_id = ? ORDER BY id DESC', [id], (err,payments)=> {
      db.all('SELECT * FROM attendance WHERE member_id = ? ORDER BY id DESC', [id], (err,att)=> {
        let html = require('fs').readFileSync(path.join(__dirname, 'views', 'member-view.html'), 'utf8');
        html = html.replace('{{MEMBER_NAME}}', member.name || '');
        html = html.replace('{{MEMBER_ID}}', member.id);
        const payRows = payments.map(p=>`<li>${p.date} - ₹${p.amount}</li>`).join('') || '<li>No payments</li>';
        const attRows = att.map(a=>`<li>${a.date}</li>`).join('') || '<li>No attendance</li>';
        html = html.replace('<!--PAYMENTS-->', payRows);
        html = html.replace('<!--ATT-->', attRows);
        res.send(html);
      });
    });
  });
});

// Add payment
app.post('/payments', (req, res) => {
  const { member_id, amount, date } = req.body;
  db.run('INSERT INTO payments (member_id, amount, date) VALUES (?, ?, ?)', [member_id, amount, date || new Date().toISOString()], function(err) {
    if (err) return res.status(500).send('Insert error');
    res.redirect('/members/' + member_id);
  });
});

// Check-in (attendance)
app.post('/attendance', (req, res) => {
  const { member_id, date } = req.body;
  db.run('INSERT INTO attendance (member_id, date) VALUES (?, ?)', [member_id, date || new Date().toISOString()], function(err) {
    if (err) return res.status(500).send('Insert error');
    res.redirect('/members/' + member_id);
  });
});

// Payments list page
app.get('/payments', (req, res) => {
  db.all('SELECT p.id, p.amount, p.date, m.name FROM payments p LEFT JOIN members m ON m.id = p.member_id ORDER BY p.id DESC', [], (err, rows) => {
    if (err) return res.status(500).send('DB error');
    const list = rows.map(r=>`<tr><td>${r.id}</td><td>${r.name||'N/A'}</td><td>₹${r.amount}</td><td>${r.date}</td></tr>`).join('');
    const html = require('fs').readFileSync(path.join(__dirname, 'views', 'payments.html'), 'utf8').replace('<!--PAY_ROWS-->', list);
    res.send(html);
  });
});

// Attendance list
app.get('/attendance', (req, res) => {
  db.all('SELECT a.id, a.date, m.name FROM attendance a LEFT JOIN members m ON m.id = a.member_id ORDER BY a.id DESC', [], (err, rows) => {
    if (err) return res.status(500).send('DB error');
    const list = rows.map(r=>`<tr><td>${r.id}</td><td>${r.name||'N/A'}</td><td>${r.date}</td></tr>`).join('');
    const html = require('fs').readFileSync(path.join(__dirname, 'views', 'attendance.html'), 'utf8').replace('<!--ATT_ROWS-->', list);
    res.send(html);
  });
});

// Start server
let serverInstance = null;
function startServer(port = 3000) {
  return new Promise((resolve, reject) => {
    if (serverInstance) return resolve(serverInstance);
    serverInstance = app.listen(port, () => {
      console.log('Server listening on http://localhost:' + port);
      resolve(serverInstance);
    });
  });
}

if (require.main === module) startServer();

module.exports = { startServer };
