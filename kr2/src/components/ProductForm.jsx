import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query'
import {useNavigate, useParams} from 'react-router'
import {createProduct, getCategories, getProduct, isMine, SURNAME, updateProduct} from '../api/api.js'
import {useStore} from '../zustand/store.js'

export default function ProductForm() {
    const {id} = useParams()
    const navigate = useNavigate()
    const client = useQueryClient()
    const sync = useStore((s) => s.sync)

    const categories = useQuery({queryKey: ['categories'], queryFn: getCategories})
    const product = useQuery({queryKey: ['product', id], queryFn: () => getProduct(id), enabled: !!id})

    const save = useMutation({
        mutationFn: (data) => id ? updateProduct(id, data) : createProduct(data),
        onSuccess: (saved) => {
            if (id) sync(saved.id, saved)
            client.setQueryData(['product', String(saved.id)], saved)
            client.removeQueries({queryKey: ['products']})
            navigate(`/products/${saved.id}`)
        },
    })

    if (categories.isPending || (id && product.isPending)) return <p>Загрузка...</p>
    if (categories.error || product.error) return <p>Не удалось загрузить данные</p>

    const old = product.data
    if (old && !isMine(old)) return <p>Можно редактировать только свои товары</p>

    const submit = (e) => {
        e.preventDefault()
        const f = Object.fromEntries(new FormData(e.currentTarget))
        const title = f.title.trim()
        save.mutate({
            title: title.startsWith(SURNAME + ' ') ? title : `${SURNAME} ${title}`,
            price: Number(f.price),
            description: f.description,
            categoryId: Number(f.categoryId),
            images: [f.image],
        })
    }

    return (
        <form className="form" onSubmit={submit} key={id ?? 'new'}>
            <h1>{id ? 'Редактирование' : 'Новый товар'}</h1>
            <input name="title" required placeholder="Название" defaultValue={old?.title ?? `${SURNAME} `}/>
            <input name="price" type="number" min="0.01" step="any" required placeholder="Цена" defaultValue={old?.price}/>
            <textarea name="description" required placeholder="Описание" defaultValue={old?.description}/>
            <select name="categoryId" required defaultValue={old?.category?.id}>
                {categories.data.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input name="image" type="url" required placeholder="Ссылка на картинку"
                   defaultValue={old?.images[0] ?? 'https://placehold.co/600x400'}/>
            <button disabled={save.isPending}>{save.isPending ? 'Сохраняем...' : 'Сохранить'}</button>
            {save.error && <p>{save.error.message}</p>}
        </form>
    )
}
