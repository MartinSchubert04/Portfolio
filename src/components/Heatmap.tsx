import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react"
import { monthLabels, toCells, type ContributionDay } from "@/lib/contributions"

const TOP = 24
const LEFT = 40
const MIN_GAP = 2
const LEVELS = [0, 1, 2, 3, 4] as const

// When the calendar cannot fill its container with cells of at least 12px, it keeps this size and scrolls
const SCROLLING = { cell: 16, pitch: 20 }

const dayFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
const count = new Intl.NumberFormat("en")

export function describeDay(day: ContributionDay): string {
  const noun = day.count === 1 ? "contribution" : "contributions"
  return `${count.format(day.count)} ${noun} on ${dayFormat.format(new Date(`${day.date}T00:00:00Z`))}`
}

/**
 * Fits the calendar to the available width. A cell only comes in 12, 16 or 20px, a whole number of
 * dither pixels; the leftover width goes into the gaps, which is why the pitch is fractional.
 */
function fit(available: number, weeks: number): { cell: number; pitch: number } {
  if (weeks < 2) return SCROLLING
  const room = (available - LEFT) / weeks
  const cell = Math.min(20, Math.floor((room - MIN_GAP) / 4) * 4)
  if (cell < 12) return SCROLLING
  return { cell, pitch: (available - LEFT - cell) / (weeks - 1) }
}

// Intensity is drawn as dither density instead of as five shades, with the same 2px pixel and the same
// Floyd-Steinberg dither as the plates. Each cell is a noisy gradient, so the dots scatter and clump
// like an engraving instead of repeating a pattern
const PIXEL = 2
const DENSITY = [0, 0.22, 0.45, 0.7, 0.9]
// How much a cell's density varies from its level, how hard it leans towards one side, and the grain
const JITTER = 0.08
const LEAN = 0.7
const GRAIN = 0.35

/** Seeded generator (FNV-1a for the seed, mulberry32 for the numbers): a day always draws the same. */
function seededRandom(seed: string): () => number {
  let state = 2166136261
  for (let i = 0; i < seed.length; i++) state = Math.imul(state ^ seed.charCodeAt(i), 16777619)
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), state | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** The inked pixels of one cell as a single SVG path, relative to the cell's corner. */
function inkPath(level: number, cell: number, seed: string): string {
  if (level === 0) return ""
  const random = seededRandom(seed)
  const density = DENSITY[level] + (random() - 0.5) * 2 * JITTER
  const angle = random() * 2 * Math.PI
  const side = cell / PIXEL
  const tone = new Float32Array(side * side)
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      // -1 on the light side of the cell, +1 on the dark one
      const along = ((x + 0.5) / side - 0.5) * 2 * Math.cos(angle) + ((y + 0.5) / side - 0.5) * 2 * Math.sin(angle)
      tone[y * side + x] = density * (1 + LEAN * along * 0.5) + (random() - 0.5) * GRAIN
    }
  }
  // Floyd-Steinberg, serpentine so the error does not drift in one direction
  let path = ""
  for (let y = 0; y < side; y++) {
    const step = y % 2 === 0 ? 1 : -1
    for (let i = 0; i < side; i++) {
      const x = step === 1 ? i : side - 1 - i
      const old = tone[y * side + x]
      const inked = old >= 0.5
      if (inked) path += `M${x * PIXEL} ${y * PIXEL}h${PIXEL}v${PIXEL}h-${PIXEL}z`
      const error = old - (inked ? 1 : 0)
      const spread = (dx: number, dy: number, weight: number) => {
        const nx = x + dx * step
        const ny = y + dy
        if (nx >= 0 && nx < side && ny < side) tone[ny * side + nx] += error * weight
      }
      spread(1, 0, 7 / 16)
      spread(-1, 1, 3 / 16)
      spread(0, 1, 5 / 16)
      spread(1, 1, 1 / 16)
    }
  }
  return path
}

export function Heatmap({ days, total }: { days: ContributionDay[]; total: number }) {
  const cells = useMemo(() => toCells(days), [days])
  const labels = useMemo(() => monthLabels(cells), [cells])
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const hovered = hoveredIndex === null ? undefined : cells[hoveredIndex]

  const scroller = useRef<HTMLDivElement>(null)
  const [available, setAvailable] = useState(0)

  useLayoutEffect(() => {
    const element = scroller.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setAvailable(Math.floor(entry.contentRect.width)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const weeks = cells.length > 0 ? cells[cells.length - 1].week + 1 : 0
  const { cell, pitch } = fit(available, weeks)
  const rowPitch = cell + Math.max(MIN_GAP, Math.round(pitch - cell))
  const columnX = (week: number) => LEFT + Math.round(week * pitch)
  const rowY = (weekday: number) => TOP + weekday * rowPitch
  const width = columnX(weeks - 1) + cell
  const height = TOP + 6 * rowPitch + cell
  const ink = useMemo(() => cells.map((day) => inkPath(day.level, cell, day.date)), [cells, cell])
  const legendInk = useMemo(() => LEVELS.map((level) => inkPath(level, cell, `legend-${level}`)), [cell])

  // When it scrolls, the newest weeks are on the right: start there
  useLayoutEffect(() => {
    const element = scroller.current
    if (element) element.scrollLeft = element.scrollWidth
  }, [width])

  const onPointerOver = (event: PointerEvent<SVGSVGElement>) => {
    const index = (event.target as Element).getAttribute("data-index")
    setHoveredIndex(index === null ? null : Number(index))
  }

  return (
    <div>
      <div
        ref={scroller}
        className="overflow-x-auto pb-2"
        tabIndex={0}
        role="group"
        aria-label="Contribution calendar, scrollable"
      >
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          shapeRendering="crispEdges"
          role="img"
          aria-label={`${count.format(total)} contributions in the last year, one square per day`}
          onPointerOver={onPointerOver}
          onPointerLeave={() => setHoveredIndex(null)}
          className="block"
        >
          <g className="fill-dim" fontSize="16">
            {labels.map(({ week, label }) => (
              <text key={`${week}-${label}`} x={columnX(week)} y={14}>
                {label}
              </text>
            ))}
            {["Mon", "Wed", "Fri"].map((label, i) => (
              <text key={label} x={0} y={rowY(i * 2 + 1) + cell / 2 + 5}>
                {label}
              </text>
            ))}
          </g>
          {cells.map((day, index) => (
            <g key={day.date} transform={`translate(${columnX(day.week)} ${rowY(day.weekday)})`}>
              <rect width={cell} height={cell} data-index={index} className="fill-clay">
                <title>{describeDay(day)}</title>
              </rect>
              {ink[index] && <path d={ink[index]} className="pointer-events-none fill-amber" />}
            </g>
          ))}
          {hovered && (
            <rect
              x={columnX(hovered.week) - 1}
              y={rowY(hovered.weekday) - 1}
              width={cell + 2}
              height={cell + 2}
              fill="none"
              strokeWidth="2"
              className="pointer-events-none stroke-cream"
            />
          )}
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
        <p className="text-tan tabular-nums" aria-hidden="true">
          {hovered ? describeDay(hovered) : `${count.format(total)} contributions in the last year`}
        </p>
        <p className="flex items-center gap-2 text-dim">
          Less
          <svg width={LEVELS.length * (cell + 4) - 4} height={cell} shapeRendering="crispEdges" aria-hidden="true">
            {LEVELS.map((level) => (
              <g key={level} transform={`translate(${level * (cell + 4)} 0)`}>
                <rect width={cell} height={cell} className="fill-clay" />
                {legendInk[level] && <path d={legendInk[level]} className="fill-amber" />}
              </g>
            ))}
          </svg>
          More
        </p>
      </div>
    </div>
  )
}
