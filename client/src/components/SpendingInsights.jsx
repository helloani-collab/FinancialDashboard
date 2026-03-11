import { useState, useMemo } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'

const CATEGORY_COLORS = {
  'Food and Drink':     '#f59e0b',
  'Travel':             '#6366f1',
  'Shops':              '#8b5cf6',
  'Recreation':         '#ec4899',
  'Healthcare':         '#10b981',
  'Transportation':     '#14b8a6',
  'Service':            '#3b82f6',
  'Bank Fees':          '#6b7280',
  'Payment':            '#9ca3af',
  'Transfer':           '#9ca3af',
  'Other':              '#64748b',
}

const EXCLUDED_CATEGORIES = new Set(['Payment', 'Transfer', 'Interest'])

function getCategory(tx) {
  const cats = tx.personal_finance_category?.primary || tx.category?.[0] || 'Other'
  // Normalize Plaid personal finance category names
  const map = {
    'FOOD_AND_DRINK': 'Food and Drink',
    'TRAVEL': 'Travel',
    'GENERAL_MERCHANDISE': 'Shops',
    'ENTERTAINMENT': 'Recreation',
    'MEDICAL': 'Healthcare',
    'TRANSPORTATION': 'Transportation',
    'GENERAL_SERVICES': 'Service',
    'GOVERNMENT_AND_NON_PROFIT': 'Service',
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

function getMonthRange(offset) {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth() - offset, 1)
  const end = new Date(now.getFullYear(), now.getMonth() - offset + 1, 0)
  return { start, end }
}

function fmtDate(str) {
  const d = new Date(str + 'T12:00:00')
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function fmt(n) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(Math.abs(n))
}

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  const { name, value } = payload[0].payload
  return (
    <div style={{
      background: '#1f2937', border: '1px solid #374151',
      borderRadius: 8, padding: '10px 14px', fontSize: 13,
    }}>
      <div style={{ fontWeight: 600, marginBottom: 2 }}>{name}</div>
      <div style={{ color: '#9ca3af' }}>{fmt(value)}</div>
    </div>
  )
}

const MONTH_LABELS = ['This Month', 'Last Month', '2 Months Ago', '3 Months Ago']

export default function SpendingInsights({ transactions }) {
  const [monthOffset, setMonthOffset] = useState(0)
  const [activeCategory, setActiveCategory] = useState(null)

  const { start, end } = getMonthRange(monthOffset)

  // Filter to selected month, exclude income/transfers/credits
  const monthTx = useMemo(() => {
    return transactions.filter(tx => {
      if (tx.amount <= 0) return false // credits/refunds
      const date = new Date(tx.date + 'T12:00:00')
      if (date < start || date > end) return false
      const cat = getCategory(tx)
      return !EXCLUDED_CATEGORIES.has(cat)
    })
  }, [transactions, start, end])

  // Group by category
  const categoryMap = useMemo(() => {
    const map = {}
    for (const tx of monthTx) {
      const cat = getCategory(tx)
      if (!map[cat]) map[cat] = { name: cat, value: 0, transactions: [] }
      map[cat].value += tx.amount
      map[cat].transactions.push(tx)
    }
    return map
  }, [monthTx])

  const chartData = useMemo(() =>
    Object.values(categoryMap).sort((a, b) => b.value - a.value),
    [categoryMap]
  )

  const totalSpend = chartData.reduce((s, c) => s + c.value, 0)

  // Selected category transactions, sorted newest first
  const displayTx = useMemo(() => {
    const pool = activeCategory
      ? (categoryMap[activeCategory]?.transactions || [])
      : monthTx
    return [...pool].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 50)
  }, [activeCategory, categoryMap, monthTx])

  if (transactions.length === 0) {
    return (
      <section className="insights-section">
        <h2>Spending Insights</h2>
        <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-dim)' }}>
          No transactions loaded yet.
        </div>
      </section>
    )
  }

  return (
    <section className="insights-section">
      <h2>Spending Insights</h2>

      <div style={{ marginBottom: 16 }}>
        <div className="month-selector">
          {MONTH_LABELS.map((label, i) => (
            <button
              key={i}
              className={`month-btn ${monthOffset === i ? 'active' : ''}`}
              onClick={() => { setMonthOffset(i); setActiveCategory(null) }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="insights-layout">
        {/* Donut Chart + Category Chips */}
        <div className="card chart-card">
          <div className="chart-title">Spending by Category</div>
          <div className="chart-subtitle">
            Total: {fmt(totalSpend)} · {monthTx.length} transactions
          </div>

          {chartData.length === 0 ? (
            <div className="tx-empty">No spending data for this period.</div>
          ) : (
            <>
              <div className="chart-container">
                <ResponsiveContainer width={280} height={220}>
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={100}
                      paddingAngle={2}
                      dataKey="value"
                      onClick={(entry) => setActiveCategory(
                        activeCategory === entry.name ? null : entry.name
                      )}
                      style={{ cursor: 'pointer' }}
                    >
                      {chartData.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={CATEGORY_COLORS[entry.name] || CATEGORY_COLORS.Other}
                          opacity={!activeCategory || activeCategory === entry.name ? 1 : 0.35}
                          stroke="none"
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="category-chips">
                {chartData.map(cat => {
                  const pct = totalSpend > 0 ? ((cat.value / totalSpend) * 100).toFixed(0) : 0
                  const color = CATEGORY_COLORS[cat.name] || CATEGORY_COLORS.Other
                  const isActive = activeCategory === cat.name
                  return (
                    <button
                      key={cat.name}
                      className={`category-chip ${isActive ? 'active' : ''}`}
                      style={isActive ? { background: color + '33', borderColor: color } : {}}
                      onClick={() => setActiveCategory(isActive ? null : cat.name)}
                    >
                      <span
                        className="chip-dot"
                        style={{ background: color }}
                      />
                      {cat.name} {pct}%
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </div>

        {/* Transaction List */}
        <div className="card transactions-card">
          <div className="tx-header">
            <h3>{activeCategory || 'All Transactions'}</h3>
            <span className="tx-count">{displayTx.length}</span>
          </div>

          {displayTx.length === 0 ? (
            <div className="tx-empty">No transactions for this selection.</div>
          ) : (
            <div className="tx-list">
              {displayTx.map(tx => (
                <div key={tx.transaction_id} className="tx-item">
                  <div className="tx-info">
                    <div className="tx-name">{tx.merchant_name || tx.name}</div>
                    <div className="tx-date">{fmtDate(tx.date)} · {getCategory(tx)}</div>
                  </div>
                  <div className={`tx-amount ${tx.amount > 0 ? 'debit' : 'credit'}`}>
                    {tx.amount > 0 ? '−' : '+'}{fmt(tx.amount)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
