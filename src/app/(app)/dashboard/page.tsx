'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { CalorieRing } from '@/components/CalorieRing'
import { MacroBar } from '@/components/MacroBar'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { getGreeting, todayISO } from '@/lib/utils'
import type { Profile, FoodLog } from '@/types'
import Link from 'next/link'

export default function DashboardPage() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [todayLogs, setTodayLogs] = useState<FoodLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const [{ data: prof }, { data: logs }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).single(),
        supabase.from('food_logs').select('*').eq('user_id', user.id).eq('logged_at', todayISO()),
      ])

      setProfile(prof)
      setTodayLogs(logs || [])
      setLoading(false)
    }
    load()
  }, [])

  const totals = todayLogs.reduce(
    (acc, log) => ({
      calories: acc.calories + log.calories,
      protein_g: acc.protein_g + log.protein_g,
      carbs_g: acc.carbs_g + log.carbs_g,
      fat_g: acc.fat_g + log.fat_g,
    }),
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
  )

  const calorieTarget = profile?.daily_calorie_target || 2000
  const proteinTarget = profile?.daily_protein_target || 150
  const carbTarget = profile?.daily_carb_target || 200
  const fatTarget = profile?.daily_fat_target || 67

  const mealGroups = ['breakfast', 'lunch', 'dinner', 'snack'] as const
  const mealEmojis = { breakfast: '🌅', lunch: '☀️', dinner: '🌙', snack: '🍎' }

  const mealCalories = mealGroups.reduce((acc, meal) => {
    acc[meal] = todayLogs.filter(l => l.meal_type === meal).reduce((s, l) => s + l.calories, 0)
    return acc
  }, {} as Record<string, number>)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-3 border-green-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const firstName = profile?.full_name?.split(' ')[0] || 'there'

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{getGreeting()}, {firstName}! 👋</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>
        <Link
          href="/food-log"
          className="bg-green-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-green-700 transition-colors flex items-center gap-2"
        >
          <span>+</span> Log Meal
        </Link>
      </div>

      {/* Profile setup prompt */}
      {!profile?.height_cm && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-amber-800">Complete your profile</p>
            <p className="text-xs text-amber-600">Add your height, weight & age to get personalised targets.</p>
          </div>
          <Link href="/metrics" className="text-sm font-medium text-amber-700 hover:underline whitespace-nowrap">
            Set up →
          </Link>
        </div>
      )}

      {/* Calorie ring + macros */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="flex flex-col items-center py-6">
          <CalorieRing consumed={totals.calories} target={calorieTarget} />
        </Card>

        <Card className="flex flex-col justify-center gap-4">
          <CardHeader>
            <CardTitle>Today&apos;s Macros</CardTitle>
          </CardHeader>
          <div className="space-y-3">
            <MacroBar label="Protein" current={totals.protein_g} target={proteinTarget} color="#3b82f6" />
            <MacroBar label="Carbs" current={totals.carbs_g} target={carbTarget} color="#f59e0b" />
            <MacroBar label="Fat" current={totals.fat_g} target={fatTarget} color="#ef4444" />
          </div>
        </Card>
      </div>

      {/* Meal summary */}
      <Card>
        <CardHeader>
          <CardTitle>Meals Today</CardTitle>
          <span className="text-sm text-gray-400">{todayLogs.length} items</span>
        </CardHeader>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {mealGroups.map(meal => (
            <div key={meal} className="bg-gray-50 rounded-xl p-3">
              <div className="flex items-center gap-2 mb-1">
                <span>{mealEmojis[meal]}</span>
                <span className="text-sm font-medium text-gray-700 capitalize">{meal}</span>
              </div>
              <p className="text-lg font-bold text-gray-900">{Math.round(mealCalories[meal])}</p>
              <p className="text-xs text-gray-400">kcal</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Recent logs */}
      {todayLogs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Entries</CardTitle>
            <Link href="/food-log" className="text-sm text-green-600 hover:underline">View all</Link>
          </CardHeader>
          <div className="space-y-2">
            {todayLogs.slice(-5).reverse().map(log => (
              <div key={log.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div className="flex items-center gap-3">
                  <span>{mealEmojis[log.meal_type]}</span>
                  <div>
                    <p className="text-sm font-medium text-gray-800 line-clamp-1">{log.food_description}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Badge color="blue">{log.protein_g}g P</Badge>
                      <Badge color="yellow">{log.carbs_g}g C</Badge>
                      <Badge color="red">{log.fat_g}g F</Badge>
                    </div>
                  </div>
                </div>
                <span className="text-sm font-semibold text-gray-700 ml-4">{Math.round(log.calories)} kcal</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {todayLogs.length === 0 && (
        <Card className="text-center py-12">
          <p className="text-4xl mb-3">🍽️</p>
          <p className="font-medium text-gray-700">No meals logged yet today</p>
          <p className="text-sm text-gray-400 mt-1">Tap &quot;Log Meal&quot; to get started</p>
        </Card>
      )}
    </div>
  )
}
