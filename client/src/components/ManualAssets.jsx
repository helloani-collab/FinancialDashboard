import { useState } from 'react'

function fmt(n) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(n ?? 0)
}

const ASSET_TYPES = ['house', 'car', 'jewelry', 'art', 'crypto', 'business', 'other']

export default function ManualAssets({ assets, onChange }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [type, setType] = useState('house')
  const [value, setValue] = useState('')
  const [error, setError] = useState('')

  const handleAdd = () => {
    if (!name.trim()) { setError('Name is required.'); return }
    const numVal = parseFloat(value.replace(/[^0-9.]/g, ''))
    if (!numVal || numVal <= 0) { setError('Enter a valid value.'); return }
    const asset = {
      id: `manual-${Date.now()}`,
      name: name.trim(),
      type,
      value: numVal,
    }
    onChange([...assets, asset])
    setName('')
    setValue('')
    setError('')
  }

  const handleDelete = (id) => {
    onChange(assets.filter(a => a.id !== id))
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleAdd()
  }

  return (
    <section className="manual-assets-section card" style={{ padding: 0 }}>
      <div className="manual-assets-toggle" onClick={() => setOpen(o => !o)}>
        <h2>
          🏠 Manual Assets
          {assets.length > 0 && (
            <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 400 }}>
              — {assets.length} item{assets.length !== 1 ? 's' : ''}, {fmt(assets.reduce((s, a) => s + a.value, 0))}
            </span>
          )}
        </h2>
        <span className={`toggle-arrow ${open ? 'open' : ''}`}>▼</span>
      </div>

      {open && (
        <div className="manual-assets-body">
          <div className="manual-assets-form">
            <div className="form-field">
              <label>Name</label>
              <input
                type="text"
                placeholder="Primary Home"
                value={name}
                onChange={e => { setName(e.target.value); setError('') }}
                onKeyDown={handleKeyDown}
              />
            </div>
            <div className="form-field">
              <label>Type</label>
              <select value={type} onChange={e => setType(e.target.value)}>
                {ASSET_TYPES.map(t => (
                  <option key={t} value={t}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label>Estimated Value ($)</label>
              <input
                type="text"
                placeholder="450000"
                value={value}
                onChange={e => { setValue(e.target.value); setError('') }}
                onKeyDown={handleKeyDown}
              />
            </div>
            <div className="form-field">
              <label>&nbsp;</label>
              <button className="btn btn-primary form-add-btn" onClick={handleAdd}>
                + Add
              </button>
            </div>
          </div>

          {error && <div className="error-banner" style={{ marginBottom: 16 }}>{error}</div>}

          {assets.length === 0 ? (
            <div className="manual-assets-empty">
              No manual assets yet. Add a house, car, or other asset above.
            </div>
          ) : (
            <div className="manual-assets-list">
              {assets.map(asset => (
                <div key={asset.id} className="card manual-asset-item">
                  <div className="manual-asset-info">
                    <div className="manual-asset-name">{asset.name}</div>
                    <div className="manual-asset-type">{asset.type}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="manual-asset-value">{fmt(asset.value)}</div>
                    <button
                      className="manual-asset-delete"
                      onClick={() => handleDelete(asset.id)}
                      title="Remove asset"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
