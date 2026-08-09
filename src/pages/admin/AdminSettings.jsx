import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { PageHeader, EmptyState, ConfirmDialog, Modal } from '../../components/feedback'
import { Badge, Button, Card, Input, Textarea, Select } from '../../components/ui'
import { listTemplates, saveTemplate, setTemplateActive, deleteTemplate } from '../../lib/data'
import { DEFAULT_TEMPLATES } from '../../lib/ai'
import { logAdminEvent } from '../../lib/logging'

const TEMPLATE_KEYS = [
  { value: 'diet', label: 'diet' },
  { value: 'workout', label: 'workout' },
  { value: 'chat', label: 'chat' },
]

export default function AdminSettings() {
  const { profile } = useAuth()
  const { toast, toastError } = useToast()
  const [templates, setTemplates] = useState(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ key: 'diet', name: '', description: '', content: '', active: true })
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const load = () => {
    setTemplates(null)
    listTemplates()
      .then(setTemplates)
      .catch((e) => setError(e.message))
  }

  useEffect(load, [])

  const startEdit = (t) => {
    setForm({ id: t.id, key: t.key, name: t.name, description: t.description, content: t.content, active: t.active, version: t.version })
    setEditing(t)
  }

  const createNew = () => {
    setForm({ key: 'diet', name: '', description: '', content: '', active: true, version: 0 })
    setEditing({})
  }

  const save = async () => {
    if (!form.name.trim() || !form.content.trim()) {
      toastError('Name and content are required.')
      return
    }
    if (form.content.length > 8000) {
      toastError('Prompt content is limited to 8000 characters.')
      return
    }
    setSaving(true)
    try {
      const { id, ...payload } = form
      await saveTemplate(payload)
      logAdminEvent(profile.uid, 'template_saved', { key: form.key, name: form.name, version: (form.version || 0) + 1 })
      toast('Template saved (new version).')
      setEditing(null)
      load()
    } catch (e) {
      toastError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (t) => {
    try {
      await setTemplateActive(t.id, !t.active)
      logAdminEvent(profile.uid, 'template_toggled', { id: t.id, active: !t.active })
      toast(t.active ? 'Template deactivated.' : 'Template activated.')
      load()
    } catch (e) {
      toastError(e.message)
    }
  }

  const remove = async () => {
    try {
      await deleteTemplate(confirmDelete.id)
      logAdminEvent(profile.uid, 'template_deleted', { id: confirmDelete.id })
      toast('Template deleted.')
      setConfirmDelete(null)
      load()
    } catch (e) {
      toastError(e.message)
    }
  }

  const seedDefaults = async () => {
    for (const t of DEFAULT_TEMPLATES) {
      await saveTemplate(t).catch((e) => toastError(e.message))
    }
    logAdminEvent(profile.uid, 'templates_seeded')
    toast('Default templates seeded.')
    load()
  }

  return (
    <div>
      <PageHeader
        title="Prompt & template settings"
        subtitle="Control the prompts that power your AI coach"
        actions={
          <Button variant="secondary" size="sm" onClick={seedDefaults} disabled={!templates || templates.length > 0}>
            Seed defaults
          </Button>
        }
      />

      {error && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 mb-4">{error}</div>}

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <Badge color="slate">{templates?.length ?? '…'} templates</Badge>
        <Badge color="blue">Versions are immutable — edits create a new version</Badge>
        <Button size="sm" onClick={createNew} className="ml-auto">
          + New template
        </Button>
      </div>

      {!templates ? (
        <div className="text-sm text-slate-500 py-8 text-center">Loading templates…</div>
      ) : templates.length === 0 ? (
        <EmptyState
          icon="📝"
          title="No templates yet"
          message="Seed the default templates or create your own. Each edit is versioned."
          action={<Button size="sm" onClick={seedDefaults}>Seed defaults</Button>}
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {templates.map((t) => (
            <Card key={t.id}>
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <p className="font-semibold text-slate-800">{t.name}</p>
                  <p className="text-xs text-slate-400">key: {t.key} · v{t.version}</p>
                </div>
                <Badge color={t.active ? 'green' : 'slate'}>{t.active ? 'active' : 'inactive'}</Badge>
              </div>
              {t.description && <p className="text-xs text-slate-500 mb-3">{t.description}</p>}
              <p className="text-xs text-slate-400 bg-slate-50 rounded-lg px-3 py-2 line-clamp-3 mb-3">{t.content}</p>
              <div className="flex gap-2">
                <button onClick={() => startEdit(t)} className="text-xs font-medium text-brand-600 hover:text-brand-700">
                  Edit (new version)
                </button>
                <button onClick={() => toggleActive(t)} className="text-xs font-medium text-slate-600 hover:text-slate-800">
                  {t.active ? 'Deactivate' : 'Activate'}
                </button>
                <button onClick={() => setConfirmDelete(t)} className="text-xs font-medium text-red-600 hover:text-red-700 ml-auto">
                  Delete
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Edit template' : 'New template'} maxWidth="max-w-2xl">
        <div className="space-y-4">
          <Select label="Key (feature)" value={form.key} onChange={(e) => setForm((f) => ({ ...f, key: e.target.value }))}>
            {TEMPLATE_KEYS.map((k) => (
              <option key={k.value} value={k.value}>{k.label}</option>
            ))}
          </Select>
          <Input label="Template name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Diet plan prompt" />
          <Input label="Description" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="What this prompt is used for" />
          <Textarea label="Prompt content" value={form.content} onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))} rows={8} placeholder="System prompt…" hint="Max 8000 characters. Never include secrets." />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={save} loading={saving}>Save (new version)</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={remove}
        title="Delete template?"
        message="This removes the template entirely. If no active template remains, the app falls back to built-in defaults."
        confirmLabel="Delete"
      />
    </div>
  )
}
