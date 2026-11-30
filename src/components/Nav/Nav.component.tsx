import { speakerSlash, speaker, backgroundMusic, clickSound } from "@assets/index"
import "./Nav.css"
import { useState, useEffect, useRef } from "react"

// A little CRT screen (scanlines + stand) — reads as "display/theme" at a
// glance, and doubles as a callback to the "crt" theme itself.
const ThemeIcon = () => (
  <svg viewBox="0 0 24 24" className="theme-icon" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="13" rx="1.5" />
    <line x1="3" y1="9" x2="21" y2="9" opacity="0.5" />
    <line x1="3" y1="13" x2="21" y2="13" opacity="0.5" />
    <line x1="12" y1="17" x2="12" y2="21" />
    <line x1="9" y1="21" x2="15" y2="21" />
  </svg>
)

// Cycled in order by the theme button — each is a full retro-futuristic
// palette + font pairing (see the [data-theme=...] blocks in App.css).
const THEMES = [
  { slug: "crt", label: "Violeta CRT" },
  { slug: "amber", label: "Mission Control Ámbar" },
  { slug: "synth", label: "Synthwave Neón" },
  { slug: "phosphor", label: "Terminal Fósforo Verde" },
  { slug: "station", label: "Estación Espacial" },
] as const

type ThemeSlug = (typeof THEMES)[number]["slug"]

function isThemeSlug(value: string | null): value is ThemeSlug {
  return THEMES.some((t) => t.slug === value)
}

function readInitialTheme(): ThemeSlug {
  if (typeof window === "undefined") return "crt"
  const stored = localStorage.getItem("theme")
  return isThemeSlug(stored) ? stored : "crt"
}

export const Nav = () => {
  const [themeIndex, setThemeIndex] = useState(() => THEMES.findIndex((t) => t.slug === readInitialTheme()))
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const clickRef = useRef<HTMLAudioElement | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)

  const activeTheme = THEMES[themeIndex]

  const cycleTheme = () => {
    const clickSound = clickRef.current
    if (!clickSound) return

    clickSound.currentTime = 0
    clickSound.play()

    const nextIndex = (themeIndex + 1) % THEMES.length
    setThemeIndex(nextIndex)
    localStorage.setItem("theme", THEMES[nextIndex].slug)
  }

  useEffect(() => {
    document.documentElement.dataset.theme = activeTheme.slug
  }, [activeTheme])

  const toggleMusic = () => {
    const audio = audioRef.current
    if (!audio) return

    if (isPlaying) {
      audio.pause()
      setIsPlaying(false)
    } else {
      // Si está pausado, intentar reproducir
      audio.play().catch((error) => {
        console.warn("Autoplay bloqueado. El usuario debe interactuar con la página primero.", error)
      })
      setIsPlaying(true)
    }
  }

  return (
    <div
      className="nav-container fixed p-4 flex z-10 w-full justify-center
      bg-linear-to-b from-(--color-nav-gradient)/90 via-(--color-nav-gradient)  /80 to-transparent
      backdrop-blur-sm border-b border-transparent [border-image:linear-gradient(to_right,transparent,var(--color-border-secondary),var(--color-border-secondary),transparent)_1] "
    >
      <nav className="nav ">
        <button className="theme-button" onClick={cycleTheme} title={activeTheme.label}>
          <ThemeIcon />
          <span className="theme-label">{activeTheme.slug}</span>
          <audio ref={clickRef} src={clickSound} />
        </button>
        <button className="speaker-button" onClick={toggleMusic}>
          <img src={isPlaying ? speaker : speakerSlash} className="speaker-icon" />
          <audio ref={audioRef} src={backgroundMusic} loop />
        </button>
      </nav>
    </div>
  )
}
