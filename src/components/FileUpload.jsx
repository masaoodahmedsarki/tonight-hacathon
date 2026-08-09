import { useRef, useState } from 'react'
import { ref as storageRef, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage'
import { storage } from '../lib/firebase'
import { validateImageFile, fileToDataUrl } from '../lib/utils'
import { friendlyStorageError } from '../lib/errors'
import { Spinner } from './ui'
import { cx } from './ui'

export const FileUpload = ({
  path,
  onUploaded,
  onError,
  accept = 'image/png,image/jpeg,image/webp',
  label,
  preview,
  className = '',
}) => {
  const inputRef = useRef(null)
  const [progress, setProgress] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [localPreview, setLocalPreview] = useState(null)
  const [error, setError] = useState('')

  const reset = () => {
    setProgress(0)
    setUploading(false)
    setLocalPreview(null)
    setError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  const handleFile = async (file) => {
    if (!file) return
    const invalid = validateImageFile(file)
    if (invalid) {
      setError(invalid)
      onError && onError(invalid)
      return
    }
    setError('')
    setUploading(true)
    setProgress(0)
    try {
      const dataUrl = await fileToDataUrl(file)
      setLocalPreview(dataUrl)
      const task = uploadBytesResumable(storageRef(storage, path), file)
      await new Promise((resolve, reject) => {
        task.on(
          'state_changed',
          (snap) => setProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100)),
          (err) => reject(err),
          () => resolve()
        )
      })
      const url = await getDownloadURL(task.snapshot.ref)
      onUploaded({ url, path })
      reset()
    } catch (err) {
      const msg = friendlyStorageError(err)
      setError(msg)
      onError && onError(msg)
      reset()
    }
  }

  const remove = async () => {
    setError('')
    try {
      if (path) await deleteObject(storageRef(storage, path)).catch(() => {})
    } catch {
      /* file may not exist */
    }
    onUploaded({ url: null, path })
    setLocalPreview(null)
  }

  const shownPreview = preview || localPreview

  return (
    <div className={className}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      {shownPreview ? (
        <div className="relative group">
          <img src={shownPreview} alt={label} className="w-full h-40 object-cover rounded-xl border border-slate-200" />
          {uploading && (
            <div className="absolute inset-0 bg-slate-900/60 rounded-xl flex flex-col items-center justify-center gap-2 text-white text-xs">
              <Spinner className="w-6 h-6" />
              <span>Uploading {progress}%</span>
            </div>
          )}
          <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => inputRef.current?.click()}
              className="bg-white text-slate-700 text-xs font-medium px-2.5 py-1.5 rounded-lg shadow hover:bg-slate-100"
            >
              Replace
            </button>
            <button
              onClick={remove}
              className="bg-red-600 text-white text-xs font-medium px-2.5 py-1.5 rounded-lg shadow hover:bg-red-700"
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className={cx(
            'w-full h-40 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1.5 text-sm transition-colors',
            error ? 'border-red-300 bg-red-50/50' : 'border-slate-300 bg-slate-50 hover:border-brand-400 hover:bg-brand-50'
          )}
        >
          {uploading ? (
            <>
              <Spinner className="w-6 h-6 text-brand-600" />
              <span className="text-slate-500">Uploading {progress}%</span>
            </>
          ) : (
            <>
              <span className="text-2xl">📷</span>
              <span className="text-slate-600 font-medium">{label}</span>
              <span className="text-xs text-slate-400">PNG, JPG or WebP · up to 15 MB</span>
            </>
          )}
        </button>
      )}
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  )
}
