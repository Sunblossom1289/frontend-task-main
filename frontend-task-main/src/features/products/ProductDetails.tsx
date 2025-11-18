import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { Product } from '../../types'
import './ProductDetails.css'

type DetailState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; product: Product }

const priceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

export function ProductDetails() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [state, setState] = useState<DetailState>({ status: 'loading' })

  useEffect(() => {
    if (!id) {
      setState({ status: 'error', message: 'Missing product identifier.' })
      return
    }
    let cancelled = false
    setState({ status: 'loading' })
    fetch(`/products/${id}`)
      .then(response => {
        if (response.status === 404) {
          throw new Error('Product not found.')
        }
        if (!response.ok) {
          throw new Error('Unable to load product.')
        }
        return response.json() as Promise<Product>
      })
      .then(product => {
        if (cancelled) return
        setState({ status: 'ready', product })
      })
      .catch(error => {
        if (cancelled) return
        setState({ status: 'error', message: error.message })
      })

    return () => {
      cancelled = true
    }
  }, [id])

  const content = (() => {
    switch (state.status) {
      case 'loading':
        return (
          <p role="status" data-testid="details-loading">
            Loading product…
          </p>
        )
      case 'error':
        return (
          <div role="alert" className="details-alert" data-testid="details-error">
            <p>{state.message}</p>
            <div className="actions">
              <button type="button" onClick={() => navigate(-1)}>
                Go back
              </button>
              <Link to="/">Return home</Link>
            </div>
          </div>
        )
      case 'ready':
        return (
          <div className="details-card" data-testid="details-content">
            <div className="details-meta">
              <span className="chip">{state.product.category}</span>
              <span
                className={`badge ${
                  state.product.inStock ? 'badge--success' : 'badge--muted'
                }`}
              >
                {state.product.inStock ? 'In stock' : 'Out of stock'}
              </span>
            </div>
            <h1>{state.product.name}</h1>
            <p className="details-price">
              {priceFormatter.format(state.product.price / 100)}
            </p>
            <p className="details-description">
              {state.product.description ?? 'No description provided.'}
            </p>

            <dl className="details-list">
              <div>
                <dt>ID</dt>
                <dd>{state.product.id}</dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{state.product.category}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{state.product.inStock ? 'In stock' : 'Out of stock'}</dd>
              </div>
            </dl>

            <Link className="details-link" to="/">
              ← Back to list
            </Link>
          </div>
        )
      default:
        return null
    }
  })()

  return (
    <section className="product-details" aria-labelledby="product-heading">
      <div className="page-header">
        <p className="eyebrow">
          <Link to="/">Products</Link> / Details
        </p>
        <h1 id="product-heading">Product details</h1>
        <p className="lede">
          Review full context, then hop back to the list to keep triaging.
        </p>
      </div>

      <div aria-live="polite">{content}</div>
    </section>
  )
}
