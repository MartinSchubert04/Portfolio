import { Suspense, useEffect, useRef } from "react"
import { Canvas } from "@react-three/fiber"
import { EffectComposer, Bloom } from "@react-three/postprocessing"
import type { DirectionalLight } from "three"
import { PlanetRig } from "./PlanetRig"
import { Starfield } from "./Starfield"
import { Rocket } from "./Rocket"
import { Spaceman, SPACEMAN_LIGHT_LAYER } from "./Spaceman"
import { useThemeColors } from "./useThemeColors"
import "./SpaceScene.css"

const THRUST_RED = "#ff3b3b"

/**
 * Fixed, full-viewport, non-interactive 3D backdrop: starfield, a see-through
 * globe with real (reshaped) coastlines and two moons, a rocket slowly
 * looping a wide unnoticed path, and an astronaut floating near the camera.
 * Scene fog matches the page's own background color (not a new color) so
 * everything fades into the existing page instead of sitting on top of it.
 */
export const SpaceScene = () => {
  const colors = useThemeColors()
  const keyLightRef = useRef<DirectionalLight>(null)

  useEffect(() => {
    // Restrict this light to THREE's layer system instead of layer 0 (the
    // default every light/mesh starts on) — otherwise it's a global light
    // like the ambient/point ones above and lands on the rocket, planet,
    // and moons too. Spaceman.tsx enables this same layer on its own meshes
    // only, so this light and the spaceman are the only two things sharing
    // a layer.
    keyLightRef.current?.layers.set(SPACEMAN_LIGHT_LAYER)
  }, [])

  return (
    <div className="space-scene" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 8], fov: 45, near: 0.1, far: 100 }}
        // "station" runs CrtOverlay's feDisplacementMap filter on this
        // canvas every frame — cost scales with pixel count, so rendering
        // at a flat lower resolution there offsets the filter's real cost
        // (measured: ~30% worse frame times with the filter on at the
        // normal 1-1.5 range). The whole point of that theme is a warped,
        // low-fidelity CRT look anyway, so the softer image is in-character.
        // MSAA (antialias) is real GPU work per frame too, and a fisheye-
        // warped, scanlined image doesn't need crisp edges to look right —
        // off for this theme only.
        dpr={colors.isStation ? 1 : [1, 1.5]}
        gl={{ antialias: !colors.isStation, alpha: true }}
      >
        <fog attach="fog" args={[colors.background, 7, 28]} />

        <ambientLight intensity={0.13} />
        {/* <pointLight position={[4, 3, 5]} intensity={0.8} color={colors.lightViolet} />
        <pointLight position={[-6, -2, -4]} intensity={0.2} color={colors.violet} /> */}
        {/* Key light: ambient + point lights alone hit every mesh from all
            sides fairly evenly, so nothing reads a lit vs. shadowed side. A
            directional light only cares about direction (target - position),
            not distance, so a small Y/Z offset here still contributes a
            disproportionate amount to that direction unless the X spread
            dominates it heavily — at (-9, 1.2, 4.5) aimed at the default
            (0,0,0) target, the Z offset alone was ~50% of the direction's
            magnitude, sending nearly as much light into the screen as
            across it, which read as barely-there. Pushed far out on X with
            a much smaller Y/Z so the direction is almost pure +X (camera-
            left to camera-right) — a clean side light instead of a muddy one.
            Scoped to the spaceman only via layers (see the effect above) —
            at this intensity it overexposed the rocket/planet/moons too. */}
        <directionalLight ref={keyLightRef} position={[-20, 0.8, -1.5]} intensity={1.7} color={colors.lightViolet} />

        <Starfield color={colors.lightViolet} />

        <PlanetRig
          fillColor={colors.planetColor}
          gridColor={colors.violet}
          continentColor={colors.lightViolet}
          moonColor={colors.lightViolet}
          ringColor={colors.violet}
        />

        <Suspense fallback={null}>
          <Rocket trailColor={THRUST_RED} />
        </Suspense>

        <Suspense fallback={null}>
          <Spaceman x={-2.6} y={-0.6} z={3.5} scale={0.6} />
        </Suspense>

        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={0.3} luminanceThreshold={0.4} luminanceSmoothing={0.3} radius={0.4} />
        </EffectComposer>
      </Canvas>
    </div>
  )
}
