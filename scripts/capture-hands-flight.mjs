// Captura el vuelo de camara alrededor del modelo "Creation Of Adam" de Fatma Saeed
// (https://sketchfab.com/3d-models/creation-of-adam-b2b79dff2ff74dbaa47ac80bab4f0173), usado con
// permiso de la autora. Abre el visor oficial de Sketchfab en Chrome sin ventana, mueve la camara
// con la Viewer API y guarda un cuadro por paso en art/hands-flight/. No descarga el modelo.
// Necesita Chrome, ImageMagick y conexion. Despues hay que correr `npm run plates` para tramar los cuadros.
//   node scripts/capture-hands-flight.mjs
import { execFileSync, spawn } from "node:child_process"
import { createServer } from "node:http"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const MODEL = "b2b79dff2ff74dbaa47ac80bab4f0173"
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe"
const out = join(dirname(fileURLToPath(import.meta.url)), "../art/hands-flight")
const FRAMES = 72
const VIEW = [1120, 1120] // el visor, cuadrado: el recorte de 1024x384 tiene que entrar con cualquier rolido
// El encuadre se calibro con el visor a 704 de alto y su campo de vision de 44 grados. Con el visor
// mas alto se abre el campo para que cada pixel siga cubriendo lo mismo.
const FOV = (2 * Math.atan((Math.tan((22 * Math.PI) / 180) * VIEW[1]) / 704) * 180) / Math.PI
const TARGET = [0.0004, 0.0034, 0.0274] // el hueco entre las yemas, en unidades del modelo

// El modelo corta los antebrazos antes que el grabado; con este acercamiento los cortes quedan fuera
// de cuadro. make-plates.ps1 usa el mismo valor para acercar la placa en el pase (ver $zoom).
const ZOOM = 1.3

// El recorrido, del primero al ultimo: giro y elevacion en grados alrededor del punto que mira (0 es
// de frente), distancia, corrimiento de ese punto hacia la derecha y hacia arriba, y rolido en grados
// (horario). Mira siempre a la union de las yemas, en dos tiempos. Primero gira alrededor de los
// dedos: arranca casi cenital, sobre el dorso de las manos, y baja por delante hasta verlas un poco
// desde abajo, siempre con las manos en vertical y la de Dios arriba (rolido de -90). Despues rota
// hasta dejarlas horizontales y de frente. A 0.146 y de frente el modelo cae sobre
// michelangelo-adam-hands-wide.png; el ultimo cuadro es ese encuadre acercado ZOOM veces.
const KEYS = [
  [0, 80, 0.2, -0.0053, 0.0058, -90],
  [0, 45, 0.18, -0.0053, 0.0058, -90],
  [0, 10, 0.16, -0.0053, 0.0058, -90],
  [0, -14, 0.15, -0.0053, 0.0058, -90],
  [0, 0, 0.146 / ZOOM, -0.0053, 0.0058, 5],
]

/** Punto de la spline de Catmull-Rom que pasa por KEYS, con t de 0 a 1. */
function spline(t) {
  const last = KEYS.length - 1
  const i = Math.min(Math.floor(t * last), last - 1)
  const u = t * last - i
  const [p0, p1, p2, p3] = [KEYS[Math.max(i - 1, 0)], KEYS[i], KEYS[i + 1], KEYS[Math.min(i + 2, last)]]
  return p1.map(
    (_, k) =>
      0.5 *
      (2 * p1[k] +
        (p2[k] - p0[k]) * u +
        (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u +
        (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u * u * u),
  )
}

// La Viewer API solo corre desde una pagina servida por http
const page = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#000}iframe{width:${VIEW[0]}px;height:${VIEW[1]}px;border:0}</style>
<iframe id="frame" allow="autoplay; fullscreen; xr-spatial-tracking"></iframe>
<script src="https://static.sketchfab.com/api/sketchfab-viewer-1.12.1.js"></script>
<script>
  window.state = "loading"
  new Sketchfab(document.getElementById("frame")).init("${MODEL}", {
    autostart: 1, preload: 1, camera: 0, autospin: 0, transparent: 1, dnt: 1,
    ui_hint: 0, ui_controls: 0, ui_infos: 0, ui_stop: 0, ui_help: 0, ui_settings: 0, ui_inspector: 0, ui_annotations: 0, ui_loading: 0,
    success(api) {
      api.start()
      api.addEventListener("viewerready", () => { window.state = "ready" })
      window.fov = (angle) => new Promise((resolve, reject) => api.setFov(angle, (error) => (error ? reject(error) : resolve())))
      window.look = (eye, target) => new Promise((resolve, reject) => api.setCameraLookAt(eye, target, 0, (error) => (error ? reject(error) : resolve())))
    },
    error() { window.state = "error" },
  })
</script>`
const server = createServer((_, response) => response.setHeader("content-type", "text/html").end(page)).listen(5199, "127.0.0.1")

const chrome = spawn(CHROME, [
  "--headless=new",
  "--remote-debugging-port=9334",
  `--user-data-dir=${mkdtempSync(join(tmpdir(), "hands-flight-"))}`,
  `--window-size=${VIEW[0] + 120},${VIEW[1] + 120}`,
  "--hide-scrollbars",
  "--enable-gpu",
  "--use-angle=d3d11",
  "--ignore-gpu-blocklist",
  "http://127.0.0.1:5199/",
])
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
await wait(5000)

// Chrome DevTools Protocol, lo minimo: evaluar en la pagina y capturar
const tabs = await (await fetch("http://127.0.0.1:9334/json")).json()
const socket = new WebSocket(tabs.find((tab) => tab.type === "page").webSocketDebuggerUrl)
await new Promise((resolve) => (socket.onopen = resolve))
let id = 0
const pending = new Map()
socket.onmessage = (message) => {
  const data = JSON.parse(message.data)
  pending.get(data.id)?.(data.result)
}
const send = (method, params = {}) =>
  new Promise((resolve) => {
    pending.set(++id, resolve)
    socket.send(JSON.stringify({ id, method, params }))
  })
const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value

for (let second = 0; second < 90 && (await evaluate("window.state")) === "loading"; second++) await wait(1000)
if ((await evaluate("window.state")) !== "ready") throw new Error("El visor de Sketchfab no cargo")
await wait(4000)
await evaluate(`window.fov(${FOV})`)
// Un clic sobre el visor saca el cartel de "click & hold to rotate"
for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: VIEW[0] / 2, y: VIEW[1] / 2, button: "left", clickCount: 1 })
await wait(1500)

mkdirSync(out, { recursive: true })
for (let frame = 0; frame < FRAMES; frame++) {
  const t = frame / (FRAMES - 1)
  const [yaw, pitch, distance, right, up, turn] = spline(t * t * (3 - 2 * t))
  const roll = Math.max(turn, -90) // la spline se pasa un poco de -90 justo antes de empezar a rotar
  const [a, b] = [(yaw * Math.PI) / 180, (pitch * Math.PI) / 180]
  // En el modelo la camara de frente mira hacia -x, con z hacia arriba e y hacia la derecha
  const target = [TARGET[0], TARGET[1] + right, TARGET[2] + up]
  const eye = [target[0] + distance * Math.cos(b) * Math.cos(a), target[1] + distance * Math.cos(b) * Math.sin(a), target[2] + distance * Math.sin(b)]
  await evaluate(`window.look(${JSON.stringify(eye)}, ${JSON.stringify(target)})`)
  await wait(350)
  const shot = await send("Page.captureScreenshot", { clip: { x: 0, y: 0, width: VIEW[0], height: VIEW[1], scale: 1 } })
  // La API no tiene rolido: se gira la captura y se recorta el centro, al tamaño de la placa
  const raw = join(out, "raw.png")
  writeFileSync(raw, Buffer.from(shot.data, "base64"))
  const crop = ["-alpha", "off", "-virtual-pixel", "black", "-distort", "SRT", roll.toFixed(3), "-gravity", "center", "-crop", "1024x384+0+0", "+repage"]
  execFileSync("magick", [raw, ...crop, "-quality", "90", join(out, `${String(frame).padStart(2, "0")}.jpg`)])
  rmSync(raw)
}

await send("Browser.close")
chrome.kill()
server.close()
console.log(`${FRAMES} cuadros en ${out}`)
process.exit(0)
