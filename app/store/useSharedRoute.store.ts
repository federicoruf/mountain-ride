import { create } from 'zustand'
import type { RoutePoint } from '@/core/domain/route/RoutePoint.entity'

interface SharedRouteState {
  pendingRoute: RoutePoint[] | null
  setPendingRoute: (points: RoutePoint[] | null) => void
  clearPendingRoute: () => void
}

export const useSharedRouteStore = create<SharedRouteState>((set) => ({
  pendingRoute: null,
  setPendingRoute: (points) => set({ pendingRoute: points }),
  clearPendingRoute: () => set({ pendingRoute: null }),
}))
