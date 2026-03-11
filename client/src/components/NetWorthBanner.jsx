function fmt(n, opts = {}) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
    ...opts,
  }).format(n)
}

export default function NetWorthBanner({ accounts, liabilities, manualAssets }) {
  // Assets: depository + investment balances + manual assets
  const depositoryBalance = accounts
    .filter(a => a.type === 'depository')
    .reduce((s, a) => s + (a.balances?.current ?? 0), 0)

  const investmentBalance = accounts
    .filter(a => a.type === 'investment')
    .reduce((s, a) => s + (a.balances?.current ?? 0), 0)

  const manualTotal = (manualAssets || []).reduce((s, a) => s + (Number(a.value) || 0), 0)

  const totalAssets = depositoryBalance + investmentBalance + manualTotal

  // Liabilities: credit card balances + mortgage + student loans
  const creditBalance = (liabilities.credit || [])
    .reduce((s, c) => s + (c.last_statement_balance ?? 0), 0)
  const mortgageBalance = (liabilities.mortgage || [])
    .reduce((s, m) => s + (m.outstanding_principal_balance ?? 0), 0)
  const studentBalance = (liabilities.student || [])
    .reduce((s, sl) => s + (sl.outstanding_interest_amount ?? 0) + (sl.origination_principal_amount ?? 0), 0)

  // Also sum credit-type account balances
  const creditAccountBalance = accounts
    .filter(a => a.type === 'credit')
    .reduce((s, a) => s + (a.balances?.current ?? 0), 0)

  // Use whichever is larger (Plaid may report differently across products)
  const totalLiabilities = Math.max(creditBalance, creditAccountBalance) + mortgageBalance + studentBalance

  const netWorth = totalAssets - totalLiabilities

  return (
    <div className="networth-banner">
      <div className="networth-main">
        <h2>Net Worth</h2>
        <div className={`networth-value ${netWorth >= 0 ? 'positive' : 'negative'}`}>
          {fmt(netWorth)}
        </div>
      </div>

      <div className="networth-breakdown">
        <div className="item">
          <span className="label">Cash & Savings</span>
          <span className="amount positive">{fmt(depositoryBalance)}</span>
        </div>
        <div className="item">
          <span className="label">Investments</span>
          <span className="amount positive">{fmt(investmentBalance)}</span>
        </div>
        {manualTotal > 0 && (
          <div className="item">
            <span className="label">Manual Assets</span>
            <span className="amount positive">{fmt(manualTotal)}</span>
          </div>
        )}
        <div className="item">
          <span className="label">Liabilities</span>
          <span className="amount negative">−{fmt(totalLiabilities)}</span>
        </div>
        <div className="item">
          <span className="label">Total Assets</span>
          <span className="amount positive">{fmt(totalAssets)}</span>
        </div>
      </div>
    </div>
  )
}
