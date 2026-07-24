'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { todayISO } from '@/lib/utils'
import type { FoodLog, MealType, ParseFoodResponse } from '@/types'

const MEAL_TYPES: { value: MealType; label: string; emoji: string }[] = [
  { value: 'breakfast', label: 'Breakfast', emoji: '🌅' },
  { value: 'lunch', label: 'Lunch', emoji: '☀️' },
  { value: 'dinner', label: 'Dinner', emoji: '🌙' },
  { value: 'snack', label: 'Snack', emoji: '🍎' },
]

export default function FoodLogPage() {
  const [input, setInput] = useState('')
  const [mealType, setMealType] = useState<MealType>('lunch')
  const [parsed, setParsed] = useState<ParseFoodResponse | null>(null)
  const [logs, setLogs] = useState<FoodLog[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const loadLogs = useCallback(async (uid: string) => {
    const supabase = createClient()
    const { data } = await supabase
      .from('food_logs')
      .select('*')
      .eq('user_id', uid)
      .eq('logged_at', todayISO())
      .order('created_at', { ascending: false })
    setLogs(data || [])
  }, [])

  useEffect(() => {
    async function init() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
        loadLogs(user.id)
      }
    }
    init()
  }, [loadLogs])

  async function handleParse() {
    if (!input.trim()) return
    setLoading(true)
    setError('')
    setParsed(null)
    try {
      const res = await fetch('/api/parse-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: input }),
      })
      if (!res.ok) throw new Error('Failed to parse food')
      const data: ParseFoodResponse = await res.json()
      setParsed(data)
    } catch {
      setError('Could not parse food. Try again or check your OpenAI API key.')
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    if (!parsed || !userId) return
    setSaving(true)
    const supabase = createClient()
    const { error } = await supabase.from('food_logs').insert({
      user_id: userId,
      logged_at: todayISO(),
      meal_type: mealType,
      food_description: parsed.description || input,
      calories: parsed.total.calories,
      protein_g: parsed.total.protein_g,
      carbs_g: parsed.total.carbs_g,
      fat_g: parsed.total.fat_g,
    })
    if (!error) {
      setParsed(null)
      setInput('')
      loadLogs(userId)
    }
    setSaving(false)
  }

  async function handleDelete(id: string) {
    setDeleteId(id)
    const supabase = createClient()
    await supabase.from('food_logs').delete().eq('id', id)
    if (userId) loadLogs(userId)
    setDeleteId(null)
  }

  const groupedLogs = MEAL_TYPES.map(m => ({
    ...m,
    items: logs.filter(l => l.meal_type === m.value),
  })).filter(g => g.items.length > 0)

  const dayTotal = logs.reduce((acc, l) => acc + l.calories, 0)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Food Log</h1>
        <p className="text-gray-500 text-sm mt-0.5">
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          {dayTotal > 0 && ` · ${Math.round(dayTotal)} kcal today`}
        </p>
      </div>

      {/* Logger card */}
      <Card>
        <CardHeader>
          <CardTitle>What did you eat?</CardTitle>
        </CardHeader>

        {/* Meal type selector */}
        <div className="flex gap-2 mb-4 flex-wrap">
          {MEAL_TYPES.map(m => (
            <button
              key={m.value}
              onClick={() => setMealType(m.value)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                mealType === m.value
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-green-50 hover:text-green-700'
              }`}
            >
              {m.emoji} {m.label}
            </button>
          ))}
        </div>

        <div className="flex gap-3">
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleParse())}
            placeholder="e.g. 3 rotis, bhindi ki sabzi, 1 cup dal… or 2 eggs, toast, orange juice"
            className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 resize-none focus:outline-green-500 min-h-[80px]"
            rows={2}
          />
        </div>
        <div className="flex items-center justify-between mt-3">
          <p className="text-xs text-gray-400">Press Enter or click Analyse to get macros</p>
          <Button onClick={handleParse} loading={loading} disabled={!input.trim()}>
            Analyse →
          </Button>
        </div>

        {error && (
          <div className="mt-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}
      </Card>

      {/* Parsed result */}
      {parsed && (
        <Card className="border-green-200 bg-green-50">
          <CardHeader>
            <CardTitle className="text-green-800">Nutrition Breakdown</CardTitle>
            <button onClick={() => setParsed(null)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
          </CardHeader>

          <p className="text-sm text-gray-600 mb-4 italic">&quot;{parsed.description}&quot;</p>

          {/* Items */}
          <div className="space-y-1 mb-4">
            {parsed.items.map((item, i) => (
              <div key={i} className="flex items-center justify-between text-sm py-1.5 border-b border-green-100 last:border-0">
                <span className="text-gray-700 font-medium">
                  {item.quantity} {item.unit} {item.name}
                </span>
                <div className="flex items-center gap-2">
                  <Badge color="blue">{item.protein_g}g P</Badge>
                  <Badge color="yellow">{item.carbs_g}g C</Badge>
                  <Badge color="red">{item.fat_g}g F</Badge>
                  <span className="font-semibold text-gray-800 ml-1">{item.calories} kcal</span>
                </div>
              </div>
            ))}
          </div>

          {/* Total */}
          <div className="grid grid-cols-4 gap-3 mb-4">
            {[
              { label: 'Calories', value: parsed.total.calories, unit: 'kcal', color: '#16a34a' },
              { label: 'Protein', value: parsed.total.protein_g, unit: 'g', color: '#3b82f6' },
              { label: 'Carbs', value: parsed.total.carbs_g, unit: 'g', color: '#f59e0b' },
              { label: 'Fat', value: parsed.total.fat_g, unit: 'g', color: '#ef4444' },
            ].map(m => (
              <div key={m.label} className="bg-white rounded-xl p-3 text-center shadow-sm">
                <p className="text-lg font-bold" style={{ color: m.color }}>
                  {Math.round(m.value)}<span className="text-xs font-normal text-gray-400">{m.unit}</span>
                </p>
                <p className="text-xs text-gray-500 mt-0.5">{m.label}</p>
              </div>
            ))}
          </div>

          <div className="flex gap-3">
            <Button onClick={handleSave} loading={saving} className="flex-1">
              ✓ Log this meal
            </Button>
            <Button variant="outline" onClick={() => { setParsed(null); setInput('') }}>
              Discard
            </Button>
          </div>
        </Card>
      )}

      {/* Today's meals grouped */}
      {groupedLogs.length > 0 ? (
        <div className="space-y-4">
          {groupedLogs.map(group => (
            <Card key={group.value}>
              <CardHeader>
                <CardTitle>
                  {group.emoji} {group.label}
                </CardTitle>
                <span className="text-sm text-gray-400">
                  {Math.round(group.items.reduce((s, i) => s + i.calories, 0))} kcal
                </span>
              </CardHeader>
              <div className="space-y-2">
                {group.items.map(log => (
                  <div key={log.id} className="flex items-start justify-between py-2 border-b border-gray-50 last:border-0 gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 line-clamp-2">{log.food_description}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge color="blue">{Math.round(log.protein_g)}g P</Badge>
                        <Badge color="yellow">{Math.round(log.carbs_g)}g C</Badge>
                        <Badge color="red">{Math.round(log.fat_g)}g F</Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-semibold text-gray-700">{Math.round(log.calories)} kcal</span>
                      <button
                        onClick={() => handleDelete(log.id)}
                        disabled={deleteId === log.id}
                        className="text-gray-300 hover:text-red-400 transition-colors text-lg leading-none"
                      >
                        {deleteId === log.id ? '…' : '×'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        !parsed && (
          <Card className="text-center py-12">
            <p className="text-4xl mb-3">🍱</p>
            <p className="font-medium text-gray-700">No meals logged today</p>
            <p className="text-sm text-gray-400 mt-1">Describe what you ate above to get started</p>
          </Card>
        )
      )}
    </div>
  )
}
