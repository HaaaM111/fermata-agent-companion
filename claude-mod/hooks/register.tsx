import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { FermataState } from '../types'

// The four hand-drawn masters, kept verbatim from the Fermata companion.
const ART: Record<string, string> = {
  "thinking": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 480 390\" role=\"img\" aria-label=\"Thinking: a handwritten note whose lifted corner becomes a flowing, unfinished ink line\">\n<title>Thinking — The Fold Is Still Thinking</title>\n<g stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <path id=\"note-back\" d=\"M124 296 C136 276 144 253 151 224 Q157 188 148 171 Q173 145 222 148 Q264 130 312 158 Q345 177 341 217 Q338 260 322 290 Q284 307 239 292 Q185 282 158 309 Q139 314 124 296Z\" fill=\"#F2E8DB\" stroke=\"#9B8A7B\" stroke-width=\"1.9\"/>\n  <path id=\"note-face\" d=\"M123 295 Q137 270 146 232 Q154 194 143 166 Q160 151 196 151 Q234 143 256 155 C284 167 303 176 310 198 Q313 240 293 269 Q273 286 239 278 C201 270 165 301 123 295Z\" fill=\"#FFFCF7\" stroke=\"#302923\" stroke-width=\"3.25\"/>\n  <path id=\"note-corner\" d=\"M267 158 Q289 153 308 181 Q322 197 329 211 Q303 219 292 205 Q277 189 267 158Z\" fill=\"#DFBFA9\" fill-opacity=\".38\" stroke=\"#302923\" stroke-width=\"2.45\"/>\n  <path id=\"paper-crease\" d=\"M273 164 Q289 185 295 203\" stroke=\"#302923\" stroke-width=\"1.5\" stroke-opacity=\".5\" fill=\"none\"/>\n  <path id=\"note-margin\" d=\"M167 203 Q180 194 195 200\" fill=\"none\" stroke=\"#302923\" stroke-width=\"2.25\"/>\n  <path id=\"ink-thought\" d=\"M155 244 C175 230 197 257 216 234 Q234 216 250 232 Q272 250 290 226 Q305 206 328 216\" stroke=\"#302923\" stroke-width=\"3.9\" fill=\"none\"/>\n  <path id=\"ink-continuation\" d=\"M328 216 C343 217 357 197 371 177 Q382 166 393 165\" stroke=\"#302923\" stroke-width=\"2.65\" fill=\"none\"/>\n  <path id=\"edge-echo\" d=\"M134 291 Q172 296 195 289\" stroke=\"#302923\" stroke-opacity=\".23\" stroke-width=\"1.3\" fill=\"none\"/>\n</g></svg>\n",
  "tool": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 480 390\" role=\"img\" aria-label=\"Fermata Wind Messenger — asymmetrical folded paper kite with a continuous ink tether\">\n<title>Wind Messenger · Tool Calling</title>\n<g id=\"kite-figure\"><g id=\"kite-local\" transform=\"translate(-104 -69) scale(1.4)\" stroke=\"#302923\" stroke-linejoin=\"round\" stroke-linecap=\"round\">\n<path id=\"kite-contour\" d=\"M253 107 Q263 101 273 117 Q284 132 307 145 Q325 160 330 181 Q337 196 326 204 Q308 218 289 225 L253 240 Q243 241 238 232 Q219 212 202 188 Q185 164 199 154 Q220 140 238 119 Q247 111 253 107Z\" fill=\"#FFFCF7\" stroke-width=\"3.15\"/>\n<path id=\"kite-fold-paper\" d=\"M255 116 Q265 147 265 185 Q262 219 254 238 Q296 218 327 199 Q296 180 265 180 Q262 148 255 116Z\" fill=\"#F2E8DB\" stroke=\"none\"/>\n<path id=\"kite-clay-corner\" d=\"M264 182 Q294 176 328 197 Q300 220 256 237 Q265 204 264 182Z\" fill=\"#DFBFA9\" stroke=\"none\" opacity=\".57\"/>\n<path id=\"kite-spine\" d=\"M253 116 C270 155 268 190 252 235\" fill=\"none\" stroke-width=\"2.15\"/>\n<path id=\"kite-seam\" d=\"M197 166 Q240 167 268 176 Q302 181 327 197\" fill=\"none\" stroke-width=\"2.3\"/>\n<path id=\"kite-crease\" d=\"M246 125 Q234 142 222 149\" fill=\"none\" stroke-width=\"1.75\" stroke-opacity=\".4\"/>\n</g></g>\n<path id=\"tether\" d=\"M250.2 267 C225 286 214 305 185 297 C155 286 151 333 121 326 C95 320 79 341 45 326\" fill=\"none\" stroke=\"#302923\" stroke-width=\"3.65\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n</svg>",
  "generation": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 480 390\" role=\"img\" aria-label=\"Generation: four unmatching leaves unfold along a softly wandering sprout\">\n<title>Generation — A Line Learns To Grow</title>\n<g stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke=\"#302923\">\n <path id=\"stem\" d=\"M228 333 C223 302 233 274 244 246 C259 210 252 193 259 171 C271 138 269 119 264 93\" fill=\"none\" stroke-width=\"4.15\"/>\n <path id=\"ground\" d=\"M174 336 Q205 327 230 336 Q262 345 292 331\" fill=\"none\" stroke-width=\"2.8\"/>\n <path id=\"branch-left\" d=\"M244 247 C224 238 209 223 192 206\" fill=\"none\" stroke-width=\"3.05\"/>\n <path id=\"branch-right\" d=\"M256 192 C280 178 291 160 304 151\" fill=\"none\" stroke-width=\"2.85\"/>\n <path id=\"branch-upper\" d=\"M265 152 Q248 135 233 118\" fill=\"none\" stroke-width=\"2.8\"/>\n <path id=\"leaf-left\" d=\"M194 209 C166 211 157 195 161 181 Q178 172 195 183 Q212 193 205 210Z\" fill=\"#FFFCF7\" stroke-width=\"3.15\"/>\n <path id=\"leaf-right\" d=\"M300 156 Q307 121 334 121 Q346 134 329 155 Q318 166 302 167Z\" fill=\"#F2E8DB\" stroke-width=\"3.05\"/>\n <path id=\"leaf-upper\" d=\"M235 119 Q212 112 218 92 Q238 85 252 114 Q250 121 244 124Z\" fill=\"#FFFCF7\" stroke-width=\"2.75\"/>\n <path id=\"leaf-tip\" d=\"M264 99 C254 84 255 68 268 60 Q283 77 274 94 Q270 102 264 99Z\" fill=\"#DFBFA9\" fill-opacity=\".64\" stroke-width=\"2.55\"/>\n <path id=\"leaf-vein\" d=\"M307 159 Q319 143 334 128\" fill=\"none\" stroke-width=\"1.45\" stroke-opacity=\".26\"/>\n</g></svg>\n",
  "creation": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 480 390\" role=\"img\" aria-label=\"Fermata Creation, restored two-sail paper boat, hand-drawn strokes\">\n<g id=\"paper-sails\" stroke=\"#302923\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <!-- The two approved sail shapes are retained from Website 2. -->\n  <path id=\"sail-one\" d=\"M142 247 L205 169 Q215 165 227 181 L265 249Z\" fill=\"#FFFCF7\" stroke-width=\"3.9\"/>\n  <path id=\"sail-two\" d=\"M220 245 L282 182 L335 243Z\" fill=\"#F2E8DB\" stroke-width=\"3.8\"/>\n</g>\n<g id=\"paper-hull\" stroke=\"#302923\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <path id=\"hull\" d=\"M112 248 C192 263 275 256 349 241 L318 299 Q277 322 199 313 Q150 305 112 248Z\" fill=\"#FFFCF7\" stroke-width=\"4.3\"/>\n  <path id=\"folded-rim\" d=\"M112 248 Q219 272 349 241 L337 259 Q235 287 135 268Z\" fill=\"#E9D8C7\" stroke-width=\"3.4\"/>\n  <path id=\"hull-crease\" d=\"M149 282 Q213 307 306 289\" fill=\"none\" stroke-width=\"3\"/>\n</g>\n<g id=\"water\" fill=\"none\" stroke=\"#302923\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n  <path id=\"waterline\" d=\"M104 342 Q141 332 172 342 Q213 354 254 338 Q291 328 329 342 Q352 351 385 337\" stroke-width=\"4.5\"/>\n  <path id=\"water-echo\" d=\"M171 365 Q197 359 220 365\" stroke-width=\"2.4\"/>\n</g>\n</svg>"
}

const WRITE_TOOLS = /^(Write|Edit|MultiEdit|NotebookEdit)$/

const LABELS: Record<FermataState, string> = {
  idle: '',
  thinking: 'Thinking',
  tool: 'Tool Calling',
  generation: 'Generation',
  creation: 'Creation',
}

// The band draws in a sandboxed frame with CSS allowed, so the line-drawing
// loop rides along in the markup itself.
// Each master's own bounds, so the drawing fills the box instead of floating
// in the middle of the 480x390 canvas.
const VIEWBOX: Record<string, string> = {
  thinking: '112 132 292 192',
  tool: '38 82 306 256',
  generation: '150 48 210 305',
  creation: '96 152 302 232',
}

const animatedCache = new Map<string, string>()
function animated(state: string, w = 112, h = 91): string {
  const svg = ART[state] ?? ART.thinking
  const vb = VIEWBOX[state] ?? VIEWBOX.thinking
  const cacheKey = `${state}:${w}x${h}`
  const cached = animatedCache.get(cacheKey)
  if (cached) return cached
  const sized = svg
    .replace(/viewBox="[^"]*"/, `viewBox="${vb}"`)
    .replace('<svg ', `<svg width="${w}" height="${h}" `)
  const withLengths = sized.replace(/<(path|line|circle|ellipse|polyline|polygon)\b/g, '<$1 pathLength="1"')
  const styled = withLengths.replace(
    '</svg>',
    `<style>
      @keyframes fermata-draw { from { stroke-dashoffset: 1 } to { stroke-dashoffset: 0 } }
      path, line, circle, ellipse, polyline, polygon {
        stroke-dasharray: 1; stroke-dashoffset: 1;
        animation: fermata-draw 2.6s ease-in-out infinite alternate;
      }
    </style></svg>`,
  )
  animatedCache.set(cacheKey, styled)

  return styled
}

const state = atom({ plugin: 'fermata-companion', key: 'state' } as const, 'idle' as FermataState, {
  shape: 'state-2',
})

export const register: Register = on => {
  on('turn.start', async ($, e, next) => {
    await update($, state, () => 'thinking' as FermataState)

    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const busy: FermataState = WRITE_TOOLS.test(e.tool) ? 'creation' : 'tool'
    await update($, state, () => busy)
    try {
      return await next(e)
    } finally {
      await update($, state, () => 'generation' as FermataState)
    }
  })

  on('turn.complete', async ($, e, next) => {
    await update($, state, () => 'idle' as FermataState)

    return next(e)
  })

  on('ui.render', { component: 'Spinner' }, async ($, e) => {
    const current = await read($, state)
    const art = ART[current] ?? ART.thinking

    if (!art) return

    const { Box, Svg, Text } = $.ui.resolve(e)
    const label = e.message ?? e.word ?? LABELS[current]

    return (
      <Box flexDirection="row" alignItems="center">
        <Svg source={animated(current, 48, 42)} alt={`Fermata: ${LABELS[current]}`} width={48} height={42} isInteractive />
        <Text dimColor>{label}</Text>
      </Box>
    )
  })

  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
    const row = await next(e)
    if (!e.isRunning) return row

    const current = await read($, state)
    const art = ART[current]

    if (!art) return row

    const { Box, Svg } = $.ui.resolve(e)

    return (
      <Box flexDirection="row" alignItems="center">
        <Svg source={animated(current, 48, 42)} alt={`Fermata: ${LABELS[current]}`} width={48} height={42} isInteractive />
        {row}
      </Box>
    )
  })
}
