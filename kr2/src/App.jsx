import {NavLink, Route, Routes} from 'react-router'
import Catalog from '../src/components/Catalog.jsx'
import ProductPage from '../src/components/ProductPage.jsx'
import ProductForm from '../src/components/ProductForm.jsx'
import {Cart, Favorites} from '../src/components/Saved.jsx'
import {useStore} from '../src/zustand/store.js'

export default function App() {
    const favorites = useStore((s) => s.favorites.length)
    const cart = useStore((s) => s.cart.reduce((n, p) => n + p.count, 0))
    return (
        <>
            <nav className="row">
                <NavLink to="/">Каталог</NavLink>
                <NavLink to="/create">Создать товар</NavLink>
                <NavLink to="/favorites">Избранное ({favorites})</NavLink>
                <NavLink to="/cart">Корзина ({cart})</NavLink>
            </nav>
            <Routes>
                <Route path="/" element={<Catalog/>}/>
                <Route path="/products/:id" element={<ProductPage/>}/>
                <Route path="/products/:id/edit" element={<ProductForm/>}/>
                <Route path="/create" element={<ProductForm/>}/>
                <Route path="/favorites" element={<Favorites/>}/>
                <Route path="/cart" element={<Cart/>}/>
                <Route path="*" element={<p>Страница не найдена</p>}/>
            </Routes>
        </>
    )
}