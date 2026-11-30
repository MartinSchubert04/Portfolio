import "./CrtOverlay.css"

// An axis-aligned displacement map: red channel ramps 0→255 left-to-right,
// green ramps 0→255 top-to-bottom (screen-blended so both channels survive
// in one image), fed into feDisplacementMap with xChannelSelector="R"/
// yChannelSelector="G" — every corner gets pushed further into its own
// corner and every edge-midpoint pushed straight outward, which reads as a
// barrel/fisheye bulge without needing a canvas-computed radial map.
//
// The stops are NOT an even 0→255 ramp — a plain linear gradient has the
// same slope everywhere, so the whole canvas shears uniformly and the
// center distorts just as much as the edges, which barely reads as "lens"
// at all (confirmed: an A/B screenshot with only that ramp showed real but
// underwhelming movement). These stops flatten the middle ~30% band close
// to neutral (128) and dump nearly the whole 0-255 range into the outer
// edges instead, so the center stays crisp while the edges visibly bulge —
// an actual lens curve, not a uniform skew.
const DISPLACEMENT_MAP_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cdefs%3E%3ClinearGradient id='rx' x1='0' y1='0' x2='1' y2='0'%3E%3Cstop offset='0' stop-color='%23000000'/%3E%3Cstop offset='0.2' stop-color='%23200000'/%3E%3Cstop offset='0.4' stop-color='%23700000'/%3E%3Cstop offset='0.6' stop-color='%23900000'/%3E%3Cstop offset='0.8' stop-color='%23e00000'/%3E%3Cstop offset='1' stop-color='%23ff0000'/%3E%3C/linearGradient%3E%3ClinearGradient id='gy' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23000000'/%3E%3Cstop offset='0.2' stop-color='%23002000'/%3E%3Cstop offset='0.4' stop-color='%23007000'/%3E%3Cstop offset='0.6' stop-color='%23009000'/%3E%3Cstop offset='0.8' stop-color='%2300e000'/%3E%3Cstop offset='1' stop-color='%2300ff00'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='200' height='200' fill='url(%23rx)'/%3E%3Crect width='200' height='200' fill='url(%23gy)' style='mix-blend-mode:screen'/%3E%3C/svg%3E"

/**
 * Fixed full-viewport CRT glass effect, ported from and expanded on the
 * Space-station project's CRTFrame: scanlines, static-noise grain, a glass
 * highlight + rounded bezel + vignette + a real feDisplacementMap fisheye
 * warp (applied to the 3D SpaceScene canvas only, see SpaceScene.css) to
 * fake an old curved-tube monitor, a slow ambient flicker, two brief
 * periodic "signal glitch" bars, corner viewfinder brackets, and a blinking
 * terminal telemetry readout. Always rendered, but only visible for the
 * "station" theme (see [data-theme="station"] in CrtOverlay.css) — same
 * pattern as the rest of the theme system: swap visuals via the data-theme
 * attribute rather than mounting/unmounting.
 *
 * This filter is deliberately NOT applied to any real 2D page content
 * (tried on the Header — see Header.css's rotateX comment for why that
 * approach was abandoned): feDisplacementMap can push pixels past an
 * element's own rendered bounds, and the amount of padding/region needed to
 * contain that reopens at every different viewport size, so a fix that
 * looks right at one width breaks at another. It's safe here only because
 * the SpaceScene canvas is a fixed, full-viewport, non-interactive element
 * with nothing relying on its box being pixel-accurate.
 */
export function CrtOverlay() {
  return (
    <div className="crt-overlay" aria-hidden="true">
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <filter id="station-fisheye" x="-6%" y="-6%" width="112%" height="112%">
          <feImage href={DISPLACEMENT_MAP_SVG} result="displacementMap" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" />
          <feDisplacementMap in="SourceGraphic" in2="displacementMap" scale="220" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div className="crt-overlay-scanlines" />
      <div className="crt-overlay-noise" />
      <div className="crt-overlay-glass" />
      <div className="crt-overlay-vignette" />
      <div className="crt-bezel-corner crt-bezel-corner-tl" />
      <div className="crt-bezel-corner crt-bezel-corner-tr" />
      <div className="crt-bezel-corner crt-bezel-corner-bl" />
      <div className="crt-bezel-corner crt-bezel-corner-br" />
      <span className="crt-corner crt-corner-tl" />
      <span className="crt-corner crt-corner-tr" />
      <span className="crt-corner crt-corner-bl" />
      <span className="crt-corner crt-corner-br" />
      <div className="crt-overlay-flicker" />
      <div className="crt-overlay-glitch crt-overlay-glitch-a" />
      <div className="crt-overlay-glitch crt-overlay-glitch-b" />
      <div className="crt-telemetry">
        <span className="crt-telemetry-dot" />
        REC // SIG-OK
      </div>
    </div>
  )
}
