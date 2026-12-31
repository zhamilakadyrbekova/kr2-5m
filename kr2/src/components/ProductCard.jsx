import {Link} from 'react-router'
import {useStore} from '../zustand/store.js'

const FALLBACK = 'https://placehold.co/600x400?text=No+image'

export function Image({src, alt}) {
    const url = src?.replace(/[[\]"]/g, '') || FALLBACK
    return <img src={url} alt={alt} onError={(e) => {e.currentTarget.onerror = null; e.currentTarget.src = FALLBACK}}/>
}

export function Actions({product}) {
    const liked = useStore((s) => s.favorites.some((f) => f.id === product.id))
    const toggleFavorite = useStore((s) => s.toggleFavorite)
    const addToCart = useStore((s) => s.addToCart)
    return (
        <div className="row">
            <button onClick={() => toggleFavorite(product)}>{liked ? '♥ В избранном' : '♡ В избранное'}</button>
            <button onClick={() => addToCart(product)}>В корзину</button>
        </div>
    )
}

export default function ProductCard({product}) {
    return (
        <article className="card">
            <Image src={product.images?.[0]} alt={product.title}/>
            <Link to={`/products/${product.id}`}>{product.title}</Link>
            <b>${product.price}</b>
            <Actions product={product}/>
        </article>
    )
}
