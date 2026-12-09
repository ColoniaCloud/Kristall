import { create } from 'zustand'

export type Moneda = 'USD' | 'ARS'

/**
 * Moneda en la que se ven los precios. Vive en memoria, sin guardarse: cada
 * visita arranca en dólares, y mientras se navega vale para todas las fichas.
 */
export const useMoneda = create<{ moneda: Moneda; setMoneda: (m: Moneda) => void }>((set) => ({
  moneda: 'USD',
  setMoneda: (moneda) => set({ moneda }),
}))
