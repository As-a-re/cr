'use client'

import React, { useEffect, useState } from 'react'
import { Lock, Download, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useCRM } from '@/lib/crm-store'
import { getAuditLogs } from '@/app/actions/audit'
import { exportCustomersCsv } from '@/app/actions/customers'

type AuditLogRow = Awaited<ReturnType<typeof getAuditLogs>>[number]

export default function DataPrivacyPage() {
  const { addNotification } = useCRM()
  const [logs, setLogs] = useState<AuditLogRow[]>([])
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)

  const load = () => getAuditLogs().then(setLogs)

  useEffect(() => {
    load().finally(() => setLoading(false))
  }, [])

  const handleExport = async () => {
    setExporting(true)
    const csv = await exportCustomersCsv()
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    setExporting(false)
    addNotification('Export Complete', 'Customer directory downloaded as CSV', 'general')
    load()
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <Lock className="w-6 h-6 text-amber-400" /> Data Privacy & Audit Trail
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            A real, append-only log of sensitive actions taken on your account — data exports, staff role changes, deletions.
          </p>
        </div>

        <Button
          onClick={handleExport}
          disabled={exporting}
          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5 shadow-lg shadow-amber-500/20"
        >
          {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
          Export Customer Data (CSV)
        </Button>
      </div>

      <Card className="p-6 bg-slate-900/90 border-slate-800 rounded-2xl space-y-4">
        <h3 className="font-serif font-bold text-base text-white">Recent Account Activity</h3>

        {loading ? (
          <div className="flex items-center justify-center py-10 text-slate-400 gap-2 text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading audit log…
          </div>
        ) : logs.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">
            No sensitive actions recorded yet. Exports, deletions, and permission changes will appear here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-mono text-xs uppercase">
                  <th className="py-3 px-3">Actor</th>
                  <th className="py-3 px-3">Action</th>
                  <th className="py-3 px-3">Details</th>
                  <th className="py-3 px-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-3 font-bold text-white">{log.actorName}</td>
                    <td className="py-3 px-3">
                      <span className="bg-slate-800 text-amber-300 font-mono text-xs px-2 py-0.5 rounded">{log.action}</span>
                    </td>
                    <td className="py-3 px-3 text-slate-300">{log.detail}</td>
                    <td className="py-3 px-3 text-slate-400 font-mono text-xs">{new Date(log.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
