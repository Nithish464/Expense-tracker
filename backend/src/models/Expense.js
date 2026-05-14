import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  amount: { type: Number, required: true },
  category: {
    type: String,
    enum: ['Food', 'Transport', 'Shopping', 'Entertainment', 'Health', 'Education', 'Bills', 'Other'],
    default: 'Other'
  },
  type: { type: String, enum: ['income', 'expense'], default: 'expense' },
  date: { type: Date, default: Date.now },
  note: { type: String, default: '' },
}, { timestamps: true });

export default mongoose.model('Expense', expenseSchema);
