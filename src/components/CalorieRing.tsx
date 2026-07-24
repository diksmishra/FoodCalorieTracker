'use client'

interface CalorieRingProps {
  consumed: number
  target: number
  size?: number
}

export function CalorieRing({ consumed, target, size = 160 }: CalorieRingProps) {
  const radius = (size / 2) - 14
  const circumference = 2 * Math.PI * radius
  const pct = target > 0 ? Math.min(consumed / target, 1) : 0
  const offset = circumference - pct * circumference
  const isOver = consumed > target
  const remaining = Math.max(target - consumed, 0)

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            stroke="#dcfce7" strokeWidth="12" fill="none"
          />
          <circle
            cx={size / 2} cy={size / 2} r={radius}
            stroke={isOver ? '#ef4444' : '#16a34a'}
            strokeWidth="12" fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.6s ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-3xl font-bold text-gray-900">{Math.round(consumed)}</p>
          <p className="text-xs text-gray-400">of {target} kcal</p>
          <p className={`text-sm font-semibold mt-0.5 ${isOver ? 'text-red-500' : 'text-green-600'}`}>
            {isOver ? `${Math.round(consumed - target)} over` : `${remaining} left`}
          </p>
        </div>
      </div>
      <p className="text-sm font-medium text-gray-600">Daily Calories</p>
    </div>
  )
}
