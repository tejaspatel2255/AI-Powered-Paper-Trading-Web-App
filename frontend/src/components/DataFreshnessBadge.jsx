import React from 'react'
import { Clock } from 'lucide-react'
import { Chip } from './ui/Primitives'

const IST_PARTS_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

const IST_DATEKEY_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const getIstParts = (dateObj) => {
  const parts = IST_PARTS_FORMATTER.formatToParts(dateObj)
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]))
  let hour24 = Number(map.hour)
  if (hour24 === 24) hour24 = 0
  const minute = Number(map.minute)
  const dateKey = IST_DATEKEY_FORMATTER.format(dateObj)
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour24,
    minute,
    dateKey,
  }
}

// eslint-disable-next-line react-refresh/only-export-components
export const formatIST = (isoString) => {
  if (!isoString) return null
  try {
    const d = new Date(isoString)
    if (Number.isNaN(d.getTime())) return null

    const parts = getIstParts(d)
    const todayKey = IST_DATEKEY_FORMATTER.format(new Date())
    const isDifferentDay = parts.dateKey !== todayKey
    const isMidnight = parts.hour24 === 0 && parts.minute === 0

    if (isMidnight) {
      return {
        label: `Last close · ${parts.day} ${parts.month} ${parts.year}`,
        isMidnight: true,
        isDifferentDay,
      }
    }

    const hour12 = parts.hour24 % 12 || 12
    const ampm = parts.hour24 >= 12 ? 'pm' : 'am'
    const minStr = String(parts.minute).padStart(2, '0')
    return {
      label: `${parts.day} ${parts.month}, ${hour12}:${minStr} ${ampm} IST`,
      isMidnight: false,
      isDifferentDay,
    }
  } catch {
    return null
  }
}

export default function DataFreshnessBadge({
  asOf = null,
  isStale = false,
  marketStatus = null,
  compact = false,
  className = '',
}) {
  const info = formatIST(asOf)
  const delayedDuringOpen = marketStatus === 'open' && Boolean(info?.isDifferentDay)
  const showDelayed = Boolean(isStale) || delayedDuringOpen

  if (!showDelayed && !info) return null

  let text
  if (isStale) {
    text = info ? `Data delayed · ${info.label}` : 'Data delayed / stale'
  } else if (delayedDuringOpen) {
    text = info ? `Delayed · ${info.label}` : 'Data delayed'
  } else if (info.isMidnight) {
    text = info.label
  } else {
    text = `As of ${info.label}`
  }

  return (
    <Chip
      tone={showDelayed ? 'amber' : 'neutral'}
      size={compact ? 'sm' : 'md'}
      title={info ? `Quote timestamp: ${info.label}` : 'Quote data may be delayed or stale'}
      className={className}
    >
      <Clock size={compact ? 11 : 12} className="shrink-0" />
      <span>{text}</span>
    </Chip>
  )
}
