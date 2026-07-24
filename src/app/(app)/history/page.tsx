'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { WeightChart } from '@/components/WeightChart'
import { CalorieChart } from '@/components/CalorieChart'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import type { WeightLog, FoodLog } from '@/types'
import { subDays, format } from 'date-fns'

export default function HistoryPage() {
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([])
  const [foodLogs, setFoodLogs] = useState<FoodLog[]>([])
  const [calorieTarget, setCalorieTarget] = useState(2000)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const thirtyDaysAgo = format(subDays(new Date(), 30), 'yyyy-MM-dd')

      const [{ data: weights }, { data: foods }, { data: profile }] = await Promise.all([
        supabase.from('weight_logs').select('*').eq('user_id', user.id).gte('logged_at', thirtyDaysAgo).order('logged_at'),
        supabase.from('food_logs').select('*').eq('user_id', user.id).gte('logged_at', thirtyDaysAgo),
        supabase.from('profiles').select('daily_calorie_target').eq('id', user.id).single(),
      ])

      setWeightLogs(weights || [])
      setFoodLogs(foods || [])
      if (profile?.daily_calorie_target) setCalorieTarget(profile.daily_calorie_target)
      setLoading(false)
    }
    load()
  }, [])

  // Aggregate food logs by day
  const caloriesByDay = foodLogs.reduce((acc, log) => {
    const key = log.logged_at
    acc[key] = (acc[key] || 0) + log.calories
    return acc
  }, {} as Record<string, number>)

  const calorieChartData = Object.entries(caloriesByDay)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, calories]) => ({ date, calories }))

  // Stats
  const avgCalories = calorieChartData.length > 0
    ? Math.round(calorieChartData.reduce((s, d) => s + d.calories, 0) / calorieChartData.length)
    : 0

  const weights = weightLogs.map(l => l.weight_kg)
  const currentWeight = weights[weights.length - 1]
  const startWeight = weights[0]
  const weightChange = currentWeight && startWeight ? Math.round((currentWeight - startWeight) * 10) / 10 : null

  const totalMeals = foodLogs.length
  const loggingStreak = calorieChartData.length

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-3 border-green-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">History</h1>
        <p className="text-gray-500 text-sm mt-0.5">Your progress over the last 30 days</p>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Avg. Calories', value: avgCalories ? `${avgCalories} kcal` : '–', emoji: '🔥', color: '#16a34a' },
          { label: 'Days Logged', value: `${loggingStreak} days`, emoji: '📅', color: '#3b82f6' },
          { label: 'Total Meals', value: `${totalMeals}`, emoji: '🍽️', color: '#f59e0b' },
          {
            label: 'Weight Change',
            value: weightChange !== null ? `${weightChange > 0 ? '+' : ''}${weightChange} kg` : '–',
            emoji: '⚖️',
            color: weightChange === null ? '#9ca3af' : weightChange < 0 ? '#16a34a' : '#ef4444',
          },
        ].map(stat => (
          <div key={stat.label} className="card p-4 text-center">
            <p className="text-2xl mb-1">{stat.emoji}</p>
            <p className="text-xl font-bold" style={{ color: stat.color }}>{stat.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Weight chart */}
      <Card>
        <CardHeader>
          <CardTitle>⚖️ Weight Trend</CardTitle>
          {currentWeight && (
            <span className="text-sm text-gray-500">Current: {currentWeight} kg</span>
          )}
        </CardHeader>
        <WeightChart data={weightLogs} />
      </Card>

      {/* Calorie chart */}
      <Card>
        <CardHeader>
          <CardTitle>🔥 Daily Calories</CardTitle>
          {calorieTarget && (
            <span className="text-sm text-gray-500">Target: {calorieTarget} kcal</span>
          )}
        </CardHeader>
        <CalorieChart data={calorieChartData} target={calorieTarget} />
      </Card>

      {/* Macro breakdown */}
      {foodLogs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>📊 Average Macros (30 days)</CardTitle>
          </CardHeader>
          <div className="grid grid-cols-3 gap-3">
            {(() => {
              const days = loggingStreak || 1
              const avgProtein = Math.round(foodLogs.reduce((s, l) => s + l.protein_g, 0) / days)
              const avgCarbs = Math.round(foodLogs.reduce((s, l) => s + l.carbs_g, 0) / days)
              const avgFat = Math.round(foodLogs.reduce((s, l) => s + l.fat_g, 0) / days)
              return [
                { label: 'Protein', value: `${avgProtein}g/day`, color: '#3b82f6', bg: '#eff6ff' },
                { label: 'Carbs', value: `${avgCarbs}g/day`, color: '#f59e0b', bg: '#fffbeb' },
                { label: 'Fat', value: `${avgFat}g/day`, color: '#ef4444', bg: '#fef2f2' },
              ].map(m => (
                <div key={m.label} className="rounded-xl p-4 text-center" style={{ backgroundColor: m.bg }}>
                  <p className="text-xl font-bold" style={{ color: m.color }}>{m.value}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{m.label}</p>
                </div>
              ))
            })()}
          </div>
        </Card>
      )}
    </div>
  )
}
