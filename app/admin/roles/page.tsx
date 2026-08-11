'use client'

import React, { useEffect, useState } from 'react'
import { ShieldCheck, Check, X, Loader2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { getRolePermissions, setRolePermission, getRoleDefinitions, type RoleName } from '@/app/actions/roles'

type PermRow = Awaited<ReturnType<typeof getRolePermissions>>[number]

export default function RolesPermissionsPage() {
  const [permissions, setPermissions] = useState<PermRow[]>([])
  const [loading, setLoading] = useState(true)
  const [roleLabels, setRoleLabels] = useState<Record<RoleName, string>>({
    admin: 'Admin / Owner',
    manager: 'Manager',
    staff: 'Staff',
  })

  useEffect(() => {
    Promise.all([getRolePermissions(), getRoleDefinitions()])
      .then(([permData, defs]) => {
        setPermissions(permData)
        setRoleLabels(defs.roleLabels)
      })
      .finally(() => setLoading(false))
  }, [])

  const handleToggle = async (permKey: string, role: RoleName, current: boolean) => {
    if (role === 'admin') return // admins always have full access
    setPermissions((prev) =>
      prev.map((p) => (p.key === permKey ? { ...p, roles: { ...p.roles, [role]: !current } } : p))
    )
    await setRolePermission(role, permKey, !current)
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div>
        <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-amber-400" /> Roles & Permissions
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Toggle what each role can do. Changes save immediately and apply the next time a staff member signs in.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400 gap-2 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading permissions…
        </div>
      ) : (
        <Card className="p-6 bg-slate-900/90 border-slate-800 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-mono text-xs uppercase">
                <th className="py-3 px-3">Permission</th>
                {Object.keys(roleLabels).map((role) => (
                  <th key={role} className="py-3 px-3 text-center">
                    {roleLabels[role as RoleName]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {permissions.map((p) => (
                <tr key={p.key} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-3 font-bold text-white">{p.label}</td>
                  {Object.keys(roleLabels).map((role) => {
                    const roleName = role as RoleName
                    return (
                      <td key={roleName} className="py-3 px-3 text-center">
                        <button
                          disabled={roleName === 'admin'}
                          onClick={() => handleToggle(p.key, roleName, p.roles[roleName])}
                          className={roleName === 'admin' ? 'cursor-not-allowed' : 'cursor-pointer'}
                          title={roleName === 'admin' ? 'Admins always have full access' : 'Click to toggle'}
                        >
                          {p.roles[roleName] ? (
                            <Check className="w-4 h-4 text-emerald-400 mx-auto" />
                          ) : (
                            <X className="w-4 h-4 text-slate-600 mx-auto" />
                          )}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  )
}
