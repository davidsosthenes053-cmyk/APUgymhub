import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const ALL_CATEGORIES = [
  { key: 'weight_loss', label: 'Weight Loss', icon: '🔥', description: 'Burn fat, preserve muscle' },
  { key: 'bulking', label: 'Bulking', icon: '💪', description: 'Build mass and strength' },
  { key: 'muscle_gain', label: 'Muscle Gain / Legs', icon: '🏋️', description: 'Chest, abs, legs and more' },
  { key: 'cardio', label: 'Cardio', icon: '🏃', description: 'Build endurance and stamina' },
  { key: 'kegel', label: 'Kegel', icon: '🧘', description: 'Pelvic floor and core health' },
  { key: 'yoga', label: 'Yoga', icon: '🌿', description: 'Flexibility and mindfulness' },
]

const DIFFICULTY_COLOR = {
  beginner: { bg: '#f0fdf4', color: '#16a34a' },
  intermediate: { bg: '#fff8e1', color: '#f59e0b' },
  advanced: { bg: '#fff0f0', color: '#dc2626' },
}

const ONBOARDING_QUESTIONS = [
  {
    key: 'training_days',
    question: 'How many days per week are you willing to train?',
    options: [
      { label: '3 Days Per Week (Recommended)', value: '3' },
      { label: '4 Days Per Week (Accelerated)', value: '4' },
      { label: '5 Days Per Week (High Performance)', value: '5' },
    ]
  },
  {
    key: 'duration',
    question: 'How long do you prefer to train per session?',
    options: [
      { label: 'Under 30 minutes', value: 'short' },
      { label: '30–45 minutes', value: 'medium' },
      { label: '45–60 minutes', value: 'long' },
      { label: 'Over 60 minutes', value: 'very_long' },
    ]
  },
  {
    key: 'level',
    question: 'What is your current fitness level?',
    options: [
      { label: 'Complete beginner', value: 'beginner' },
      { label: 'Some experience', value: 'intermediate' },
      { label: 'Advanced athlete', value: 'advanced' },
    ]
  },
  {
    key: 'goals',
    question: 'Select your fitness goals',
    multi: true,
    options: [
      { label: '🔥 Lose weight', value: 'weight_loss' },
      { label: '💪 Build muscle mass', value: 'bulking' },
      { label: '🏋️ Tone, sculpt & legs', value: 'muscle_gain' },
      { label: '🏃 Improve cardio', value: 'cardio' },
      { label: '🧘 Pelvic health', value: 'kegel' },
      { label: '🌿 Yoga and flexibility', value: 'yoga' },
    ]
  },
]

function getFallbackExercises(category, dayNum, weekNum) {
  const library = {
    bulking: [
      { exercise_name: 'Barbell Bench Press', sets: 4, reps: '6-8', notes: 'Flat bench. Lower bar to mid-chest, full press to lockout. Add 2.5kg when you hit top of rep range.' },
      { exercise_name: 'Overhead Barbell Press', sets: 4, reps: '8', notes: 'Standing or seated. Press straight up, lock out at top, lower under control.' },
      { exercise_name: 'Incline Dumbbell Press', sets: 3, reps: '10', notes: '30-45 degree incline. Feel the stretch at the bottom, squeeze at the top.' },
      { exercise_name: 'Weighted Dips', sets: 3, reps: '8-10', notes: 'Slight forward lean targets chest. Add weight via belt when bodyweight becomes easy.' },
      { exercise_name: 'Barbell Back Squat', sets: 4, reps: '6', notes: 'Below parallel. 3 second descent. Drive through heels, keep chest up.' },
      { exercise_name: 'Deadlift', sets: 4, reps: '5', notes: 'Neutral spine throughout. Push floor away, do not pull with your back.' },
    ],
    muscle_gain: [
      { exercise_name: 'Barbell Back Squat', sets: 4, reps: '8-10', notes: 'Full depth. Drive hard through mid-foot. 2 second pause at bottom on last set.' },
      { exercise_name: 'Romanian Deadlift', sets: 4, reps: '10', notes: 'Hinge at hips, soft knee bend. Feel deep hamstring stretch, squeeze glutes at top.' },
      { exercise_name: 'Leg Press', sets: 3, reps: '12', notes: 'High foot placement for more glute activation. Full range, do not lock knees.' },
      { exercise_name: 'Walking Lunges', sets: 3, reps: '12 each leg', notes: 'Step forward, lower back knee 1 inch from floor. Drive through front heel.' },
      { exercise_name: 'Standing Calf Raises', sets: 4, reps: '15', notes: 'Full range of motion. Pause 2 seconds at top, stretch fully at bottom.' },
      { exercise_name: 'Dumbbell Shoulder Press', sets: 3, reps: '10', notes: 'Press overhead without arching lower back. Control the descent.' },
    ],
    weight_loss: [
      { exercise_name: 'Kettlebell Swings', sets: 4, reps: '20', notes: 'Explosive hip hinge. Power comes from glutes, not arms. Keep back flat throughout.' },
      { exercise_name: 'Dumbbell Thrusters', sets: 4, reps: '12', notes: 'Squat down then immediately press dumbbells overhead in one fluid movement.' },
      { exercise_name: 'Burpees', sets: 3, reps: '45 sec', notes: 'Jump up, drop to floor, chest touches ground, jump feet back in, repeat. Max reps.' },
      { exercise_name: 'Mountain Climbers', sets: 3, reps: '60 sec', notes: 'High plank position. Drive knees to chest alternately at a fast controlled pace.' },
      { exercise_name: 'Jump Squats', sets: 3, reps: '15', notes: 'Squat to parallel then explode up. Land softly with bent knees.' },
      { exercise_name: 'Push-Ups', sets: 3, reps: '15', notes: 'Chest to floor. Straight line from head to heels. Modify on knees if needed.' },
    ],
    cardio: [
      { exercise_name: 'Treadmill Intervals', sets: 8, reps: '1 min fast / 1 min walk', notes: 'Sprint at 80% max effort for 1 minute, walk at recovery pace. 8 complete cycles.' },
      { exercise_name: 'Rowing Machine', sets: 4, reps: '500m', notes: 'Drive with legs first, then lean back, then pull arms. Consistent stroke rate.' },
      { exercise_name: 'Jump Rope', sets: 5, reps: '3 min', notes: 'Basic bounce or alternate feet. Keep elbows close to body, wrists do the rotation.' },
      { exercise_name: 'Box Step-Ups', sets: 3, reps: '1 min each leg', notes: 'Drive through heel of working leg. Full hip extension at top.' },
      { exercise_name: 'Cycling Sprints', sets: 6, reps: '30 sec max effort', notes: 'All out effort for 30 seconds, easy pedal for 90 seconds recovery.' },
    ],
    yoga: [
      { exercise_name: 'Sun Salutation A', sets: 5, reps: '5 full flows', notes: 'Mountain pose — forward fold — half lift — plank — chaturanga — upward dog — downward dog. Match breath to movement.' },
      { exercise_name: 'Warrior I', sets: 3, reps: '5 breaths each side', notes: 'Back foot at 45 degrees, front knee over ankle. Arms overhead, relax shoulders away from ears.' },
      { exercise_name: 'Warrior II', sets: 3, reps: '5 breaths each side', notes: 'Hips open to side, front knee tracks over second toe. Arms parallel to floor, gaze forward.' },
      { exercise_name: 'Downward Facing Dog', sets: 4, reps: '60 sec', notes: 'Press heels toward floor, lengthen spine. Pedal feet to warm up hamstrings.' },
      { exercise_name: "Child's Pose", sets: 2, reps: '2 min', notes: 'Wide knees, arms extended or by sides. Breathe into lower back. Full rest position.' },
      { exercise_name: 'Seated Forward Fold', sets: 3, reps: '90 sec', notes: 'Hinge from hips, not waist. Hold shins or feet. Breathe into the stretch, do not force it.' },
    ],
    kegel: [
      { exercise_name: 'Basic Kegel Hold', sets: 3, reps: '10 holds', notes: 'Squeeze pelvic floor as if stopping urination. Hold 5 seconds, release 5 seconds. Do not hold breath.' },
      { exercise_name: 'Quick Flick Contractions', sets: 3, reps: '15', notes: 'Rapid contract and release. Trains fast-twitch pelvic floor fibers. 1 second on, 1 second off.' },
      { exercise_name: 'Glute Bridge with Kegel', sets: 3, reps: '12', notes: 'Bridge up, squeeze pelvic floor at the top for 3 seconds. Lower with control.' },
      { exercise_name: 'Standing Kegel Hold', sets: 3, reps: '10 holds', notes: 'Stand upright, feet shoulder-width. Contract without moving glutes or thighs. 5 second hold.' },
      { exercise_name: 'Elevator Kegel', sets: 3, reps: '8 holds', notes: 'Contract in stages like an elevator going up floors 1-4. Hold at top 5 seconds, release slowly.' },
    ]
  }

  const routine = library[category] || library['muscle_gain']
  const startIndex = (dayNum - 1) % 2 === 0 ? 0 : 3
  const selected = routine.slice(startIndex, startIndex + 4).length >= 3
    ? routine.slice(startIndex, startIndex + 4)
    : routine.slice(0, 4)

  return selected.map((ex, idx) => ({
    id: `fallback-${category}-w${weekNum}-d${dayNum}-${idx}`,
    exercise_name: ex.exercise_name,
    sets: ex.sets,
    reps: ex.reps,
    rest_seconds: category === 'bulking' ? 120 : category === 'cardio' ? 60 : 90,
    notes: ex.notes,
  }))
}

export default function Programs() {
  const { profile, tier, isPremium, loadProfile, activeProgram, setActiveProgram, loadActiveProgram } = useAuth()
  const navigate = useNavigate()

  const [showOnboarding, setShowOnboarding] = useState(!profile?.fitness_goal)
  const [onboardingStep, setOnboardingStep] = useState(0)
  const [onboardingAnswers, setOnboardingAnswers] = useState({})
  const [multiSelected, setMultiSelected] = useState([])

  const [selectedCategories, setSelectedCategories] = useState(
    profile?.fitness_goal ? [profile.fitness_goal] : []
  )
  const [activeCategory, setActiveCategory] = useState(profile?.fitness_goal ?? null)
  const [programs, setPrograms] = useState([])
  const [selectedProgram, setSelectedProgram] = useState(null)
  const [exercises, setExercises] = useState([])
  const [selectedWeek, setSelectedWeek] = useState(1)
  const [loading, setLoading] = useState(false)
  const [exLoading, setExLoading] = useState(false)

  const [activeProgramExercises, setActiveProgramExercises] = useState([])
  const [completedExercises, setCompletedExercises] = useState([])
  const [completedDays, setCompletedDays] = useState([])
  const [starting, setStarting] = useState(false)
  const [activeTab, setActiveTab] = useState('workout')

  const [nutritionPlan, setNutritionPlan] = useState(null)
  const [nutritionMeals, setNutritionMeals] = useState([])
  const [nutritionLoading, setNutritionLoading] = useState(false)

  const [toast, setToast] = useState(null)

  const userName = profile?.full_name || 'Member'
  const userInitials = profile?.full_name
    ? profile.full_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : 'U'
  const maxGoals = tier === 'elite' ? 6 : tier === 'premium' ? 3 : 2

  // Load exercises and completions whenever activeProgram changes
  useEffect(() => {
    if (!activeProgram) return
    loadActiveProgramExercises()
    loadCompletions()
    loadNutrition(activeProgram.training_programs?.category ?? activeCategory)
  }, [activeProgram?.id, activeProgram?.current_week, activeProgram?.current_day])

  useEffect(() => {
    if (activeCategory) {
      loadPrograms(activeCategory)
      loadNutrition(activeCategory)
    }
  }, [activeCategory])

  async function loadActiveProgramExercises() {
    if (!activeProgram) return
    const programId = activeProgram.training_programs?.id ?? activeProgram.program_id
    const currentWeek = activeProgram.current_week ?? 1
    const currentDay = activeProgram.current_day ?? 1

    const { data } = await supabase
      .from('program_exercises')
      .select('*')
      .eq('program_id', programId)
      .eq('week_number', currentWeek)
      .eq('day_number', currentDay)
      .order('order_index')

    const category = activeProgram.training_programs?.category ?? 'muscle_gain'
    setActiveProgramExercises(
      data && data.length > 0
        ? data
        : getFallbackExercises(category, currentDay, currentWeek)
    )
  }

  async function loadCompletions() {
    if (!activeProgram) return
    const [{ data: exComp }, { data: dayComp }] = await Promise.all([
      supabase.from('exercise_completions')
        .select('exercise_id')
        .eq('user_id', profile.id)
        .eq('user_program_id', activeProgram.id)
        .eq('week_number', activeProgram.current_week ?? 1)
        .eq('day_number', activeProgram.current_day ?? 1),
      supabase.from('program_day_completions')
        .select('week_number, day_number')
        .eq('user_id', profile.id)
        .eq('user_program_id', activeProgram.id),
    ])
    setCompletedExercises(exComp?.map(e => e.exercise_id) ?? [])
    setCompletedDays(dayComp ?? [])
  }

  async function loadPrograms(category) {
    setLoading(true)
    setSelectedProgram(null)
    setExercises([])
    const { data } = await supabase
      .from('training_programs')
      .select('*')
      .eq('category', category)
      .order('is_premium')
    setPrograms(data ?? [])
    setLoading(false)
  }

  async function loadNutrition(category) {
    if (!category) return
    setNutritionLoading(true)
    const { data: plan } = await supabase
      .from('nutrition_plans')
      .select('*')
      .eq('goal', category)
      .eq('is_premium', false)
      .limit(1)
      .maybeSingle()

    if (plan) {
      setNutritionPlan(plan)
      const { data: meals } = await supabase
        .from('nutrition_meals')
        .select('*')
        .eq('plan_id', plan.id)
        .order('order_index')
      setNutritionMeals(meals ?? [])
    } else {
      setNutritionPlan(null)
      setNutritionMeals([])
    }
    setNutritionLoading(false)
  }

  async function loadExercises(programOrId, week) {
    setExLoading(true)
    const programId = typeof programOrId === 'object' ? programOrId.id : programOrId
    const { data } = await supabase
      .from('program_exercises')
      .select('*')
      .eq('program_id', programId)
      .eq('week_number', week)
      .order('day_number')
      .order('order_index')
    setExercises(data ?? [])
    setExLoading(false)
  }

  async function selectProgram(program) {
    if (program.is_premium && !isPremium) return
    setSelectedProgram(program)
    setSelectedWeek(1)
    await loadExercises(program, 1)
  }

  async function startProgram() {
    if (!selectedProgram || !profile?.id) return
    setStarting(true)

    await supabase.from('user_programs')
      .update({ is_active: false })
      .eq('user_id', profile.id)
      .eq('is_active', true)

    const { data: newProgram } = await supabase
      .from('user_programs')
      .insert({
        user_id: profile.id,
        program_id: selectedProgram.id,
        current_week: 1,
        current_day: 1,
        is_active: true,
      })
      .select('*, training_programs(id, title, category, duration_weeks, difficulty)')
      .single()

    if (newProgram) {
      setActiveProgram(newProgram)
      setActiveTab('workout')
    }

    showToastMsg(`"${selectedProgram.title}" started! Let's go 💪`)
    setSelectedProgram(null)
    setStarting(false)
  }

  async function toggleExerciseComplete(exerciseId) {
    if (!activeProgram) return
    const isFallback = String(exerciseId).startsWith('fallback-')
    const isDone = completedExercises.includes(exerciseId)

    if (isDone) {
      setCompletedExercises(prev => prev.filter(id => id !== exerciseId))
      if (!isFallback) {
        await supabase.from('exercise_completions')
          .delete()
          .eq('user_id', profile.id)
          .eq('user_program_id', activeProgram.id)
          .eq('exercise_id', exerciseId)
      }
    } else {
      setCompletedExercises(prev => [...prev, exerciseId])
      if (!isFallback) {
        await supabase.from('exercise_completions').upsert({
          user_id: profile.id,
          user_program_id: activeProgram.id,
          exercise_id: exerciseId,
          week_number: activeProgram.current_week ?? 1,
          day_number: activeProgram.current_day ?? 1,
        })
      }
    }
  }

  async function completeDay() {
    if (!activeProgram) return
    const currentWeek = activeProgram.current_week ?? 1
    const currentDay = activeProgram.current_day ?? 1
    const totalWeeks = activeProgram.training_programs?.duration_weeks ?? 8
    const trainingDays = profile?.training_days ?? 3

    await supabase.from('program_day_completions').upsert({
      user_id: profile.id,
      user_program_id: activeProgram.id,
      week_number: currentWeek,
      day_number: currentDay,
    })

    const isLastDay = currentDay >= trainingDays
    const isLastWeek = currentWeek >= totalWeeks

    if (isLastDay && isLastWeek) {
      await supabase.from('user_programs').update({ is_active: false }).eq('id', activeProgram.id)
      setActiveProgram(null)
      setCompletedExercises([])
      setCompletedDays([])
      showToastMsg('Program complete! Amazing work 🏆')
    } else if (isLastDay) {
      const updated = { ...activeProgram, current_week: currentWeek + 1, current_day: 1 }
      await supabase.from('user_programs')
        .update({ current_week: currentWeek + 1, current_day: 1 })
        .eq('id', activeProgram.id)
      setActiveProgram(updated)
      setCompletedExercises([])
      showToastMsg(`Week ${currentWeek} complete! Starting Week ${currentWeek + 1} 🔥`)
    } else {
      const updated = { ...activeProgram, current_day: currentDay + 1 }
      await supabase.from('user_programs')
        .update({ current_day: currentDay + 1 })
        .eq('id', activeProgram.id)
      setActiveProgram(updated)
      setCompletedExercises([])
      showToastMsg(`Day ${currentDay} done! Next up: Day ${currentDay + 1}`)
    }
  }

  async function cancelProgram() {
    if (!activeProgram) return
    if (!window.confirm('Are you sure you want to cancel this program? Your progress will be lost.')) return
    await supabase.from('user_programs').update({ is_active: false }).eq('id', activeProgram.id)
    setActiveProgram(null)
    setActiveProgramExercises([])
    setCompletedExercises([])
    setCompletedDays([])
    showToastMsg('Program cancelled. You can start a new one anytime.')
  }

  function toggleGoal(value) {
    setMultiSelected(prev => {
      if (prev.includes(value)) return prev.filter(v => v !== value)
      if (prev.length >= maxGoals) {
        showToastMsg(isPremium
          ? `You can select up to ${maxGoals} goals.`
          : 'Free members can select up to 2 goals. Upgrade for more.')
        return prev
      }
      return [...prev, value]
    })
  }

  async function handleOnboardingSingle(key, value) {
    setOnboardingAnswers(prev => ({ ...prev, [key]: value }))
    setOnboardingStep(prev => prev + 1)
  }

  async function handleOnboardingFinish() {
    if (multiSelected.length === 0) { showToastMsg('Please select at least one goal.'); return }
    const primaryGoal = multiSelected[0]
    const daysCommitted = parseInt(onboardingAnswers.training_days ?? '3')
    await supabase.from('profiles')
      .update({ fitness_goal: primaryGoal, training_days: daysCommitted })
      .eq('id', profile.id)
    await loadProfile(profile.id)
    setSelectedCategories(multiSelected)
    setActiveCategory(primaryGoal)
    setShowOnboarding(false)
    showToastMsg('Programs ready for you 💪')
  }

  function showToastMsg(msg) {
    setToast(msg)
    setTimeout(() => setToast(null), 3500)
  }

  const groupByDay = (exs) => {
    const maxDays = profile?.training_days ?? parseInt(onboardingAnswers.training_days ?? '3')
    const category = activeProgram?.training_programs?.category || selectedProgram?.category || activeCategory || 'muscle_gain'
    const week = activeProgram ? (activeProgram.current_week ?? 1) : selectedWeek

    const grouped = exs.reduce((acc, ex) => {
      if (ex.day_number > maxDays) return acc
      const key = `Day ${ex.day_number}`
      if (!acc[key]) acc[key] = []
      acc[key].push(ex)
      return acc
    }, {})

    for (let d = 1; d <= maxDays; d++) {
      const key = `Day ${d}`
      if (!grouped[key] || grouped[key].length === 0) {
        grouped[key] = getFallbackExercises(category, d, week)
      }
    }
    return grouped
  }

  const allDone = activeProgramExercises.length > 0 &&
    activeProgramExercises.every(ex => completedExercises.includes(ex.id))

  // ── ONBOARDING ───────────────────────────────────────────────
  if (showOnboarding) {
    const q = ONBOARDING_QUESTIONS[onboardingStep]
    const isLast = onboardingStep === ONBOARDING_QUESTIONS.length - 1

    return (
      <div style={{ maxWidth: 540, margin: '40px auto', padding: '32px', background: '#fff', borderRadius: 18, boxShadow: '0 4px 24px rgba(0,0,0,0.08)' }}>
        {toast && <div style={toastStyle}>{toast}</div>}
        <p style={{ fontSize: 12, color: '#ff5a1f', fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', margin: '0 0 8px' }}>
          Step {onboardingStep + 1} of {ONBOARDING_QUESTIONS.length}
        </p>
        <div style={{ height: 4, background: '#f0f0f0', borderRadius: 99, marginBottom: 24 }}>
          <div style={{ height: 4, borderRadius: 99, background: '#ff5a1f', width: `${((onboardingStep + 1) / ONBOARDING_QUESTIONS.length) * 100}%`, transition: 'width 0.3s' }} />
        </div>
        <h2 style={{ fontSize: 21, fontWeight: 700, margin: '0 0 20px' }}>
          {isLast
            ? tier === 'premium' ? 'Select up to 3 goals' : tier === 'elite' ? 'Select up to 6 goals' : 'Select up to 2 goals'
            : q.question}
        </h2>

        {isLast ? (
          <div>
            {!isPremium && (
              <div style={{ background: '#fff7f3', border: '1px solid #ffd9c7', borderRadius: 12, padding: '12px 16px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <p style={{ margin: 0, fontSize: 13, color: '#e64a12', fontWeight: 600 }}>Want more than 2 goals? Upgrade to Premium.</p>
                <button onClick={() => navigate('/profile')} style={{ background: '#e64a12', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                  Upgrade
                </button>
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
              {q.options.map(opt => {
                const isSel = multiSelected.includes(opt.value)
                const isDisabled = !isSel && multiSelected.length >= maxGoals
                return (
                  <button key={opt.value} onClick={() => !isDisabled && toggleGoal(opt.value)} style={{
                    padding: '14px 18px', borderRadius: 12,
                    border: isSel ? '2px solid #111' : '1px solid #e0e0e0',
                    background: isSel ? '#111' : isDisabled ? '#f8f8f8' : '#fff',
                    color: isSel ? '#fff' : isDisabled ? '#bbb' : '#111',
                    fontSize: 15, fontWeight: 600, cursor: isDisabled ? 'not-allowed' : 'pointer',
                    textAlign: 'left', display: 'flex', justifyContent: 'space-between',
                  }}>
                    {opt.label} {isSel && <span>✓</span>}
                  </button>
                )
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button onClick={() => setOnboardingStep(p => p - 1)} style={backBtn}>← Back</button>
              <button onClick={handleOnboardingFinish} disabled={multiSelected.length === 0} style={{
                padding: '12px 28px', borderRadius: 12, border: 'none',
                background: multiSelected.length === 0 ? '#e0e0e0' : '#111',
                color: multiSelected.length === 0 ? '#aaa' : '#fff',
                fontWeight: 700, fontSize: 15, cursor: multiSelected.length === 0 ? 'not-allowed' : 'pointer',
              }}>
                Show My Programs →
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {q.options.map(opt => (
              <button key={opt.value} onClick={() => handleOnboardingSingle(q.key, opt.value)} style={{
                padding: '15px 18px', borderRadius: 12, border: '1px solid #e0e0e0',
                background: '#fff', fontSize: 15, fontWeight: 600, cursor: 'pointer', textAlign: 'left',
              }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#ff5a1f'; e.currentTarget.style.background = '#fff7f3' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#e0e0e0'; e.currentTarget.style.background = '#fff' }}
              >
                {opt.label}
              </button>
            ))}
            {onboardingStep > 0 && <button onClick={() => setOnboardingStep(p => p - 1)} style={{ ...backBtn, marginTop: 8 }}>← Back</button>}
          </div>
        )}
        <button onClick={() => setShowOnboarding(false)} style={{ marginTop: 14, background: 'none', border: 'none', color: '#ccc', fontSize: 13, cursor: 'pointer', display: 'block' }}>
          Skip for now
        </button>
      </div>
    )
  }

  // ── ACTIVE PROGRAM ───────────────────────────────────────────
  if (activeProgram) {
    const prog = activeProgram?.training_programs
    const currentWeek = activeProgram.current_week ?? 1
    const currentDay = activeProgram.current_day ?? 1
    const totalWeeks = prog?.duration_weeks ?? 8
    const trainingDays = profile?.training_days ?? 3
    const totalDays = totalWeeks * trainingDays
    const daysCompleted = ((currentWeek - 1) * trainingDays) + (currentDay - 1)
    const progressPct = Math.round((daysCompleted / totalDays) * 100)

    return (
      <div style={{ maxWidth: 820, margin: '0 auto' }}>
        {toast && <div style={toastStyle}>{toast}</div>}

        <div style={{ background: '#fff', border: '2px solid #16a34a', borderRadius: 16, padding: '20px 24px', marginBottom: 20, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
            <div>
              <span style={{ background: '#f0fdf4', color: '#16a34a', fontWeight: 700, fontSize: 11, padding: '3px 10px', borderRadius: 20, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Active Program
              </span>
              <h2 style={{ fontSize: 20, fontWeight: 700, margin: '8px 0 4px' }}>{prog?.title}</h2>
              <p style={{ color: '#888', fontSize: 14, margin: 0 }}>
                Week {currentWeek} of {totalWeeks} · Day {currentDay} of {trainingDays} · {trainingDays} days/week
              </p>
            </div>
            <button onClick={cancelProgram} style={{ padding: '8px 16px', borderRadius: 10, border: '1px solid #fee2e2', background: '#fff', color: '#dc2626', fontWeight: 600, fontSize: 13, cursor: 'pointer', flexShrink: 0 }}>
              Cancel Program
            </button>
          </div>

          <div style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
              <span style={{ fontSize: 12, color: '#888' }}>Overall Progress</span>
              <span style={{ fontSize: 12, fontWeight: 700 }}>{progressPct}%</span>
            </div>
            <div style={{ height: 8, background: '#f0f0f0', borderRadius: 99 }}>
              <div style={{ height: 8, borderRadius: 99, background: '#22c55e', width: `${progressPct}%`, transition: 'width 0.4s' }} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {Array.from({ length: totalWeeks }, (_, i) => i + 1).map(w => {
              const weekDone = completedDays.filter(d => d.week_number === w).length >= trainingDays
              const isCurrent = w === currentWeek
              return (
                <div key={w} style={{
                  width: 38, height: 38, borderRadius: 10,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, fontWeight: 700,
                  background: weekDone ? '#f0fdf4' : isCurrent ? '#111' : '#f8f8f8',
                  color: weekDone ? '#16a34a' : isCurrent ? '#fff' : '#bbb',
                  border: isCurrent ? '2px solid #111' : '1px solid #e0e0e0',
                }}>
                  {weekDone ? '✓' : `W${w}`}
                </div>
              )
            })}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          {[{ key: 'workout', label: '💪 Workout' }, { key: 'nutrition', label: '🥗 Nutrition' }].map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
              padding: '10px 24px', borderRadius: 10, border: 'none',
              fontWeight: 700, fontSize: 14, cursor: 'pointer',
              background: activeTab === tab.key ? '#111' : '#fff',
              color: activeTab === tab.key ? '#fff' : '#888',
              boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
            }}>
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'workout' ? (
          <div style={{ background: '#fff', borderRadius: 16, padding: '22px 24px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 3px' }}>Week {currentWeek} — Day {currentDay}</h2>
                <p style={{ color: '#888', fontSize: 13, margin: 0 }}>Tick each exercise when you complete it</p>
              </div>
              <span style={{ fontSize: 13, color: allDone ? '#16a34a' : '#888', fontWeight: 600 }}>
                {completedExercises.length}/{activeProgramExercises.length} done
              </span>
            </div>

            {activeProgramExercises.length === 0 ? (
              <p style={{ color: '#aaa' }}>Loading exercises...</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {activeProgramExercises.map(ex => {
                  const isDone = completedExercises.includes(ex.id)
                  return (
                    <div key={ex.id} onClick={() => toggleExerciseComplete(ex.id)} style={{
                      padding: '16px 18px', borderRadius: 12, cursor: 'pointer',
                      border: isDone ? '2px solid #22c55e' : '1px solid #f0f0f0',
                      background: isDone ? '#f0fdf4' : '#fafafa',
                      display: 'flex', alignItems: 'flex-start', gap: 14,
                      transition: 'all 0.15s',
                    }}>
                      <div style={{
                        width: 26, height: 26, borderRadius: 8, flexShrink: 0, marginTop: 2,
                        background: isDone ? '#22c55e' : '#fff',
                        border: `2px solid ${isDone ? '#22c55e' : '#e0e0e0'}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: '#fff', fontSize: 14, fontWeight: 700, transition: 'all 0.15s',
                      }}>
                        {isDone ? '✓' : ''}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 6 }}>
                          <h4 style={{ margin: 0, fontSize: 15, fontWeight: 700, textDecoration: isDone ? 'line-through' : 'none', color: isDone ? '#888' : '#111' }}>
                            {ex.exercise_name}
                          </h4>
                          <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                            <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: '#e0e7ff', color: '#4f46e5' }}>{ex.sets} sets</span>
                            <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: '#f0fdf4', color: '#16a34a' }}>{ex.reps} reps</span>
                            {ex.rest_seconds > 0 && (
                              <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: '#fff8e1', color: '#f59e0b' }}>{ex.rest_seconds}s rest</span>
                            )}
                          </div>
                        </div>
                        {ex.notes && <p style={{ margin: '6px 0 0', fontSize: 13, color: '#666', lineHeight: 1.5 }}>💡 {ex.notes}</p>}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            <button onClick={completeDay} disabled={!allDone} style={{
              marginTop: 24, width: '100%', padding: '15px', borderRadius: 12, border: 'none',
              fontWeight: 700, fontSize: 15, transition: 'all 0.2s',
              cursor: allDone ? 'pointer' : 'not-allowed',
              background: allDone ? '#111' : '#e0e0e0',
              color: allDone ? '#fff' : '#aaa',
            }}>
              {!allDone
                ? `Tick all ${activeProgramExercises.length} exercises to continue`
                : currentDay >= trainingDays && currentWeek >= totalWeeks
                ? '🏆 Complete Program'
                : currentDay >= trainingDays
                ? `✓ Finish Week ${currentWeek} → Start Week ${currentWeek + 1}`
                : `✓ Complete Day ${currentDay} → Day ${currentDay + 1}`}
            </button>
          </div>
        ) : (
          <NutritionTab plan={nutritionPlan} meals={nutritionMeals} loading={nutritionLoading} isPremium={isPremium} navigate={navigate} />
        )}
      </div>
    )
  }

  // ── BROWSE PROGRAMS ──────────────────────────────────────────
  return (
    <div style={{ maxWidth: 1080, margin: '0 auto', padding: '24px 16px' }}>
      {toast && <div style={toastStyle}>{toast}</div>}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 50, height: 50, borderRadius: '50%', background: '#111', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 17 }}>
            {userInitials}
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 700, margin: 0 }}>Welcome back, {userName} 👋</h1>
        </div>
        <button onClick={() => { setOnboardingStep(0); setMultiSelected([]); setShowOnboarding(true) }} style={{ padding: '9px 16px', background: '#fff', border: '1px solid #e0e0e0', borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
          🔄 Retake Quiz
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {[{ key: 'workout', label: '💪 Workout' }, { key: 'nutrition', label: '🥗 Nutrition' }].map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
            padding: '10px 24px', borderRadius: 10, border: 'none',
            fontWeight: 700, fontSize: 14, cursor: 'pointer',
            background: activeTab === tab.key ? '#111' : '#fff',
            color: activeTab === tab.key ? '#fff' : '#888',
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
          }}>
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'nutrition' ? (
        <NutritionTab plan={nutritionPlan} meals={nutritionMeals} loading={nutritionLoading} isPremium={isPremium} navigate={navigate} />
      ) : (
        <>
          {!isPremium && (
            <div style={{ background: '#1a1a1d', borderRadius: 14, padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <div>
                <p style={{ color: '#fff', fontWeight: 700, fontSize: 14, margin: '0 0 2px' }}>🔒 Intermediate and Advanced programs require Premium</p>
                <p style={{ color: '#aaa', fontSize: 13, margin: 0 }}>All beginner programs are completely free.</p>
              </div>
              <button onClick={() => navigate('/profile')} style={{ padding: '9px 18px', background: '#ff5a1f', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap', marginLeft: 16 }}>
                Upgrade →
              </button>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 24 }}>
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: '#aaa', textTransform: 'uppercase', letterSpacing: 1, margin: '0 0 10px' }}>Your Goals</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {ALL_CATEGORIES.filter(cat => selectedCategories.includes(cat.key)).map(cat => (
                  <button key={cat.key} onClick={() => setActiveCategory(cat.key)} style={{
                    padding: '12px 16px', borderRadius: 12, textAlign: 'left',
                    border: activeCategory === cat.key ? '2px solid #111' : '1px solid #e0e0e0',
                    background: activeCategory === cat.key ? '#111' : '#fff',
                    color: activeCategory === cat.key ? '#fff' : '#111',
                    cursor: 'pointer', fontWeight: 600, fontSize: 14,
                    display: 'flex', alignItems: 'center', gap: 10,
                  }}>
                    <span style={{ fontSize: 18 }}>{ALL_CATEGORIES.find(c => c.key === cat.key)?.icon}</span>
                    {cat.label}
                  </button>
                ))}
                <button onClick={() => { setShowOnboarding(true); setOnboardingStep(0); setMultiSelected([]) }} style={{ marginTop: 4, padding: '10px', border: '1px dashed #d0d0d0', borderRadius: 12, background: '#fff', color: '#888', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                  + Change Goals
                </button>
              </div>
            </div>

            <div>
              {!activeCategory ? (
                <div style={{ background: '#fff', borderRadius: 14, padding: '60px 32px', textAlign: 'center', border: '1px solid #f0f0f0' }}>
                  <p style={{ fontSize: 36, marginBottom: 12 }}>🎯</p>
                  <p style={{ color: '#888', fontSize: 15, fontWeight: 600 }}>Select a goal on the left to see programs.</p>
                </div>
              ) : loading ? (
                <p style={{ color: '#aaa' }}>Loading programs...</p>
              ) : programs.map(prog => {
                const isLocked = prog.is_premium && !isPremium
                const isChosen = selectedProgram?.id === prog.id
                const diff = DIFFICULTY_COLOR[prog.difficulty] ?? DIFFICULTY_COLOR.beginner

                return (
                  <div key={prog.id} style={{ background: '#fff', border: isChosen ? '2px solid #111' : '1px solid #e0e0e0', borderRadius: 14, padding: 22, marginBottom: 16, opacity: isLocked ? 0.65 : 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>{prog.title}</h3>
                          <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: diff.bg, color: diff.color, textTransform: 'uppercase' }}>{prog.difficulty}</span>
                          {prog.is_premium && <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: '#fff1ea', color: '#ff5a1f' }}>Premium</span>}
                        </div>
                        <p style={{ color: '#666', fontSize: 13, margin: '0 0 6px', lineHeight: 1.5 }}>{prog.description}</p>
                        <p style={{ color: '#aaa', fontSize: 12, margin: 0 }}>{prog.duration_weeks} weeks · {profile?.training_days ?? 3} training days/week</p>
                      </div>
                      <button onClick={() => !isLocked && selectProgram(prog)} disabled={isLocked} style={{
                        padding: '9px 18px', borderRadius: 10, border: 'none', fontWeight: 700, fontSize: 13,
                        cursor: isLocked ? 'not-allowed' : 'pointer',
                        background: isLocked ? '#f0f0f0' : isChosen ? '#333' : '#111',
                        color: isLocked ? '#999' : '#fff', whiteSpace: 'nowrap', flexShrink: 0,
                      }}>
                        {isLocked ? '🔒 Premium Only' : isChosen ? 'Selected ✓' : 'View Plan'}
                      </button>
                    </div>

                    {isChosen && (
                      <div style={{ marginTop: 18, paddingTop: 18, borderTop: '1px solid #f0f0f0' }}>
                        <div style={{ display: 'flex', gap: 6, marginBottom: 14, overflowX: 'auto', paddingBottom: 2 }}>
                          {Array.from({ length: prog.duration_weeks }, (_, i) => i + 1).map(wk => (
                            <button key={wk} onClick={() => { setSelectedWeek(wk); loadExercises(prog, wk) }} style={{
                              padding: '6px 14px', borderRadius: 8, flexShrink: 0,
                              border: selectedWeek === wk ? '2px solid #111' : '1px solid #e0e0e0',
                              background: selectedWeek === wk ? '#111' : '#fff',
                              color: selectedWeek === wk ? '#fff' : '#333',
                              fontSize: 12, fontWeight: 700, cursor: 'pointer',
                            }}>
                              Week {wk}
                            </button>
                          ))}
                        </div>

                        {exLoading ? (
                          <p style={{ color: '#aaa', fontSize: 13 }}>Loading exercises...</p>
                        ) : (
                          <div style={{ background: '#f8f8f8', padding: '14px 16px', borderRadius: 12, marginBottom: 16 }}>
                            {Object.entries(groupByDay(exercises)).map(([day, dayExs]) => (
                              <div key={day} style={{ marginBottom: 12 }}>
                                <p style={{ fontWeight: 700, fontSize: 11, color: '#ff5a1f', textTransform: 'uppercase', letterSpacing: 0.5, margin: '0 0 6px' }}>{day}</p>
                                {dayExs.map(ex => (
                                  <div key={ex.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #f0f0f0' }}>
                                    <span style={{ fontSize: 14, fontWeight: 600, color: '#111' }}>• {ex.exercise_name}</span>
                                    <span style={{ fontSize: 13, color: '#666', fontWeight: 600 }}>{ex.sets} × {ex.reps}</span>
                                  </div>
                                ))}
                              </div>
                            ))}
                          </div>
                        )}

                        <button onClick={startProgram} disabled={starting} style={{
                          width: '100%', padding: '14px', background: '#111', color: '#fff',
                          border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 15, cursor: 'pointer',
                        }}>
                          {starting ? 'Starting...' : '⚡ Start This Program'}
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function NutritionTab({ plan, meals, loading, isPremium, navigate }) {
  if (loading) return <p style={{ color: '#aaa', padding: '48px 0', textAlign: 'center' }}>Loading nutrition plan...</p>

  if (!plan) return (
    <div style={{ background: '#fff', borderRadius: 14, padding: '60px 32px', textAlign: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
      <p style={{ fontSize: 36, marginBottom: 12 }}>🥗</p>
      <p style={{ color: '#888', fontSize: 15 }}>Select a goal on the left to see your nutrition plan.</p>
    </div>
  )

  const freeMeals = meals.filter(m => !m.is_premium)
  const premiumMeals = meals.filter(m => m.is_premium)
  const visible = isPremium ? meals : freeMeals

  return (
    <div>
      <div style={{ background: '#fff', borderRadius: 14, padding: '22px 24px', marginBottom: 20, boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
        <h2 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 4px' }}>{plan.title}</h2>
        <p style={{ color: '#888', fontSize: 13, margin: '0 0 16px' }}>Your daily nutrition targets</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
          {[
            { label: 'Calories', value: `${plan.daily_calories}`, unit: 'kcal/day', color: '#f59e0b' },
            { label: 'Protein', value: `${plan.protein_g}g`, unit: 'per day', color: '#22c55e' },
            { label: 'Carbs', value: `${plan.carbs_g}g`, unit: 'per day', color: '#3b82f6' },
            { label: 'Fat', value: `${plan.fat_g}g`, unit: 'per day', color: '#f97316' },
          ].map(m => (
            <div key={m.label} style={{ background: '#f8f8f8', borderRadius: 12, padding: '14px', textAlign: 'center', borderTop: `3px solid ${m.color}` }}>
              <p style={{ fontSize: 11, color: '#888', margin: '0 0 4px', fontWeight: 600, textTransform: 'uppercase' }}>{m.label}</p>
              <p style={{ fontSize: 22, fontWeight: 700, margin: '0 0 2px', color: m.color }}>{m.value}</p>
              <p style={{ fontSize: 11, color: '#aaa', margin: 0 }}>{m.unit}</p>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {visible.map(meal => {
          let foods = []
          try { foods = JSON.parse(meal.foods ?? '[]') } catch { foods = [] }
          return (
            <div key={meal.id} style={{ background: '#fff', borderRadius: 14, padding: '18px 22px', boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div>
                  <h3 style={{ margin: '0 0 2px', fontSize: 16, fontWeight: 700 }}>{meal.meal_name}</h3>
                  <p style={{ margin: 0, fontSize: 12, color: '#888' }}>{meal.meal_time}</p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, padding: '3px 10px', borderRadius: 20, background: '#fff8e1', color: '#f59e0b' }}>{meal.calories} kcal</span>
                  <span style={{ fontSize: 12, fontWeight: 600, padding: '3px 10px', borderRadius: 20, background: '#f0fdf4', color: '#16a34a' }}>{meal.protein_g}g protein</span>
                </div>
              </div>
              <ul style={{ margin: 0, paddingLeft: 20 }}>
                {foods.map((food, i) => (
                  <li key={i} style={{ fontSize: 14, color: '#555', marginBottom: 4, lineHeight: 1.6 }}>{food}</li>
                ))}
              </ul>
            </div>
          )
        })}

        {!isPremium && premiumMeals.length > 0 && (
          <div style={{ background: '#1a1a1d', borderRadius: 14, padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ color: '#fff', fontWeight: 700, fontSize: 15, margin: '0 0 4px' }}>
                🔒 {premiumMeals.length} more meal{premiumMeals.length > 1 ? 's' : ''} with Premium
              </p>
              <p style={{ color: '#aaa', fontSize: 13, margin: 0 }}>Full day plan including dinner and evening snack.</p>
            </div>
            <button onClick={() => navigate('/profile')} style={{ padding: '10px 20px', background: '#ff5a1f', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: 'pointer', whiteSpace: 'nowrap', marginLeft: 16 }}>
              Upgrade →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

const toastStyle = { position: 'fixed', top: 24, right: 24, zIndex: 1100, background: '#111', color: '#fff', padding: '12px 24px', borderRadius: 10, fontWeight: 700, fontSize: 14, boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }
const backBtn = { background: 'none', border: 'none', color: '#888', cursor: 'pointer', fontWeight: 600, fontSize: 14, padding: 0 }