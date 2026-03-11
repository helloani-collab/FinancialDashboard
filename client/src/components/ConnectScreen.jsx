import { useState, useCallback } from 'react'
import { usePlaidLink } from 'react-plaid-link'

const ACCOUNT_TYPES = [
  { icon: '🏦', label: 'Checking & Savings' },
  { icon: '💳', label: 'Credit Cards' },
  { icon: '📈', label: 'Investments' },
  { icon: '🏠', label: 'Mortgages' },
  { icon: '🎓', label: 'Student Loans' },
  { icon: '🚗', label: 'Auto Loans' },
]

function PlaidButton({ onSuccess }) {
  const [linkToken, setLinkToken] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const fetchLinkToken = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/create_link_token', { method: 'POST' })
      if (!res.ok) throw new Error('Server error')
      const { link_token } = await res.json()
      setLinkToken(link_token)
    } catch (err) {
      setError('Could not reach server. Make sure the backend is running on :3001')
      setLoading(false)
    }
  }, [])

  const { open, ready } = usePlaidLink({
    token: linkToken,
    onSuccess: (publicToken) => {
      setLinkToken(null)
      setLoading(false)
      onSuccess(publicToken)
    },
    onExit: () => {
      setLinkToken(null)
      setLoading(false)
    },
  })

  // Auto-open Plaid Link once token is ready
  const handleClick = useCallback(async () => {
    if (linkToken && ready) {
      open()
    } else {
      await fetchLinkToken()
    }
  }, [linkToken, ready, open, fetchLinkToken])

  // Open automatically when token arrives
  if (linkToken && ready) {
    open()
  }

  return (
    <>
      <button
        className="btn btn-primary connect-btn"
        onClick={handleClick}
        disabled={loading}
      >
        {loading ? <><span className="spinner" /> Connecting…</> : '🔗 Connect Your Accounts'}
      </button>
      {error && <div className="error-banner" style={{ marginTop: 12 }}>{error}</div>}
    </>
  )
}

export default function ConnectScreen({ onSuccess, error }) {
  return (
    <div className="connect-screen">
      <div className="connect-hero">
        <div className="logo">💰</div>
        <h1>Your Complete Financial Picture</h1>
        <p>Connect all your accounts in seconds and get instant insights into your net worth, spending, and investments.</p>
      </div>

      <div className="account-types">
        {ACCOUNT_TYPES.map(({ icon, label }) => (
          <div key={label} className="account-type-chip">
            <span className="icon">{icon}</span>
            <span>{label}</span>
          </div>
        ))}
      </div>

      <div className="card connect-card">
        <h2>Get Started</h2>
        <p>Securely connect via Plaid — the same technology used by leading financial apps.</p>
        <PlaidButton onSuccess={onSuccess} />

        <div className="sandbox-tip">
          <strong>Using Plaid sandbox?</strong> Use credentials:<br />
          Username: <code>user_good</code> &nbsp; Password: <code>pass_good</code>
        </div>

        {error && <div className="error-banner" style={{ marginTop: 16 }}>{error}</div>}
      </div>
    </div>
  )
}
