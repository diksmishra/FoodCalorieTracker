'use client'

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { format, parseISO } from 'date-fns'

interface CalorieChartProps {
  data: { date: string; calories: number }[]
  target: number
}

export function CalorieChart({ data, target }: CalorieChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-gray-400">
        <p className="text-4xl mb-2">🍽️</p>
        <p className="text-sm">No calorie history yet. Start logging meals!</p>
      </div>
    )
  }

  const chartData = data.map(d => ({
    date: format(parseISO(d.date), 'MMM d'),
    calories: Math.round(d.calories),
  }))

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} />
        <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} />
        {target > 0 && (
          <ReferenceLine y={target} stroke="#16a34a" strokeDasharray="4 4" label={{ value: 'Goal', fontSize: 11, fill: '#16a34a' }} />
        )}
        <Tooltip
          contentStyle={{ borderRadius: '12px', border: '1px solid #dcfce7', fontSize: 12 }}
          formatter={(value) => [`${value} kcal`, 'Calories']}
        />
        <Bar dataKey="calories" fill="#16a34a" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
