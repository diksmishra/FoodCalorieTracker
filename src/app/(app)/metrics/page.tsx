'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { calculateBodyMetrics, suggestMacroTargets } from '@/lib/calculations'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import type { Profile, Gender, ActivityLevel, Goal, BodyMetrics } from '@/types'

export default function MetricsPage() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [metrics, setMetrics] = useState<BodyMetrics | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)

  // Form state
  const [height, setHeight] = useState('')
  const [weight, setWeight] = useState('')
  const [age, setAge] = useState('')
  const [gender, setGender] = useState<Gender>('male')
  const [activity, setActivity] = useState<ActivityLevel>('moderate')
  const [goal, setGoal] = useState<Goal>('maintain')

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setUserId(user.id)
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      if (data) {
        setProfile(data)
        if (data.height_cm) setHeight(String(data.height_cm))
        if (data.weight_kg) setWeight(String(data.weight_kg))
        if (data.age) setAge(String(data.age))
        if (data.gender) setGender(data.gender as Gender)
        if (data.activity_level) setActivity(data.activity_level as ActivityLevel)
        if (data.goal) setGoal(data.goal as Goal)

        if (data.height_cm && data.weight_kg && data.age && data.gender) {
          setMetrics(calculateBodyMetrics(
            data.weight_kg, data.height_cm, data.age,
            data.gender as Gender, (data.activity_level || 'moderate') as ActivityLevel
          ))
        }
      }
    }
    load()
  }, [])

  function recalculate() {
    const h = parseFloat(height)
    const w = parseFloat(weight)
    const a = parseInt(age)
    if (!h || !w || !a) return null
    return calculateBodyMetrics(w, h, a, gender, activity)
  }

  function handleInputChange() {
    const m = recalculate()
    if (m) setMetrics(m)
  }

  async function handleSave() {
    if (!userId) return
    const h = parseFloat(height)
    const w = parseFloat(weight)
    const a = parseInt(age)
    if (!h || !w || !a) return

    setSaving(true)
    const m = calculateBodyMetrics(w, h, a, gender, activity)
    setMetrics(m)

    const targets = suggestMacroTargets(m.tdee, goal)
    const supabase = createClient()
    await supabase.from('profiles').upsert({
      id: userId,
      height_cm: h,
      weight_kg: w,
      age: a,
      gender,
      activity_level: activity,
      goal,
      ...targets,
      updated_at: new Date().toISOString(),
    })

    // Also log weight
    await supabase.from('weight_logs').insert({
      user_id: userId,
      logged_at: new Date().toISOString().split('T')[0],
      weight_kg: w,
    })

    setSaved(true)
    setSaving(false)
    setTimeout(() => setSaved(false), 3000)
  }

  const bmiGaugeWidth = metrics ? Math.min(Math.max(((metrics.bmi - 10) / 30) * 100, 0), 100) : 0

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Body Metrics</h1>
        <p className="text-gray-500 text-sm mt-0.5">Calculate your BMI, body fat percentage, and lean muscle mass</p>
      </div>

      {/* Input form */}
      <Card>
        <CardHeader>
          <CardTitle>Your Measurements</CardTitle>
        </CardHeader>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            id="height" label="Height (cm)"
            type="number" placeholder="e.g. 170"
            value={height}
            onChange={e => { setHeight(e.target.value); handleInputChange() }}
          />
          <Input
            id="weight" label="Weight (kg)"
            type="number" placeholder="e.g. 70"
            value={weight}
            onChange={e => { setWeight(e.target.value); handleInputChange() }}
          />
          <Input
            id="age" label="Age"
            type="number" placeholder="e.g. 25"
            value={age}
            onChange={e => { setAge(e.target.value); handleInputChange() }}
          />
          <Select
            id="gender" label="Gender"
            value={gender}
            onChange={e => { setGender(e.target.value as Gender); handleInputChange() }}
          >
            <option value="male">Male</option>
            <option value="female">Female</option>
          </Select>
          <Select
            id="activity" label="Activity Level"
            value={activity}
            onChange={e => { setActivity(e.target.value as ActivityLevel); handleInputChange() }}
          >
            <option value="sedentary">Sedentary (desk job, no exercise)</option>
            <option value="light">Light (1-2 days/week)</option>
            <option value="moderate">Moderate (3-5 days/week)</option>
            <option value="active">Active (6-7 days/week)</option>
            <option value="very_active">Very Active (athlete)</option>
          </Select>
          <Select
            id="goal" label="Goal"
            value={goal}
            onChange={e => setGoal(e.target.value as Goal)}
          >
            <option value="lose">Lose weight (−300 kcal/day)</option>
            <option value="maintain">Maintain weight</option>
            <option value="gain">Gain muscle (+300 kcal/day)</option>
          </Select>
        </div>
        <div className="flex items-center gap-3 mt-5">
          <Button onClick={handleSave} loading={saving} disabled={!height || !weight || !age}>
            Save & Update Targets
          </Button>
          {saved && <span className="text-green-600 text-sm font-medium">✓ Saved!</span>}
        </div>
      </Card>

      {/* Metrics display */}
      {metrics && (
        <>
          {/* BMI */}
          <Card>
            <CardHeader>
              <CardTitle>BMI</CardTitle>
              <span
                className="text-sm font-semibold px-3 py-1 rounded-full"
                style={{ backgroundColor: `${metrics.bmiColor}20`, color: metrics.bmiColor }}
              >
                {metrics.bmiCategory}
              </span>
            </CardHeader>
            <div className="text-center mb-4">
              <p className="text-5xl font-bold" style={{ color: metrics.bmiColor }}>{metrics.bmi}</p>
              <p className="text-gray-400 text-sm mt-1">Body Mass Index</p>
            </div>
            {/* BMI gauge */}
            <div className="relative h-4 rounded-full overflow-hidden" style={{ background: 'linear-gradient(to right, #3b82f6 0%, #16a34a 25%, #f59e0b 50%, #ef4444 75%, #7f1d1d 100%)' }}>
              <div
                className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full border-2 border-gray-800 shadow"
                style={{ left: `calc(${bmiGaugeWidth}% - 8px)` }}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>Underweight &lt;18.5</span>
              <span>Normal 18.5–25</span>
              <span>Overweight &gt;25</span>
            </div>
          </Card>

          {/* Body composition */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                label: 'Body Fat',
                value: `${metrics.bodyFatPercentage}%`,
                sub: 'Estimated (Deurenberg)',
                color: '#ef4444',
                bg: '#fef2f2',
                emoji: '🔥',
              },
              {
                label: 'Lean Mass',
                value: `${metrics.leanMassKg} kg`,
                sub: `${metrics.leanMassPercentage}% of body weight`,
                color: '#3b82f6',
                bg: '#eff6ff',
                emoji: '💪',
              },
              {
                label: 'Daily Calories',
                value: `${metrics.tdee}`,
                sub: 'kcal to maintain weight',
                color: '#16a34a',
                bg: '#f0fdf4',
                emoji: '⚡',
              },
            ].map(m => (
              <div key={m.label} className="rounded-2xl p-5 text-center" style={{ backgroundColor: m.bg }}>
                <p className="text-3xl mb-1">{m.emoji}</p>
                <p className="text-3xl font-bold" style={{ color: m.color }}>{m.value}</p>
                <p className="text-sm font-medium text-gray-700 mt-1">{m.label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{m.sub}</p>
              </div>
            ))}
          </div>

          {/* Suggested targets */}
          <Card>
            <CardHeader>
              <CardTitle>Suggested Daily Targets</CardTitle>
              <span className="text-xs text-gray-400">Based on your goal: {goal}</span>
            </CardHeader>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(() => {
                const t = suggestMacroTargets(metrics.tdee, goal)
                return [
                  { label: 'Calories', value: t.calories, unit: 'kcal', color: '#16a34a' },
                  { label: 'Protein', value: t.protein_g, unit: 'g', color: '#3b82f6' },
                  { label: 'Carbs', value: t.carbs_g, unit: 'g', color: '#f59e0b' },
                  { label: 'Fat', value: t.fat_g, unit: 'g', color: '#ef4444' },
                ].map(item => (
                  <div key={item.label} className="bg-gray-50 rounded-xl p-3 text-center">
                    <p className="text-2xl font-bold" style={{ color: item.color }}>
                      {item.value}<span className="text-sm font-normal text-gray-400">{item.unit}</span>
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">{item.label}</p>
                  </div>
                ))
              })()}
            </div>
            <p className="text-xs text-gray-400 mt-3">
              Save your measurements above to apply these targets to your dashboard.
            </p>
          </Card>
        </>
      )}
    </div>
  )
}
