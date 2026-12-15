import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import TradePanel from '../components/TradePanel'

vi.mock('../supabaseClient', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
    },
  },
}))

describe('TradePanel validation', () => {
  const stock = { ticker: 'RELIANCE.NS', name: 'Reliance Industries', price: 2500, signal: 'BUY' }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('disables BUY submit when order exceeds available cash', () => {
    const portfolio = {
      cash: 1000, // less than 1 * 2500
      holdings: [],
    }
    render(<TradePanel stock={stock} portfolio={portfolio} portfolioLoadedInSession={true} />)
    const submitBtn = screen.getByRole('button', { name: /BUY 1 SHARES/i })
    expect(submitBtn).toBeDisabled()
  })

  it('enables BUY submit when cash is sufficient and disables SELL when not owned', () => {
    const portfolio = {
      cash: 10000,
      holdings: [{ ticker: 'RELIANCE.NS', quantity: 2 }],
    }
    render(<TradePanel stock={stock} portfolio={portfolio} portfolioLoadedInSession={true} />)

    const buySubmit = screen.getByRole('button', { name: /BUY 1 SHARES/i })
    expect(buySubmit).not.toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: /^SELL$/i }))
    const sellSubmit = screen.getByRole('button', { name: /SELL 1 SHARES/i })
    expect(sellSubmit).not.toBeDisabled()

    // Increasing quantity beyond owned 2 shares disables SELL
    const qtyInput = screen.getByRole('spinbutton')
    fireEvent.change(qtyInput, { target: { value: '5' } })
    expect(screen.getByRole('button', { name: /SELL 5 SHARES/i })).toBeDisabled()
  })

  it('shows SYNCING PORTFOLIO and disables submit when portfolio has not loaded in session', () => {
    const portfolio = { cash: 100000, holdings: [] }
    render(<TradePanel stock={stock} portfolio={portfolio} portfolioLoadedInSession={false} />)
    const btn = screen.getByRole('button', { name: /SYNCING PORTFOLIO/i })
    expect(btn).toBeDisabled()
  })
})
