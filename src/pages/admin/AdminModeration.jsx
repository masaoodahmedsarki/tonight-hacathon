import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { PageHeader, EmptyState, ConfirmDialog, Modal } from '../../components/feedback'
import { Badge, Card } from '../../components/ui'
import { listModeration, updateModeration, deleteModeration, listReports, updateReport, listUsers } from '../../lib/data'
import { logAdminEvent } from '../../lib/logging'
import { formatDateTime } from '../../lib/utils'
import { ref as storageRef, deleteObject } from 'firebase/storage'
import { storage } from '../../lib/firebase'

export default function AdminModeration() {
  const { profile } = useAuth()
  const { toast, toastError } = useToast()
  const [images, setImages] = useState(null)
  const [reports, setReports] = useState([])
  const [users, setUsers] = useState([])
  const [error, setError] = useState('')
  const [tab, setTab] = useState('images')
  const [viewImage, setViewImage] = useState(null)
  const [modReason, setModReason] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(null)

  const load = () => {
    setImages(null)
    Promise.all([listModeration(), listReports(), listUsers()])
      .then(([m, r, u]) => {
        setImages(m)
        setReports(r)
        setUsers(u)
      })
      .catch((e) => setError(e.message))
  }

  useEffect(load, [])

  const userOf = (uid) => users.find((u) => u.uid === uid)

  const statusColor = (s) =>
    s === 'pending' ? 'amber' : s === 'flagged' ? 'red' : s === 'reviewed' ? 'green' : 'slate'

  const flagImage = async (img) => {
    if (!modReason.trim()) {
      toastError('Enter a moderation reason first.')
      return
    }
    try {
      await updateModeration(img.id, { status: 'flagged', reviewReason: modReason.trim(), reviewedBy: profile.uid, reviewedAt: new Date() })
      logAdminEvent(profile.uid, 'image_flagged', { moderationId: img.id, reason: modReason.trim() })
      toast('Image flagged.')
      setViewImage(null)
      setModReason('')
      load()
    } catch (e) {
      toastError(e.message)
    }
  }

  const approveImage = async (img) => {
    try {
      await updateModeration(img.id, { status: 'reviewed', reviewReason: 'Approved', reviewedBy: profile.uid, reviewedAt: new Date() })
      logAdminEvent(profile.uid, 'image_approved', { moderationId: img.id })
      toast('Image approved.')
      load()
    } catch (e) {
      toastError(e.message)
    }
  }

  const removeImage = async () => {
    try {
      if (confirmDelete.imagePath) {
        await deleteObject(storageRef(storage, confirmDelete.imagePath)).catch(() => {})
      }
      await deleteModeration(confirmDelete.id)
      logAdminEvent(profile.uid, 'image_deleted', { moderationId: confirmDelete.id, path: confirmDelete.imagePath })
      toast('Image deleted from storage and moderation queue.')
      setConfirmDelete(null)
      load()
    } catch (e) {
      toastError(e.message)
    }
  }

  const resolveReport = async (report, status) => {
    try {
      await updateReport(report.id, { status, resolvedBy: profile.uid, resolvedAt: new Date() })
      logAdminEvent(profile.uid, 'report_resolved', { reportId: report.id, status })
      toast(`Report marked ${status}.`)
      load()
    } catch (e) {
      toastError(e.message)
    }
  }

  const pendingCount = images ? images.filter((i) => i.status === 'pending').length : 0
  const openReports = reports.filter((r) => r.status === 'open').length

  if (error) return <EmptyState icon="⚠️" title="Could not load moderation data" message={error} />

  return (
    <div>
      <PageHeader title="Moderation" subtitle="Review uploaded images and user reports" />

      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setTab('images')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === 'images' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}
        >
          Images {pendingCount > 0 && <span className="ml-1 text-amber-600 font-bold">{pendingCount}</span>}
        </button>
        <button
          onClick={() => setTab('reports')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === 'reports' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}
        >
          Reports {openReports > 0 && <span className="ml-1 text-red-600 font-bold">{openReports}</span>}
        </button>
      </div>

      {tab === 'images' && (
        <>
          {!images ? (
            <div className="text-sm text-slate-500 py-8 text-center">Loading images…</div>
          ) : images.length === 0 ? (
            <EmptyState icon="🖼️" title="No uploaded images" message="User-uploaded body and progress photos appear here for review." />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {images.map((img) => {
                const u = userOf(img.userId)
                return (
                  <Card key={img.id} className="overflow-hidden" padded={false}>
                    <button onClick={() => setViewImage(img)} className="block w-full">
                      <img src={img.imageUrl} alt={img.label} className="w-full h-40 object-cover hover:opacity-90 transition-opacity" />
                    </button>
                    <div className="p-4">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <Badge color={statusColor(img.status)}>{img.status}</Badge>
                        <Badge color="slate">{img.type}</Badge>
                      </div>
                      <p className="text-sm font-medium text-slate-800 truncate">{u?.name || 'Unknown user'}</p>
                      <p className="text-xs text-slate-400 truncate">{u?.email || img.userId}</p>
                      <p className="text-[11px] text-slate-400 mt-1">{formatDateTime(img.createdAt)}</p>
                      {img.reviewReason && (
                        <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-2.5 py-1.5 mt-2">
                          {img.reviewReason}
                        </p>
                      )}
                      <div className="flex gap-2 mt-3">
                        <button
                          onClick={() => approveImage(img)}
                          className="flex-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg py-1.5 hover:bg-emerald-100"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => setViewImage(img)}
                          className="flex-1 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded-lg py-1.5 hover:bg-slate-100"
                        >
                          Review
                        </button>
                        <button
                          onClick={() => setConfirmDelete(img)}
                          className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5 hover:bg-red-100"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}

          <Modal open={!!viewImage} onClose={() => setViewImage(null)} title="Review image" maxWidth="max-w-2xl">
            {viewImage && (
              <div>
                <img src={viewImage.imageUrl} alt={viewImage.label} className="w-full max-h-[50vh] object-contain rounded-xl border border-slate-200" />
                <div className="flex items-center gap-2 mt-3 flex-wrap">
                  <Badge color={statusColor(viewImage.status)}>{viewImage.status}</Badge>
                  <Badge color="slate">{viewImage.type} · {viewImage.label}</Badge>
                  <span className="text-xs text-slate-400 ml-auto">{userOf(viewImage.userId)?.email || viewImage.userId}</span>
                </div>
                <div className="mt-4">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Moderation reason</label>
                  <textarea
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                    rows="2"
                    placeholder="e.g. Inappropriate content, poor quality…"
                    value={modReason}
                    onChange={(e) => setModReason(e.target.value)}
                  />
                </div>
                <div className="flex gap-2 mt-4 justify-end">
                  <button
                    onClick={() => approveImage(viewImage)}
                    className="px-4 py-2 text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => flagImage(viewImage)}
                    className="px-4 py-2 text-sm font-semibold text-white bg-amber-600 rounded-lg hover:bg-amber-700"
                  >
                    Flag with reason
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 mt-3">
                  Automated moderation is not claimed — this is a manual review workflow.
                </p>
              </div>
            )}
          </Modal>
        </>
      )}

      {tab === 'reports' && (
        <>
          {reports.length === 0 ? (
            <EmptyState icon="🚩" title="No reports" message="User-submitted reports appear here." />
          ) : (
            <Card padded={false}>
              <div className="divide-y divide-slate-100">
                {reports.map((r) => {
                  const u = userOf(r.userId)
                  const target = userOf(r.targetUserId)
                  return (
                    <div key={r.id} className="px-5 py-4 flex flex-wrap items-start gap-3">
                      <div className="flex-1 min-w-[220px]">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge color={r.status === 'open' ? 'red' : 'green'}>{r.status}</Badge>
                          <Badge color="slate">{r.type}</Badge>
                          <span className="text-xs text-slate-400 ml-auto">{formatDateTime(r.createdAt)}</span>
                        </div>
                        <p className="text-sm text-slate-700">
                          <strong>{u?.name || 'Unknown'}</strong> reported{' '}
                          <strong>{target?.name || r.targetUserId?.slice(0, 8)}</strong>
                        </p>
                        <p className="text-sm text-slate-500 mt-0.5">“{r.reason}”</p>
                      </div>
                      {r.status === 'open' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => resolveReport(r, 'dismissed')}
                            className="text-xs font-medium text-slate-600 bg-slate-100 rounded-lg px-3 py-1.5 hover:bg-slate-200"
                          >
                            Dismiss
                          </button>
                          <button
                            onClick={() => resolveReport(r, 'actioned')}
                            className="text-xs font-medium text-white bg-brand-600 rounded-lg px-3 py-1.5 hover:bg-brand-700"
                          >
                            Mark actioned
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </Card>
          )}
        </>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={removeImage}
        title="Delete this image?"
        message="The image will be removed from storage and the moderation queue. This cannot be undone."
        confirmLabel="Delete image"
      />
    </div>
  )
}
