function fmt(n) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 0, maximumFractionDigits: 2,
  }).format(n ?? 0)
}

const TYPE_CONFIG = {
  depository: { label: 'Depository',    badge: 'badge-depository', icon: '🏦', group: 0 },
  investment:  { label: 'Investment',    badge: 'badge-investment',  icon: '📈', group: 1 },
  credit:      { label: 'Credit',        badge: 'badge-credit',      icon: '💳', group: 2 },
  loan:        { label: 'Loan',          badge: 'badge-loan',        icon: '📋', group: 3 },
  other:       { label: 'Other',         badge: 'badge-depository',  icon: '💼', group: 4 },
}

function AccountCard({ account }) {
  const config = TYPE_CONFIG[account.type] || TYPE_CONFIG.other
  const balance = account.balances?.current ?? 0
  const isNegative = account.type === 'credit' || account.type === 'loan'

  return (
    <div className="card account-card">
      <div className="account-card-header">
        <div>
          <div className="account-name">{account.name}</div>
          {account.mask && (
            <div className="account-mask">••••{account.mask}</div>
          )}
        </div>
        <span className={`account-type-badge ${config.badge}`}>
          {config.icon} {account.subtype || config.label}
        </span>
      </div>
      <div className={`account-balance ${isNegative ? 'negative' : ''}`}>
        {isNegative && balance > 0 ? `−${fmt(balance)}` : fmt(balance)}
      </div>
      {account.institution_name && (
        <div className="account-institution">{account.institution_name}</div>
      )}
    </div>
  )
}

function ManualAssetCard({ asset }) {
  return (
    <div className="card account-card">
      <div className="account-card-header">
        <div>
          <div className="account-name">{asset.name}</div>
          <div className="account-mask" style={{ textTransform: 'capitalize' }}>{asset.type}</div>
        </div>
        <span className="account-type-badge badge-manual">Manual</span>
      </div>
      <div className="account-balance">{fmt(asset.value)}</div>
    </div>
  )
}

export default function AccountsGrid({ accounts, manualAssets }) {
  const groups = {}
  for (const account of accounts) {
    const type = account.type || 'other'
    if (!groups[type]) groups[type] = []
    groups[type].push(account)
  }

  const sortedTypes = Object.keys(groups).sort((a, b) => {
    const ga = TYPE_CONFIG[a]?.group ?? 99
    const gb = TYPE_CONFIG[b]?.group ?? 99
    return ga - gb
  })

  const hasManual = manualAssets && manualAssets.length > 0

  if (sortedTypes.length === 0 && !hasManual) return null

  return (
    <section className="accounts-section">
      <h2>Accounts</h2>

      {sortedTypes.map(type => (
        <div key={type} className="account-group">
          <div className="account-group-label">
            {TYPE_CONFIG[type]?.icon} {TYPE_CONFIG[type]?.label || type}
            <span style={{ fontWeight: 400, color: 'var(--text-dim)' }}>
              ({groups[type].length})
            </span>
          </div>
          <div className="accounts-grid">
            {groups[type].map(account => (
              <AccountCard key={account.account_id} account={account} />
            ))}
          </div>
        </div>
      ))}

      {hasManual && (
        <div className="account-group">
          <div className="account-group-label">
            🏠 Manual Assets
            <span style={{ fontWeight: 400, color: 'var(--text-dim)' }}>
              ({manualAssets.length})
            </span>
          </div>
          <div className="accounts-grid">
            {manualAssets.map(asset => (
              <ManualAssetCard key={asset.id} asset={asset} />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
