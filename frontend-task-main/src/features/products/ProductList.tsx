import { FormEvent, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { ListResponse, Product } from '../../types'
import './ProductList.css'

const PAGE_SIZE = 6
const DEFAULT_SORT = 'name-asc'

const priceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

const SORT_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'name-asc', label: 'Name (A → Z)' },
  { value: 'name-desc', label: 'Name (Z → A)' },
  { value: 'price-asc', label: 'Price (Low → High)' },
  { value: 'price-desc', label: 'Price (High → Low)' },
]

type FetchState = {
  status: 'idle' | 'loading' | 'error'
  error?: string
  result: ListResponse<Product> | null
}

export function ProductList() {
  const [searchParams, setSearchParams] = useSearchParams()

  const queryParam = searchParams.get('query') ?? ''
  const categoryParam = searchParams.get('category') ?? ''
  const rawSort = searchParams.get('sort') ?? DEFAULT_SORT
  const sortParam = SORT_OPTIONS.some(option => option.value === rawSort)
    ? rawSort
    : DEFAULT_SORT
  const pageParam = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)

  const [searchInput, setSearchInput] = useState(queryParam)
  const [state, setState] = useState<FetchState>({
    status: 'loading',
    result: null,
  })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    setSearchInput(queryParam)
  }, [queryParam])

  useEffect(() => {
    let cancelled = false
    setState(prev => ({ ...prev, status: 'loading', error: undefined }))
    const params = new URLSearchParams({
      page: String(pageParam),
      limit: String(PAGE_SIZE),
      sort: sortParam,
    })
    if (queryParam) params.set('query', queryParam)
    if (categoryParam) params.set('category', categoryParam)

    fetch(`/products?${params.toString()}`)
      .then(response => {
        if (!response.ok) throw new Error('Unable to load products.')
        return response.json() as Promise<ListResponse<Product>>
      })
      .then(result => {
        if (cancelled) return
        setState({ status: 'idle', result })
      })
      .catch(error => {
        if (cancelled) return
        setState({ status: 'error', error: error.message, result: null })
      })

    return () => {
      cancelled = true
    }
  }, [categoryParam, pageParam, queryParam, sortParam, reloadKey])

  const totalPages = useMemo(() => {
    if (!state.result) return 1
    return Math.max(1, Math.ceil(state.result.total / state.result.limit))
  }, [state.result])

  useEffect(() => {
    if (!state.result) return
    if (pageParam > totalPages) {
      updateParams({ page: String(totalPages) })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageParam, state.result, totalPages])

  function updateParams(update: Record<string, string | undefined>) {
    const next = new URLSearchParams(searchParams)
    Object.entries(update).forEach(([key, value]) => {
      if (!value) {
        next.delete(key)
      } else {
        next.set(key, value)
      }
    })
    setSearchParams(next, { replace: true })
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    updateParams({
      query: searchInput.trim() || undefined,
      page: '1',
    })
  }

  const categories = state.result?.availableCategories ?? []
  const products = state.result?.items ?? []

  return (
    <section className="products-page" aria-labelledby="products-heading">
      <header className="page-header">
        <div>
          <p className="eyebrow">Inventory</p>
          <h1 id="products-heading">Products</h1>
          <p className="lede">
            Search, sort, and review products before drilling into full
            details.
          </p>
        </div>
      </header>

      <form className="toolbar" onSubmit={handleSearchSubmit} role="search">
        <div className="form-control">
          <label htmlFor="search-input">Search products</label>
          <div className="input-group">
            <input
              id="search-input"
              type="search"
              name="query"
              placeholder="Try “headphones”"
              value={searchInput}
              onChange={event => setSearchInput(event.target.value)}
            />
            <button type="submit">Search</button>
          </div>
        </div>

        <div className="form-control">
          <label htmlFor="category-filter">Category</label>
          <select
            id="category-filter"
            value={categoryParam}
            onChange={event =>
              updateParams({
                category: event.target.value || undefined,
                page: '1',
              })
            }
          >
            <option value="">All categories</option>
            {categories.map(category => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="form-control">
          <label htmlFor="sort-select">Sort by</label>
          <select
            id="sort-select"
            value={sortParam}
            onChange={event =>
              updateParams({
                sort: event.target.value,
                page: '1',
              })
            }
          >
            {SORT_OPTIONS.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </form>

      <div aria-live="polite" className="list-container">
        {state.status === 'loading' && (
          <p role="status" data-testid="loading-state">
            Loading products…
          </p>
        )}

        {state.status === 'error' && (
          <div role="alert" className="alert" data-testid="error-state">
            <p>Something went wrong.</p>
            <p className="small">{state.error}</p>
            <div className="actions">
              <button type="button" onClick={() => setReloadKey(key => key + 1)}>
                Try again
              </button>
              <button
                type="button"
                onClick={() =>
                  updateParams({
                    query: undefined,
                    category: undefined,
                    page: '1',
                    sort: DEFAULT_SORT,
                  })
                }
              >
                Clear filters
              </button>
            </div>
          </div>
        )}

        {state.status === 'idle' && state.result && products.length === 0 && (
          <p data-testid="empty-state">
            No products match your filters. Try adjusting the search or
            category.
          </p>
        )}

        {products.length > 0 && (
          <ul className="products-grid" data-testid="products-list">
            {products.map(product => (
              <li key={product.id} className="product-card">
                <div className="product-card__header">
                  <span className="chip">{product.category}</span>
                  <span
                    className={`badge ${
                      product.inStock ? 'badge--success' : 'badge--muted'
                    }`}
                  >
                    {product.inStock ? 'In stock' : 'Out of stock'}
                  </span>
                </div>
                <h2>{product.name}</h2>
                <p className="price">{priceFormatter.format(product.price / 100)}</p>
                <p className="description">
                  {product.description ?? 'No description provided.'}
                </p>
                <Link
                  className="details-link"
                  to={`/products/${product.id}`}
                  aria-label={`View details for ${product.name}`}
                >
                  View details
                  <span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <nav
        className="pagination"
        aria-label="Pagination"
        data-testid="pagination"
      >
        <button
          type="button"
          onClick={() => updateParams({ page: String(pageParam - 1) })}
          disabled={pageParam <= 1}
        >
          Previous
        </button>
        <span aria-live="polite">
          Page {pageParam} of {totalPages}
        </span>
        <button
          type="button"
          onClick={() => updateParams({ page: String(pageParam + 1) })}
          disabled={pageParam >= totalPages}
        >
          Next
        </button>
      </nav>
    </section>
  )
}
