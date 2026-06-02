import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const ORANGE =  '#ff5a1f'
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const MET = { Running: 9.8, Cycling: 7.5, Swimming: 8.0, HIIT: 8.0, Rowing: 7.0, Walking: 3.5, Elliptical: 5.0, 'Jump Rope': 11.0, Other: 6.0 }
const COMMON_LIFTS = ['Bench Press', 'Barbell Squat', 'Deadlift', 'Overhead Press', 'Barbell Row', 'Romanian Deadlift', 'Leg Press', 'Pull-Up']

function bmiInfo(bmi) {
  if (bmi < 18.5) return { label: 'Underweight', color: '#3b82f6', note: 'You\'re below the healthy range. A nutrient-rich, balanced diet can help you build up steadily.' }
  if (bmi < 25) return { label: 'Healthy', color: '#16a34a', note: 'You\'re in the healthy range — consistency with training and nutrition will keep you here.' }
  if (bmi < 30) return { label: 'Overweight', color: '#f59e0b', note: 'A steady routine and balanced eating can move you toward the healthy range over time.' }
  return { label: 'Obese', color: '#dc2626', note: 'Steady, sustainable progress is what matters. Consider checking in with a health professional.' }
}

const epley = (w, r) => Math.round(w * (1 + r / 30))

function weekKey(dateStr) {
  const d = new Date(dateStr); const day = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - day); return ymd(d)
}
const shortDate = s => new Date(s).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })
const monthLabel = k => { const [y, m] = k.split('-'); return new Date(+y, +m - 1, 1).toLocaleDateString('en-MY', { month: 'short' }) }

export default function Tracker() {
  const { profile, activeProgram, loadProfile } = useAuth()
  const navigate = useNavigate()

  const [weights, setWeights] = useState([])
  const [strength, setStrength] = useState([])
  const [cardio, setCardio] = useState([])
  const [bookings, setBookings] = useState([])
  const [programDays, setProgramDays] = useState(0)
  const [loading, setLoading] = useState(true)
  const [attView, setAttView] = useState('weekly')
  const [toast, setToast] = useState(null)

  const goal = profile?.fitness_goal || activeProgram?.training_programs?.category || null
  const mode = goal === 'weight_loss' ? 'calories'
    : (goal === 'bulking' || goal === 'muscle_gain') ? 'strength'
    : goal === 'cardio' ? 'cardio'
    : (goal === 'yoga' || goal === 'kegel') ? 'consistency'
    : null

  useEffect(() => { if (profile?.id) loadAll() }, [profile?.id, activeProgram?.id])

  async function loadAll() {
    setLoading(true)
    const start = new Date(); start.setDate(start.getDate() - 90)
    const startStr = ymd(start)

    const [bm, sl, cl, bk] = await Promise.all([
      supabase.from('body_metrics').select('*').eq('user_id', profile.id).gte('logged_on', startStr).order('logged_on'),
      supabase.from('strength_logs').select('*').eq('user_id', profile.id).gte('logged_on', startStr).order('logged_on'),
      supabase.from('cardio_logs').select('*').eq('user_id', profile.id).gte('logged_on', startStr).order('logged_on'),
      supabase.from('session_bookings').select('status, gym_sessions(session_date)').eq('user_id', profile.id).eq('status', 'confirmed'),
    ])
    setWeights(bm.data ?? [])
    setStrength(sl.data ?? [])
    setCardio(cl.data ?? [])
    setBookings(bk.data ?? [])

    if (activeProgram?.id) {
      const { count } = await supabase.from('program_day_completions')
        .select('*', { count: 'exact', head: true })
        .eq('user_program_id', activeProgram.id)
      setProgramDays(count ?? 0)
    } else setProgramDays(0)

    setLoading(false)
  }

  function toastMsg(m) { setToast(m); setTimeout(() => setToast(null), 2500) }

  const latestWeight = weights.length ? Number(weights[weights.length - 1].weight_kg) : (profile?.weight_kg ? Number(profile.weight_kg) : null)
  const heightM = profile?.height_cm ? Number(profile.height_cm) / 100 : null
  const bmi = latestWeight && heightM ? +(latestWeight / (heightM * heightM)).toFixed(1) : null
  const bmiData = bmi ? bmiInfo(bmi) : null

  // Attendance aggregation (past sessions only, 3 months)
  const attendance = useMemo(() => {
    const today = ymd(new Date())
    const past = bookings.filter(b => b.gym_sessions && b.gym_sessions.session_date <= today)
    const map = {}
    past.forEach(b => {
      const date = b.gym_sessions.session_date
      const key = attView === 'weekly' ? weekKey(date) : date.slice(0, 7)
      const label = attView === 'weekly' ? shortDate(key) : monthLabel(key)
      if (!map[key]) map[key] = { label, count: 0 }
      map[key].count++
    })
    return { total: past.length, series: Object.keys(map).sort().map(k => map[k]) }
  }, [bookings, attView])

  // Weight trend
  const weightSeries = weights.map(w => ({ label: shortDate(w.logged_on), value: Number(w.weight_kg) }))

  if (!profile) return null

  return (
    <div style={{ maxWidth: 820, margin: '0 auto', padding: '0 16px' }}>
      {toast && <div style={toastStyle}>{toast}</div>}

      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Your Progress</h1>
        <p style={{ color: '#888', fontSize: 14, marginTop: 4 }}>
          {mode ? `Tracking tuned to your goal: ${goal.replace('_', ' ')}` : 'Set a fitness goal to unlock goal-specific tracking'}
        </p>
      </div>

      {loading ? <p style={{ color: '#aaa' }}>Loading your progress...</p> : (
        <>
          {/* BMI */}
          <BmiCard
            bmi={bmi} bmiData={bmiData} latestWeight={latestWeight} heightM={heightM}
            weightSeries={weightSeries} navigate={navigate}
            onLog={async (kg) => {
              await supabase.from('body_metrics').insert({ user_id: profile.id, weight_kg: kg })
              await supabase.from('profiles').update({ weight_kg: kg }).eq('id', profile.id)
              await loadProfile(profile.id); await loadAll(); toastMsg('Weight logged ✓')
            }}
          />

          {/* Attendance */}
          <div style={{ ...card, marginBottom: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h2 style={sectionTitle}>Gym Attendance</h2>
                <p style={{ color: '#888', fontSize: 13, margin: '2px 0 0' }}>{attendance.total} sessions in the last 3 months</p>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {['weekly', 'monthly'].map(v => (
                  <button key={v} onClick={() => setAttView(v)} style={toggle(attView === v)}>{v[0].toUpperCase() + v.slice(1)}</button>
                ))}
              </div>
            </div>
            {attendance.series.length ? <VBars data={attendance.series} color="#22c55e" /> :
              <Empty icon="📅" text="No attended sessions yet. Book a session to start building your history." />}
          </div>

          {/* Program correlation */}
          {activeProgram && (
            <div style={{ ...card, marginBottom: 18, display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ fontSize: 30 }}>🎯</div>
              <div>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>{activeProgram.training_programs?.title}</p>
                <p style={{ margin: '2px 0 0', fontSize: 13, color: '#666' }}>
                  {programDays} workout day{programDays === 1 ? '' : 's'} completed · Week {activeProgram.current_week} of {activeProgram.training_programs?.duration_weeks}
                </p>
              </div>
            </div>
          )}

          {/* Goal-specific */}
          {!mode ? (
            <div style={card}>
              <Empty icon="🎯" text="Set your fitness goal in your profile to unlock personalised tracking — strength, cardio, or calories." />
              <button onClick={() => navigate('/profile')} style={{ ...primaryBtn, marginTop: 14 }}>Set My Goal</button>
            </div>
          ) : mode === 'strength' ? (
            <StrengthSection logs={strength} profileId={profile.id} reload={loadAll} toastMsg={toastMsg} />
          ) : mode === 'cardio' ? (
            <CardioSection logs={cardio} weightKg={latestWeight} profileId={profile.id} reload={loadAll} toastMsg={toastMsg} mode="cardio" />
          ) : mode === 'calories' ? (
            <CardioSection logs={cardio} weightKg={latestWeight} profileId={profile.id} reload={loadAll} toastMsg={toastMsg} mode="calories" programDays={programDays} />
          ) : (
            <ConsistencySection attendance={attendance.total} programDays={programDays} />
          )}
        </>
      )}
    </div>
  )
}

function BmiCard({ bmi, bmiData, latestWeight, heightM, weightSeries, onLog, navigate }) {
  const [val, setVal] = useState('')
  const [saving, setSaving] = useState(false)
  return (
    <div style={{ ...card, marginBottom: 18 }}>
      <h2 style={sectionTitle}>Body & BMI</h2>
      {!heightM ? (
        <div style={{ marginTop: 10 }}>
          <Empty icon="📏" text="Add your height in your profile to calculate BMI." />
          <button onClick={() => navigate('/profile')} style={{ ...primaryBtn, marginTop: 12 }}>Update Profile</button>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', margin: '14px 0' }}>
            <div style={{ width: 110, height: 110, borderRadius: '50%', border: `6px solid ${bmiData?.color ?? '#e0e0e0'}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <span style={{ fontSize: 26, fontWeight: 800, color: bmiData?.color ?? '#888' }}>{bmi ?? '—'}</span>
              <span style={{ fontSize: 11, color: '#888' }}>BMI</span>
            </div>
            <div style={{ flex: 1, minWidth: 200 }}>
              {bmiData && <span style={{ fontSize: 13, fontWeight: 700, padding: '4px 12px', borderRadius: 20, background: bmiData.color + '22', color: bmiData.color }}>{bmiData.label}</span>}
              <p style={{ fontSize: 13, color: '#666', lineHeight: 1.6, margin: '10px 0 0' }}>{bmiData?.note ?? 'Log your weight to see your BMI.'}</p>
              {latestWeight && <p style={{ fontSize: 12, color: '#aaa', margin: '6px 0 0' }}>Current: {latestWeight} kg · {Math.round(heightM * 100)} cm</p>}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <input type="number" step="0.1" value={val} onChange={e => setVal(e.target.value)} placeholder="Log today's weight (kg)"
              style={{ flex: 1, padding: '11px 14px', borderRadius: 10, border: '1px solid #e0e0e0', fontSize: 14, boxSizing: 'border-box' }} />
            <button disabled={!val || saving} onClick={async () => { setSaving(true); await onLog(Number(val)); setVal(''); setSaving(false) }}
              style={{ ...primaryBtn, opacity: !val ? 0.5 : 1, width: 'auto', padding: '11px 20px' }}>
              {saving ? '...' : 'Log'}
            </button>
          </div>

          {weightSeries.length > 1 && (
            <div style={{ marginTop: 18 }}>
              <p style={{ fontSize: 12, color: '#888', fontWeight: 600, margin: '0 0 10px' }}>WEIGHT TREND</p>
              <VBars data={weightSeries.map(w => ({ label: w.label, count: w.value }))} color={PURPLE} unit="kg" />
            </div>
          )}
        </>
      )}
    </div>
  )
}

function StrengthSection({ logs, profileId, reload, toastMsg }) {
  const [ex, setEx] = useState(COMMON_LIFTS[0])
  const [w, setW] = useState(''); const [reps, setReps] = useState(''); const [saving, setSaving] = useState(false)

  const bests = useMemo(() => {
    const map = {}
    logs.forEach(l => {
      const orm = epley(Number(l.weight_kg), l.reps)
      if (!map[l.exercise_name] || orm > map[l.exercise_name]) map[l.exercise_name] = orm
    })
    return Object.entries(map).sort((a, b) => b[1] - a[1])
  }, [logs])

  const volumeSeries = useMemo(() => {
    const map = {}
    logs.forEach(l => {
      const key = l.logged_on
      map[key] = (map[key] ?? 0) + Number(l.weight_kg) * l.reps
    })
    return Object.keys(map).sort().map(k => ({ label: shortDate(k), count: Math.round(map[k]) }))
  }, [logs])

  async function add() {
    if (!w || !reps) return
    setSaving(true)
    await supabase.from('strength_logs').insert({ user_id: profileId, exercise_name: ex, weight_kg: Number(w), reps: Number(reps) })
    setW(''); setReps(''); await reload(); toastMsg('Lift logged 💪'); setSaving(false)
  }

  return (
    <div style={card}>
      <h2 style={sectionTitle}>Strength Progress</h2>
      <p style={{ color: '#888', fontSize: 13, margin: '2px 0 16px' }}>Log your working sets — we track total volume and estimated 1-rep max.</p>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
        <select value={ex} onChange={e => setEx(e.target.value)} style={{ flex: '1 1 160px', padding: '11px 12px', borderRadius: 10, border: '1px solid #e0e0e0', fontSize: 14 }}>
          {COMMON_LIFTS.map(l => <option key={l}>{l}</option>)}
        </select>
        <input type="number" value={w} onChange={e => setW(e.target.value)} placeholder="kg" style={miniInput} />
        <input type="number" value={reps} onChange={e => setReps(e.target.value)} placeholder="reps" style={miniInput} />
        <button onClick={add} disabled={!w || !reps || saving} style={{ ...primaryBtn, width: 'auto', padding: '11px 20px', opacity: (!w || !reps) ? 0.5 : 1 }}>{saving ? '...' : 'Log'}</button>
      </div>

      {bests.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <p style={{ fontSize: 12, color: '#888', fontWeight: 600, margin: '0 0 10px' }}>ESTIMATED 1-REP MAX (PERSONAL BESTS)</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {bests.map(([name, orm]) => (
              <div key={name} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: '#f8f8f8', borderRadius: 10 }}>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{name}</span>
                <span style={{ fontSize: 14, fontWeight: 800, color: PURPLE }}>{orm} kg</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {volumeSeries.length > 0 ? (
        <div>
          <p style={{ fontSize: 12, color: '#888', fontWeight: 600, margin: '0 0 10px' }}>TOTAL VOLUME PER SESSION (kg lifted)</p>
          <VBars data={volumeSeries} color="#f59e0b" />
        </div>
      ) : <Empty icon="🏋️" text="Log your first lift to start tracking strength gains." />}
    </div>
  )
}

function CardioSection({ logs, weightKg, profileId, reload, toastMsg, mode, programDays }) {
  const [act, setAct] = useState('Running')
  const [dur, setDur] = useState(''); const [dist, setDist] = useState(''); const [saving, setSaving] = useState(false)

  async function add() {
    if (!dur) return
    setSaving(true)
    const kg = weightKg ?? 70
    const cals = Math.round((MET[act] ?? 6) * kg * (Number(dur) / 60))
    await supabase.from('cardio_logs').insert({
      user_id: profileId, activity: act, duration_min: Number(dur),
      distance_km: dist ? Number(dist) : null, calories: cals,
    })
    setDur(''); setDist(''); await reload(); toastMsg('Session logged 🔥'); setSaving(false)
  }

  const thisMonth = new Date().toISOString().slice(0, 7)
  const monthCals = logs.filter(l => l.logged_on.slice(0, 7) === thisMonth).reduce((t, l) => t + (l.calories ?? 0), 0)
  const totalDuration = logs.reduce((t, l) => t + l.duration_min, 0)
  const totalDistance = logs.reduce((t, l) => t + Number(l.distance_km ?? 0), 0)

  const calorieMonthly = useMemo(() => {
    const map = {}
    logs.forEach(l => { const k = l.logged_on.slice(0, 7); map[k] = (map[k] ?? 0) + (l.calories ?? 0) })
    return Object.keys(map).sort().map(k => ({ label: monthLabel(k), count: map[k] }))
  }, [logs])

  const durationSeries = logs.map(l => ({ label: shortDate(l.logged_on), count: l.duration_min }))

  return (
    <div style={card}>
      <h2 style={sectionTitle}>{mode === 'calories' ? 'Calories Burnt' : 'Cardio Performance'}</h2>
      <p style={{ color: '#888', fontSize: 13, margin: '2px 0 16px' }}>
        {mode === 'calories' ? 'Log your sessions — calories are estimated from activity, weight and time.' : 'Log your sessions to track duration and distance over time.'}
      </p>

      {mode === 'calories' && (
        <div style={{ display: 'flex', gap: 12, marginBottom: 18, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 140, background: '#fff8e1', borderRadius: 12, padding: '16px 18px' }}>
            <p style={{ fontSize: 11, color: '#b45309', fontWeight: 700, margin: 0, textTransform: 'uppercase' }}>This Month</p>
            <p style={{ fontSize: 28, fontWeight: 800, color: '#f59e0b', margin: '4px 0 0' }}>{monthCals.toLocaleString()}</p>
            <p style={{ fontSize: 12, color: '#aaa', margin: 0 }}>kcal burnt (est.)</p>
          </div>
          {programDays != null && (
            <div style={{ flex: 1, minWidth: 140, background: '#f0fdf4', borderRadius: 12, padding: '16px 18px' }}>
              <p style={{ fontSize: 11, color: '#16a34a', fontWeight: 700, margin: 0, textTransform: 'uppercase' }}>Program</p>
              <p style={{ fontSize: 28, fontWeight: 800, color: '#16a34a', margin: '4px 0 0' }}>{programDays}</p>
              <p style={{ fontSize: 12, color: '#aaa', margin: 0 }}>workout days done</p>
            </div>
          )}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
        <select value={act} onChange={e => setAct(e.target.value)} style={{ flex: '1 1 140px', padding: '11px 12px', borderRadius: 10, border: '1px solid #e0e0e0', fontSize: 14 }}>
          {Object.keys(MET).map(a => <option key={a}>{a}</option>)}
        </select>
        <input type="number" value={dur} onChange={e => setDur(e.target.value)} placeholder="mins" style={miniInput} />
        <input type="number" step="0.1" value={dist} onChange={e => setDist(e.target.value)} placeholder="km (opt)" style={miniInput} />
        <button onClick={add} disabled={!dur || saving} style={{ ...primaryBtn, width: 'auto', padding: '11px 20px', opacity: !dur ? 0.5 : 1 }}>{saving ? '...' : 'Log'}</button>
      </div>

      {logs.length === 0 ? <Empty icon="🏃" text="Log your first session to start tracking." /> : mode === 'calories' ? (
        calorieMonthly.length > 0 && <><p style={{ fontSize: 12, color: '#888', fontWeight: 600, margin: '0 0 10px' }}>CALORIES BURNT PER MONTH (est.)</p><VBars data={calorieMonthly} color="#f59e0b" /></>
      ) : (
        <>
          <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
            <MiniStat label="Total time" value={`${totalDuration} min`} />
            <MiniStat label="Total distance" value={`${totalDistance.toFixed(1)} km`} />
          </div>
          <p style={{ fontSize: 12, color: '#888', fontWeight: 600, margin: '0 0 10px' }}>SESSION DURATION (min)</p>
          <VBars data={durationSeries} color="#3b82f6" />
        </>
      )}
    </div>
  )
}

function ConsistencySection({ attendance, programDays }) {
  return (
    <div style={card}>
      <h2 style={sectionTitle}>Consistency</h2>
      <p style={{ color: '#888', fontSize: 13, margin: '2px 0 16px' }}>For yoga and pelvic-floor work, showing up regularly is what drives results.</p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <MiniStat label="Sessions attended (3mo)" value={attendance} />
        <MiniStat label="Program days completed" value={programDays} />
      </div>
      <p style={{ fontSize: 13, color: '#666', lineHeight: 1.6, marginTop: 16 }}>
        Keep a steady rhythm — consistency over intensity. Your attendance and program progress above are the metrics that matter most for this goal.
      </p>
    </div>
  )
}

function VBars({ data, color, unit }) {
  const max = Math.max(...data.map(d => d.count), 1)
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', height: 160, overflowX: 'auto', paddingBottom: 4 }}>
      {data.map((d, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: '0 0 auto', minWidth: 40 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#666', marginBottom: 4 }}>{d.count}{unit ? '' : ''}</span>
          <div style={{ width: 32, height: Math.max(Math.round((d.count / max) * 120), 3), background: color, borderRadius: '6px 6px 0 0', transition: 'height 0.4s' }} />
          <span style={{ fontSize: 10, color: '#888', marginTop: 6, whiteSpace: 'nowrap' }}>{d.label}</span>
        </div>
      ))}
    </div>
  )
}

const MiniStat = ({ label, value }) => (
  <div style={{ flex: 1, minWidth: 120, background: '#f8f8f8', borderRadius: 12, padding: '14px 16px' }}>
    <p style={{ fontSize: 11, color: '#888', margin: 0, textTransform: 'uppercase', fontWeight: 600 }}>{label}</p>
    <p style={{ fontSize: 22, fontWeight: 800, margin: '4px 0 0' }}>{value}</p>
  </div>
)

const Empty = ({ icon, text }) => (
  <div style={{ textAlign: 'center', padding: '24px 16px' }}>
    <p style={{ fontSize: 30, margin: '0 0 8px' }}>{icon}</p>
    <p style={{ color: '#888', fontSize: 14, margin: 0, lineHeight: 1.6 }}>{text}</p>
  </div>
)

const card = { background: '#fff', borderRadius: 16, padding: '22px 24px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }
const sectionTitle = { fontSize: 17, fontWeight: 700, margin: 0 }
const primaryBtn = { width: '100%', padding: '12px', background: '#ff5a1f', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: 'pointer' }
const miniInput = { width: 90, padding: '11px 12px', borderRadius: 10, border: '1px solid #e0e0e0', fontSize: 14, boxSizing: 'border-box' }
const toggle = active => ({ padding: '7px 14px', borderRadius: 9, fontSize: 12, fontWeight: 700, cursor: 'pointer', border: active ? '2px solid #1a1a1d' : '1px solid #e0e0e0', background: active ? '#1a1a1d' : '#fff', color: active ? '#fff' : '#666' })
const toastStyle = { position: 'fixed', top: 24, right: 24, zIndex: 1300, background: '#1a1a1d', color: '#fff', padding: '12px 24px', borderRadius: 10, fontWeight: 700, fontSize: 14, boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }