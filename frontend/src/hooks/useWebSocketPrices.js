import { useEffect, useState, useRef } from 'react'
import { API_BASE_URL } from '../config'

export function useWebSocketPrices(tickers = []) {
  const [livePrices, setLivePrices] = useState({})
  const [flashingTickers, setFlashingTickers] = useState({})
  const [connected, setConnected] = useState(false)
  const wsRef = useRef(null)

  useEffect(() => {
    // Construct WebSocket URL from HTTP/HTTPS API_BASE_URL
    let wsUrl = API_BASE_URL.replace(/^http/, 'ws')
    if (!wsUrl.endsWith('/ws/prices')) {
      wsUrl = `${wsUrl.replace(/\/$/, '')}/ws/prices`
    }

    const connectWebSocket = () => {
      try {
        const ws = new WebSocket(wsUrl)
        wsRef.current = ws

        ws.onopen = () => {
          setConnected(true)
          if (tickers.length > 0) {
            ws.send(JSON.stringify({ action: 'subscribe', tickers }))
          }
        }

        ws.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data)
            if (message.type === 'TICKER_UPDATE' && message.data) {
              setLivePrices((prev) => {
                const nextPrices = { ...prev }
                const nextFlashes = {}

                Object.keys(message.data).forEach((ticker) => {
                  const update = message.data[ticker]
                  const oldPrice = prev[ticker]?.price

                  if (oldPrice !== undefined && oldPrice !== update.price) {
                    nextFlashes[ticker] = update.price > oldPrice ? 'up' : 'down'
                  }
                  nextPrices[ticker] = update
                })

                if (Object.keys(nextFlashes).length > 0) {
                  setFlashingTickers(nextFlashes)
                  setTimeout(() => {
                    setFlashingTickers({})
                  }, 800)
                }

                return nextPrices
              })
            }
          } catch (err) {
            console.error('[WebSocket] Message parse error:', err)
          }
        }

        ws.onerror = (err) => {
          console.warn('[WebSocket] Connection error:', err)
          setConnected(false)
        }

        ws.onclose = () => {
          setConnected(false)
        }
      } catch (err) {
        console.warn('[WebSocket] Init failed:', err)
      }
    }

    connectWebSocket()

    return () => {
      if (wsRef.current) {
        wsRef.current.close()
      }
    }
  }, [JSON.stringify(tickers)])

  return { livePrices, flashingTickers, connected }
}
