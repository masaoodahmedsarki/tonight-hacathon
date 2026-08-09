import { useEffect } from 'react'
import { cx } from './ui'

export const Modal = ({ open, onClose, title, children, maxWidth = 'max-w-lg' }) => {
  useEffect(() => {
    if (!open) return
    const handler = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60" onClick={onClose} />
      <div className={cx('relative bg-white rounded-2xl shadow-2xl w-full', maxWidth)}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h3 className="font-semibold text-slate-800">{title}</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

export const ConfirmDialog = ({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', danger = true, loading = false }) => {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-sm">
      <p className="text-sm text-slate-600 mb-5">{message}</p>
      <div className="flex justify-end gap-2">
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          disabled={loading}
          className={cx(
            'px-4 py-2 text-sm font-semibold text-white rounded-lg disabled:opacity-50',
            danger ? 'bg-red-600 hover:bg-red-700' : 'bg-brand-600 hover:bg-brand-700'
          )}
        >
          {loading ? 'Working…' : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}

export const EmptyState = ({ icon = '📭', title, message, action }) => (
  <div className="text-center py-12 px-6">
    <div className="text-4xl mb-3">{icon}</div>
    <h3 className="font-semibold text-slate-800 mb-1">{title}</h3>
    {message && <p className="text-sm text-slate-500 mb-4 max-w-md mx-auto">{message}</p>}
    {action}
  </div>
)

export const ErrorState = ({ message, onRetry }) => (
  <div className="text-center py-12 px-6">
    <div className="text-4xl mb-3">⚠️</div>
    <h3 className="font-semibold text-slate-800 mb-1">Something went wrong</h3>
    <p className="text-sm text-slate-500 mb-4">{message}</p>
    {onRetry && (
      <button
        onClick={onRetry}
        className="px-4 py-2 text-sm font-medium text-brand-600 border border-brand-300 rounded-lg hover:bg-brand-50"
      >
        Try again
      </button>
    )}
  </div>
)

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
    <div>
      <h1 className="text-xl font-bold text-slate-800 sm:text-2xl">{title}</h1>
      {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
    </div>
    {actions && <div className="flex items-center gap-2">{actions}</div>}
  </div>
)

export const ProgressBar = ({ value, color = 'bg-brand-600', className = '' }) => (
  <div className={cx('h-2 w-full bg-slate-100 rounded-full overflow-hidden', className)}>
    <div className={cx('h-full rounded-full transition-all', color)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
  </div>
)

export const DeactivatedScreen = ({ onLogout, status = 'deactivated' }) => {
  const title = status === 'banned' ? 'Account banned' : 'Account deactivated'
  const message =
    status === 'banned'
      ? 'Your account has been banned by an administrator. You can no longer use FitPilot AI.'
      : 'Your account has been deactivated by an administrator. You can no longer use FitPilot AI.'
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="max-w-md w-full text-center bg-white rounded-2xl shadow-lg p-8">
        <div className="text-5xl mb-4">🚫</div>
        <h1 className="text-xl font-bold text-slate-800 mb-2">{title}</h1>
        <p className="text-sm text-slate-500 mb-6">{message}</p>
        <button
          onClick={onLogout}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-800 rounded-lg hover:bg-slate-900"
        >
          Sign out
        </button>
      </div>
    </div>
  )
}
