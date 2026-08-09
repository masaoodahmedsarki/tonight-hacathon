export const cx = (...args) => args.filter(Boolean).join(' ')

export const Spinner = ({ className = 'w-5 h-5' }) => (
  <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
  </svg>
)

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed'
  const variants = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700 focus:ring-brand-500',
    secondary: 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 focus:ring-slate-400',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
    ghost: 'text-slate-600 hover:bg-slate-100 focus:ring-slate-300',
    success: 'bg-emerald-600 text-white hover:bg-emerald-700 focus:ring-emerald-500',
    outline: 'border-2 border-brand-600 text-brand-600 hover:bg-brand-50 focus:ring-brand-500',
  }
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
  }
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cx(base, variants[variant], sizes[size], className)}
      {...props}
    >
      {loading && <Spinner className="w-4 h-4" />}
      {children}
    </button>
  )
}

export const Input = ({ label, error, hint, className = '', id, ...props }) => (
  <div className={cx('mb-4', className)}>
    {label && (
      <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1.5">
        {label}
      </label>
    )}
    <input
      id={id}
      className={cx(
        'w-full rounded-lg border px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 transition',
        error
          ? 'border-red-400 focus:ring-red-200'
          : 'border-slate-300 focus:border-brand-500 focus:ring-brand-100'
      )}
      {...props}
    />
    {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
  </div>
)

export const Select = ({ label, error, hint, className = '', id, children, ...props }) => (
  <div className={cx('mb-4', className)}>
    {label && (
      <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1.5">
        {label}
      </label>
    )}
    <select
      id={id}
      className={cx(
        'w-full rounded-lg border px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 transition',
        error
          ? 'border-red-400 focus:ring-red-200'
          : 'border-slate-300 focus:border-brand-500 focus:ring-brand-100'
      )}
      {...props}
    >
      {children}
    </select>
    {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
  </div>
)

export const Textarea = ({ label, error, hint, className = '', id, ...props }) => (
  <div className={cx('mb-4', className)}>
    {label && (
      <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1.5">
        {label}
      </label>
    )}
    <textarea
      id={id}
      className={cx(
        'w-full rounded-lg border px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 transition',
        error
          ? 'border-red-400 focus:ring-red-200'
          : 'border-slate-300 focus:border-brand-500 focus:ring-brand-100'
      )}
      {...props}
    />
    {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
  </div>
)

export const Card = ({ title, subtitle, actions, children, className = '', padded = true }) => (
  <div className={cx('bg-white rounded-2xl border border-slate-200 shadow-sm', className)}>
    {(title || actions) && (
      <div className="flex items-center justify-between px-5 pt-4 pb-1">
        <div>
          {title && <h3 className="font-semibold text-slate-800">{title}</h3>}
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    )}
    <div className={cx(padded && 'p-5', (title || actions) && 'pt-3')}>{children}</div>
  </div>
)

export const Badge = ({ children, color = 'slate' }) => {
  const colors = {
    slate: 'bg-slate-100 text-slate-700',
    green: 'bg-emerald-100 text-emerald-700',
    red: 'bg-red-100 text-red-700',
    amber: 'bg-amber-100 text-amber-700',
    blue: 'bg-sky-100 text-sky-700',
    purple: 'bg-violet-100 text-violet-700',
  }
  return (
    <span className={cx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', colors[color])}>
      {children}
    </span>
  )
}

export const StatCard = ({ label, value, sub, icon, color = 'bg-brand-600' }) => (
  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-slate-800 mt-1">{value}</p>
        {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
      </div>
      {icon && (
        <div className={cx('w-10 h-10 rounded-xl flex items-center justify-center text-white text-lg', color)}>
          {icon}
        </div>
      )}
    </div>
  </div>
)

export const Skeleton = ({ className = '' }) => (
  <div className={cx('animate-pulse rounded-lg bg-slate-200', className)} />
)
