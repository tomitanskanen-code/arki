"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef } from "react"

/** Vähimmäismatka (px), jotta liike tulkitaan pyyhkäisyksi. */
const MIN_DISTANCE = 70
/** Reunoilta alkavat liikkeet jätetään iOS:n omille eleille. */
const EDGE_MARGIN = 24
/** Hidas veto ei ole pyyhkäisy (esim. tekstin valinta). */
const MAX_DURATION_MS = 800

/**
 * Pyyhkäisy vasemmalle = seuraava, oikealle = edellinen. Tekee saman kuin
 * StepNavin nuolet, joten osoitteet ja selaushistoria pysyvät samoina.
 * Pystysuuntainen vieritys ei vaihda päivää: liikkeen pitää olla selvästi
 * sivuttainen.
 */
export function SwipeNav({
  prevHref,
  nextHref,
  children,
}: {
  prevHref: string
  nextHref: string
  children: React.ReactNode
}) {
  const router = useRouter()
  const start = useRef<{ x: number; y: number; time: number } | null>(null)

  // Viereiset päivät valmiiksi, jotta vaihto tuntuu välittömältä.
  useEffect(() => {
    router.prefetch(prevHref)
    router.prefetch(nextHref)
  }, [router, prevHref, nextHref])

  function onTouchStart(e: React.TouchEvent<HTMLDivElement>) {
    start.current = null
    // Portaalien (esim. tehtäväpaneeli) kosketukset kuplivat Reactissa
    // tänne asti – niistä ei vaihdeta päivää.
    if (!e.currentTarget.contains(e.target as Node)) return
    if (e.touches.length !== 1) return
    const touch = e.touches[0]
    if (
      touch.clientX < EDGE_MARGIN ||
      touch.clientX > window.innerWidth - EDGE_MARGIN
    ) {
      return
    }
    start.current = { x: touch.clientX, y: touch.clientY, time: Date.now() }
  }

  function onTouchEnd(e: React.TouchEvent<HTMLDivElement>) {
    const from = start.current
    start.current = null
    if (!from || e.changedTouches.length === 0) return
    const touch = e.changedTouches[0]
    const dx = touch.clientX - from.x
    const dy = touch.clientY - from.y
    if (Date.now() - from.time > MAX_DURATION_MS) return
    if (Math.abs(dx) < MIN_DISTANCE || Math.abs(dx) < 2 * Math.abs(dy)) return
    router.push(dx < 0 ? nextHref : prevHref)
  }

  return (
    <div
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onTouchCancel={() => (start.current = null)}
    >
      {children}
    </div>
  )
}
