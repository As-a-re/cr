'use server'

import { createClient } from '@/lib/supabase/server'
import { nanoid } from 'nanoid'
import { revalidatePath } from 'next/cache'
import { getOwnedRestaurantId } from '@/lib/action-helpers'

export const ROLES = ['admin', 'manager', 'staff'] as const
export type RoleName = (typeof ROLES)[number]

export async function getRoleDefinitions() {
  return {
    roles: ROLES,
    roleLabels: {
      admin: 'Admin / Owner',
      manager: 'Manager',
      staff: 'Staff',
    } as Record<RoleName, string>,
  }
}

export interface PermissionDef {
  key: string
  label: string
}

export const PERMISSIONS: PermissionDef[] = [
  { key: 'pos_access', label: 'Access POS & ring orders' },
  { key: 'void_refund', label: 'Approve item voids & refunds' },
  { key: 'kds_bump', label: 'Kitchen display bump & cook status' },
  { key: 'crm_edit', label: "Edit guest profiles & VIP status" },
  { key: 'export_data', label: 'Export customer data & reports' },
  { key: 'manage_staff', label: 'Add or remove staff members' },
  { key: 'manage_menu', label: 'Edit menu items & pricing' },
]

const DEFAULTS: Record<string, Record<RoleName, boolean>> = {
  pos_access: { admin: true, manager: true, staff: true },
  void_refund: { admin: true, manager: true, staff: false },
  kds_bump: { admin: true, manager: true, staff: true },
  crm_edit: { admin: true, manager: true, staff: false },
  export_data: { admin: true, manager: false, staff: false },
  manage_staff: { admin: true, manager: false, staff: false },
  manage_menu: { admin: true, manager: true, staff: false },
}

/** Returns the full permission matrix for this restaurant, falling back to defaults for unset combinations. */
export async function getRolePermissions() {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { data: rows } = await supabase
    .from('role_permissions')
    .select('*')
    .eq('restaurant_id', restaurantId)

  const overrideMap = new Map((rows || []).map((r) => [`${r.role}:${r.permission_key}`, r.allowed]))

  return PERMISSIONS.map((perm) => ({
    ...perm,
    roles: Object.fromEntries(
      ROLES.map((role) => [role, overrideMap.get(`${role}:${perm.key}`) ?? DEFAULTS[perm.key]?.[role] ?? false])
    ) as Record<RoleName, boolean>,
  }))
}

export async function setRolePermission(role: RoleName, permissionKey: string, allowed: boolean) {
  const { restaurantId } = await getOwnedRestaurantId()
  const supabase = await createClient()

  const { data: existing } = await supabase
    .from('role_permissions')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .eq('role', role)
    .eq('permission_key', permissionKey)
    .limit(1)

  if (existing && existing.length > 0) {
    await supabase.from('role_permissions').update({ allowed }).eq('id', existing[0].id)
  } else {
    await supabase.from('role_permissions').insert({
      id: nanoid(),
      restaurant_id: restaurantId,
      role,
      permission_key: permissionKey,
      allowed,
    })
  }

  revalidatePath('/admin/roles')
}
