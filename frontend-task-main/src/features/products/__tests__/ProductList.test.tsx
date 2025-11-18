import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ProductList } from '../ProductList'

function renderWithRouter(initialEntries: string[] = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route path="/" element={<ProductList />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('ProductList', () => {
  test('loads products and paginates', async () => {
    const user = userEvent.setup()
    renderWithRouter()

    expect(screen.getByTestId('loading-state')).toBeInTheDocument()
    await screen.findByText(/Noise-Canceling Headphones/i)

    const nextButton = screen.getByRole('button', { name: /next/i })
    expect(nextButton).toBeEnabled()

    await user.click(nextButton)

    await waitFor(() => expect(nextButton).toBeDisabled())
    expect(screen.getByText(/Page 2 of 2/)).toBeInTheDocument()
  })

  test('search filters results and shows empty state when needed', async () => {
    const user = userEvent.setup()
    renderWithRouter()

    await screen.findByText(/Noise-Canceling Headphones/i)

    const searchInput = screen.getByLabelText(/search products/i)
    await user.clear(searchInput)
    await user.type(searchInput, 'no-match-product')
    await user.click(screen.getByRole('button', { name: /search/i }))

    await screen.findByTestId('empty-state')
  })
})

