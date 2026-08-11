'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

interface MenuItem {
  id: string
  name: string
  category: string
  price: number
  description?: string
}

interface OrderItem {
  menuItemId: string
  menuItemName: string
  quantity: number
  price: number
  specialInstructions?: string
}

export function POSInterface({ menuItems = [] }: { menuItems?: MenuItem[] }) {
  const [orderItems, setOrderItems] = useState<OrderItem[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>(
    menuItems[0]?.category || 'all'
  )

  const categories = ['all', ...new Set(menuItems.map((item) => item.category))]

  const addItem = (item: MenuItem) => {
    const existing = orderItems.find((oi) => oi.menuItemId === item.id)
    if (existing) {
      setOrderItems(
        orderItems.map((oi) =>
          oi.menuItemId === item.id
            ? { ...oi, quantity: oi.quantity + 1 }
            : oi
        )
      )
    } else {
      setOrderItems([
        ...orderItems,
        {
          menuItemId: item.id,
          menuItemName: item.name,
          quantity: 1,
          price: item.price,
        },
      ])
    }
  }

  const removeItem = (menuItemId: string) => {
    setOrderItems(
      orderItems.filter((item) => item.menuItemId !== menuItemId)
    )
  }

  const updateQuantity = (menuItemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(menuItemId)
    } else {
      setOrderItems(
        orderItems.map((item) =>
          item.menuItemId === menuItemId ? { ...item, quantity } : item
        )
      )
    }
  }

  const filteredItems =
    selectedCategory === 'all'
      ? menuItems
      : menuItems.filter((item) => item.category === selectedCategory)

  const total = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-screen overflow-hidden">
      <div className="lg:col-span-3 flex flex-col overflow-hidden">
        <div className="mb-4">
          <div className="flex gap-2 overflow-x-auto pb-2">
            {categories.map((category) => (
              <Button
                key={category}
                variant={selectedCategory === category ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory(category)}
              >
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {filteredItems.map((item) => (
              <Card
                key={item.id}
                className="p-3 cursor-pointer hover:shadow-lg transition"
                onClick={() => addItem(item)}
              >
                <p className="font-medium text-sm truncate">{item.name}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {item.description}
                </p>
                <p className="text-lg font-bold mt-2 text-green-600">
                  ${item.price.toFixed(2)}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col border-l bg-white overflow-hidden">
        <div className="p-4 border-b">
          <h2 className="font-bold text-lg">Current Order</h2>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {orderItems.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No items in order
            </p>
          ) : (
            orderItems.map((item) => (
              <Card key={item.menuItemId} className="p-3">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-medium text-sm">{item.menuItemName}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeItem(item.menuItemId)}
                  >
                    ✕
                  </Button>
                </div>
                <div className="flex gap-2 items-center justify-between">
                  <div className="flex gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => updateQuantity(item.menuItemId, item.quantity - 1)}
                    >
                      −
                    </Button>
                    <span className="w-8 text-center pt-2">{item.quantity}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => updateQuantity(item.menuItemId, item.quantity + 1)}
                    >
                      +
                    </Button>
                  </div>
                  <span className="font-bold">
                    ${(item.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              </Card>
            ))
          )}
        </div>

        <div className="border-t p-4 space-y-3 bg-muted">
          {orderItems.length > 0 && (
            <>
              <div className="flex justify-between text-sm">
                <span>Subtotal:</span>
                <span>${total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Tax (10%):</span>
                <span>${(total * 0.1).toFixed(2)}</span>
              </div>
              <div className="border-t pt-3 flex justify-between font-bold text-lg">
                <span>Total:</span>
                <span>${(total * 1.1).toFixed(2)}</span>
              </div>
            </>
          )}

          <Button className="w-full" disabled={orderItems.length === 0}>
            Create Order
          </Button>
          <Button variant="outline" className="w-full">
            Clear
          </Button>
        </div>
      </div>
    </div>
  )
}
