import { useMemo } from 'react'

function fmt(n) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(Math.abs(n))
}

function getCategory(tx) {
  const cats = tx.personal_finance_category?.primary || tx.category?.[0] || 'Other'
  const map = {
    'FOOD_AND_DRINK': 'Food and Drink',
    'TRAVEL': 'Travel',
    'GENERAL_MERCHANDISE': 'Shops',
    'ENTERTAINMENT': 'Recreation',
    'MEDICAL': 'Healthcare',
    'TRANSPORTATION': 'Transportation',
    'GENERAL_SERVICES': 'Service',
    'HOME_IMPROVEMENT': 'Shops',
    'PERSONAL_CARE': 'Service',
    'RENT_AND_UTILITIES': 'Service',
    'INCOME': 'Transfer',
    'TRANSFER_IN': 'Transfer',
    'TRANSFER_OUT': 'Transfer',
    'LOAN_PAYMENTS': 'Payment',
    'BANK_FEES': 'Bank Fees',
  }
  return map[cats] || cats
}

export default function InsightCards({ transactions, accounts, liabilities }) {
  const insights = useMemo(() => {
    const cards = []

    // ── Total accounts ──────────────────────────────────────
    if (accounts.length > 0) {
      cards.push({
        icon: '🏦',
        title: `${accounts.length} Accounts Connected`,
        text: `Across ${new Set(accounts.map(a => a.type)).size} account types.`,
      })
    }

    // ── Top spending category (last 30 days) ─────────────────
    const now = new Date()
    const last30 = new Date(now - 30 * 24 * 60 * 60 * 1000)
    const recentTx = transactions.filter(tx => {
      if (tx.amount <= 0) return false
      const date = new Date(tx.date + 'T12:00:00')
      const cat = getCategory(tx)
      return date >= last30 && !['Transfer', 'Payment'].includes(cat)
    })
    const catMap = {}
    let totalSpend30 = 0
    for (const tx of recentTx) {
      const cat = getCategory(tx)
      catMap[cat] = (catMap[cat] || 0) + tx.amount
      totalSpend30 += tx.amount
    }
    const topCat = Object.entries(catMap).sort((a, b) => b[1] - a[1])[0]
    if (topCat) {
      const pct = ((topCat[1] / totalSpend30) * 100).toFixed(0)
      cards.push({
        icon: '📊',
        title: `Top Category: ${topCat[0]}`,
        text: `${pct}% of your last 30 days of spending (${fmt(topCat[1])}).`,
      })
    }

    // ── Monthly spend average ─────────────────────────────────
    if (totalSpend30 > 0) {
      cards.push({
        icon: '💸',
        title: 'Monthly Spending',
        text: `You spent ${fmt(totalSpend30)} in the last 30 days across ${recentTx.length} transactions.`,
      })
    }

    // ── Largest single transaction ────────────────────────────
    if (recentTx.length > 0) {
      const largest = recentTx.reduce((a, b) => (b.amount > a.amount ? b : a), recentTx[0])
      cards.push({
        icon: '💡',
        title: 'Largest Transaction',
        text: `${largest.merchant_name || largest.name} for ${fmt(largest.amount)} on ${new Date(largest.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}.`,
      })
    }

    // ── Credit utilization ────────────────────────────────────
    const creditAccounts = accounts.filter(a => a.type === 'credit')
    if (creditAccounts.length > 0) {
      const totalBalance = creditAccounts.reduce((s, a) => s + (a.balances?.current ?? 0), 0)
      const totalLimit = creditAccounts.reduce((s, a) => s + (a.balances?.limit ?? 0), 0)
      if (totalLimit > 0) {
        const utilPct = ((totalBalance / totalLimit) * 100).toFixed(0)
        const utilNum = Number(utilPct)
        cards.push({
          icon: utilNum > 30 ? '⚠️' : '✅',
          title: `Credit Utilization: ${utilPct}%`,
          text: utilNum > 30
            ? `You're using ${fmt(totalBalance)} of ${fmt(totalLimit)} available credit. Aim for under 30%.`
            : `Healthy credit usage — ${fmt(totalBalance)} of ${fmt(totalLimit)} limit used.`,
        })
      }
    }

    // ── Liabilities summary ───────────────────────────────────
    const mortgages = liabilities?.mortgage || []
    if (mortgages.length > 0) {
      const totalMortgage = mortgages.reduce((s, m) => s + (m.outstanding_principal_balance ?? 0), 0)
      cards.push({
        icon: '🏠',
        title: `Mortgage Balance`,
        text: `Outstanding principal: ${fmt(totalMortgage)} across ${mortgages.length} loan${mortgages.length > 1 ? 's' : ''}.`,
      })
    }

    return cards
  }, [transactions, accounts, liabilities])

  if (insights.length === 0) return null

  return (
    <div className="insight-cards">
      {insights.map((card, i) => (
        <div key={i} className="card insight-card">
          <div className="insight-icon">{card.icon}</div>
          <div className="insight-body">
            <div className="insight-title">{card.title}</div>
            <div className="insight-text">{card.text}</div>
          </div>
        </div>
      ))}
    </div>
  )
}
