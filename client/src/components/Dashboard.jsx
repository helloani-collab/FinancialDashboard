import { useState } from 'react'
import NetWorthBanner from './NetWorthBanner.jsx'
import AccountsGrid from './AccountsGrid.jsx'
import SpendingInsights from './SpendingInsights.jsx'
import ManualAssets from './ManualAssets.jsx'
import InsightCards from './InsightCards.jsx'
import { usePlaidLink } from 'react-plaid-link'

function AddAccountButton({ onSuccess }) {
  const [linkToken, setLinkToken] = useState(null)
  const [loading, setLoading] = useState(false)

  const fetchToken = async () => {
    setLoading(true)
    const res = await fetch('/api/create_link_token', { method: 'POST' })
    const { link_token } = await res.json()
    setLinkToken(link_token)
    setLoading(false)
  }

  const { open, ready } = usePlaidLink({
    token: linkToken,
    onSuccess: (publicToken) => { setLinkToken(null); onSuccess(publicToken) },
    onExit: () => setLinkToken(null),
  })

  const handleClick = async () => {
    if (linkToken && ready) { open(); return }
    await fetchToken()
  }

  if (linkToken && ready) open()

  return (
    <button className="btn btn-primary" onClick={handleClick} disabled={loading}>
      {loading ? <><span className="spinner" /> …</> : '+ Add Account'}
    </button>
  )
}

export default function Dashboard({ data, onAddAccount, onRefresh }) {
  const { accounts, transactions, investments, liabilities } = data
  const [manualAssets, setManualAssets] = useState(() => {
    try { return JSON.parse(localStorage.getItem('manualAssets') || '[]') } catch { return [] }
  })

  const saveManualAssets = (assets) => {
    setManualAssets(assets)
    localStorage.setItem('manualAssets', JSON.stringify(assets))
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="brand">
          <span>💰</span>
          <span>Financial<span> Dashboard</span></span>
        </div>
        <div className="dashboard-actions">
          <span className="connected-badge">● Live</span>
          <button className="btn btn-ghost" onClick={onRefresh} style={{ padding: '6px 14px', fontSize: 13 }}>
            ↻ Refresh
          </button>
          <AddAccountButton onSuccess={onAddAccount} />
        </div>
      </header>

      <main className="dashboard-content">
        <NetWorthBanner
          accounts={accounts}
          liabilities={liabilities}
          manualAssets={manualAssets}
        />

        <AccountsGrid
          accounts={accounts}
          investments={investments}
          manualAssets={manualAssets}
        />

        <InsightCards
          transactions={transactions}
          accounts={accounts}
          liabilities={liabilities}
        />

        <SpendingInsights transactions={transactions} />

        <ManualAssets
          assets={manualAssets}
          onChange={saveManualAssets}
        />
      </main>
    </div>
  )
}
