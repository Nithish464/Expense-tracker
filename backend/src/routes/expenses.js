import express from 'express';
import * as XLSX from 'xlsx';
import Expense from '../models/Expense.js';
import { authMiddleware } from '../middleware/auth.js';

export default function expenseRoutes(io) {
  const router = express.Router();
  router.use(authMiddleware);

  router.get('/', async (req, res) => {
    try {
      const { category, type, from, to } = req.query;
      const filter = { user: req.user.id };
      if (category) filter.category = category;
      if (type) filter.type = type;
      if (from || to) {
        filter.date = {};
        if (from) filter.date.$gte = new Date(from);
        if (to) filter.date.$lte = new Date(to);
      }
      const expenses = await Expense.find(filter).sort({ date: -1 });
      res.json(expenses);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/', async (req, res) => {
    try {
      const expense = await Expense.create({ ...req.body, user: req.user.id });
      io.emit('expense:new', expense);
      res.json(expense);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.delete('/:id', async (req, res) => {
    try {
      await Expense.findOneAndDelete({ _id: req.params.id, user: req.user.id });
      io.emit('expense:deleted', req.params.id);
      res.json({ message: 'Deleted' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.get('/export', async (req, res) => {
    try {
      const expenses = await Expense.find({ user: req.user.id }).sort({ date: -1 });
      const data = expenses.map(e => ({
        Title: e.title,
        Amount: e.amount,
        Type: e.type,
        Category: e.category,
        Date: new Date(e.date).toLocaleDateString(),
        Note: e.note,
      }));
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(data);
      XLSX.utils.book_append_sheet(wb, ws, 'Expenses');
      const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      res.setHeader('Content-Disposition', 'attachment; filename=expenses.xlsx');
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.send(buf);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.get('/summary', async (req, res) => {
    try {
      const expenses = await Expense.find({ user: req.user.id });
      const totalIncome = expenses.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0);
      const totalExpense = expenses.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
      const byCategory = {};
      expenses.filter(e => e.type === 'expense').forEach(e => {
        byCategory[e.category] = (byCategory[e.category] || 0) + e.amount;
      });
      res.json({ totalIncome, totalExpense, balance: totalIncome - totalExpense, byCategory });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
}
