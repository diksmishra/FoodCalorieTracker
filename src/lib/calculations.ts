import type { BodyMetrics, Gender, ActivityLevel } from '@/types'

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
}

export function calculateBMI(weightKg: number, heightCm: number): number {
  const h = heightCm / 100
  return weightKg / (h * h)
}

export function getBMICategory(bmi: number): { label: string; color: string } {
  if (bmi < 18.5) return { label: 'Underweight', color: '#3b82f6' }
  if (bmi < 25) return { label: 'Normal', color: '#16a34a' }
  if (bmi < 30) return { label: 'Overweight', color: '#f59e0b' }
  return { label: 'Obese', color: '#ef4444' }
}

// Deurenberg formula — reasonable estimate from BMI alone
export function calculateBodyFat(bmi: number, age: number, gender: Gender): number {
  const bf = gender === 'male'
    ? (1.20 * bmi) + (0.23 * age) - 16.2
    : (1.20 * bmi) + (0.23 * age) - 5.4
  return Math.max(3, Math.min(60, bf))
}

// Mifflin-St Jeor
export function calculateBMR(weightKg: number, heightCm: number, age: number, gender: Gender): number {
  const base = (10 * weightKg) + (6.25 * heightCm) - (5 * age)
  return gender === 'male' ? base + 5 : base - 161
}

export function calculateBodyMetrics(
  weightKg: number,
  heightCm: number,
  age: number,
  gender: Gender,
  activityLevel: ActivityLevel
): BodyMetrics {
  const bmi = calculateBMI(weightKg, heightCm)
  const { label: bmiCategory, color: bmiColor } = getBMICategory(bmi)
  const bodyFatPercentage = calculateBodyFat(bmi, age, gender)
  const leanMassKg = weightKg * (1 - bodyFatPercentage / 100)
  const leanMassPercentage = 100 - bodyFatPercentage
  const bmr = calculateBMR(weightKg, heightCm, age, gender)
  const tdee = bmr * ACTIVITY_MULTIPLIERS[activityLevel]

  return {
    bmi: Math.round(bmi * 10) / 10,
    bmiCategory,
    bmiColor,
    bodyFatPercentage: Math.round(bodyFatPercentage * 10) / 10,
    leanMassKg: Math.round(leanMassKg * 10) / 10,
    leanMassPercentage: Math.round(leanMassPercentage * 10) / 10,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
  }
}

export function suggestMacroTargets(
  tdee: number,
  goal: 'lose' | 'maintain' | 'gain'
): { calories: number; protein_g: number; carbs_g: number; fat_g: number } {
  const calorieAdjustment = goal === 'lose' ? -300 : goal === 'gain' ? 300 : 0
  const calories = Math.round(tdee + calorieAdjustment)

  // 30% protein, 40% carbs, 30% fat
  return {
    calories,
    protein_g: Math.round((calories * 0.30) / 4),
    carbs_g: Math.round((calories * 0.40) / 4),
    fat_g: Math.round((calories * 0.30) / 9),
  }
}
