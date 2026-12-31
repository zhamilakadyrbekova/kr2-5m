const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api/v1'

export const SURNAME = 'Kadyrbekova'
export const isMine = (p) => p.title.startsWith(SURNAME + ' ')

async function request(path, method = 'GET', body) {
    const res = await fetch(BASE_URL + path, {
        method,
        headers: body && {'Content-Type': 'application/json'},
        body: body && JSON.stringify(body),
    })
    if (!res.ok) {
        const {message} = await res.json().catch(() => ({}))
        throw new Error(`Ошибка ${res.status}: ${[message].flat().join(', ')}`)
    }
    return res.json()
}

export const getProducts = (params) => request(`/products?${new URLSearchParams(params)}`)
export const getProduct = (id) => request(`/products/${id}`)
export const getCategories = () => request('/categories')
export const createProduct = (data) => request('/products/', 'POST', data)
export const updateProduct = (id, data) => request(`/products/${id}`, 'PUT', data)
export const deleteProduct = (id) => request(`/products/${id}`, 'DELETE')
