import {create} from 'zustand'
import {persist} from 'zustand/middleware'

export const useStore = create(persist((set) => ({
    favorites: [],
    cart: [],
    toggleFavorite: (p) => set((s) => ({
        favorites: s.favorites.some((f) => f.id === p.id)
            ? s.favorites.filter((f) => f.id !== p.id)
            : [...s.favorites, p],
    })),
    addToCart: (p, step = 1) => set((s) => ({
        cart: s.cart.some((c) => c.id === p.id)
            ? s.cart.map((c) => c.id === p.id ? {...c, count: c.count + step} : c).filter((c) => c.count > 0)
            : [...s.cart, {...p, count: 1}],
    })),

    sync: (id, p) => set((s) => {
        const apply = (list) => p
            ? list.map((x) => x.id === id ? {...x, ...p} : x)
            : list.filter((x) => x.id !== id)
        return {favorites: apply(s.favorites), cart: apply(s.cart)}
    }),
}), {name: 'shop-local'}))
