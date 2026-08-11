# Admin Pages Migration Checklist

This document outlines how to migrate each admin page from the demo CRM store to real database queries.

## Migration Pattern

### Before (Demo Data):
```typescript
'use client'
import { useCRM } from '@/lib/crm-store'

export default function AdminCustomersPage() {
  const { customers } = useCRM()
  
  return (
    <div>
      {customers.map(customer => (
        <div key={customer.id}>{customer.firstName}</div>
      ))}
    </div>
  )
}
```

### After (Real Data):
```typescript
'use client'
import { useEffect, useState } from 'react'
import { getCustomers } from '@/app/actions/customers'

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  
  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const result = await getCustomers()
        setCustomers(result)
      } catch (error) {
        console.error('Failed to fetch customers:', error)
      } finally {
        setLoading(false)
      }
    }
    
    fetchCustomers()
  }, [])
  
  if (loading) return <div>Loading...</div>
  
  return (
    <div>
      {customers.map(customer => (
        <div key={customer.id}>{customer.firstName}</div>
      ))}
    </div>
  )
}
```

## Admin Pages to Migrate

### 1. Customers Page
**File**: `/app/customers/page.tsx`
**Action**: `getCustomers()` from `/app/actions/customers.ts`
**Operations Needed**:
- ✅ List all customers
- ✅ Filter/search by name
- ✅ View customer details
- ✅ Add new customer (use `createCustomer`)
- ✅ Edit customer (use `updateCustomer`)
- ✅ Delete customer (use `deleteCustomer`)
- ✅ View interaction history (use `getCustomerInteractions`)

### 2. Reservations Page
**File**: `/app/reservations/page.tsx`
**Actions**: 
- `getReservations()` 
- `getAvailableTables()`
- `createReservation()`
- `updateReservation()`
- `cancelReservation()`

**Operations Needed**:
- ✅ List all reservations
- ✅ Filter by date
- ✅ Create new reservation
- ✅ Check table availability
- ✅ Edit reservation details
- ✅ Cancel reservation
- ✅ Mark as seated

### 3. Orders Page
**File**: `/app/admin/orders/page.tsx`
**Actions**:
- `getOrders(restaurantId)`
- `getTodaysOrders(restaurantId)`
- `updateOrderStatus()`
- `updatePaymentStatus()`

**Operations Needed**:
- ✅ List all orders
- ✅ Filter by date/status
- ✅ View order details
- ✅ Update order status (pending → kitchen → ready → served → completed)
- ✅ Process payment
- ✅ View receipt
- ✅ Refund order

### 4. Menu Page
**File**: `/app/admin/menu/page.tsx`
**Actions**:
- `getMenuItems(restaurantId)`
- `createMenuItem()`
- `updateMenuItem()`
- `deleteMenuItem()`
- `toggleMenuItemAvailability()`

**Operations Needed**:
- ✅ List all menu items by category
- ✅ Add new item
- ✅ Edit item details (name, price, description)
- ✅ Update cost & margins
- ✅ Toggle availability
- ✅ Delete item
- ✅ Sort by popularity/margin

### 5. Floor Plan Page
**File**: `/app/admin/floorplan/page.tsx`
**Needs**:
- Table management (get, create, update)
- Real-time table status updates
- Drag & drop seating

**Action**: Need to implement `getTables()` and `updateTableStatus()`
```typescript
export async function getTables(restaurantId: string) {
  // Return all tables for restaurant
}

export async function updateTableStatus(tableId: string, status: string) {
  // Update table status: available, occupied, reserved, cleaning
}
```

### 6. POS Page
**File**: `/app/admin/pos/page.tsx`
**Needs**:
- Real menu items with prices
- Create orders
- Process payments

**Actions**:
- `getMenuItems(restaurantId)` - for menu display
- `createOrder()` - to submit order
- `updatePaymentStatus()` - to process payment

### 7. KDS (Kitchen Display System)
**File**: `/app/admin/kds/page.tsx`
**Needs**:
- Real-time order updates
- Filter by status

**Actions**:
- `getOrders(restaurantId)` - fetch kitchen tickets
- `updateOrderStatus()` - update item status
- Real-time updates (WebSocket or polling)

### 8. Inventory Page
**File**: `/app/admin/inventory/page.tsx`
**Needs**: Inventory management actions (not yet in checklist)

```typescript
// New file: /app/actions/inventory.ts
export async function getInventory(restaurantId: string)
export async function createInventoryItem(restaurantId: string, data: {...})
export async function updateInventoryQty(itemId: string, delta: number)
export async function getLowStockItems(restaurantId: string)
```

### 9. Staff Page
**File**: `/app/admin/staff/page.tsx`
**Needs**: Staff management actions

```typescript
// New file: /app/actions/staff.ts
export async function getStaffAssignments(restaurantId: string)
export async function assignStaffToRestaurant(userId: string, restaurantId: string, role: string)
export async function updateStaffRole(assignmentId: string, newRole: string)
export async function removeStaffAssignment(assignmentId: string)
```

## Implementation Priority

### Phase 1 (Critical - Core Operations)
1. ✅ Customers page - Highest priority
2. ✅ Reservations page - Booking system
3. ✅ Orders page - Revenue tracking
4. Menu page - Essential for POS

### Phase 2 (Important - Daily Operations)
5. Floor Plan - Table management
6. POS Terminal - Order entry
7. KDS - Kitchen operations

### Phase 3 (Nice to Have)
8. Inventory - Stock tracking
9. Staff - Team management
10. Reports/Analytics - Dashboards

## Testing Each Migration

After migrating a page, test:
1. **Load data**: Page loads and displays real data
2. **Create**: Can add new records
3. **Update**: Can modify existing records
4. **Delete**: Can remove records
5. **Error handling**: Shows meaningful errors
6. **Loading states**: Shows loading indicator while fetching
7. **Validation**: Form validation works
8. **Authorization**: Only own data is shown

## Error Handling Template

```typescript
import { useEffect, useState } from 'react'
import { getCustomers } from '@/app/actions/customers'

export default function AdminPage() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      setError(null)
      try {
        const result = await getCustomers()
        setData(result)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data')
        console.error('[Admin Page Error]:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) return <LoadingSpinner />
  if (error) return <ErrorAlert message={error} />
  
  return <DataDisplay data={data} />
}
```

## Real-Time Updates (Optional)

For pages that need live updates (KDS, Floor Plan), consider using SWR:

```typescript
import useSWR from 'swr'
import { getOrders } from '@/app/actions/orders'

export default function KDSPage() {
  const { data: orders, error, isLoading } = useSWR(
    'orders',
    () => getOrders(restaurantId),
    { refreshInterval: 2000 } // Refresh every 2 seconds
  )

  if (isLoading) return <Loading />
  if (error) return <Error />
  
  return <OrdersList orders={orders} />
}
```

## Helpful Commands

View which pages are still using CRM store:
```bash
grep -r "useCRM" app/ --include="*.tsx"
```

View which admin pages exist:
```bash
ls -la app/admin/
```

Search for demo data usage:
```bash
grep -r "INITIAL_\|demo-data" app/ --include="*.tsx"
```

## Summary

- Total pages to migrate: 9+
- Critical path: 4 pages (Customers, Reservations, Orders, Menu)
- Estimated effort: 20-30 hours for full migration
- No breaking changes - gradual migration is safe
- All data will be live and persistent
- Users will see real restaurant data immediately
