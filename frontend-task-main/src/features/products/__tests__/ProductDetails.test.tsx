import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import { ProductDetails } from '../ProductDetails'

function renderDetails(id: string) {
  return render(
    <MemoryRouter initialEntries={[`/products/${id}`]}>
      <Routes>
        <Route path="/products/:id" element={<ProductDetails />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('ProductDetails', () => {
  test('renders product info', async () => {
    renderDetails('p-1')

    await screen.findByTestId('details-content')
    expect(
      screen.getByRole('heading', { name: /Noise-Canceling Headphones/i })
    ).toBeInTheDocument()
    expect(screen.getByText(/In stock/i)).toBeInTheDocument()
  })

  test('surfaces not found errors', async () => {
    renderDetails('missing-product')

    await screen.findByTestId('details-error')
    expect(screen.getByText(/Product not found/i)).toBeInTheDocument()
  })
})

