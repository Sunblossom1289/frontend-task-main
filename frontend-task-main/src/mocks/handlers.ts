import { http, HttpResponse, delay } from 'msw'
import data from './data/products.json'
import type { Product, ListResponse } from '../../types'

let products: Product[] = JSON.parse(JSON.stringify(data))

function paginate<T>(items: T[], page:number, limit:number){
  const start = (page-1)*limit
  return items.slice(start, start+limit)
}

const sortComparators: Record<string, (a: Product, b: Product) => number> = {
  'name-asc': (a, b) => a.name.localeCompare(b.name),
  'name-desc': (a, b) => b.name.localeCompare(a.name),
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
}

export const handlers = [
  http.get('/products', async ({ request }) => {
    const url = new URL(request.url)
    const page = Number(url.searchParams.get('page') || 1)
    const limit = Number(url.searchParams.get('limit') || 8)
    const query = url.searchParams.get('query')?.toLowerCase() || ''
    const category = url.searchParams.get('category') || ''
    const sort = url.searchParams.get('sort') || 'name-asc'
    await delay(200)
    let list = products.filter(p => p.name.toLowerCase().includes(query))
    if (category) list = list.filter(p => p.category === category)
    const sorted = [...list].sort(sortComparators[sort] ?? sortComparators['name-asc'])
    const availableCategories = Array.from(new Set(products.map(p => p.category))).sort()
    const body: ListResponse<Product> = {
      items: paginate(sorted, page, limit),
      page,
      limit,
      total: sorted.length,
      availableCategories,
    }
    return HttpResponse.json(body)
  }),

  http.get('/products/:id', async ({ params }) => {
    await delay(150)
    const found = products.find(p => p.id === params.id)
    return found ? HttpResponse.json(found) : new HttpResponse(null, { status: 404 })
  })
]
