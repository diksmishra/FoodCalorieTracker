'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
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
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [imageData, setImageData] = useState<{ base64: string; mimeType: string } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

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

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string
      setImagePreview(dataUrl)
      // Strip "data:image/jpeg;base64," prefix — Gemini wants raw base64
      const [meta, base64] = dataUrl.split(',')
      const mimeType = meta.split(':')[1].split(';')[0]
      setImageData({ base64, mimeType })
      setInput('')
    }
    reader.readAsDataURL(file)
    // Reset so the same file can be re-selected
    e.target.value = ''
  }

  function clearImage() {
    setImagePreview(null)
    setImageData(null)
  }

  async function handleAnalyse() {
    const hasImage = !!imageData
    const hasText = input.trim().length > 0
    if (!hasImage && !hasText) return

    setLoading(true)
    setError('')
    setParsed(null)

    try {
      const body = hasImage
        ? { image: imageData!.base64, mimeType: imageData!.mimeType }
        : { description: input }

      const res = await fetch('/api/parse-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.detail || json.error || `HTTP ${res.status}`)
      setParsed(json as ParseFoodResponse)
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      setError(`Could not analyse food: ${msg}`)
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    if (!parsed || !userId) return
    setSaving(true)
    const supabase = createClient()
    await supabase.from('food_logs').insert({
      user_id: userId,
      logged_at: todayISO(),
      meal_type: mealType,
      food_description: parsed.description || input,
      calories: parsed.total.calories,
      protein_g: parsed.total.protein_g,
      carbs_g: parsed.total.carbs_g,
      fat_g: parsed.total.fat_g,
    })
    setParsed(null)
    setInput('')
    clearImage()
    loadLogs(userId)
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
  const canAnalyse = !!imageData || input.trim().length > 0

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

        {/* Image preview */}
        {imagePreview && (
          <div className="relative mb-3 rounded-xl overflow-hidden border border-green-200">
            <img src={imagePreview} alt="Food to analyse" className="w-full max-h-56 object-cover" />
            <button
              onClick={clearImage}
              className="absolute top-2 right-2 bg-black/50 text-white rounded-full w-7 h-7 flex items-center justify-center text-sm hover:bg-black/70 transition-colors"
            >
              ×
            </button>
            <div className="absolute bottom-2 left-2 bg-black/50 text-white text-xs px-2 py-1 rounded-full">
              📷 Photo ready to analyse
            </div>
          </div>
        )}

        {/* Text input — hidden when image is selected */}
        {!imagePreview && (
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleAnalyse())}
            placeholder="e.g. 3 rotis, bhindi ki sabzi, 1 cup dal… or 2 eggs, toast, orange juice"
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 resize-none focus:outline-green-500 min-h-[80px]"
            rows={2}
          />
        )}

        {/* Action row */}
        <div className="flex items-center justify-between mt-3 gap-3">
          <div className="flex items-center gap-2">
            {/* Hidden file input — opens camera on mobile */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleImageSelect}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              title="Scan food with camera"
              className="flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-green-50 hover:border-green-300 hover:text-green-700 transition-colors"
            >
              <CameraIcon />
              <span className="hidden sm:inline">Scan</span>
            </button>

            {/* Divider */}
            {!imagePreview && (
              <span className="text-xs text-gray-400">or type above</span>
            )}
          </div>

          <Button onClick={handleAnalyse} loading={loading} disabled={!canAnalyse}>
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
            <Button variant="outline" onClick={() => { setParsed(null); clearImage(); setInput('') }}>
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
                <CardTitle>{group.emoji} {group.label}</CardTitle>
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
            <p className="text-sm text-gray-400 mt-1">Type what you ate or tap the camera to scan</p>
          </Card>
        )
      )}
    </div>
  )
}

function CameraIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/>
      <circle cx="12" cy="13" r="3"/>
    </svg>
  )
}
