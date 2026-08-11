'use client'

export function MiniBarChart({ data }: { data: { date: string; revenue: number }[] }) {
  if (!data.length) return <p className="text-xs text-slate-500 py-8 text-center">No paid orders in this period yet.</p>

  const max = Math.max(...data.map((d) => d.revenue), 1)

  return (
    <div className="flex items-end gap-1 h-32">
      {data.map((d) => (
        <div key={d.date} className="flex-1 flex flex-col items-center justify-end group relative">
          <div
            className="w-full bg-amber-500/70 hover:bg-amber-400 rounded-t transition-colors"
            style={{ height: `${Math.max(4, (d.revenue / max) * 100)}%` }}
          />
          <div className="absolute bottom-full mb-1 hidden group-hover:block bg-slate-950 border border-slate-800 rounded px-2 py-1 text-[10px] text-white whitespace-nowrap z-10">
            {new Date(d.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}: ${d.revenue.toFixed(2)}
          </div>
        </div>
      ))}
    </div>
  )
}
