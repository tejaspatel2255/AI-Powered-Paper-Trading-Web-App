import { useEffect, useState, useRef } from 'react'
import { API_BASE_URL } from '../config'
import { supabase } from '../supabaseClient'

export function useWebSocketPrices(tickers = []) {
  const [livePrices, setLivePrices] = useState({})
  const [flashingTickers, setFlashingTickers] = useState({})
  const [connected, setConnected] = useState(false)
  const [delayed, setDelayed] = useState(false)

  const wsRef = useRef(null)
  const reconnectTimeoutRef = useRef(null)
  const flashTimeoutRef = useRef(null)
  const isMountedRef = useRef(true)
  const backoffRef = useRef(1000) // Start at 1s

  // Serialize tickers to compare safely
  const tickersKey = JSON.stringify(Array.from(new Set(tickers)).sort())

  useEffect(() => {
    isMountedRef.current = true

    // Honour VITE_WS_URL when set, otherwise derive from HTTP/HTTPS API_BASE_URL
    const envWsUrl = import.meta.env.VITE_WS_URL?.trim()
    let wsUrl = envWsUrl || API_BASE_URL.replace(/^http/, 'ws')
    if (!wsUrl.endsWith('/ws/prices')) {
      wsUrl = `${wsUrl.replace(/\/$/, '')}/ws/prices`
    }

    const connectWebSocket = async () => {
      // Clean up previous socket if any
      if (wsRef.current) {
        try {
          wsRef.current.close()
        } catch (_) {
          // ignore close error
        }
      }

      try {
        const { data: { session } } = await supabase.auth.getSession()
        const token = session?.access_token
        if (!token) {
          if (isMountedRef.current) setConnected(false)
          return
        }
        const sep = wsUrl.includes('?') ? '&' : '?'
        const ws = new WebSocket(`${wsUrl}${sep}token=${encodeURIComponent(token)}`)
        wsRef.current = ws

        ws.onopen = () => {
          if (!isMountedRef.current) return
          setConnected(true)
          backoffRef.current = 1000 // Reset backoff on successful connection

          const currentList = JSON.parse(tickersKey)
          if (currentList.length > 0) {
            ws.send(JSON.stringify({ action: 'subscribe', tickers: currentList }))
          }
        }

        ws.onmessage = (event) => {
          if (!isMountedRef.current) return
          try {
            const message = JSON.parse(event.data)
            if (message.type === 'TICKER_UPDATE' && message.data) {
              if (message.delayed !== undefined) {
                setDelayed(Boolean(message.delayed))
              }

              const nextFlashes = {}
              setLivePrices((prev) => {
                const nextPrices = { ...prev }
                Object.keys(message.data).forEach((ticker) => {
                  const update = message.data[ticker]
                  const oldPrice = prev[ticker]?.price

                  if (oldPrice !== undefined && oldPrice !== update.price) {
                    nextFlashes[ticker] = update.price > oldPrice ? 'up' : 'down'
                  }
                  nextPrices[ticker] = update
                })
                return nextPrices
              })

              // Trigger flashing tickers outside the state updater function
              if (Object.keys(nextFlashes).length > 0 && isMountedRef.current) {
                setFlashingTickers(nextFlashes)
                if (flashTimeoutRef.current) {
                  clearTimeout(flashTimeoutRef.current)
                }
                flashTimeoutRef.current = setTimeout(() => {
                  if (isMountedRef.current) {
                    setFlashingTickers({})
                  }
                }, 800)
              }
            }
          } catch (err) {
            console.error('[WebSocket] Message parse error:', err)
          }
        }

        ws.onerror = () => {
          if (!isMountedRef.current) return
          setConnected(false)
        }

        ws.onclose = () => {
          if (!isMountedRef.current) return
          setConnected(false)

          // Schedule automatic reconnect with exponential backoff (1s -> 2s -> 4s ... max 30s)
          const delay = backoffRef.current
          backoffRef.current = Math.min(backoffRef.current * 2, 30000)

          if (reconnectTimeoutRef.current) {
            clearTimeout(reconnectTimeoutRef.current)
          }
          reconnectTimeoutRef.current = setTimeout(() => {
            if (isMountedRef.current) {
              connectWebSocket()
            }
          }, delay)
        }
      } catch (err) {
        console.warn('[WebSocket] Init failed:', err)
        if (isMountedRef.current) {
          setConnected(false)
        }
      }
    }

    connectWebSocket()

    return () => {
      isMountedRef.current = false
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
        reconnectTimeoutRef.current = null
      }
      if (flashTimeoutRef.current) {
        clearTimeout(flashTimeoutRef.current)
        flashTimeoutRef.current = null
      }
      if (wsRef.current) {
        try {
          wsRef.current.close()
        } catch (_) {
          // ignore close error
        }
        wsRef.current = null
      }
    }
  }, [tickersKey])

  return { livePrices, flashingTickers, connected, delayed }
}
