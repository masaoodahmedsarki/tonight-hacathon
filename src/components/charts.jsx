export const BarChart = ({ data, dataKey = 'value', labelKey = 'label', height = 160, color = '#2547eb', unit = '' }) => {
  const max = Math.max(1, ...data.map((d) => d[dataKey]))
  return (
    <div className="flex items-end gap-2" style={{ height }}>
      {data.map((d, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
          <span className="text-[10px] font-medium text-slate-500">
            {d[dataKey]}
            {unit}
          </span>
          <div
            className="w-full rounded-t-md transition-all"
            style={{
              height: `${Math.max(4, (d[dataKey] / max) * (height - 40))}px`,
              backgroundColor: d.color || color,
            }}
          />
          <span className="text-[10px] text-slate-500 truncate w-full text-center">{d[labelKey]}</span>
        </div>
      ))}
    </div>
  )
}

export const LineChart = ({ points, height = 160, color = '#2547eb', strokeWidth = 2 }) => {
  if (!points || points.length < 2) {
    return <div className="text-sm text-slate-400 text-center py-8">Not enough data yet</div>
  }
  const min = Math.min(...points.map((p) => p.y))
  const max = Math.max(...points.map((p) => p.y))
  const range = max - min || 1
  const pad = 10
  const innerH = height - 26
  const w = 100
  const step = w / (points.length - 1)
  const coords = points.map((p, i) => ({
    x: pad + i * ((100 - pad * 2) / (points.length - 1)),
    y: pad + ((max - p.y) / range) * (innerH - pad * 2),
  }))
  const path = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ')
  const areaPath = `${path} L ${coords[coords.length - 1].x} ${innerH - pad} L ${coords[0].x} ${innerH - pad} Z`
  return (
    <div>
      <svg viewBox={`0 0 100 ${height}`} className="w-full" style={{ height }}>
        <defs>
          <linearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#lineGrad)" />
        <path d={path} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
        {coords.map((c, i) => (
          <circle key={i} cx={c.x} cy={c.y} r="2" fill={color} />
        ))}
      </svg>
      <div className="flex justify-between text-[10px] text-slate-500 px-1">
        <span>{points[0]?.label}</span>
        <span>{points[points.length - 1]?.label}</span>
      </div>
    </div>
  )
}

export const DonutChart = ({ value, label, size = 120, color = '#2547eb' }) => {
  const pct = Math.min(100, Math.max(0, value))
  const r = 40
  const c = 2 * Math.PI * r
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#e2e8f0" strokeWidth="10" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * c} ${c}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold text-slate-800">{label}</span>
      </div>
    </div>
  )
}
