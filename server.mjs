// Локальная замена https://api.escuelajs.co для контрольной «Мини-маркетплейс».
// Запуск:   node server.mjs        (нужен Node.js 18+, npm install не нужен)
// API:      http://localhost:3001/api/v1
// Swagger:  http://localhost:3001/docs
// Данные хранятся в db.json рядом с этим файлом. Удалите db.json и перезапустите, чтобы сбросить их.

import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import { fileURLToPath } from 'node:url'

const PORT = Number(process.env.PORT) || 3001
const DB_FILE = fileURLToPath(new URL('./db.json', import.meta.url))

// ---------- Начальные данные ----------
const CATEGORIES = ['Clothes', 'Electronics', 'Furniture', 'Shoes', 'Miscellaneous']
const COLORS = ['#3b82f6', '#8b5cf6', '#f59e0b', '#10b981', '#ef4444']
const SEED = [
  [['Classic Blue Shirt', 35], ['White Cotton T-Shirt', 18], ['Black Hoodie', 54], ['Slim Fit Jeans', 62], ['Linen Summer Shirt', 41], ['Wool Sweater', 78], ['Denim Jacket', 95], ['Sport Joggers', 38], ['Red Baseball Cap', 15], ['Checked Flannel Shirt', 47], ['Raincoat', 88], ['Cargo Shorts', 29]],
  [['Wireless Headphones', 120], ['Mechanical Keyboard', 99], ['Gaming Mouse', 45], ['Smart Watch', 210], ['Bluetooth Speaker', 65], ['4K Monitor', 340], ['Laptop Stand', 32], ['USB-C Hub', 40], ['Webcam Full HD', 58], ['Power Bank', 36], ['Tablet 10 inch', 280], ['Laptop Pro 14', 1450]],
  [['Oak Dining Table', 420], ['Office Chair', 185], ['Bookshelf', 130], ['Leather Sofa', 890], ['Bedside Table', 75], ['Standing Desk', 390], ['Wooden Stool', 44], ['Wardrobe', 510], ['TV Stand', 160], ['Floor Lamp', 69], ['Coffee Table', 115]],
  [['Running Sneakers', 85], ['Leather Boots', 140], ['Canvas Shoes', 42], ['Summer Sandals', 27], ['Football Boots', 92], ['Hiking Boots', 155], ['Slip-On Loafers', 73], ['Winter Boots', 135], ['Home Slippers', 14], ['Basketball Shoes', 118], ['White Sneakers', 79]],
  [['Travel Backpack', 68], ['Steel Water Bottle', 22], ['Notebook Set', 12], ['Sunglasses', 48], ['Leather Wallet', 39], ['Yoga Mat', 26], ['Ceramic Mug', 9], ['Desk Organizer', 19], ['Umbrella', 21], ['Board Game', 33], ['Scented Candle', 16]],
]

const slugify = (s) => s.toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')

function createSeed() {
  const now = new Date().toISOString()
  const categories = CATEGORIES.map((name, i) => ({
    id: i + 1, name, slug: slugify(name), image: `/images/${i + 1}/${encodeURIComponent(name)}.svg`, creationAt: now, updatedAt: now,
  }))
  const products = []
  // Перемешиваем категории, чтобы на первой странице были разные товары
  for (let row = 0; row < 12; row++) {
    SEED.forEach((list, c) => {
      if (!list[row]) return
      const [title, price] = list[row]
      products.push({
        id: products.length + 1, title, slug: slugify(title), price,
        description: `${title} from the ${CATEGORIES[c]} category. Good quality, comfortable for everyday use.`,
        categoryId: c + 1,
        images: [1, 2, 3].map((n) => `/images/${c + 1}/${encodeURIComponent(`${title} ${n}`)}.svg`),
        creationAt: now, updatedAt: now,
      })
    })
  }
  return { nextId: products.length + 1, categories, products }
}

let db
if (fs.existsSync(DB_FILE)) {
  try {
    db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))
  } catch {
    console.error('Файл db.json повреждён. Удалите его и запустите сервер снова.')
    process.exit(1)
  }
} else {
  db = createSeed()
}
const save = () => fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2))

// ---------- Ответы ----------
class ApiError extends Error {
  constructor(status, message, error) {
    super(String(message))
    this.status = status
    this.body = { message, error, statusCode: status }
  }
}
const badRequest = (message) => new ApiError(400, message, 'Bad Request')

const fullUrl = (url, base) => (url.startsWith('/') ? base + url : url)
const viewCategory = (c, base) => ({ ...c, image: fullUrl(c.image, base) })
const viewProduct = ({ categoryId, ...p }, base) => ({
  id: p.id, title: p.title, slug: p.slug, price: p.price, description: p.description,
  category: viewCategory(db.categories.find((c) => c.id === categoryId), base),
  images: p.images.map((i) => fullUrl(i, base)),
  creationAt: p.creationAt, updatedAt: p.updatedAt,
})

function isUrl(value) {
  try {
    return typeof value === 'string' && ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

function validateProduct(body, partial) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw badRequest(['body must be a JSON object'])
  const errors = []
  const allowed = ['title', 'price', 'description', 'categoryId', 'images']
  for (const key of Object.keys(body)) if (!allowed.includes(key)) errors.push(`property ${key} should not exist`)
  const need = (key) => !partial || body[key] !== undefined

  for (const key of ['title', 'description']) {
    if (!need(key)) continue
    if (typeof body[key] !== 'string') errors.push(`${key} must be a string`)
    else if (!body[key].trim()) errors.push(`${key} should not be empty`)
  }
  if (need('price')) {
    if (typeof body.price !== 'number' || !Number.isFinite(body.price)) errors.push('price must be a number')
    else if (body.price <= 0) errors.push('price must be a positive number')
  }
  if (need('categoryId')) {
    if (typeof body.categoryId !== 'number') errors.push('categoryId must be a number')
    else if (!db.categories.some((c) => c.id === body.categoryId)) errors.push(`category with id ${body.categoryId} does not exist`)
  }
  if (need('images')) {
    if (!Array.isArray(body.images)) errors.push('images must be an array')
    else if (!body.images.length) errors.push('images must contain at least 1 elements')
    else if (!body.images.every(isUrl)) errors.push('each value in images must be a URL address')
  }
  if (errors.length) throw badRequest(errors)
}

function queryNumber(query, key, integer = false) {
  const raw = query.get(key)
  if (raw === null || raw.trim() === '') return undefined
  const n = Number(raw)
  if (!Number.isFinite(n) || n < 0 || (integer && !Number.isInteger(n))) {
    throw badRequest([`${key} must be a non-negative ${integer ? 'integer' : 'number'}`])
  }
  return n
}

function listProducts(query) {
  const title = query.get('title')?.trim().toLowerCase()
  const price = queryNumber(query, 'price')
  const min = queryNumber(query, 'price_min')
  const max = queryNumber(query, 'price_max')
  const categoryId = queryNumber(query, 'categoryId', true)
  const offset = queryNumber(query, 'offset', true) ?? 0
  const limit = queryNumber(query, 'limit', true)
  const found = db.products.filter((p) =>
    (!title || p.title.toLowerCase().includes(title)) &&
    (price === undefined || p.price === price) &&
    (min === undefined || p.price >= min) &&
    (max === undefined || p.price <= max) &&
    (categoryId === undefined || p.categoryId === categoryId))
  return found.slice(offset, limit === undefined ? undefined : offset + limit)
}

function findById(list, rawId, name) {
  const id = Number(rawId)
  if (!Number.isInteger(id)) throw badRequest('Validation failed (numeric string is expected)')
  const item = list.find((x) => x.id === id)
  if (!item) throw new ApiError(404, `${name} with id ${id} not found`, 'Not Found')
  return item
}

async function readBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 1_000_000) throw new ApiError(413, 'request entity too large', 'Payload Too Large')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw badRequest('Body is not valid JSON. Check JSON.stringify and the Content-Type header')
  }
}

// ---------- Маршруты ----------
async function handleApi(req, path, query, base) {
  const [resource, id, extra] = path.split('/').filter(Boolean)
  const { method } = req
  const notFound = () => new ApiError(404, `Cannot ${method} /api/v1${path}`, 'Not Found')
  if (extra) throw notFound()

  if (resource === 'categories' && method === 'GET') {
    if (!id) return [200, db.categories.map((c) => viewCategory(c, base))]
    return [200, viewCategory(findById(db.categories, id, 'Category'), base)]
  }

  if (resource === 'products') {
    if (!id && method === 'GET') return [200, listProducts(query).map((p) => viewProduct(p, base))]
    if (!id && method === 'POST') {
      const body = await readBody(req)
      validateProduct(body, false)
      const now = new Date().toISOString()
      const product = { id: db.nextId++, ...body, slug: slugify(body.title), creationAt: now, updatedAt: now }
      db.products.push(product)
      save()
      return [201, viewProduct(product, base)]
    }
    if (id && method === 'GET') return [200, viewProduct(findById(db.products, id, 'Product'), base)]
    if (id && method === 'PUT') {
      findById(db.products, id, 'Product')
      const body = await readBody(req)
      validateProduct(body, true)
      const product = findById(db.products, id, 'Product')
      Object.assign(product, body, { updatedAt: new Date().toISOString() })
      product.slug = slugify(product.title)
      save()
      return [200, viewProduct(product, base)]
    }
    if (id && method === 'DELETE') {
      const product = findById(db.products, id, 'Product')
      db.products = db.products.filter((p) => p !== product)
      save()
      return [200, true]
    }
  }
  throw notFound()
}

// ---------- Swagger ----------
const q = (name, type, example) => ({ name, in: 'query', required: false, schema: { type }, example })
const idParam = [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }]
const ref = (name) => ({ $ref: `#/components/schemas/${name}` })
const json = (schema) => ({ content: { 'application/json': { schema } } })
const ok = (schema, description = 'OK') => ({ description, ...json(schema) })
const errorResponse = (description) => ({ description, ...json(ref('Error')) })
const fields = {
  title: { type: 'string', example: 'Ivanov Blue Shirt' },
  price: { type: 'number', example: 25 },
  description: { type: 'string', example: 'A description' },
  categoryId: { type: 'integer', example: 1 },
  images: { type: 'array', minItems: 1, items: { type: 'string', format: 'uri' }, example: ['https://placehold.co/600x400'] },
}
const openapi = {
  openapi: '3.0.3',
  info: { title: 'Мини-маркетплейс API', version: '1.0', description: 'Локальная замена api.escuelajs.co' },
  paths: {
    '/api/v1/products': {
      get: {
        tags: ['products'], summary: 'Список товаров, фильтры и пагинация',
        parameters: [q('title', 'string'), q('price', 'number'), q('price_min', 'number'), q('price_max', 'number'), q('categoryId', 'integer'), q('offset', 'integer', 0), q('limit', 'integer', 12)],
        responses: { 200: ok({ type: 'array', items: ref('Product') }), 400: errorResponse('Неверный параметр') },
      },
      post: {
        tags: ['products'], summary: 'Создать товар', requestBody: { required: true, ...json(ref('CreateProduct')) },
        responses: { 201: ok(ref('Product'), 'Created'), 400: errorResponse('Ошибка валидации') },
      },
    },
    '/api/v1/products/{id}': {
      get: { tags: ['products'], summary: 'Один товар', parameters: idParam, responses: { 200: ok(ref('Product')), 404: errorResponse('Не найден') } },
      put: {
        tags: ['products'], summary: 'Изменить товар', parameters: idParam, requestBody: { required: true, ...json(ref('UpdateProduct')) },
        responses: { 200: ok(ref('Product')), 400: errorResponse('Ошибка валидации'), 404: errorResponse('Не найден') },
      },
      delete: { tags: ['products'], summary: 'Удалить товар', parameters: idParam, responses: { 200: ok({ type: 'boolean', example: true }), 404: errorResponse('Не найден') } },
    },
    '/api/v1/categories': { get: { tags: ['categories'], summary: 'Категории', responses: { 200: ok({ type: 'array', items: ref('Category') }) } } },
    '/api/v1/categories/{id}': { get: { tags: ['categories'], summary: 'Одна категория', parameters: idParam, responses: { 200: ok(ref('Category')), 404: errorResponse('Не найдена') } } },
  },
  components: {
    schemas: {
      Category: { type: 'object', properties: { id: { type: 'integer' }, name: { type: 'string' }, slug: { type: 'string' }, image: { type: 'string' }, creationAt: { type: 'string' }, updatedAt: { type: 'string' } } },
      Product: {
        type: 'object',
        properties: {
          id: { type: 'integer' }, title: { type: 'string' }, slug: { type: 'string' }, price: { type: 'number' }, description: { type: 'string' },
          category: ref('Category'), images: { type: 'array', items: { type: 'string' } }, creationAt: { type: 'string' }, updatedAt: { type: 'string' },
        },
      },
      CreateProduct: { type: 'object', required: Object.keys(fields), properties: fields },
      UpdateProduct: { type: 'object', properties: fields },
      Error: { type: 'object', properties: { message: { oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }] }, error: { type: 'string' }, statusCode: { type: 'integer' } } },
    },
  },
}
const SWAGGER_CDN = 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5'
const DOCS = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Swagger: Мини-маркетплейс</title>
<link rel="stylesheet" href="${SWAGGER_CDN}/swagger-ui.css"></head><body>
<div id="ui">Если Swagger не загрузился (нет интернета), откройте <a href="/docs-json">/docs-json</a>.</div>
<script src="${SWAGGER_CDN}/swagger-ui-bundle.js"></script>
<script>SwaggerUIBundle({ url: '/docs-json', dom_id: '#ui' })</script></body></html>`

function svg(path) {
  const [, , colorId, file = ''] = path.split('/')
  let text = file
  try { text = decodeURIComponent(file) } catch { /* оставляем как есть */ }
  text = text.replace(/\.svg$/, '').replace(/[<>&"']/g, '')
  const color = COLORS[Number(colorId) - 1] ?? '#64748b'
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><rect width="600" height="600" fill="${color}"/><text x="300" y="310" fill="#fff" font-family="sans-serif" font-size="38" font-weight="700" text-anchor="middle">${text}</text></svg>`
}

// ---------- Сервер ----------
const server = http.createServer(async (req, res) => {
  const send = (status, body, type = 'application/json; charset=utf-8') => {
    res.writeHead(status, { 'Content-Type': type })
    res.end(body)
  }
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || 'Content-Type, Authorization')
  if (req.method === 'OPTIONS') return send(204)

  try {
    const url = new URL(req.url, 'http://localhost')
    const path = url.pathname
    if (path === '/' ) { res.writeHead(302, { Location: '/docs' }); return res.end() }
    if (path === '/docs' || path === '/docs/') return send(200, DOCS, 'text/html; charset=utf-8')
    if (path === '/docs-json') return send(200, JSON.stringify(openapi))
    if (path.startsWith('/images/')) return send(200, svg(path), 'image/svg+xml')
    if (!path.startsWith('/api/v1/')) throw new ApiError(404, `Cannot ${req.method} ${path}`, 'Not Found')

    const proto = req.headers['x-forwarded-proto']?.split(',')[0] || 'http'
    const base = `${proto}://${req.headers.host || `localhost:${PORT}`}`
    const [status, data] = await handleApi(req, path.slice('/api/v1'.length), url.searchParams, base)
    send(status, JSON.stringify(data))
  } catch (e) {
    if (e instanceof ApiError) return send(e.status, JSON.stringify(e.body))
    console.error(e)
    send(500, JSON.stringify({ message: 'Internal server error', statusCode: 500 }))
  }
})

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error(`Порт ${PORT} занят. Возможно, сервер уже запущен в другом терминале.`)
  else console.error(e)
  process.exit(1)
})

server.listen(PORT, () => {
  console.log('Сервер запущен. Не закрывайте этот терминал.\n')
  console.log(`  API:      http://localhost:${PORT}/api/v1`)
  console.log(`  Swagger:  http://localhost:${PORT}/docs`)
  const lan = Object.values(os.networkInterfaces()).flat().filter((i) => i.family === 'IPv4' && !i.internal)
  for (const i of lan) console.log(`  По сети:  http://${i.address}:${PORT}/api/v1`)
})
