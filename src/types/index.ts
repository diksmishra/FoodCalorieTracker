export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'
export type Goal = 'lose' | 'maintain' | 'gain'
export type Gender = 'male' | 'female'

export interface Profile {
  id: string
  email: string | null
  full_name: string | null
  avatar_url: string | null
  height_cm: number | null
  weight_kg: number | null
  age: number | null
  gender: Gender | null
  activity_level: ActivityLevel | null
  goal: Goal | null
  daily_calorie_target: number | null
  daily_protein_target: number | null
  daily_carb_target: number | null
  daily_fat_target: number | null
  created_at?: string
  updated_at?: string
}

export interface FoodLog {
  id: string
  user_id: string
  logged_at: string
  meal_type: MealType
  food_description: string
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
  fiber_g: number | null
  created_at: string
}

export interface WeightLog {
  id: string
  user_id: string
  logged_at: string
  weight_kg: number
  created_at: string
}

export interface ParsedFoodItem {
  name: string
  quantity: number
  unit: string
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
  fiber_g?: number
}

export interface ParseFoodResponse {
  items: ParsedFoodItem[]
  total: {
    calories: number
    protein_g: number
    carbs_g: number
    fat_g: number
  }
  description: string
}

export interface DailyMacros {
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
}

export interface BodyMetrics {
  bmi: number
  bmiCategory: string
  bmiColor: string
  bodyFatPercentage: number
  leanMassKg: number
  leanMassPercentage: number
  bmr: number
  tdee: number
}
