import { useState, useEffect, useCallback } from 'react'
import { io } from 'socket.io-client'
import { getExpenses, addExpense, deleteExpense, getSummary, exportExcel } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16']
const CATEGORIES = ['Food', 'Transport', 'Shopping', 'Entertainment', 'Health', 'Education', 'Bills', 'Other']

const inp = { padding: '9px 12px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '14px', outline: 'none', background: '#fff' }

export default function Dashboard() {
  const { user, logout } = useAuth()
  const [expenses, setExpenses] = useState([])
  const [summary, setSummary] = useState({ totalIncome: 0, totalExpense: 0, balance: 0, byCategory: {} })
  const [form, setForm] = useState({ title: '', amount: '', category: 'Food', type: 'expense', note: '' })
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState({ category: '', type: '' })

  const fetchAll = useCallback(async () => {
    const [expRes, sumRes] = await Promise.all([getExpenses(filter), getSummary()])
    setExpenses(expRes.data)
    setSummary(sumRes.data)
  }, [filter])

  useEffect(() => { fetchAll() }, [fetchAll])

  useEffect(() => {
    const socket = io('/', { path: '/socket.io' })
    socket.on('expense:new', () => fetchAll())
    socket.on('expense:deleted', () => fetchAll())
    return () => socket.disconnect()
  }, [fetchAll])

  async function handleAdd() {
    if (!form.title || !form.amount) return
    setLoading(true)
    try {
      await addExpense({ ...form, amount: parseFloat(form.amount) })
      setForm({ title: '', amount: '', category: 'Food', type: 'expense', note: '' })
    } finally { setLoading(false) }
  }

  async function handleDelete(id) {
    await deleteExpense(id)
  }

  async function handleExport() {
    const res = await exportExcel()
    const url = URL.createObjectURL(new Blob([res.data]))
    const a = document.createElement('a'); a.href = url; a.download = 'expenses.xlsx'; a.click()
  }

  const chartData = Object.entries(summary.byCategory).map(([name, value]) => ({ name, value }))

  return (
    <div style={{ minHeight: '100vh', background: '#f0f2f5' }}>
      {/* Navbar */}
      <nav style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '0 2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '60px' }}>
        <span style={{ fontWeight: 700, fontSize: '18px', color: '#6366f1' }}>💰 ExpenseTracker</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '14px', color: '#6b7280' }}>Hi, {user?.name}</span>
          <button onClick={logout} style={{ background: '#fee2e2', color: '#991b1b', padding: '7px 14px', fontSize: '13px' }}>Logout</button>
        </div>
      </nav>

      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '2rem 1.5rem' }}>
        {/* Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
          {[
            { label: 'Total Income', value: summary.totalIncome, color: '#10b981' },
            { label: 'Total Expense', value: summary.totalExpense, color: '#ef4444' },
            { label: 'Balance', value: summary.balance, color: summary.balance >= 0 ? '#6366f1' : '#ef4444' },
          ].map(c => (
            <div key={c.label} style={{ background: '#fff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e5e7eb' }}>
              <p style={{ fontSize: '13px', color: '#6b7280', marginBottom: '6px' }}>{c.label}</p>
              <p style={{ fontSize: '24px', fontWeight: 700, color: c.color }}>₹{c.value.toLocaleString()}</p>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '1.5rem' }}>
          {/* Left */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Add form */}
            <div style={{ background: '#fff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e5e7eb' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '1rem' }}>Add Transaction</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
                <input style={{ ...inp, gridColumn: '1/-1' }} placeholder="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
                <input style={inp} placeholder="Amount" type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} />
                <select style={inp} value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
                <select style={inp} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
                <input style={inp} placeholder="Note (optional)" value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} />
              </div>
              <button onClick={handleAdd} disabled={loading} style={{ background: '#6366f1', color: '#fff', width: '100%', padding: '10px', borderRadius: '8px', marginTop: '4px' }}>
                {loading ? 'Adding...' : '+ Add Transaction'}
              </button>
            </div>

            {/* Filters */}
            <div style={{ background: '#fff', borderRadius: '12px', padding: '1rem 1.25rem', border: '1px solid #e5e7eb', display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <select style={{ ...inp, fontSize: '13px' }} value={filter.type} onChange={e => setFilter({ ...filter, type: e.target.value })}>
                <option value="">All Types</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
              <select style={{ ...inp, fontSize: '13px' }} value={filter.category} onChange={e => setFilter({ ...filter, category: e.target.value })}>
                <option value="">All Categories</option>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
              <button onClick={handleExport} style={{ background: '#10b981', color: '#fff', padding: '9px 16px', fontSize: '13px', marginLeft: 'auto' }}>
                Export Excel
              </button>
            </div>

            {/* Expense list */}
            <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', overflow: 'hidden' }}>
              {expenses.length === 0 && (
                <p style={{ textAlign: 'center', padding: '3rem', color: '#9ca3af' }}>No transactions yet</p>
              )}
              {expenses.map(e => (
                <div key={e._id} style={{ display: 'flex', alignItems: 'center', padding: '12px 1.25rem', borderBottom: '1px solid #f3f4f6', gap: '12px' }}>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: '14px', fontWeight: 500 }}>{e.title}</p>
                    <p style={{ fontSize: '12px', color: '#9ca3af' }}>{e.category} · {new Date(e.date).toLocaleDateString()}</p>
                  </div>
                  <span style={{ fontWeight: 600, color: e.type === 'income' ? '#10b981' : '#ef4444', fontSize: '15px' }}>
                    {e.type === 'income' ? '+' : '-'}₹{e.amount.toLocaleString()}
                  </span>
                  <button onClick={() => handleDelete(e._id)} style={{ background: '#fee2e2', color: '#991b1b', padding: '5px 10px', fontSize: '12px' }}>✕</button>
                </div>
              ))}
            </div>
          </div>

          {/* Right - Chart */}
          <div style={{ background: '#fff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e5e7eb', height: 'fit-content' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '1rem' }}>Expense by Category</h3>
            {chartData.length === 0 ? (
              <p style={{ color: '#9ca3af', fontSize: '13px', textAlign: 'center', padding: '2rem 0' }}>No expense data</p>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={chartData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} dataKey="value">
                      {chartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => `₹${v.toLocaleString()}`} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '1rem' }}>
                  {chartData.map((d, i) => (
                    <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                      <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: COLORS[i % COLORS.length], flexShrink: 0 }} />
                      <span style={{ flex: 1, color: '#374151' }}>{d.name}</span>
                      <span style={{ fontWeight: 500 }}>₹{d.value.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
