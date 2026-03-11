import { useState, useCallback } from 'react'
import ConnectScreen from './components/ConnectScreen.jsx'
import Dashboard from './components/Dashboard.jsx'

const INITIAL_DATA = {
  accounts: [],
  transactions: [],
  investments: { holdings: [], securities: [] },
  liabilities: { credit: [], mortgage: [], student: [] },
}

export default function App() {
  const [screen, setScreen] = useState('connect') // 'connect' | 'loading' | 'dashboard'
  const [data, setData] = useState(INITIAL_DATA)
  const [error, setError] = useState(null)

  const fetchAllData = useCallback(async () => {
    setScreen('loading')
    setError(null)
    try {
      const [accountsRes, txRes, invRes, liabRes] = await Promise.all([
        fetch('/api/accounts').then(r => r.json()),
        fetch('/api/transactions').then(r => r.json()),
        fetch('/api/investments').then(r => r.json()),
        fetch('/api/liabilities').then(r => r.json()),
      ])
      setData({
        accounts: accountsRes.accounts || [],
        transactions: txRes.transactions || [],
        investments: invRes,
        liabilities: liabRes.liabilities || INITIAL_DATA.liabilities,
      })
      setScreen('dashboard')
    } catch (err) {
      setError('Failed to load financial data. Is the server running?')
      setScreen('connect')
    }
  }, [])

  const handleConnectSuccess = useCallback(async (publicToken) => {
    try {
      await fetch('/api/exchange_public_token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ public_token: publicToken }),
      })
      await fetchAllData()
    } catch (err) {
      setError('Failed to connect account. Please try again.')
    }
  }, [fetchAllData])

  const handleAddAccount = useCallback(async (publicToken) => {
    await handleConnectSuccess(publicToken)
  }, [handleConnectSuccess])

  if (screen === 'loading') {
    return (
      <div className="app-loading">
        <div className="spinner" style={{ width: 36, height: 36 }} />
        <p>Loading your financial data…</p>
      </div>
    )
  }

  if (screen === 'connect') {
    return (
      <ConnectScreen
        onSuccess={handleConnectSuccess}
        error={error}
      />
    )
  }

  return (
    <Dashboard
      data={data}
      onAddAccount={handleAddAccount}
      onRefresh={fetchAllData}
    />
  )
}
