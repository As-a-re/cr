'use server'

import { revalidatePath } from 'next/cache'
import { listOwnedRestaurants, switchActiveRestaurant } from '@/lib/current-restaurant'

export async function getSwitchableRestaurants() {
  return listOwnedRestaurants()
}

export async function setActiveRestaurant(restaurantId: string) {
  await switchActiveRestaurant(restaurantId)
  revalidatePath('/', 'layout')
}
