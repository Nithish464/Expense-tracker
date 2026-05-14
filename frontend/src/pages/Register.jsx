import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../services/api'
import { useAuth } from '../context/AuthContext'

const page = { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f2f5' }
const card = { background: '#fff', borderRadius: '16px', padding: '2.5rem', width: '100%', maxWidth: '400px', boxShadow: '0 4px 24px rgba(0,0,0,0.08)' }
const inp = { width: '100%', padding: '10px 14px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '14px', marginBottom: '12px', outline: 'none' }

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login: authLogin } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit() {
    setLoading(true); setError('')
    try {
      const res = await register(form)
      authLogin(res.data)
      navigate('/')
    } catch (e) {
      setError(e.response?.data?.error || 'Registration failed')
    } finally { setLoading(false) }
  }

  return (
    <div style={page}>
      <div style={card}>
        <h1 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '8px' }}>💰 ExpenseTracker</h1>
        <p style={{ color: '#6b7280', marginBottom: '1.5rem', fontSize: '14px' }}>Create your account</p>
        <input style={inp} placeholder="Full Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        <input style={inp} placeholder="Email" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
        <input style={inp} placeholder="Password" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
        {error && <p style={{ color: '#dc2626', fontSize: '13px', marginBottom: '8px' }}>{error}</p>}
        <button onClick={handleSubmit} disabled={loading} style={{ background: '#6366f1', color: '#fff', width: '100%', padding: '12px', borderRadius: '8px' }}>
          {loading ? 'Creating account...' : 'Create Account'}
        </button>
        <p style={{ textAlign: 'center', marginTop: '1rem', fontSize: '14px', color: '#6b7280' }}>
          Have account? <Link to="/login" style={{ color: '#6366f1', fontWeight: 500 }}>Login</Link>
        </p>
      </div>
    </div>
  )
}
