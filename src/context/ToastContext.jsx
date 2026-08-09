import { createContext, useContext, useState, useCallback, useRef } from 'react'
import { uid } from '../lib/utils'

const ToastContext = createContext(null)

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([])

  const remove = useCallback((id) => {
    setToasts((t) => t.filter((x) => x.id !== id))
  }, [])

  const push = useCallback((type, message, duration = 4000) => {
    const id = uid()
    setToasts((t) => [...t, { id, type, message }])
    setTimeout(() => remove(id), duration)
    return id
  }, [remove])

  const toast = useCallback(
    (message) => push('success', message),
    [push]
  )
  const toastError = useCallback(
    (message) => push('error', message, 6000),
    [push]
  )
  const toastInfo = useCallback(
    (message) => push('info', message),
    [push]
  )

  return (
    <ToastContext.Provider value={{ toast, toastError, toastInfo }}>
      {children}
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-xl shadow-lg px-4 py-3 text-sm font-medium text-white animate-[slideIn_0.2s_ease-out] ${
              t.type === 'error'
                ? 'bg-red-600'
                : t.type === 'info'
                  ? 'bg-slate-700'
                  : 'bg-emerald-600'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
