'use client'

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { format, parseISO } from 'date-fns'
import type { WeightLog } from '@/types'

interface WeightChartProps {
  data: WeightLog[]
}

export function WeightChart({ data }: WeightChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-gray-400">
        <p className="text-4xl mb-2">⚖️</p>
        <p className="text-sm">No weight data yet. Log your weight in Settings.</p>
      </div>
    )
  }

  const chartData = [...data]
    .sort((a, b) => a.logged_at.localeCompare(b.logged_at))
    .map(d => ({
      date: format(parseISO(d.logged_at), 'MMM d'),
      weight: d.weight_kg,
    }))

  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} />
        <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} domain={['dataMin - 2', 'dataMax + 2']} />
        <Tooltip
          contentStyle={{ borderRadius: '12px', border: '1px solid #dcfce7', fontSize: 12 }}
          formatter={(value) => [`${value} kg`, 'Weight']}
        />
        <Line
          type="monotone" dataKey="weight"
          stroke="#16a34a" strokeWidth={2.5}
          dot={{ fill: '#16a34a', r: 4 }} activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
