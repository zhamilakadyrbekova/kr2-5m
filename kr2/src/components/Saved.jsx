import {useStore} from '../zustand/store.js'
import ProductCard from './ProductCard.jsx'

export function Favorites() {
    const favorites = useStore((s) => s.favorites)
    if (!favorites.length) return <p>В избранном пусто</p>
    return <div className="grid">{favorites.map((p) => <ProductCard key={p.id} product={p}/>)}</div>
}

export function Cart() {
    const cart = useStore((s) => s.cart)
    const addToCart = useStore((s) => s.addToCart)
    if (!cart.length) return <p>Корзина пуста</p>
    return (
        <>
            {cart.map((p) => (
                <div className="row" key={p.id}>
                    <span>{p.title}: ${p.price} × {p.count}</span>
                    <button onClick={() => addToCart(p, -1)}>−</button>
                    <button onClick={() => addToCart(p)}>+</button>
                </div>
            ))}
            <h2>Итого: ${cart.reduce((sum, p) => sum + p.price * p.count, 0)}</h2>
        </>
    )
}
