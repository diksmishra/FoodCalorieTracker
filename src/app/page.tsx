import Link from 'next/link'

export default function LandingPage() {
  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)' }}>
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 max-w-6xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
            <span className="text-white text-sm font-bold">N</span>
          </div>
          <span className="font-bold text-gray-900 text-lg">NutriTrack</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm font-medium text-green-700 hover:text-green-800 px-4 py-2">
            Sign In
          </Link>
          <Link href="/signup" className="text-sm font-medium bg-green-600 text-white px-4 py-2 rounded-xl hover:bg-green-700 transition-colors">
            Get Started Free
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="text-center px-6 pt-16 pb-20 max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 bg-green-100 text-green-700 text-sm font-medium px-4 py-1.5 rounded-full mb-6">
          <span>🤖</span> AI-powered food recognition — Indian & Western
        </div>
        <h1 className="text-5xl font-bold text-gray-900 leading-tight mb-6">
          Track your nutrition,<br />
          <span className="text-green-600">transform your health</span>
        </h1>
        <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto leading-relaxed">
          Just type what you ate — &quot;3 rotis, bhindi ki sabzi, 1 cup dal&quot; — and our AI instantly calculates your macros.
          Track calories, BMI, body fat, and lean muscle mass.
        </p>
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <Link href="/signup" className="bg-green-600 text-white px-8 py-4 rounded-xl font-semibold text-lg hover:bg-green-700 transition-colors shadow-lg shadow-green-200">
            Start tracking for free →
          </Link>
          <Link href="/login" className="border-2 border-green-200 text-green-700 px-8 py-4 rounded-xl font-semibold text-lg hover:bg-green-50 transition-colors">
            Sign in
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="px-6 pb-20 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: '🤖',
              title: 'AI Food Parsing',
              desc: 'Type naturally in English or Hindi — "2 chapati, sabzi" — and get instant macro breakdown.',
            },
            {
              icon: '🥗',
              title: 'Indian + Western Food',
              desc: 'Comprehensive knowledge of Indian cuisine: rotis, dals, sabzis, rice dishes, and more.',
            },
            {
              icon: '📊',
              title: 'Body Metrics',
              desc: 'Calculate BMI, body fat percentage, and lean muscle mass based on your measurements.',
            },
            {
              icon: '📈',
              title: 'Progress Charts',
              desc: 'Visualise your weight trends and calorie history with beautiful, easy-to-read charts.',
            },
          ].map((f) => (
            <div key={f.title} className="card p-6">
              <div className="text-3xl mb-3">{f.icon}</div>
              <h3 className="font-semibold text-gray-900 mb-2">{f.title}</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Meal showcase */}
      <section className="px-6 pb-20 max-w-4xl mx-auto text-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">Log a meal in seconds</h2>
        <p className="text-gray-600 mb-10">No barcode scanning. No database searching. Just describe your meal.</p>
        <div className="card p-6 text-left max-w-2xl mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 bg-gray-50 rounded-xl px-4 py-3 text-gray-700 text-sm border border-gray-200">
              3 rotis, bhindi ki sabzi, 1 cup moong dal, salad
            </div>
            <div className="bg-green-600 text-white px-4 py-3 rounded-xl text-sm font-medium whitespace-nowrap">
              Analyse →
            </div>
          </div>
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: 'Calories', value: '487', unit: 'kcal', color: '#16a34a' },
              { label: 'Protein', value: '22', unit: 'g', color: '#3b82f6' },
              { label: 'Carbs', value: '68', unit: 'g', color: '#f59e0b' },
              { label: 'Fat', value: '12', unit: 'g', color: '#ef4444' },
            ].map((m) => (
              <div key={m.label} className="bg-gray-50 rounded-xl p-3 text-center">
                <p className="text-xl font-bold" style={{ color: m.color }}>{m.value}<span className="text-sm font-normal text-gray-500">{m.unit}</span></p>
                <p className="text-xs text-gray-500 mt-0.5">{m.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="text-center px-6 pb-20">
        <div className="bg-green-600 text-white rounded-2xl p-12 max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold mb-4">Ready to start?</h2>
          <p className="text-green-100 mb-8">Join thousands tracking their nutrition with NutriTrack.</p>
          <Link href="/signup" className="bg-white text-green-700 px-8 py-3 rounded-xl font-semibold hover:bg-green-50 transition-colors">
            Create free account
          </Link>
        </div>
      </section>

      <footer className="text-center text-sm text-gray-400 pb-8">
        © 2025 NutriTrack. Built with ❤️ for Indian food lovers.
      </footer>
    </div>
  )
}
