"use client"

import { useEffect } from "react"

/** On first paint, bring the learner's current node into the middle of the screen. */
export function ScrollToCurrent() {
  useEffect(() => {
    document.getElementById("journey-current")?.scrollIntoView({ block: "center" })
  }, [])
  return null
}
