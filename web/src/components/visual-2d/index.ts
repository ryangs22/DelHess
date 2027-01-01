export { Canvas2DViewport, type CartesianCurve2D } from "./Canvas2DViewport";
export {
  normalizeCartesianInput,
  type NormalizeCartesianResult,
} from "./normalize-cartesian";
export { sampleCartesianCurve, type CurveSegments } from "./sampling";
export {
  STUDIO_COLOR_PALETTE,
  compileCartesianLayer,
  createCartesianLayer,
  duplicateCartesianLayer,
  findNearestCurvePoint,
  formatInspectorValue,
  nextFunctionLabel,
  nextLayerColor,
  slidersToScope,
  syncDynamicSliders,
  type CartesianLayer,
  type CompiledLayerState,
  type CurveInspectTarget,
  type DynamicSlider,
  type InspectedCurvePoint,
} from "./studio-state";
export {
  MAX_VIEWPORT_SPAN,
  MIN_VIEWPORT_SPAN,
  computeNiceStep,
  formatTickLabel,
  normalizeAspectBounds,
  panBoundsByScreenDelta,
  screenToWorld,
  worldToScreen,
  zoomBoundsAt,
  type ScreenPoint,
  type ViewportBounds,
  type WorldPoint,
} from "./viewport-math";
