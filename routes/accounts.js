// routes/accounts.js
const express = require('express');
const router  = express.Router();
const db      = require('../config/db');

// GET /api/accounts — list all accounts with balances
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, number, owner, type, balance, interest_rate FROM accounts ORDER BY id'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/accounts/:id/transactions — statement for one account
router.get('/:id/transactions', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, type, amount, note, created_at FROM transactions WHERE account_id = ? ORDER BY created_at DESC',
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/accounts/:id/deposit
router.post('/:id/deposit', async (req, res) => {
  const { amount } = req.body;
  if (!amount || amount <= 0) return res.status(400).json({ error: 'Invalid amount' });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('UPDATE accounts SET balance = balance + ? WHERE id = ?', [amount, req.params.id]);
    await conn.query(
      'INSERT INTO transactions (account_id, type, amount) VALUES (?, "deposit", ?)',
      [req.params.id, amount]
    );
    const [[acc]] = await conn.query('SELECT balance FROM accounts WHERE id = ?', [req.params.id]);
    await conn.commit();
    res.json({ success: true, balance: acc.balance });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// POST /api/accounts/:id/withdraw
router.post('/:id/withdraw', async (req, res) => {
  const { amount } = req.body;
  if (!amount || amount <= 0) return res.status(400).json({ error: 'Invalid amount' });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[acc]] = await conn.query('SELECT balance FROM accounts WHERE id = ? FOR UPDATE', [req.params.id]);
    if (acc.balance < amount) {
      await conn.rollback();
      return res.status(400).json({ error: 'Insufficient funds' });
    }
    await conn.query('UPDATE accounts SET balance = balance - ? WHERE id = ?', [amount, req.params.id]);
    await conn.query(
      'INSERT INTO transactions (account_id, type, amount) VALUES (?, "withdraw", ?)',
      [req.params.id, amount]
    );
    const [[updated]] = await conn.query('SELECT balance FROM accounts WHERE id = ?', [req.params.id]);
    await conn.commit();
    res.json({ success: true, balance: updated.balance });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// POST /api/accounts/:id/interest — apply interest (savings only)
router.post('/:id/interest', async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[acc]] = await conn.query(
      'SELECT balance, interest_rate, type FROM accounts WHERE id = ? FOR UPDATE',
      [req.params.id]
    );
    if (acc.type !== 'savings') {
      await conn.rollback();
      return res.status(400).json({ error: 'Only savings accounts earn interest' });
    }
    const interest = parseFloat((acc.balance * acc.interest_rate).toFixed(2));
    await conn.query('UPDATE accounts SET balance = balance + ? WHERE id = ?', [interest, req.params.id]);
    await conn.query(
      'INSERT INTO transactions (account_id, type, amount, note) VALUES (?, "interest", ?, ?)',
      [req.params.id, interest, `${(acc.interest_rate * 100).toFixed(1)}% APY applied`]
    );
    const [[updated]] = await conn.query('SELECT balance FROM accounts WHERE id = ?', [req.params.id]);
    await conn.commit();
    res.json({ success: true, interest, balance: updated.balance });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

module.exports = router;
