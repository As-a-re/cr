import Link from 'next/link'
import { CheckCircle2, Utensils, Receipt, ArrowRight, Sparkles } from 'lucide-react'

export default async function OrderConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string; total?: string; slug?: string }>
}) {
  const { orderId, total, slug } = await searchParams

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 text-slate-100 px-4 font-sans relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-[500px] rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center shadow-2xl relative z-10">
        <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-slate-950 font-bold shadow-lg shadow-emerald-500/20">
          <CheckCircle2 className="size-10" />
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 uppercase tracking-widest bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
          <Sparkles className="size-3.5" /> Order Placed Successfully
        </span>

        <h1 className="mt-2 font-serif text-3xl font-bold text-white">Order Confirmed!</h1>

        <p className="mt-2 text-sm text-slate-300 leading-relaxed">
          The kitchen has received your order and preparation has begun.
        </p>

        {total && (
          <div className="my-6 rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono">
            <span className="text-xs text-slate-400 uppercase tracking-wider block mb-1">
              Total Amount Paid
            </span>
            <span className="text-2xl font-extrabold text-amber-400">
              ${Number(total).toFixed(2)}
            </span>
          </div>
        )}

        {orderId && (
          <p className="text-xs text-slate-400 font-mono">
            Order Reference: <span className="text-white font-bold">{orderId.slice(0, 8)}</span>
          </p>
        )}

        <div className="mt-8 flex flex-col gap-3">
          {slug && (
            <Link
              href={`/account/${slug}`}
              className="w-full rounded-xl bg-amber-500 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 shadow-xl shadow-amber-500/20 transition-all flex items-center justify-center gap-2"
            >
              Track Order Status in Account <ArrowRight className="size-4" />
            </Link>
          )}

          {slug && (
            <Link
              href={`/order/${slug}`}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 text-sm font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
            >
              Back to Menu
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
