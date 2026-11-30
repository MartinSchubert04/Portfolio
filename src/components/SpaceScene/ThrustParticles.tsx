import { useRef } from "react"
import { Trail } from "@react-three/drei"
import type { Group } from "three"

const TRAIL_WIDTH = 0.13
const TRAIL_LENGTH = 3.5
const TRAIL_DECAY = 3

interface ThrustParticlesProps {
  /** local-space point at the ship's tail the trail streams from */
  tailOffset: [number, number, number]
  color: string
}

/**
 * Rocket exhaust: drei's <Trail> (a fading, tapered MeshLine ribbon that
 * samples a target Object3D's recent world position every frame) attached
 * to an invisible marker parked at the ship's tail, plus a small bright
 * sprite at the nozzle for the "hot core" the ribbon alone doesn't sell.
 *
 * Replaces an earlier hand-rolled swarm of 22 individually-animated
 * spheres — a discrete dot cluster, not a continuous flame, and the thing
 * this component exists to fix ("queda mal como esta"). Trail is already a
 * dependency (@react-three/drei) and is purpose-built for exactly this:
 * "attach it to any mesh and it gives it a beautiful trail."
 *
 * The marker is a child of the ship's own moving/rotating group (see
 * Rocket.tsx), so its world position updates every frame just from normal
 * scene-graph nesting — Trail reads that directly, no manual world-space
 * math needed (the previous version's `ship.localToWorld` + assigning the
 * result back to a local `position` was what scattered particles far from
 * the ship: it applied the ship's transform twice).
 */
export function ThrustParticles({ tailOffset, color }: ThrustParticlesProps) {
  // non-null assertion: drei's Trail types `target` as RefObject<Object3D>
  // (non-nullable), even though refs are always null before mount
  const tailRef = useRef<Group>(null!)

  return (
    <>
      <group ref={tailRef} position={tailOffset} />
      <Trail target={tailRef} width={TRAIL_WIDTH} length={TRAIL_LENGTH} decay={TRAIL_DECAY} color={color} attenuation={(t) => t * t} />
      <mesh position={tailOffset} frustumCulled={false}>
        <sphereGeometry args={[0.032, 8, 8]} />
        <meshBasicMaterial color={color} transparent opacity={0.9} toneMapped={false} depthWrite={false} />
      </mesh>
    </>
  )
}
