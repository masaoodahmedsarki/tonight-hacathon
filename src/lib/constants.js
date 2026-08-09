export const GOALS = [
  { value: 'weight_loss', label: 'Weight Loss' },
  { value: 'weight_gain', label: 'Weight Gain' },
  { value: 'muscle_building', label: 'Muscle Building' },
  { value: 'maintenance', label: 'Maintenance' },
]

export const ACTIVITY_LEVELS = [
  { value: 'sedentary', label: 'Sedentary', desc: 'Little or no exercise' },
  { value: 'light', label: 'Lightly active', desc: '1–3 sessions per week' },
  { value: 'moderate', label: 'Moderately active', desc: '3–5 sessions per week' },
  { value: 'active', label: 'Very active', desc: '6–7 sessions per week' },
  { value: 'athlete', label: 'Athlete', desc: 'Hard training daily' },
]

export const EXPERIENCE_LEVELS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
]

export const DIETARY_PREFERENCES = [
  { value: 'none', label: 'No preference' },
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'vegan', label: 'Vegan' },
  { value: 'pescatarian', label: 'Pescatarian' },
  { value: 'keto', label: 'Keto / low carb' },
  { value: 'halal', label: 'Halal' },
  { value: 'gluten_free', label: 'Gluten-free' },
]

export const WORKOUT_PREFERENCES = [
  { value: 'strength', label: 'Strength training' },
  { value: 'cardio', label: 'Cardio' },
  { value: 'hybrid', label: 'Strength + cardio (hybrid)' },
  { value: 'flexibility', label: 'Flexibility / mobility' },
]

export const TRAINING_ENVIRONMENTS = [
  { value: 'home', label: 'Home (minimal equipment)' },
  { value: 'gym', label: 'Gym (full equipment)' },
  { value: 'mixed', label: 'Mixed' },
]

export const GENDERS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not', label: 'Prefer not to say' },
]

export const BODY_ANGLES = [
  { key: 'front', label: 'Front' },
  { key: 'back', label: 'Back' },
  { key: 'left', label: 'Left' },
  { key: 'right', label: 'Right' },
]

export const HABIT_DEFINITIONS = [
  { key: 'meals', label: 'Meals', icon: '🍽️', unit: 'meals', target: 3 },
  { key: 'water', label: 'Water', icon: '💧', unit: 'glasses', target: 8 },
  { key: 'workout', label: 'Workout', icon: '🏋️', unit: 'sessions', target: 1 },
  { key: 'sleep', label: 'Sleep', icon: '😴', unit: 'hours', target: 8 },
]

export const FITNESS_DISCLAIMER =
  'FitPilot AI provides informational fitness and nutrition recommendations only. It is not a medical device and does not provide medical diagnosis. Body and posture analysis is an approximate computer-vision estimate and may be inaccurate. Always consult a qualified healthcare professional before starting a new diet or exercise program, especially if you have a medical condition. Stop exercising immediately and seek medical help if you experience chest pain, severe dizziness, or other concerning symptoms.'

export const ROLES = ['user', 'admin']
