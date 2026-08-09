import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { PageHeader, EmptyState } from '../components/feedback'
import { Button, Card, Input, Badge } from '../components/ui'
import { FileUpload } from '../components/FileUpload'
import { getProgress, addProgressEntry, addModerationRecord } from '../lib/data'
import { LineChart } from '../components/charts'
import { formatDateTime } from '../lib/utils'

export default function Progress() {
  const { user, profile } = useAuth()
  const { toast, toastError } = useToast()
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [weightKg, setWeightKg] = useState(profile?.weightKg || '')
  const [note, setNote] = useState('')
  const [photo, setPhoto] = useState(null)
  const [compareWith, setCompareWith] = useState(null)

  const load = () => {
    setLoading(true)
    getProgress(user.uid)
      .then(setEntries)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [user.uid])

  const weightPoints = useMemo(
    () =>
      [...entries]
        .reverse()
        .map((e) => ({ label: formatDateTime(e.createdAt).split(' ')[0], y: e.weightKg }))
        .slice(-10),
    [entries]
  )

  const save = async () => {
    const w = Number(weightKg)
    if (!w || w < 30 || w > 300) {
      toastError('Enter a valid weight between 30 and 300 kg.')
      return
    }
    setSaving(true)
    try {
      const entry = await addProgressEntry(user.uid, {
        weightKg: w,
        note: note.trim(),
        photoUrl: photo?.url || null,
        photoPath: photo?.path || null,
      })
      if (photo?.url) {
        await addModerationRecord({
          userId: user.uid,
          imageUrl: photo.url,
          imagePath: photo.path,
          type: 'progress',
          label: 'Progress photo',
        }).catch(() => {})
      }
      toast('Progress entry saved!')
      setWeightKg('')
      setNote('')
      setPhoto(null)
      load()
    } catch (e) {
      toastError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const current = entries[0]
  const previous = entries[1]
  const startWeight = profile?.startingWeightKg
  const delta = startWeight && current ? Math.round((current.weightKg - startWeight) * 10) / 10 : null

  return (
    <div>
      <PageHeader title="Progress" subtitle="Track your weight and visual changes over time" />

      {error && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 mb-4">{error}</div>}

      <Card title="Log today's progress" className="mb-5">
        <div className="grid sm:grid-cols-3 gap-4">
          <Input id="weight" label="Current weight (kg)" type="number" min="30" max="300" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Progress photo (optional)</label>
            <FileUpload
              path={`progress/${user.uid}/${Date.now()}.jpg`}
              label="Upload progress photo"
              preview={photo?.url}
              onUploaded={(r) => setPhoto(r.url ? r : null)}
              onError={() => {}}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Note (optional)</label>
            <textarea
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:border-brand-500 focus:ring-brand-100"
              rows="3"
              placeholder="Energy levels, how you felt…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
        <Button onClick={save} loading={saving} className="mt-2">
          Save entry
        </Button>
      </Card>

      {loading ? (
        <div className="text-sm text-slate-500 py-8 text-center">Loading…</div>
      ) : entries.length === 0 ? (
        <EmptyState
          icon="📈"
          title="No progress data yet"
          message="Log your first entry above — add a weekly photo and weight to start seeing trends."
        />
      ) : (
        <div className="space-y-5">
          <div className="grid sm:grid-cols-3 gap-4">
            <Card className="text-center">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Latest weight</p>
              <p className="text-2xl font-bold text-slate-800 mt-1">{current.weightKg} kg</p>
              {delta != null && (
                <p className={`text-xs mt-1 ${delta > 0 ? 'text-amber-600' : delta < 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
                  {delta > 0 ? '▲' : delta < 0 ? '▼' : '•'} {Math.abs(delta)} kg since start
                </p>
              )}
            </Card>
            <Card className="text-center">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Entries logged</p>
              <p className="text-2xl font-bold text-slate-800 mt-1">{entries.length}</p>
              <p className="text-xs text-slate-400 mt-1">all-time</p>
            </Card>
            <Card className="text-center">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Last entry</p>
              <p className="text-2xl font-bold text-slate-800 mt-1">{formatDateTime(current.createdAt).split(',')[0]}</p>
              <p className="text-xs text-slate-400 mt-1">{formatDateTime(current.createdAt).split(',')[1]}</p>
            </Card>
          </div>

          <Card title="Weight trend" subtitle="AI insights below are estimates, not medical data">
            <LineChart points={weightPoints} />
          </Card>

          <Card title="Latest entries" subtitle="Newest first">
            <div className="space-y-4">
              {entries.slice(0, 5).map((e, i) => (
                <div key={e.id} className="flex flex-wrap items-start gap-4 border-b border-slate-100 pb-4 last:border-0">
                  {e.photoUrl ? (
                    <img src={e.photoUrl} alt="progress" className="w-24 h-24 object-cover rounded-xl border border-slate-200" />
                  ) : (
                    <div className="w-24 h-24 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400">No photo</div>
                  )}
                  <div className="flex-1 min-w-[200px]">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-800">{e.weightKg} kg</span>
                      <Badge color={i === 0 ? 'green' : 'slate'}>{i === 0 ? 'Latest' : 'Previous'}</Badge>
                      <span className="text-xs text-slate-400 ml-auto">{formatDateTime(e.createdAt)}</span>
                    </div>
                    {e.note && <p className="text-sm text-slate-500 mt-1">{e.note}</p>}
                  </div>
                  {i < 1 && entries[1] && (
                    <button
                      onClick={() => setCompareWith(i === 0 ? entries[1].id : entries[0].id)}
                      className="text-xs font-medium text-brand-600 hover:text-brand-700"
                    >
                      Compare with previous
                    </button>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {compareWith && (() => {
        const a = entries.find((e) => e.id === compareWith)
        const b = entries[0]
        return (
          <div className="fixed inset-0 z-[80] bg-slate-900/80 flex items-center justify-center p-4" onClick={() => setCompareWith(null)}>
            <div className="bg-white rounded-2xl max-w-3xl w-full p-6" onClick={(e) => e.stopPropagation()}>
              <h3 className="font-semibold text-slate-800 mb-4">Photo comparison</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500 mb-2">Previous — {formatDateTime(a?.createdAt)}</p>
                  {a?.photoUrl ? (
                    <img src={a.photoUrl} alt="previous" className="w-full rounded-xl border border-slate-200 object-cover aspect-[3/4]" />
                  ) : (
                    <div className="w-full aspect-[3/4] rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 text-sm">No photo</div>
                  )}
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-2">Latest — {formatDateTime(b?.createdAt)}</p>
                  {b?.photoUrl ? (
                    <img src={b.photoUrl} alt="latest" className="w-full rounded-xl border border-slate-200 object-cover aspect-[3/4]" />
                  ) : (
                    <div className="w-full aspect-[3/4] rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 text-sm">No photo</div>
                  )}
                </div>
              </div>
              {a?.weightKg && b?.weightKg && (
                <p className="text-sm text-slate-600 mt-4">
                  Weight change: <strong>{Math.round((b.weightKg - a.weightKg) * 10) / 10} kg</strong> between these entries.
                </p>
              )}
              <p className="text-xs text-slate-400 mt-2">Visual comparison is not a medical assessment.</p>
            </div>
          </div>
        )
      })()}
    </div>
  )
}
