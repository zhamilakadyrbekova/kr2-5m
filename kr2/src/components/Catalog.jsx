import {keepPreviousData, useQuery} from '@tanstack/react-query'
import {useSearchParams} from 'react-router'
import {getCategories, getProducts} from '../api/api.js'
import ProductCard from './ProductCard.jsx'

const LIMIT = 12
const SORTS = {
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    title: (a, b) => a.title.localeCompare(b.title),
}

export default function Catalog() {
    const [params, setParams] = useSearchParams()
    const page = Math.max(1, Number(params.get('page')) || 1)
    const sort = params.get('sort') ?? ''

    const query = {offset: (page - 1) * LIMIT, limit: LIMIT}
    for (const key of ['title', 'categoryId', 'price_min', 'price_max']) {
        if (params.get(key)) query[key] = params.get(key)
    }

    if (query.price_min || query.price_max) {
        query.price_min ||= 1
        query.price_max ||= 1000000
    }

    const {data, isPending, error, isPlaceholderData} = useQuery({
        queryKey: ['products', query],
        queryFn: () => getProducts(query),
        placeholderData: keepPreviousData,
    })
    const categories = useQuery({queryKey: ['categories'], queryFn: getCategories}).data ?? []

    const update = (changes) => {
        const next = {...Object.fromEntries(params), page: '', ...changes}
        setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v)))
    }
    const submit = (e) => {
        e.preventDefault()
        update(Object.fromEntries(new FormData(e.currentTarget)))
    }

    return (
        <>
            <form className="row" onSubmit={submit} key={params.toString() + categories.length}>
                <input name="title" placeholder="Название" defaultValue={params.get('title') ?? ''}/>
                <select name="categoryId" defaultValue={params.get('categoryId') ?? ''}>
                    <option value="">Все категории</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <input name="price_min" type="number" min="1" placeholder="Цена от" defaultValue={params.get('price_min') ?? ''}/>
                <input name="price_max" type="number" min="1" placeholder="Цена до" defaultValue={params.get('price_max') ?? ''}/>
                <button>Найти</button>
                <button type="button" onClick={() => setParams({})}>Сбросить</button>
            </form>
            <select value={sort} onChange={(e) => update({sort: e.target.value, page: params.get('page')})}>
                <option value="">Без сортировки</option>
                <option value="price-asc">Сначала дешевые</option>
                <option value="price-desc">Сначала дорогие</option>
                <option value="title">По названию</option>
            </select>

            {isPending && <p>Загрузка...</p>}
            {error && <p>{error.message}</p>}
            {data?.length === 0 && <p>Ничего не найдено</p>}
            <div className="grid">
                {data && [...data].sort(SORTS[sort]).map((p) => <ProductCard key={p.id} product={p}/>)}
            </div>

            <div className="row">
                <button disabled={page === 1} onClick={() => update({page: String(page - 1)})}>Назад</button>
                <span>Страница {page}</span>
                <button disabled={!data || data.length < LIMIT || isPlaceholderData}
                        onClick={() => update({page: String(page + 1)})}>Вперед</button>
            </div>
        </>
    )
}
