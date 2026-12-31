import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query'
import {Link, useNavigate, useParams} from 'react-router'
import {deleteProduct, getProduct, isMine} from '../api/api.js'
import {useStore} from '../zustand/store.js'
import {Actions, Image} from './ProductCard.jsx'

export default function ProductPage() {
    const {id} = useParams()
    const navigate = useNavigate()
    const client = useQueryClient()
    const sync = useStore((s) => s.sync)
    const {data: product, isPending, error} = useQuery({queryKey: ['product', id], queryFn: () => getProduct(id)})

    const remove = useMutation({
        mutationFn: () => deleteProduct(id),
        onSuccess: () => {
            sync(Number(id))
            client.removeQueries({queryKey: ['products']})
            navigate('/', {replace: true})
            client.removeQueries({queryKey: ['product', id]})
        },
    })

    if (isPending) return <p>Загрузка...</p>
    if (error) return <p>{error.message}</p>

    return (
        <article className="page">
            <h1>{product.title}</h1>
            <div className="grid">
                {product.images.map((src, i) => <Image key={i} src={src} alt={product.title}/>)}
            </div>
            <h2>${product.price}</h2>
            <p>Категория: {product.category?.name}</p>
            <p>{product.description}</p>
            <Actions product={product}/>
            {isMine(product) && (
                <div className="row">
                    <Link to="edit">Редактировать</Link>
                    <button disabled={remove.isPending}
                            onClick={() => window.confirm('Удалить товар?') && remove.mutate()}>Удалить</button>
                </div>
            )}
            {remove.error && <p>{remove.error.message}</p>}
        </article>
    )
}
