import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  BookOpen,
  Lightbulb,
  AlertTriangle,
  Briefcase,
  Save,
  KeyRound,
  Lock
} from 'lucide-react'

export default function ModuleReader({
  module,
  pillar,
  category,
  user,
  isCompleted,
  onToggleComplete,
  onBack,
  onNavigate,
  onOpenAuth
}) {
  const [answers, setAnswers] = useState({})
  const [saving, setSaving] = useState(false)
  const [saveNotice, setSaveNotice] = useState('')

  useEffect(() => {
    let active = true
    async function loadWorksheet() {
      setAnswers({})
      setSaveNotice('')
      if (!user || !supabase) return

      const { data } = await supabase
        .from('user_worksheet_responses')
        .select('responses')
        .eq('user_id', user.id)
        .eq('module_id', module.id)
        .maybeSingle()

      if (active && data?.responses) {
        setAnswers(data.responses)
      }
    }
    loadWorksheet()
    return () => { active = false }
  }, [module.id, user])

  async function handleSaveWorksheet() {
    if (!user) {
      onOpenAuth()
      return
    }
    setSaving(true)
    setSaveNotice('')
    const { error } = await supabase
      .from('user_worksheet_responses')
      .upsert({
        user_id: user.id,
        module_id: module.id,
        responses: answers,
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id,module_id' })

    setSaving(false)
    if (error) {
      setSaveNotice('Error saving: ' + error.message)
    } else {
      setSaveNotice('Saved to your AfriLeaders account!')
      setTimeout(() => setSaveNotice(''), 3000)
    }
  }

  function updateField(id, value) {
    setAnswers((prev) => ({ ...prev, [id]: value }))
  }

  const areas = Array.isArray(module.learning_areas) ? module.learning_areas : []
  const worksheet = module.worksheet_config || {}
  const fields = Array.isArray(worksheet.fields) ? worksheet.fields : []
  const isEisenhower = worksheet.type === 'eisenhower_matrix'

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-16">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Curriculum
        </button>

        <button
          onClick={() => (user ? onToggleComplete(module.id) : onOpenAuth())}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            isCompleted
              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
              : 'border border-slate-300 bg-white text-slate-700 hover:border-emerald-500 hover:text-emerald-700'
          }`}
        >
          {isCompleted ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
          {isCompleted ? 'Completed' : 'Mark as Complete'}
        </button>
      </div>

      {/* Header Card */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 p-7 text-white shadow-lg">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider">
          <span className="rounded-full bg-amber-500/20 px-3 py-1 text-amber-300">
            Module {module.id}
          </span>
          {pillar && (
            <span className="rounded-full bg-white/10 px-3 py-1 text-slate-200">
              {pillar.icon} {pillar.title}
            </span>
          )}
          {category && (
            <span className="rounded-full bg-white/10 px-3 py-1 text-slate-300">
              {category.title}
            </span>
          )}
        </div>
        <h1 className="text-2xl font-bold sm:text-3xl">{module.title}</h1>
        {module.objective && (
          <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">Learning Objective</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-200">{module.objective}</p>
          </div>
        )}
      </div>

      {/* Introduction */}
      {module.introduction && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-slate-900">
            <BookOpen className="h-5 w-5 text-amber-600" />
            <h2 className="text-lg font-bold">Introduction (The &ldquo;Why&rdquo;)</h2>
          </div>
          <p className="whitespace-pre-line text-sm leading-7 text-slate-700">
            {module.introduction}
          </p>
        </div>
      )}

      {/* Learning Areas */}
      <div className="space-y-4">
        {areas.map((area, idx) => (
          <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">{area.title}</h3>
            <div className="mt-4 space-y-4 text-sm leading-6 text-slate-700">
              {area.what && (
                <div>
                  <span className="font-semibold text-slate-900">What It Is: </span>
                  <span className="whitespace-pre-line">{area.what}</span>
                </div>
              )}
              {area.why && (
                <div>
                  <span className="font-semibold text-slate-900">Why It Matters: </span>
                  <span className="whitespace-pre-line">{area.why}</span>
                </div>
              )}
              {area.how && (
                <div>
                  <span className="font-semibold text-slate-900">How to Apply It: </span>
                  <span className="whitespace-pre-line">{area.how}</span>
                </div>
              )}
              {area.example && (
                <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                  <div className="mb-1 flex items-center gap-1.5 font-semibold text-blue-900">
                    <Briefcase className="h-4 w-4 text-blue-600" />
                    A Manager&apos;s Example
                  </div>
                  <p className="whitespace-pre-line text-blue-900/90">{area.example}</p>
                </div>
              )}
              {area.pitfall && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4">
                  <div className="mb-1 flex items-center gap-1.5 font-semibold text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    Common Pitfall
                  </div>
                  <p className="whitespace-pre-line text-amber-900/90">{area.pitfall}</p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Key Takeaway */}
      {module.key_takeaway && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6">
          <div className="flex items-start gap-3">
            <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-800">Key Takeaway</p>
              <p className="mt-1 text-base font-semibold italic text-slate-900">
                &ldquo;{module.key_takeaway}&rdquo;
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Worksheet */}
      {fields.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-amber-600" />
              <h2 className="text-lg font-bold text-slate-900">
                {worksheet.title || 'Interactive Action Worksheet'}
              </h2>
            </div>
            {!user && (
              <button
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200"
              >
                <Lock className="h-3.5 w-3.5" />
                Sign in to save answers
              </button>
            )}
          </div>

          {isEisenhower ? (
            <div className="space-y-4">
              {fields.filter((f) => f.id === 'brain_dump').map((f) => (
                <div key={f.id}>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-800">{f.label}</label>
                  <textarea
                    rows={3}
                    value={answers[f.id] || ''}
                    onChange={(e) => updateField(f.id, e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>
              ))}
              <div className="grid gap-4 sm:grid-cols-2">
                {fields.filter((f) => ['q1', 'q2', 'q3', 'q4'].includes(f.id)).map((f) => (
                  <div key={f.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700">
                      {f.label}
                    </label>
                    <textarea
                      rows={3}
                      value={answers[f.id] || ''}
                      onChange={(e) => updateField(f.id, e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {fields.filter((f) => ['q2_focus', 'q2_schedule'].includes(f.id)).map((f) => (
                  <div key={f.id}>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-800">{f.label}</label>
                    <input
                      type="text"
                      value={answers[f.id] || ''}
                      onChange={(e) => updateField(f.id, e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {fields.map((field) => (
                <div key={field.id}>
                  {field.type === 'checkbox' ? (
                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                      <input
                        type="checkbox"
                        checked={Boolean(answers[field.id])}
                        onChange={(e) => updateField(field.id, e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                      />
                      <span className="text-sm text-slate-700">{field.label}</span>
                    </label>
                  ) : field.type === 'textarea' ? (
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                        {field.label}
                      </label>
                      <textarea
                        rows={3}
                        value={answers[field.id] || ''}
                        onChange={(e) => updateField(field.id, e.target.value)}
                        placeholder="Write your reflection or action plan..."
                        className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                        {field.label}
                      </label>
                      <input
                        type="text"
                        value={answers[field.id] || ''}
                        onChange={(e) => updateField(field.id, e.target.value)}
                        placeholder="Type your response..."
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <span className="text-sm font-medium text-emerald-700">{saveNotice}</span>
            <button
              onClick={handleSaveWorksheet}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Worksheet'}
            </button>
          </div>
        </div>
      )}

      {/* Prev / Next Navigation */}
      <div className="flex items-center justify-between pt-2">
        <button
          disabled={module.id <= 1}
          onClick={() => onNavigate(module.id - 1)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          <ArrowLeft className="h-4 w-4" />
          Previous Module
        </button>
        <button
          disabled={module.id >= 150}
          onClick={() => onNavigate(module.id + 1)}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
        >
          Next Module
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
