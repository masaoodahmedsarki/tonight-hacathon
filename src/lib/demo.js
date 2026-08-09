import { round } from './utils'

export const DEMO_BADGE = { provider: 'demo', model: 'built-in fallback', isDemo: true }

const MEAL_SETS = {
  none: [
    ['Scrambled eggs on whole-grain toast', 'Grilled chicken breast with quinoa & vegetables', 'Greek yogurt with berries & honey', 'Oatmeal with banana & peanut butter'],
    ['Oatmeal with berries', 'Tuna salad wrap with mixed greens', 'Baked salmon with sweet potato & broccoli', 'Cottage cheese with pineapple'],
  ],
  vegetarian: [
    ['Vegetable omelette with whole-grain toast', 'Chickpea curry with brown rice', 'Greek yogurt with granola', 'Lentil soup with whole-grain bread'],
    ['Fruit & nut oatmeal', 'Paneer stir-fry with vegetables', 'Quinoa bowl with roasted vegetables', 'Protein smoothie with oats'],
  ],
  vegan: [
    ['Tofu scramble with whole-grain toast', 'Chickpea salad with quinoa', 'Almond butter overnight oats', 'Lentil & vegetable curry with rice'],
    ['Smoothie bowl with seeds', 'Black bean burrito bowl', 'Tofu noodle stir-fry', 'Hummus with vegetable sticks'],
  ],
  pescatarian: [
    ['Smoked salmon on whole-grain toast', 'Tuna quinoa salad', 'Grilled fish with vegetables', 'Greek yogurt with berries'],
    ['Oatmeal with chia seeds', 'Salmon rice bowl', 'Shrimp stir-fry', 'Cottage cheese with fruit'],
  ],
  keto: [
    ['Cheese & spinach omelette', 'Chicken Caesar salad (no croutons)', 'Baked salmon with asparagus', 'Greek yogurt (unsweetened)'],
    ['Avocado & egg plate', 'Beef stir-fry with green beans', 'Grilled chicken with salad', 'Cottage cheese'],
  ],
  halal: [
    ['Eggs with whole-grain toast', 'Grilled chicken with rice & salad', 'Yogurt with fruit & nuts', 'Lentil soup with bread'],
    ['Oatmeal with fruit', 'Beef kofta with rice & vegetables', 'Grilled fish with vegetables', 'Protein shake with banana'],
  ],
  gluten_free: [
    ['Eggs with gluten-free toast', 'Grilled chicken with rice & vegetables', 'Yogurt with berries & nuts', 'Rice cakes with peanut butter'],
    ['Fruit smoothie with seeds', 'Rice bowl with beans & vegetables', 'Baked fish with potatoes', 'Cottage cheese with fruit'],
  ],
}

const pick = (arr, i) => arr[Math.max(0, i) % arr.length]

export const generateDemoDiet = (profile) => {
  const goal = profile.goal || 'maintenance'
  const pref = profile.dietaryPreference || 'none'
  const meals = MEAL_SETS[pref] || MEAL_SETS.none
  const setIndex = Math.floor((profile.age || 25) / 5) % meals.length

  let calorieFactor = 1.0
  if (goal === 'weight_loss') calorieFactor = 0.85
  else if (goal === 'weight_gain') calorieFactor = 1.12
  else if (goal === 'muscle_building') calorieFactor = 1.08

  const baseCalories = 1900
  const calories = round(baseCalories * calorieFactor)
  const protein = round(calories * 0.3 / 4)
  const carbs = round(calories * 0.4 / 4)
  const fats = round(calories * 0.3 / 9)

  const names = ['Breakfast', 'Lunch', 'Dinner', 'Snack']
  const timing = ['07:30', '12:30', '19:00', '16:00']
  const mealPlan = names.map((name, i) => ({
    name,
    time: timing[i],
    dish: pick(meals, setIndex + i),
    calories: round(calories / 4),
  }))

  return {
    calories,
    protein,
    carbs,
    fats,
    meals: mealPlan,
    alternatives: [
      'Swap any lunch protein for grilled tofu, tempeh or lean fish of similar size.',
      'Use low-fat dairy or plant-based alternatives where you prefer.',
      'Drink water before meals to help with portion control.',
    ],
    notes: `Targets ~${calories} kcal/day supporting the "${goal.replace('_', ' ')}" goal based on your profile inputs.`,
    disclaimer:
      'This plan is an informational estimate, not medical advice. Adjust portions to how you feel and consult a professional for medical concerns.',
  }
}

const WORKOUT_SPLITS = {
  muscle_building: {
    name: 'Push / Pull / Legs (3 days)',
    days: [
      {
        day: 'Day 1 — Push',
        focus: 'Chest, shoulders, triceps',
        exercises: [
          { name: 'Bench press', sets: 4, reps: 8 },
          { name: 'Overhead press', sets: 3, reps: 8 },
          { name: 'Incline dumbbell press', sets: 3, reps: 10 },
          { name: 'Lateral raises', sets: 3, reps: 12 },
          { name: 'Triceps pushdown', sets: 3, reps: 12 },
        ],
      },
      {
        day: 'Day 2 — Pull',
        focus: 'Back, biceps',
        exercises: [
          { name: 'Pull-ups or lat pulldown', sets: 4, reps: 8 },
          { name: 'Barbell or dumbbell row', sets: 4, reps: 10 },
          { name: 'Seated cable row', sets: 3, reps: 10 },
          { name: 'Face pulls', sets: 3, reps: 15 },
          { name: 'Biceps curls', sets: 3, reps: 12 },
        ],
      },
      {
        day: 'Day 3 — Legs',
        focus: 'Quads, hamstrings, glutes',
        exercises: [
          { name: 'Squats', sets: 4, reps: 8 },
          { name: 'Romanian deadlift', sets: 3, reps: 10 },
          { name: 'Leg press', sets: 3, reps: 12 },
          { name: 'Walking lunges', sets: 3, reps: 12 },
          { name: 'Calf raises', sets: 4, reps: 15 },
        ],
      },
    ],
  },
  weight_loss: {
    name: 'Full-body × cardio (3 days)',
    days: [
      {
        day: 'Day 1 — Full body strength',
        focus: 'All major muscles + 15 min cardio',
        exercises: [
          { name: 'Goblet squat', sets: 3, reps: 12 },
          { name: 'Push-ups', sets: 3, reps: 12 },
          { name: 'Dumbbell row', sets: 3, reps: 12 },
          { name: 'Plank', sets: 3, reps: 30 },
          { name: 'Jumping jacks', sets: 3, reps: 30 },
        ],
      },
      {
        day: 'Day 2 — Cardio interval',
        focus: '20–30 min steady + 10 min intervals',
        exercises: [
          { name: 'Brisk walk or jog', sets: 1, reps: 30, unit: 'min' },
          { name: 'Cycling or rowing intervals', sets: 5, reps: 1, unit: 'min' },
          { name: 'Stretching cooldown', sets: 1, reps: 10, unit: 'min' },
        ],
      },
      {
        day: 'Day 3 — Full body strength B',
        focus: 'All major muscles + 15 min cardio',
        exercises: [
          { name: 'Lunges', sets: 3, reps: 12 },
          { name: 'Dumbbell press', sets: 3, reps: 12 },
          { name: 'Deadlift (light)', sets: 3, reps: 12 },
          { name: 'Bicycle crunches', sets: 3, reps: 20 },
          { name: 'Mountain climbers', sets: 3, reps: 20 },
        ],
      },
    ],
  },
  weight_gain: {
    name: 'Full body + heavy compound (3 days)',
    days: [
      {
        day: 'Day 1 — Lower body focus',
        focus: 'Quads, hamstrings, glutes',
        exercises: [
          { name: 'Squats', sets: 5, reps: 6 },
          { name: 'Romanian deadlift', sets: 4, reps: 8 },
          { name: 'Leg press', sets: 3, reps: 10 },
          { name: 'Lunges', sets: 3, reps: 10 },
          { name: 'Calf raises', sets: 4, reps: 15 },
        ],
      },
      {
        day: 'Day 2 — Upper body focus',
        focus: 'Chest, back, shoulders',
        exercises: [
          { name: 'Bench press', sets: 5, reps: 6 },
          { name: 'Barbell row', sets: 4, reps: 8 },
          { name: 'Overhead press', sets: 4, reps: 8 },
          { name: 'Pull-ups', sets: 3, reps: 8 },
          { name: 'Dips', sets: 3, reps: 10 },
        ],
      },
      {
        day: 'Day 3 — Full body + volume',
        focus: 'Total body volume',
        exercises: [
          { name: 'Deadlift', sets: 5, reps: 5 },
          { name: 'Incline press', sets: 3, reps: 10 },
          { name: 'Lat pulldown', sets: 3, reps: 10 },
          { name: 'Shrugs', sets: 3, reps: 12 },
          { name: 'Curls', sets: 3, reps: 12 },
        ],
      },
    ],
  },
  maintenance: {
    name: 'Balanced 3-day routine',
    days: [
      {
        day: 'Day 1 — Upper body',
        focus: 'Chest, back, shoulders, arms',
        exercises: [
          { name: 'Push-ups or bench press', sets: 3, reps: 10 },
          { name: 'Dumbbell row', sets: 3, reps: 10 },
          { name: 'Overhead press', sets: 3, reps: 10 },
          { name: 'Curls', sets: 2, reps: 12 },
        ],
      },
      {
        day: 'Day 2 — Lower body + core',
        focus: 'Legs and core',
        exercises: [
          { name: 'Squats', sets: 3, reps: 10 },
          { name: 'Lunges', sets: 3, reps: 10 },
          { name: 'Glute bridge', sets: 3, reps: 12 },
          { name: 'Plank', sets: 3, reps: 45 },
        ],
      },
      {
        day: 'Day 3 — Full body + cardio',
        focus: 'Movement and conditioning',
        exercises: [
          { name: 'Light jog or row', sets: 1, reps: 20, unit: 'min' },
          { name: 'Bodyweight circuit', sets: 3, reps: 12 },
          { name: 'Stretching', sets: 1, reps: 10, unit: 'min' },
        ],
      },
    ],
  },
}

const HOME_SWAPS = {
  'Bench press': 'Floor press or push-ups',
  'Pull-ups or lat pulldown': 'Resistance band rows',
  'Barbell or dumbbell row': 'Resistance band row',
  'Seated cable row': 'Resistance band row',
  'Face pulls': 'Resistance band face pull',
  'Squats': 'Bodyweight squats or goblet squat',
  'Romanian deadlift': 'Single-leg deadlift (light)',
  'Leg press': 'Step-ups',
  'Walking lunges': 'Bodyweight lunges',
  'Barbell row': 'Resistance band row',
  'Deadlift (light)': 'Glute bridges',
  'Deadlift': 'Romanian deadlift with light weight',
  'Calf raises': 'Standing calf raises',
  'Dips': 'Bench dips',
  'Lat pulldown': 'Resistance band pulldown',
}

export const generateDemoWorkout = (profile) => {
  const goal = profile.goal || 'maintenance'
  const template = WORKOUT_SPLITS[goal] || WORKOUT_SPLITS.maintenance
  const env = profile.trainingEnvironment || 'gym'

  const days = template.days.map((d) => ({
    ...d,
    exercises: d.exercises.map((e) => {
      const swapped = env === 'home' ? HOME_SWAPS[e.name] || e.name : e.name
      return { ...e, name: swapped, unit: e.unit || 'reps' }
    }),
  }))

  const experienceAdjustment =
    profile.experience === 'beginner'
      ? { sets: 'Start with 2 sets', note: 'Focus on form first. Choose a weight that allows clean reps.' }
      : profile.experience === 'advanced'
        ? { sets: 'Add weight when you hit the top of the rep range', note: 'Progressively overload while keeping form.' }
        : { sets: 'Standard sets apply', note: 'Increase weight when reps feel easy.' }

  return {
    name: `${template.name}${env === 'home' ? ' (home version)' : ''}`,
    split: template.name,
    days,
    rest: env === 'home' ? '60–90s between sets' : '90–120s between sets',
    difficulty: profile.experience || 'beginner',
    environment: env,
    weeklySchedule: days.map((d) => d.day.split(' — ')[0]),
    notes: [
      experienceAdjustment.sets,
      'Rest at least one full day between strength sessions.',
      'Stop any exercise that causes sharp pain and check with a professional.',
    ],
    disclaimer:
      'This plan is informational, not medical advice. Modify any exercise that causes discomfort and consult a professional for medical concerns.',
  }
}

export const demoChatReply = (message, context) => {
  const text = message.toLowerCase()
  const goal = (context.goal || 'maintenance').replace('_', ' ')
  const cal = context.calories ? ` around ${context.calories} kcal` : ''

  if (/(drink|water|hydrat)/.test(text)) {
    return 'Great question! Aim for roughly 8 glasses (about 2 litres) of water per day, more on training days. Try sipping a glass before each meal — it helps with hunger cues and hydration.'
  }
  if (/(meal|eat|food|diet|breakfast|lunch|dinner)/.test(text)) {
    if (context.calories) {
      return `Your current plan targets ${context.calories} kcal/day with a balance of protein, carbs and fats. Keep meals high in protein and fibre, and stick to whole foods most of the time. Want me to swap a specific meal?`
    }
    return 'A balanced approach: build each plate around a protein source, plenty of vegetables, a sensible carb portion, and healthy fats. Tell me your goal and I can tailor it more.'
  }
  if (/(protein|muscle|gain)/.test(text)) {
    return `For ${goal}, protein is key — around 1.6–2g per kg of body weight daily, spread over 3–4 meals. Pair it with progressive strength training for best results.`
  }
  if (/(workout|train|exercise|gym|cardio|reps?|sets?)/.test(text)) {
    return 'Consistency beats intensity. Aim for the sessions in your plan, train each major muscle group at least twice a week, and progress gradually — add weight or reps only when the current level feels comfortable.'
  }
  if (/(sleep|tired|rest|recover)/.test(text)) {
    return 'Recovery is where adaptation happens. Prioritise 7–9 hours of sleep, keep your rest days restful, and watch for signs of overtraining like persistent fatigue or sleep problems.'
  }
  if (/(weight|fat|loss|lose)/.test(text)) {
    return `For ${goal}, sustainable changes work best: a modest calorie target${cal}, strength training to keep muscle, and lots of daily movement. Aim for slow, steady progress rather than crash changes.`
  }
  if (/(hello|hi|hey|start)/.test(text)) {
    return `Hi! I'm your AI fitness coach. I can help with your ${goal} goal — ask me about meals, workouts, water, sleep, or anything fitness related. (Note: I'm informational only, not a doctor.)`
  }
  if (/(doctor|medic|diagnos|pain|injur|symptom)/.test(text)) {
    return 'I\'m an informational AI coach, not a medical professional, and I cannot diagnose conditions. If you\'re experiencing pain, injury, or concerning symptoms, please consult a qualified doctor or healthcare provider — especially before changing diet or exercise.'
  }
  return `For your ${goal} goal: stay consistent with your plan, track your habits daily, and keep meals balanced. Ask me about meals, workouts, water, sleep, or recovery and I'll give you tailored tips.`
}
