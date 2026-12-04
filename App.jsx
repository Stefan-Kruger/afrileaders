import React, { useEffect, useMemo, useState } from 'react'
import { supabase, isSupabaseConfigured } from './lib/supabase'
import AuthModal from './components/AuthModal'
import ModuleReader from './components/ModuleReader'
import {
  Compass,
  BookOpen,
  LayoutDashboard,
  Search,
  CheckCircle2,
  LogIn,
  LogOut,
  Loader2,
  ChevronRight,
  Award,
  Sparkles,
  AlertCircle
} from 'lucide-react'

export default function App() {
  const [user, setUser] = useState(null)
  const [showAuth, setShowAuth] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [pillars, setPillars] = useState([])
  const [categories, setCategories] = useState([])
  const [modules, setModules] = useState([])
  const [paths, setPaths] = useState([])
  const [pathModules, setPathModules] = useState([])
  const [completedIds, setCompletedIds] = useState(new Set())

  const [view, setView] = useState('dashboard') // dashboard | paths | catalog | module
  const [activeModuleId, setActiveModuleId] = useState(null)
  const [selectedPillar, setSelectedPillar] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')

  // 1. Auth listener
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  // 2. Load curriculum from Supabase
  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }
    async function loadCurriculum() {
      setLoading(true)
      try {
        const [pRes, cRes, mRes, lpRes, lpmRes] = await Promise.all([
          supabase.from('pillars').select('*').order('sort_order'),
          supabase.from('categories').select('*').order('sort_order'),
          supabase.from('modules').select('*').order('id'),
          supabase.from('learning_paths').select('*').order('sort_order'),
          supabase.from('learning_path_modules').select('*').order('sort_order')
        ])

        if (pRes.error) throw pRes.error
        if (mRes.error) throw mRes.error

        setPillars(pRes.data || [])
        setCategories(cRes.data || [])
        setModules(mRes.data || [])
        setPaths(lpRes.data || [])
        setPathModules(lpmRes.data || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    loadCurriculum()
  }, [])

  // 3. Load user progress
  useEffect(() => {
    if (!supabase || !user) {
      setCompletedIds(new Set())
      return
    }
    async function loadProgress() {
      const { data } = await supabase
        .from('user_module_progress')
        .select('module_id, status')
        .eq('user_id', user.id)
        .eq('status', 'completed')

      setCompletedIds(new Set((data || []).map((r) => r.module_id)))
    }
    loadProgress()
  }, [user])

  async function toggleComplete(moduleId) {
    if (!user || !supabase) return
    const alreadyDone = completedIds.has(moduleId)
    const nextStatus = alreadyDone ? 'in_progress' : 'completed'

    const nextSet = new Set(completedIds)
    if (alreadyDone) nextSet.delete(moduleId)
    else nextSet.add(moduleId)
    setCompletedIds(nextSet)

    await supabase.from('user_module_progress').upsert({
      user_id: user.id,
      module_id: moduleId,
      status: nextStatus,
      completed_at: alreadyDone ? null : new Date().toISOString(),
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id,module_id' })
  }

  const pillarMap = useMemo(() => Object.fromEntries(pillars.map((p) => [p.id, p])), [pillars])
  const categoryMap = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c])), [categories])
  const moduleMap = useMemo(() => Object.fromEntries(modules.map((m) => [m.id, m])), [modules])

  const filteredModules = useMemo(() => {
    return modules.filter((m) => {
      const matchesPillar = selectedPillar === 'all' || m.pillar_id === Number(selectedPillar)
      const q = searchQuery.trim().toLowerCase()
      const matchesQuery =
        !q ||
        m.title.toLowerCase().includes(q) ||
        String(m.id).includes(q) ||
        (categoryMap[m.category_id]?.title || '').toLowerCase().includes(q)
      return matchesPillar && matchesQuery
    })
  }, [modules, selectedPillar, searchQuery, categoryMap])

  function openModule(id) {
    setActiveModuleId(id)
    setView('module')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-lg rounded-2xl border border-amber-200 bg-white p-8 shadow-lg">
          <div className="mb-4 flex items-center gap-3 text-amber-600">
            <AlertCircle className="h-7 w-7" />
            <h1 className="text-xl font-bold text-slate-900">Connect Your Supabase Keys</h1>
          </div>
          <p className="text-sm leading-6 text-slate-600">
            Create a <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">.env</code> file in the root folder using <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">.env.example</code> and add your Supabase <strong>Project URL</strong> and <strong>anon public key</strong>, then restart <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">npm run dev</code>.
          </p>
        </div>
      </div>
    )
  }

  const activeModule = activeModuleId ? moduleMap[activeModuleId] : null
  const completionPct = modules.length ? Math.round((completedIds.size / modules.length) * 100) : 0

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <button
            onClick={() => setView('dashboard')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-600 font-black text-white shadow-sm">
              AL
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-slate-900">AfriLeaders</div>
              <div className="text-[11px] font-medium text-slate-500">Leadership Academy</div>
            </div>
          </button>

          <nav className="hidden items-center gap-1 md:flex">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'paths', label: 'Learning Paths', icon: Compass },
              { id: 'catalog', label: 'All 150 Modules', icon: BookOpen }
            ].map((item) => {
              const Icon = item.icon
              const active = view === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => setView(item.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                    active ? 'bg-amber-50 text-amber-700' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              )
            })}
          </nav>

          <div>
            {user ? (
              <div className="flex items-center gap-3">
                <span className="hidden text-xs font-medium text-slate-600 sm:inline">
                  {user.email}
                </span>
                <button
                  onClick={() => supabase.auth.signOut()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowAuth(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
            <p className="mt-3 text-sm font-medium">Loading AfriLeaders curriculum from Supabase...</p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            Failed to load data from Supabase: {error}
          </div>
        ) : view === 'module' && activeModule ? (
          <ModuleReader
            module={activeModule}
            pillar={pillarMap[activeModule.pillar_id]}
            category={categoryMap[activeModule.category_id]}
            user={user}
            isCompleted={completedIds.has(activeModule.id)}
            onToggleComplete={toggleComplete}
            onBack={() => setView('catalog')}
            onNavigate={openModule}
            onOpenAuth={() => setShowAuth(true)}
          />
        ) : view === 'paths' ? (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Curated Learning Paths</h1>
              <p className="mt-1 text-sm text-slate-600">
                Guided tracks tailored to your current leadership stage.
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              {paths.map((path) => {
                const mods = pathModules
                  .filter((pm) => pm.path_id === path.id)
                  .map((pm) => moduleMap[pm.module_id])
                  .filter(Boolean)
                const doneCount = mods.filter((m) => completedIds.has(m.id)).length
                const pct = mods.length ? Math.round((doneCount / mods.length) * 100) : 0

                return (
                  <div key={path.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-2xl">{path.icon}</div>
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                        {doneCount} / {mods.length} Completed
                      </span>
                    </div>
                    <h2 className="mt-3 text-lg font-bold text-slate-900">{path.title}</h2>
                    <p className="mt-1 text-xs font-medium text-slate-500">{path.target_audience}</p>
                    <p className="mt-2 text-sm text-slate-600">{path.goal}</p>

                    <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full bg-amber-600 transition-all" style={{ width: `${pct}%` }} />
                    </div>

                    <div className="mt-5 space-y-2">
                      {mods.map((m) => {
                        const done = completedIds.has(m.id)
                        return (
                          <button
                            key={m.id}
                            onClick={() => openModule(m.id)}
                            className="flex w-full items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5 text-left text-sm transition hover:border-amber-300 hover:bg-amber-50/40"
                          >
                            <span className="flex items-center gap-2.5 font-medium text-slate-800">
                              <CheckCircle2
                                className={`h-4 w-4 shrink-0 ${done ? 'text-emerald-600' : 'text-slate-300'}`}
                              />
                              <span className="text-xs font-bold text-slate-400">#{m.id}</span>
                              <span className="line-clamp-1">{m.title}</span>
                            </span>
                            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : view === 'catalog' ? (
          <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Full Curriculum ({filteredModules.length})</h1>
                <p className="text-sm text-slate-600">All 150 AfriLeaders training modules with interactive worksheets.</p>
              </div>
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search module title, # or topic..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>

            {/* Pillar Filters */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSelectedPillar('all')}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  selectedPillar === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                All Pillars ({modules.length})
              </button>
              {pillars.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedPillar(String(p.id))}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    selectedPillar === String(p.id)
                      ? 'bg-amber-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {p.icon} {p.title}
                </button>
              ))}
            </div>

            {/* Module Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredModules.map((m) => {
                const done = completedIds.has(m.id)
                const pillar = pillarMap[m.pillar_id]
                const cat = categoryMap[m.category_id]
                return (
                  <button
                    key={m.id}
                    onClick={() => openModule(m.id)}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-amber-400 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                          Module {m.id}
                        </span>
                        {done && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
                      </div>
                      <h3 className="mt-3 font-bold text-slate-900 group-hover:text-amber-700">
                        {m.title}
                      </h3>
                      {cat && <p className="mt-1.5 text-xs font-medium text-slate-500">{cat.title}</p>}
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <span>{pillar?.icon} {pillar?.title}</span>
                      <span className="font-semibold text-amber-600">Start &rarr;</span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          /* Dashboard View */
          <div className="space-y-8">
            <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-amber-950 p-8 text-white shadow-xl">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    150 Live Training Modules Connected
                  </div>
                  <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                    Build World-Class Leaders Across Africa
                  </h1>
                  <p className="mt-3 text-sm leading-6 text-slate-300">
                    Practical, bite-sized management training with interactive action worksheets across Self-Mastery, Team Leadership, and Business Strategy.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      onClick={() => openModule(1)}
                      className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
                    >
                      Start Module 1
                    </button>
                    <button
                      onClick={() => setView('paths')}
                      className="rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
                    >
                      Explore Learning Paths
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-5 lg:w-72">
                  <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-amber-300">
                    <span>Your Progress</span>
                    <Award className="h-4 w-4" />
                  </div>
                  <div className="mt-3 text-3xl font-black">
                    {completedIds.size} <span className="text-base font-medium text-slate-400">/ {modules.length}</span>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div className="h-full bg-amber-400 transition-all" style={{ width: `${completionPct}%` }} />
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    {user ? `${completionPct}% of full curriculum completed` : 'Sign in to track your progress'}
                  </p>
                </div>
              </div>
            </div>

            {/* 3 Pillars */}
            <section>
              <h2 className="mb-4 text-lg font-bold text-slate-900">The 3 Leadership Pillars</h2>
              <div className="grid gap-5 md:grid-cols-3">
                {pillars.map((p) => {
                  const count = modules.filter((m) => m.pillar_id === p.id).length
                  return (
                    <button
                      key={p.id}
                      onClick={() => {
                        setSelectedPillar(String(p.id))
                        setView('catalog')
                      }}
                      className="rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:border-amber-400 hover:shadow-md"
                    >
                      <div className="text-3xl">{p.icon}</div>
                      <h3 className="mt-3 text-lg font-bold text-slate-900">{p.title}</h3>
                      <p className="text-xs font-semibold uppercase tracking-wide text-amber-600">{p.subtitle}</p>
                      <p className="mt-2 text-sm text-slate-600">{p.description}</p>
                      <div className="mt-4 text-xs font-bold text-slate-500">{count} Modules &rarr;</div>
                    </button>
                  )
                })}
              </div>
            </section>
          </div>
        )}
      </main>

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
    </div>
  )
}
