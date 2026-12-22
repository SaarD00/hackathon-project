"use client"

import { useEffect, useState } from "react"

const SEARCH_EVENT = "drawply:dashboard-search"
let currentSearchQuery = ""

export function setDashboardSearchQuery(next: string) {
  currentSearchQuery = next
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<string>(SEARCH_EVENT, { detail: next }))
  }
}

export function useDashboardSearchQuery() {
  const [query, setQuery] = useState(currentSearchQuery)

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<string>
      setQuery(custom.detail ?? "")
    }
    window.addEventListener(SEARCH_EVENT, handler)
    return () => window.removeEventListener(SEARCH_EVENT, handler)
  }, [])

  return [query, setDashboardSearchQuery] as const
}
