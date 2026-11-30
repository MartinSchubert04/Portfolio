import algoQuePedirColor from "@/assets/projects/algoQuePedir-color.webp"
import algoQuePedirDither from "@/assets/projects/algoQuePedir-dither.png"
import booklibreColor from "@/assets/projects/booklibre-color.webp"
import booklibreDither from "@/assets/projects/booklibre-dither.png"
import ethereonColor from "@/assets/projects/ethereon-color.webp"
import ethereonDither from "@/assets/projects/ethereon-dither.png"
import gymtrackColor from "@/assets/projects/gymtrack-color.webp"
import gymtrackDither from "@/assets/projects/gymtrack-dither.png"
import hazeColor from "@/assets/projects/haze-color.webp"
import hazeDither from "@/assets/projects/haze-dither.png"
import signpointColor from "@/assets/projects/signpoint-color.webp"
import signpointDither from "@/assets/projects/signpoint-dither.png"
import spaceStationColor from "@/assets/projects/space-station-color.webp"
import spaceStationDither from "@/assets/projects/space-station-dither.png"

export interface Project {
  id: string
  name: string
  description: string
  stack: string[]
  sourceLink: string
  webLink?: string
  dither: string
  color: string
}

// Screenshots are 640x400: a two-color plate and the original, cropped identically.
export const projects: Project[] = [
  {
    id: "ethereon",
    name: "Ethereon",
    description:
      "SSH manager for Windows with an encrypted vault, a built-in terminal and a serial console. Its MCP server lets Claude Code run commands on the hosts without ever seeing a credential.",
    stack: ["Rust", "Tauri", "Svelte", "TypeScript", "MCP"],
    sourceLink: "https://github.com/MartinSchubert04/Ethereon",
    dither: ethereonDither,
    color: ethereonColor,
  },
  {
    id: "haze",
    name: "Haze",
    description:
      "Lightweight music player for Windows and Android. Local library, YouTube streaming and downloads, and playlists synced with a home server.",
    stack: ["Rust", "Tauri", "Svelte", "TypeScript", "Kotlin"],
    sourceLink: "https://github.com/MartinSchubert04/Haze",
    dither: hazeDither,
    color: hazeColor,
  },
  {
    id: "gymtrack",
    name: "GymTrack",
    description:
      "Offline workout log for the phone. Sets written like a note, progress charts, rep records and exercise recommendations. Android app and installable PWA.",
    stack: ["Svelte", "TypeScript", "Tauri", "PWA"],
    sourceLink: "https://github.com/MartinSchubert04/GymTrack",
    dither: gymtrackDither,
    color: gymtrackColor,
  },
  {
    id: "space-station",
    name: "Space Station",
    description: "Real time solar system explorer using NASA APIs, in a retro style.",
    stack: ["React", "TypeScript"],
    sourceLink: "https://github.com/MartinSchubert04/space-station",
    webLink: "https://martinschubert04.github.io/space-station/",
    dither: spaceStationDither,
    color: spaceStationColor,
  },
  {
    id: "algo-que-pedir",
    name: "Algo que pedir",
    description:
      "Food ordering app for Algorithms II and III at UNSAM. Svelte and React frontends in TypeScript, over a Kotlin REST API with Spring Boot, JPA and PostgreSQL.",
    stack: ["Svelte", "React", "TypeScript", "Kotlin", "Spring Boot", "PostgreSQL"],
    sourceLink: "https://github.com/MartinSchubert04/algoQuePedir-client",
    dither: algoQuePedirDither,
    color: algoQuePedirColor,
  },
  {
    id: "booklibre",
    name: "Book libre",
    description:
      "Book lending app. React and TypeScript frontend, and a Kotlin REST API with Spring Boot and JPA on two databases: PostgreSQL and MongoDB.",
    stack: ["React", "TypeScript", "Kotlin", "Spring Boot", "PostgreSQL", "MongoDB"],
    sourceLink: "https://github.com/MartinSchubert04/Booklibre",
    dither: booklibreDither,
    color: booklibreColor,
  },
  {
    id: "signpoint",
    name: "Signpoint",
    description: "Automated Outlook and Gmail signatures.",
    stack: ["React", "TypeScript", "Python"],
    sourceLink: "https://github.com/MartinSchubert04/Signpoint",
    dither: signpointDither,
    color: signpointColor,
  },
]

export const PROJECT_IMAGE_SIZE = { width: 640, height: 400 }
