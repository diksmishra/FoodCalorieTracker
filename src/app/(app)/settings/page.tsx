'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Profile } from '@/types'

export default function SettingsPage() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [name, setName] = useState('')
  const [calories, setCalories] = useState('')
  const [protein, setProtein] = useState('')
  const [carbs, setCarbs] = useState('')
  const [fat, setFat] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [weightInput, setWeightInput] = useState('')
  const [loggingWeight, setLoggingWeight] = useState(false)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setUserId(user.id)
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      if (data) {
        setProfile(data)
        setName(data.full_name || '')
        setCalories(String(data.daily_calorie_target || 2000))
        setProtein(String(data.daily_protein_target || 150))
        setCarbs(String(data.daily_carb_target || 200))
        setFat(String(data.daily_fat_target || 67))
      }
    }
    load()
  }, [])

  async function handleSave() {
    if (!userId) return
    setSaving(true)
    const supabase = createClient()
    await supabase.from('profiles').upsert({
      id: userId,
      full_name: name,
      daily_calorie_target: parseInt(calories) || 2000,
      daily_protein_target: parseInt(protein) || 150,
      daily_carb_target: parseInt(carbs) || 200,
      daily_fat_target: parseInt(fat) || 67,
      updated_at: new Date().toISOString(),
    })
    setSaved(true)
    setSaving(false)
    setTimeout(() => setSaved(false), 3000)
  }

  async function handleLogWeight() {
    if (!userId || !weightInput) return
    setLoggingWeight(true)
    const supabase = createClient()
    await supabase.from('weight_logs').insert({
      user_id: userId,
      logged_at: new Date().toISOString().split('T')[0],
      weight_kg: parseFloat(weightInput),
    })
    setWeightInput('')
    setLoggingWeight(false)
  }

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-500 text-sm mt-0.5">Manage your profile and nutrition targets</p>
      </div>

      {/* Profile */}
      <Card>
        <CardHeader><CardTitle>Profile</CardTitle></CardHeader>
        <div className="space-y-4">
          <Input
            id="name" label="Full Name"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Your name"
          />
          <div>
            <label className="text-sm font-medium text-gray-700">Email</label>
            <p className="mt-1 text-sm text-gray-500 bg-gray-50 rounded-xl px-4 py-2.5 border border-gray-200">
              {profile?.email || '—'}
            </p>
          </div>
        </div>
      </Card>

      {/* Macro targets */}
      <Card>
        <CardHeader>
          <CardTitle>Daily Nutrition Targets</CardTitle>
          <span className="text-xs text-gray-400">Or use Metrics page to auto-calculate</span>
        </CardHeader>
        <div className="grid grid-cols-2 gap-4">
          <Input
            id="calories" label="Calories (kcal)"
            type="number" value={calories}
            onChange={e => setCalories(e.target.value)}
          />
          <Input
            id="protein" label="Protein (g)"
            type="number" value={protein}
            onChange={e => setProtein(e.target.value)}
          />
          <Input
            id="carbs" label="Carbs (g)"
            type="number" value={carbs}
            onChange={e => setCarbs(e.target.value)}
          />
          <Input
            id="fat" label="Fat (g)"
            type="number" value={fat}
            onChange={e => setFat(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-3 mt-4">
          <Button onClick={handleSave} loading={saving}>Save Settings</Button>
          {saved && <span className="text-green-600 text-sm font-medium">✓ Saved!</span>}
        </div>
      </Card>

      {/* Quick weight log */}
      <Card>
        <CardHeader><CardTitle>Log Today&apos;s Weight</CardTitle></CardHeader>
        <div className="flex gap-3">
          <Input
            id="weight" label=""
            type="number" step="0.1"
            placeholder="e.g. 70.5"
            value={weightInput}
            onChange={e => setWeightInput(e.target.value)}
            className="flex-1"
          />
          <Button
            onClick={handleLogWeight}
            loading={loggingWeight}
            disabled={!weightInput}
            className="self-end"
          >
            Log kg
          </Button>
        </div>
        <p className="text-xs text-gray-400 mt-2">Weight entries appear in the History charts.</p>
      </Card>

      {/* Account */}
      <Card>
        <CardHeader><CardTitle>Account</CardTitle></CardHeader>
        <Button variant="danger" onClick={handleSignOut}>
          Sign Out
        </Button>
      </Card>
    </div>
  )
}
