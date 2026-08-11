import Link from 'next/link'
import { CheckCircle2 } from 'lucide-react'
import { Card } from '@/components/ui/card'

export default async function OrderConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string; total?: string; slug?: string }>
}) {
  const { orderId, total, slug } = await searchParams

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-sm p-6 text-center">
        <CheckCircle2 className="mx-auto size-10 text-primary" />
        <h1 className="mt-3 text-lg font-semibold text-foreground">Order placed!</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          The kitchen has received your order{total ? ` for $${Number(total).toFixed(2)}` : ''}.
        </p>
        {orderId && (
          <p className="mt-2 text-xs text-muted-foreground">Order reference: {orderId.slice(0, 8)}</p>
        )}
        <Link href={slug ? `/account/${slug}` : '/'} className="mt-4 inline-block text-sm text-primary underline">
          View order status in your account
        </Link>
      </Card>
    </div>
  )
}
