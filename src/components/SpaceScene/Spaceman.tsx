import { useEffect, useRef } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import { useAnimations, useGLTF } from "@react-three/drei"
import { LoopRepeat, MeshStandardMaterial } from "three"
import type { Group, Mesh, MeshBasicMaterial } from "three"
import spacemanUrl from "@assets/3d/spaceman.glb"

interface SpacemanProps {
  x: number
  y: number
  z: number
  scale: number
}

// THREE layer the spaceman's meshes opt into, on top of the default layer 0
// every object/light starts on. SpaceScene.component.tsx's key light is
// restricted to only this layer, so it lights the spaceman without also
// hitting the rocket/planet/moons, which stayed layer-0-only and would
// otherwise pick it up too (lights affect anything sharing any layer).
export const SPACEMAN_LIGHT_LAYER = 1

/**
 * Floating astronaut near the camera, off to the left, in its original
 * stock colors. The glTF carries one embedded clip ("Idle") — without
 * playing it, a rigged/skinned model just sits in its bind pose, which is
 * the classic T-pose.
 */
export function Spaceman({ x, y, z, scale }: SpacemanProps) {
  const { scene, animations } = useGLTF(spacemanUrl)
  const groupRef = useRef<Group>(null)
  const { actions } = useAnimations(animations, groupRef)
  const { viewport } = useThree()

  const narrow = viewport.width < 5
  const effScale = narrow ? scale * 0.55 : scale
  const effX = narrow ? -1.1 : x
  const effY = narrow ? y + 0.7 : y

  useEffect(() => {
    // The glTF's single material is flagged KHR_materials_unlit, so three.js
    // loads it as MeshBasicMaterial — it ignores every light in the scene
    // entirely (by the asset's own design, not a loader limitation), which
    // is why the directional key light did nothing to it. Swapping to a lit
    // material that reuses the exact same baseColor texture keeps the
    // "original colors" (the map, untouched) while letting the mesh's real
    // normals catch light/shadow from the scene's lights.
    const material = new MeshStandardMaterial({ roughness: 0.85, metalness: 0 })
    scene.traverse((obj) => {
      const mesh = obj as Mesh
      if (!mesh.isMesh) return
      const prevMaterial = mesh.material as MeshBasicMaterial
      material.map = prevMaterial.map
      mesh.material = material
      // enable (not set) — keeps layer 0 too, so the existing ambient/point
      // lights (which never moved off layer 0) still reach the spaceman
      mesh.layers.enable(SPACEMAN_LIGHT_LAYER)
    })
  }, [scene])

  useEffect(() => {
    const idle = actions.Idle
    // no fadeIn: fading blends from weight 0 (bind pose / T-pose) up to the
    // clip over time, so the figure visibly snaps out of a T-pose as it
    // ramps up — setting weight straight to 1 makes it start already in
    // the animated pose, frame one.
    idle?.reset().setLoop(LoopRepeat, Infinity).setEffectiveWeight(1).play()
    return () => {
      idle?.stop()
    }
  }, [actions])

  useFrame((state) => {
    if (!groupRef.current) return
    groupRef.current.position.y = effY + Math.sin(state.clock.elapsedTime * 0.4) * 0.12
    // model's front faces away from camera by default — flip 180° so it
    // faces the viewer instead of showing its back
    groupRef.current.rotation.y = Math.PI - 0.2 + Math.sin(state.clock.elapsedTime * 0.18) * 0.25
  })

  return (
    <group ref={groupRef} position={[effX, effY, z]} scale={effScale}>
      <primitive object={scene} />
    </group>
  )
}

useGLTF.preload(spacemanUrl)
