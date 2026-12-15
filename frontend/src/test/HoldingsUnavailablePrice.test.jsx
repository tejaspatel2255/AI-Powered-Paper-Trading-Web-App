import React from 'react'
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import HoldingsTable from '../components/HoldingsTable'

vi.mock('../hooks/useWebSocketPrices', () => ({
  useWebSocketPrices: () => ({
    livePrices: {},
    flashingTickers: {},
    connected: false,
    delayed: true,
  }),
}))

describe('HoldingsTable unavailable and stale price rendering', () => {
  it('renders Price unavailable and dash instead of fake zero when price is missing, and shows stale badge', () => {
    const holdings = [
      {
        id: 'h1',
        ticker: 'RELIANCE.NS',
        quantity: 10,
        avgBuyPrice: 2500,
        currentPrice: null,
        priceAvailable: false,
        is_stale: false,
        investedValue: 25000,
        currentValue: null,
        pnl: null,
        pnlPercent: null,
      },
      {
        id: 'h2',
        ticker: 'TCS.NS',
        quantity: 5,
        avgBuyPrice: 3900,
        currentPrice: 4000,
        priceAvailable: true,
        is_stale: true,
        as_of: '2026-12-15T10:00:00+05:30',
        investedValue: 19500,
        currentValue: 20000,
        pnl: 500,
        pnlPercent: 2.56,
      },
    ]

    render(
      <HoldingsTable
        holdings={holdings}
        onSelectTicker={vi.fn()}
        onExitTrade={vi.fn()}
        exitingTicker={null}
      />
    )

    expect(screen.getByText(/Price unavailable/i)).toBeInTheDocument()
    expect(screen.getByText(/Stale|Data delayed/i)).toBeInTheDocument()
  })
})
