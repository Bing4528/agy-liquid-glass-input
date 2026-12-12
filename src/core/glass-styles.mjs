// Apple Liquid Glass (Plan A / Glassflow UI) Host Stylesheet Builder.
// Engineered for authentic Antigravity 2.x DOM + serene Apple optical glass aesthetics.
// Single-pass chained backdrop-filter (no broken isolation backdrop-root!), floating dock overlay
// so chat content scrolls genuinely beneath the glass, and zero-neon host coexistence.

import { DOM_IDS } from '../shared/schema.mjs';

export function buildHostLiquidGlassCss({ includeCore = true, includeSettings = true, includeGlobal = true } = {}) {
  const C = `[${DOM_IDS.attrComposer}="1"]`;
  const E = `[${DOM_IDS.attrEditor}="1"]`;
  const F = `[${DOM_IDS.attrFooter}="1"]`;
  const S = `[${DOM_IDS.attrSendBtn}="1"]`;
  const A = `[${DOM_IDS.attrAttachBtn}="1"]`;

  let out = '';
  if (includeCore) out += `
/* ==========================================================================
   Apple Liquid Glass Chat Input (Plan A — Architectural Glassflow UI)
   ========================================================================== */

@keyframes agy-lgc-edge-flow {
  0% { transform: translate3d(0%, 0, 0); }
  50% { transform: translate3d(-50%, 0, 0); }
  100% { transform: translate3d(0%, 0, 0); }
}

@keyframes agy-lgc-send-pulse {
  0% { transform: translate3d(0, var(--lgc-focus-lift, -2px), 0) scale(1); }
  42% { transform: translate3d(0, 0px, 0) scale(var(--lgc-send-scale, 0.985)); }
  100% { transform: translate3d(0, 0px, 0) scale(1); }
}

@keyframes agy-lgc-panel-reveal {
  0% {
    opacity: 0;
    transform: translate3d(0, -6px, 0) scale(0.982);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}

/* Reduced-Motion Accessibility: global '*' collapse is injected on-demand by ComposerAdapter._syncReducedMotionStyle(true)
   so zero universal '*' bucket selectors penalize Blink RecalcStyle on normal (reduced-motion=off) conversation switches! */

/* Suppress conflicting spinning neon glow borders from third-party skins while active */
html[${DOM_IDS.attrActive}="1"] .ag-composer-glow-canvas,
html[${DOM_IDS.attrActive}="1"] ${C} .ag-cs-prism-rim-cv,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-shell-wrap="1"]::before,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-shell-wrap="1"]::after,
html[${DOM_IDS.attrActive}="1"] ${C}::before,
html[${DOM_IDS.attrActive}="1"] ${C}::after {
  opacity: 0 !important;
  background: none !important;
  box-shadow: none !important;
  border: 0 !important;
  pointer-events: none !important;
}

/* Floating Composer Dock over Antigravity Conversation Stream (enables real behind-glass scroll blur!) */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-dock="1"] {
  position: absolute !important;
  left: 0 !important;
  right: 0 !important;
  bottom: 0 !important;
  z-index: 28 !important;
  background: transparent !important;
  background-image: none !important;
  padding-bottom: 0 !important;
  pointer-events: none !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-dock="1"] > div,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-dock="1"] > section,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-dock="1"] > form,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-dock="1"] > [data-agy-lgc-width-wrap="1"] {
  pointer-events: auto;
}

html[${DOM_IDS.attrActive}="1"] body #root [data-testid="conversation-view"] [data-testid="autoscroll-viewport"] > [data-agy-lgc-scroll-pad="1"]:not([data-agy-lgc-editor="1"]):not([contenteditable="true"]):not(textarea),
html[${DOM_IDS.attrActive}="1"] body [data-testid="conversation-view"] [data-testid="autoscroll-viewport"] > [data-agy-lgc-scroll-pad="1"]:not([data-agy-lgc-editor="1"]):not([contenteditable="true"]):not(textarea),
html[${DOM_IDS.attrActive}="1"] body [data-agy-lgc-scroll-pad="1"]:not([data-agy-lgc-editor="1"]):not([contenteditable="true"]):not(textarea),
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-scroll-pad="1"]:not([data-agy-lgc-editor="1"]):not([contenteditable="true"]):not(textarea) {
  padding-bottom: calc(var(--lgc-composer-live-h, 108px) + var(--lgc-bottom-offset, 18px) + var(--lgc-sw-reserve-h, 0px) + 56px) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSwitcherTop}="1"] [data-agy-lgc-scroll-pad="1"] {
  padding-top: 46px !important;
}

/* Lift native Scroll-to-Bottom pill cleanly above the floating glass input */
html[${DOM_IDS.attrActive}="1"] [data-testid="conversation-view"] button[aria-label*="滚动到底部"],
html[${DOM_IDS.attrActive}="1"] [data-testid="conversation-view"] button[aria-label*="scroll to bottom" i],
html[${DOM_IDS.attrActive}="1"] [data-testid="conversation-view"] .agy-scroll-bottom {
  margin-bottom: calc(var(--lgc-composer-live-h, 98px) + var(--lgc-bottom-offset, 18px) + var(--lgc-sw-reserve-h, 0px) - 8px) !important;
}

/* Outer width-constraining wrappers (allows maxWidth 420-1400px to both widen past 768px and narrow!) */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-width-host="1"] {
  max-width: min(var(--lgc-max-width, 900px), var(--lgc-effective-max-width, 100%)) !important;
  min-width: min(var(--lgc-min-width, 320px), var(--lgc-effective-max-width, 100%)) !important;
  width: 100% !important;
  margin-left: auto !important;
  margin-right: auto !important;
}

/* Neutralize intermediate Antigravity shell wrappers around .surface-composer-card */
html[${DOM_IDS.attrActive}="1"] body #antigravity\\.agentSidePanelInputBox[data-agy-lgc-shell-wrap="1"],
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-shell-wrap="1"] {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  border: 0 !important;
  box-shadow: none !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  padding: 0 !important;
}

/* Canonical Floating Apple Liquid Glass Composer Card (includes #id carrier branch to beat #ag-prism-css 1-X-0 specificity!) */
html[${DOM_IDS.attrActive}="1"] body #antigravity\\.agentSidePanelInputBox ${C},
html[${DOM_IDS.attrActive}="1"] body [data-testid="agent-input-box"] ${C},
html[${DOM_IDS.attrActive}="1"] body ${C},
html[${DOM_IDS.attrActive}="1"] ${C} {
  position: relative !important;
  box-sizing: border-box !important;
  display: flex !important;
  flex-direction: column !important;
  justify-content: space-between !important;
  width: min(var(--lgc-max-width, 900px), var(--lgc-effective-max-width, 100%)) !important;
  min-width: min(var(--lgc-min-width, 320px), var(--lgc-effective-max-width, 100%)) !important;
  max-width: min(var(--lgc-max-width, 900px), var(--lgc-effective-max-width, 100%)) !important;
  min-height: var(--lgc-min-height, 56px) !important;
  max-height: var(--lgc-max-height, 220px) !important;
  margin-left: auto !important;
  margin-right: auto !important;
  margin-bottom: calc(var(--lgc-bottom-offset, 18px) + var(--lgc-sw-reserve-h, 0px)) !important;
  padding: var(--lgc-padding-y, 12px) var(--lgc-padding-x, 18px) !important;
  border-radius: var(--lgc-radius, 24px) !important;
  border: 1px solid var(--lgc-outer-hairline, rgba(255, 255, 255, 0.12)) !important;
  background-color: transparent !important;
  background-image:
    linear-gradient(
      180deg,
      var(--lgc-bg-top-sheen, rgba(255, 255, 255, 0.08)) 0%,
      var(--lgc-bg-mid-sheen, rgba(24, 25, 30, 0.34)) 48%,
      var(--lgc-bg-bottom-bounce, rgba(24, 25, 30, 0.40)) 100%
    ),
    linear-gradient(
      90deg,
      var(--lgc-env-left, transparent) 0%,
      var(--lgc-env-center, transparent) 50%,
      var(--lgc-env-right, transparent) 100%
    ) !important;
  -webkit-backdrop-filter: var(--lgc-backdrop-filter, blur(28px) saturate(150%)) !important;
  backdrop-filter: var(--lgc-backdrop-filter, blur(28px) saturate(150%)) !important;
  box-shadow: var(--lgc-shadow) !important;
  color: var(--lgc-text-color, inherit) !important;
  overflow: visible !important;
  transform: translate3d(0, 0, 0);
  transition:
    opacity 320ms cubic-bezier(0.22, 1, 0.36, 1),
    backdrop-filter 320ms cubic-bezier(0.22, 1, 0.36, 1),
    -webkit-backdrop-filter 320ms cubic-bezier(0.22, 1, 0.36, 1),
    min-height var(--lgc-anim-dur, 240ms) cubic-bezier(0.22, 1, 0.36, 1),
    width var(--lgc-anim-dur, 240ms) cubic-bezier(0.22, 1, 0.36, 1),
    max-width var(--lgc-anim-dur, 240ms) cubic-bezier(0.22, 1, 0.36, 1),
    padding var(--lgc-anim-fast, 150ms) ease,
    margin-bottom var(--lgc-anim-fast, 150ms) ease,
    border-radius var(--lgc-anim-dur, 240ms) cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 320ms cubic-bezier(0.22, 1, 0.36, 1),
    transform var(--lgc-anim-dur, 240ms) cubic-bezier(0.22, 1, 0.36, 1),
    border-color 280ms ease !important;
}

/* Smart Underlying-Text Clear Mode: ONLY the composer glides smoothly to ultra-transparent when empty & text is underneath;
   restores immediately to full Liquid Glass as soon as any character/symbol is entered or text scrolls clear! */
html[${DOM_IDS.attrActive}="1"] body #antigravity\\.agentSidePanelInputBox ${C}[${DOM_IDS.attrTextUnder}="1"],
html[${DOM_IDS.attrActive}="1"] body [data-testid="agent-input-box"] ${C}[${DOM_IDS.attrTextUnder}="1"],
html[${DOM_IDS.attrActive}="1"] body ${C}[${DOM_IDS.attrTextUnder}="1"],
html[${DOM_IDS.attrActive}="1"] ${C}[${DOM_IDS.attrTextUnder}="1"] {
  opacity: 0.14 !important;
  border-color: rgba(255, 255, 255, 0.22) !important;
  box-shadow: 0 2px 10px -6px rgba(0, 0, 0, 0.16) !important;
}

html[${DOM_IDS.attrActive}="1"] ${C}[${DOM_IDS.attrTextUnder}="1"] > .agy-lgc-light-layer {
  opacity: 0.08 !important;
  transition: opacity 320ms cubic-bezier(0.22, 1, 0.36, 1) !important;
}

html[${DOM_IDS.attrActive}="1"] ${C}[${DOM_IDS.attrTextUnder}="1"] > .agy-lgc-rim-layer {
  opacity: 0.42 !important;
  transition: opacity 320ms cubic-bezier(0.22, 1, 0.36, 1) !important;
}

/* Crisp 1px Specular Fresnel Bevel Rim (directional silver-pearl highlight, zero neon, GPU-composited flow) */
html[${DOM_IDS.attrActive}="1"] ${C} > .agy-lgc-rim-layer {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  padding: 1px !important;
  pointer-events: none !important;
  z-index: 2 !important;
  overflow: hidden !important;
  contain: strict !important;
  background: none !important;
  opacity: calc(0.86 + var(--lgc-drag-glow, 0) * 0.14) !important;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
}

html[${DOM_IDS.attrActive}="1"] ${C} > .agy-lgc-rim-layer::before {
  content: "" !important;
  position: absolute !important;
  left: 0 !important;
  top: -50% !important;
  width: 200% !important;
  height: 200% !important;
  pointer-events: none !important;
  background: linear-gradient(
    var(--lgc-drag-light-angle, var(--lgc-light-angle, 135deg)),
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.56)) 0%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.16)) var(--lgc-light-pos, 24%),
    var(--lgc-rim-dim, rgba(255, 255, 255, 0.03)) 56%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.14)) 86%,
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.42)) 100%
  ) !important;
  transform: translate3d(0%, 0, 0);
}

html[${DOM_IDS.attrActive}="1"][data-agy-lgc-flow="1"]:not([data-agy-lgc-modal-open="1"]) ${C} > .agy-lgc-rim-layer::before {
  will-change: transform !important;
  animation: agy-lgc-edge-flow var(--lgc-flow-dur, 12s) ease-in-out infinite !important;
}

/* Subtle Daylight Diffusion & Pointer Specular Reflection Layer */
html[${DOM_IDS.attrActive}="1"] ${C} > .agy-lgc-light-layer {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  pointer-events: none !important;
  z-index: 1 !important;
  overflow: hidden !important;
  contain: strict !important;
  background:
    radial-gradient(
      240px circle at var(--lgc-mouse-x, 50%) var(--lgc-mouse-y, 20%),
      rgba(255, 255, 255, calc(var(--lgc-mouse-glow-alpha, 0.14) * var(--lgc-mouse-active, 0))) 0%,
      transparent 70%
    ),
    radial-gradient(
      95% 60% at 50% 0%,
      rgba(255, 255, 255, var(--lgc-ambient-alpha, 0.08)) 0%,
      transparent 66%
    ) !important;
}

html[${DOM_IDS.attrActive}="1"] ${C} > :not(.agy-lgc-rim-layer):not(.agy-lgc-light-layer):not(.ag-cs-crab) {
  position: relative;
  z-index: 3;
}

html[${DOM_IDS.attrActive}="1"] ${C} form,
html[${DOM_IDS.attrActive}="1"] ${C} [data-testid="composer-input-wrapper"] {
  background: transparent !important;
  box-shadow: none !important;
  border-color: transparent !important;
}

/* Tactile Hover / Focus / Multi-line / Send States */
html[${DOM_IDS.attrActive}="1"] body #antigravity\\.agentSidePanelInputBox ${C}:hover,
html[${DOM_IDS.attrActive}="1"] body ${C}:hover,
html[${DOM_IDS.attrActive}="1"] ${C}:hover {
  transform: translate3d(0, var(--lgc-hover-lift, -1.2px), 0) !important;
}

html[${DOM_IDS.attrActive}="1"] body #antigravity\\.agentSidePanelInputBox ${C}[${DOM_IDS.attrFocused}="1"],
html[${DOM_IDS.attrActive}="1"] body #antigravity\\.agentSidePanelInputBox ${C}:focus-within,
html[${DOM_IDS.attrActive}="1"] body ${C}[${DOM_IDS.attrFocused}="1"],
html[${DOM_IDS.attrActive}="1"] body ${C}:focus-within,
html[${DOM_IDS.attrActive}="1"] ${C}[${DOM_IDS.attrFocused}="1"],
html[${DOM_IDS.attrActive}="1"] ${C}:focus-within {
  transform: translate3d(0, var(--lgc-focus-lift, -2px), 0) !important;
  box-shadow: var(--lgc-shadow-focus) !important;
}

/* Composer Focus: Enhanced Fresnel Edge Specular Highlight */
html[${DOM_IDS.attrActive}="1"] ${C}[${DOM_IDS.attrFocused}="1"] > .agy-lgc-rim-layer,
html[${DOM_IDS.attrActive}="1"] ${C}:focus-within > .agy-lgc-rim-layer {
  opacity: 1 !important;
  filter: brightness(1.32) !important;
  transition: opacity var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease), filter var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease) !important;
}

/* Unified Tactile Press Feedback (scale down slightly on click across Tier 3 interactive buttons) */
html[${DOM_IDS.attrActive}="1"] ${C} ${A}:active,
html[${DOM_IDS.attrActive}="1"] ${C} ${S}:active,
html[${DOM_IDS.attrActive}="1"] [${DOM_IDS.attrSidebarPanel}="1"] button:active,
html[${DOM_IDS.attrActive}="1"] [data-testid="title-menu-bar-item"]:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

/* Elastic Sidebar Expand / Collapse Transition (250ms - 400ms panel language) */
html[${DOM_IDS.attrActive}="1"] [data-testid="sidebar-split"] > div:first-child {
  transition: width var(--lgc-anim-panel, 320ms) var(--lgc-ease-spring, cubic-bezier(0.22, 1.08, 0.36, 1)), opacity var(--lgc-anim-panel, 320ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"] body #antigravity\\.agentSidePanelInputBox ${C}[${DOM_IDS.attrMultiline}="1"],
html[${DOM_IDS.attrActive}="1"] body ${C}[${DOM_IDS.attrMultiline}="1"],
html[${DOM_IDS.attrActive}="1"] ${C}[${DOM_IDS.attrMultiline}="1"] {
  border-radius: var(--lgc-radius-expanded, 20px) !important;
}

html[${DOM_IDS.attrActive}="1"] body #antigravity\\.agentSidePanelInputBox ${C}[${DOM_IDS.attrSending}="1"],
html[${DOM_IDS.attrActive}="1"] body ${C}[${DOM_IDS.attrSending}="1"],
html[${DOM_IDS.attrActive}="1"] ${C}[${DOM_IDS.attrSending}="1"] {
  animation: agy-lgc-send-pulse var(--lgc-anim-dur, 260ms) cubic-bezier(0.22, 1, 0.36, 1) !important;
}

/* Smart Adaptive Text Editor (textarea & Antigravity role="combobox" contenteditable) */
html[${DOM_IDS.attrActive}="1"] ${C} ${E} {
  font-size: var(--lgc-font-size, 15px) !important;
  line-height: 1.52 !important;
  color: var(--lgc-text-color, inherit) !important;
  background: transparent !important;
  border: 0 !important;
  outline: none !important;
  box-shadow: none !important;
  resize: none !important;
  padding-top: 2px !important;
  padding-bottom: 2px !important;
  max-height: var(--lgc-editor-max-height, 168px) !important;
  transition: height var(--lgc-anim-dur, 220ms) cubic-bezier(0.22, 1, 0.36, 1) !important;
  scrollbar-width: thin !important;
  scrollbar-color: rgba(148, 163, 184, 0.32) transparent !important;
}

html[${DOM_IDS.attrActive}="1"] ${C} ${E}::placeholder,
html[${DOM_IDS.attrActive}="1"] ${C} ${E} .is-editor-empty::before {
  color: var(--lgc-placeholder-color) !important;
}

html[${DOM_IDS.attrActive}="1"] ${C} ${F} {
  background: transparent !important;
  border-top-color: transparent !important;
}

/* Understated Frosted Micro-Capsules (Attach / Context / Model / Permissions) */
html[${DOM_IDS.attrActive}="1"] ${C} ${A} {
  background: var(--lgc-btn-bg) !important;
  color: var(--lgc-btn-fg) !important;
  border: 1px solid var(--lgc-btn-border) !important;
  border-radius: 999px !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14) !important;
  transition:
    background var(--lgc-anim-fast, 140ms) ease,
    transform var(--lgc-anim-fast, 140ms) cubic-bezier(0.22, 1, 0.36, 1) !important;
}

html[${DOM_IDS.attrActive}="1"] ${C} ${A}:hover {
  background: var(--lgc-btn-bg-hover) !important;
  transform: translateY(-0.5px) !important;
}

html[${DOM_IDS.attrActive}="1"] ${C} ${A}:active {
  transform: scale(0.96) !important;
}

/* Monochrome Tactile Apple Send / Cancel Button */
html[${DOM_IDS.attrActive}="1"] ${C} ${S} {
  min-width: var(--lgc-send-size, 34px) !important;
  width: var(--lgc-send-size, 34px) !important;
  height: var(--lgc-send-size, 34px) !important;
  border-radius: 999px !important;
  padding: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  background: var(--lgc-send-bg) !important;
  color: var(--lgc-send-fg) !important;
  border: 1px solid var(--lgc-send-rim) !important;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.18), inset 0 1px 0.5px rgba(255, 255, 255, 0.4) !important;
  transition:
    width var(--lgc-anim-fast, 140ms) ease,
    height var(--lgc-anim-fast, 140ms) ease,
    transform var(--lgc-anim-fast, 140ms) cubic-bezier(0.22, 1, 0.36, 1),
    opacity var(--lgc-anim-fast, 140ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"] ${C} ${S}:hover:not(:disabled) {
  transform: scale(1.04) !important;
}

html[${DOM_IDS.attrActive}="1"] ${C} ${S}:active:not(:disabled) {
  transform: scale(0.94) !important;
}

@media (max-width: 640px) {
  html[${DOM_IDS.attrActive}="1"] ${C} {
    padding: max(8px, calc(var(--lgc-padding-y, 12px) - 3px)) max(12px, calc(var(--lgc-padding-x, 18px) - 4px)) !important;
    margin-bottom: max(8px, calc(var(--lgc-bottom-offset, 18px) - 6px)) !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  html[${DOM_IDS.attrActive}="1"] ${C},
  html[${DOM_IDS.attrActive}="1"] ${C} > .agy-lgc-rim-layer,
  html[${DOM_IDS.attrActive}="1"] ${C} ${E},
  html[${DOM_IDS.attrActive}="1"] ${C} ${S},
  html[${DOM_IDS.attrActive}="1"] ${C} ${A} {
    animation: none !important;
    transition-duration: 0.01ms !important;
  }
}

/* ==========================================================================
   Apple Liquid Glass Left Sidebar (Unified Same-Style Optical Panel & Rows)
   ========================================================================== */

/* Subtle ambient depth behind floating sidebar so rim & translucency read crisply */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarFloating}="1"] [data-testid="sidebar-split"] {
  background-image: radial-gradient(45% 55% at 10% 35%, rgba(255, 255, 255, 0.03), transparent 70%) !important;
}

html[${DOM_IDS.attrActive}="1"] [${DOM_IDS.attrSidebarShell}="1"],
html[${DOM_IDS.attrActive}="1"] [${DOM_IDS.attrSidebarShell}="1"] > div {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  border-color: transparent !important;
}

/* Main Left Sidebar Floating Liquid Glass Card (same material, blur, refraction & rim as Composer) */
html[${DOM_IDS.attrActive}="1"] body [${DOM_IDS.attrSidebarPanel}="1"],
html[${DOM_IDS.attrActive}="1"] [${DOM_IDS.attrSidebarPanel}="1"] {
  position: relative !important;
  box-sizing: border-box !important;
  background-color: transparent !important;
  background-image:
    linear-gradient(
      180deg,
      var(--lgc-sb-bg-top, var(--lgc-bg-top-sheen)) 0%,
      var(--lgc-sb-bg-mid, var(--lgc-bg-mid-sheen)) 45%,
      var(--lgc-sb-bg-bottom, var(--lgc-bg-bottom-bounce)) 100%
    ),
    linear-gradient(
      180deg,
      var(--lgc-env-left, transparent) 0%,
      var(--lgc-env-center, transparent) 50%,
      var(--lgc-env-right, transparent) 100%
    ) !important;
  -webkit-backdrop-filter: var(--lgc-backdrop-filter, blur(28px) saturate(150%)) !important;
  backdrop-filter: var(--lgc-backdrop-filter, blur(28px) saturate(150%)) !important;
  border: 1px solid var(--lgc-outer-hairline, rgba(255, 255, 255, 0.12)) !important;
  box-shadow: var(--lgc-shadow) !important;
  color: var(--lgc-text-color, inherit) !important;
  overflow: hidden !important;
  transform: var(--lgc-drag-transform, none) !important;
  transform-origin: center center !important;
  transition:
    margin var(--lgc-anim-dur, 240ms) cubic-bezier(0.22, 1, 0.36, 1),
    border-radius var(--lgc-anim-dur, 240ms) cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow var(--lgc-anim-dur, 240ms) cubic-bezier(0.22, 1, 0.36, 1),
    border-color var(--lgc-anim-fast, 150ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarFloating}="1"] [${DOM_IDS.attrSidebarPanel}="1"] {
  margin: 6px 4px 10px 8px !important;
  width: calc(100% - 12px) !important;
  height: calc(100% - 16px) !important;
  border-radius: var(--lgc-sb-radius, 20px) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarFloating}="0"] [${DOM_IDS.attrSidebarPanel}="1"] {
  margin: 0 !important;
  width: 100% !important;
  height: 100% !important;
  border-radius: 0 var(--lgc-sb-radius, 18px) var(--lgc-sb-radius, 18px) 0 !important;
}

/* Shared Specular Fresnel Rim & Cursor Sheen inside Left Sidebar */
html[${DOM_IDS.attrActive}="1"] [${DOM_IDS.attrSidebarPanel}="1"] > .agy-lgc-rim-layer {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  padding: 1px !important;
  pointer-events: none !important;
  z-index: 2 !important;
  contain: strict !important;
  background: linear-gradient(
    var(--lgc-drag-light-angle, var(--lgc-light-angle, 135deg)),
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.56)) 0%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.16)) var(--lgc-light-pos, 24%),
    var(--lgc-rim-dim, rgba(255, 255, 255, 0.03)) 56%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.14)) 86%,
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.42)) 100%
  ) !important;
  opacity: calc(0.86 + var(--lgc-drag-glow, 0) * 0.14) !important;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
}

html[${DOM_IDS.attrActive}="1"] [${DOM_IDS.attrSidebarPanel}="1"] > .agy-lgc-light-layer {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  pointer-events: none !important;
  z-index: 1 !important;
  overflow: hidden !important;
  contain: strict !important;
  background:
    radial-gradient(
      260px circle at var(--lgc-mouse-x, 50%) var(--lgc-mouse-y, 18%),
      rgba(255, 255, 255, calc((var(--lgc-mouse-glow-alpha, 0.14) + var(--lgc-drag-glow, 0) * 0.14) * var(--lgc-mouse-active, 0))) 0%,
      transparent 72%
    ),
    radial-gradient(
      110% 42% at 50% 0%,
      rgba(255, 255, 255, var(--lgc-ambient-alpha, 0.08)) 0%,
      transparent 68%
    ) !important;
}

html[${DOM_IDS.attrActive}="1"] [${DOM_IDS.attrSidebarPanel}="1"] > :not(.agy-lgc-rim-layer):not(.agy-lgc-light-layer) {
  position: relative;
  z-index: 3;
}

/* Delicate optical hairline dividers inside sidebar */
html[${DOM_IDS.attrActive}="1"] [${DOM_IDS.attrSidebarPanel}="1"] .h-px {
  background: linear-gradient(90deg, transparent 0%, var(--lgc-outer-hairline, rgba(255, 255, 255, 0.12)) 50%, transparent 100%) !important;
  opacity: 0.75 !important;
}

/* Top bar icon buttons & section mini action buttons */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="sidebar-toggle"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="sidebar-search-button"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="sidebar-add-project-button"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="customize-sidebar-button"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] > div:first-child button {
  border-radius: 9px !important;
  border: 1px solid transparent !important;
  transition: background var(--lgc-anim-fast, 140ms) ease, border-color var(--lgc-anim-fast, 140ms) ease, transform var(--lgc-anim-fast, 140ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="sidebar-toggle"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="sidebar-search-button"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="sidebar-add-project-button"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="customize-sidebar-button"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] > div:first-child button:hover {
  background: var(--lgc-btn-bg-hover) !important;
  border-color: var(--lgc-btn-border) !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16) !important;
}

/* Primary Sidebar Navigation Rows (新建会话 / 自动化 / 插件 / 详细上下文) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarNav}="1"] > a,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarNav}="1"] > button,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarNav}="1"] > div > a,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarNav}="1"] > div > button {
  border-radius: 12px !important;
  border: 1px solid transparent !important;
  transition:
    background var(--lgc-anim-fast, 140ms) ease,
    border-color var(--lgc-anim-fast, 140ms) ease,
    box-shadow var(--lgc-anim-fast, 140ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarNav}="1"] > a:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarNav}="1"] > button:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarNav}="1"] > div > a:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarNav}="1"] > div > button:hover {
  background: var(--lgc-btn-bg-hover) !important;
  border-color: var(--lgc-btn-border) !important;
  box-shadow: inset 0 1px 0.5px rgba(255, 255, 255, 0.18), 0 3px 10px -4px rgba(0, 0, 0, 0.25) !important;
  transform: translateY(-0.5px) !important;
}

/* Shortcut Keycap Badge (Ctrl+N) inside 新建会话 */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [data-testid="new-conversation-button"] kbd,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [data-testid="new-conversation-button"] span:last-child:not(:first-child) {
  background: var(--lgc-btn-bg) !important;
  border: 1px solid var(--lgc-btn-border) !important;
  border-radius: 7px !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16) !important;
}

/* Sticky Section Headers (空闲 / 正在运行) — defeat obsidian-prism .agy-shell .bg-sidebar specificity & apply Liquid Glass */
html[${DOM_IDS.attrActive}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [${DOM_IDS.attrSidebarList}="1"] .bg-sidebar,
html[${DOM_IDS.attrActive}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [${DOM_IDS.attrSidebarList}="1"] [data-testid="section-header"] > div,
html[${DOM_IDS.attrActive}="1"] body [${DOM_IDS.attrSidebarList}="1"] .bg-sidebar,
html[${DOM_IDS.attrActive}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] [data-sidebar-section-drop-id] {
  background-color: transparent !important;
  background-image: none !important;
  box-shadow: none !important;
  border-color: transparent !important;
}

html[${DOM_IDS.attrActive}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [${DOM_IDS.attrSidebarList}="1"] [data-testid="section-header"]:not([data-sidebar-section-drop-id] *),
html[${DOM_IDS.attrActive}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="section-header"]:not([data-sidebar-section-drop-id] *),
html[${DOM_IDS.attrActive}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] [data-sidebar-section-drop-id] {
  background-color: transparent !important;
  background-image: linear-gradient(
    180deg,
    var(--lgc-bg-top-sheen, rgba(255, 255, 255, 0.08)) 0%,
    var(--lgc-sb-sticky-bg, rgba(255, 255, 255, 0.04)) 100%
  ) !important;
  -webkit-backdrop-filter: blur(18px) saturate(150%) !important;
  backdrop-filter: blur(18px) saturate(150%) !important;
  border: 1px solid var(--lgc-outer-hairline, rgba(255, 255, 255, 0.12)) !important;
  border-radius: 10px !important;
  box-shadow: inset 0 1px 0.5px rgba(255, 255, 255, 0.16), 0 4px 12px -6px rgba(0, 0, 0, 0.35) !important;
  margin-bottom: 4px !important;
}

/* Conversation Rows & Collapse Button ("收起") — Identical Liquid Glass Capsules */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] .agy-sidebar-row {
  border-radius: 11px !important;
  border: 1px solid transparent !important;
  transition:
    background var(--lgc-anim-fast, 140ms) ease,
    border-color var(--lgc-anim-fast, 140ms) ease,
    box-shadow var(--lgc-anim-fast, 140ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] .agy-sidebar-row:hover {
  background: var(--lgc-btn-bg) !important;
  border-color: var(--lgc-btn-border) !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14) !important;
}

/* Active Selected Conversation Row — Monochrome Apple Liquid Glass Pill (kills both ::before and idle ::after blue bars!) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"][data-selected="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] .agy-sidebar-row[data-selected="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"][data-selected="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] .agy-sidebar-row[data-selected="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"].bg-background {
  background-color: transparent !important;
  background-image: var(--lgc-sb-active-row-bg) !important;
  border: 1px solid var(--lgc-outer-hairline, rgba(255, 255, 255, 0.16)) !important;
  box-shadow: var(--lgc-sb-active-row-shadow) !important;
  -webkit-backdrop-filter: blur(14px) saturate(145%) !important;
  backdrop-filter: blur(14px) saturate(145%) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [${DOM_IDS.attrSidebarList}="1"] [data-testid="conversation-row-sidebar"][data-selected="true"]::after,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [${DOM_IDS.attrSidebarList}="1"] .agy-sidebar-row[data-selected="true"]::after,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"][data-selected="true"]::after,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] .agy-sidebar-row[data-selected="true"]::after {
  content: none !important;
  display: none !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [${DOM_IDS.attrSidebarList}="1"] [data-testid="conversation-row-sidebar"][data-selected="true"]::before,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [${DOM_IDS.attrSidebarList}="1"] .agy-sidebar-row[data-selected="true"]::before,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"][data-selected="true"]::before,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] .agy-sidebar-row[data-selected="true"]::before {
  content: "" !important;
  display: block !important;
  position: absolute !important;
  inset: 6px auto 6px 4px !important;
  width: 2.5px !important;
  border-radius: 999px !important;
  background: var(--lgc-sb-indicator, #f5f5f7) !important;
  background-image: none !important;
  box-shadow: 0 0 6px rgba(255, 255, 255, 0.25) !important;
  opacity: 0.85 !important;
  pointer-events: none !important;
}

/* Drag-Stretch Tactile Items (Left Sidebar Tasks, Nav Items & Top-Left Menu Capsule) */
html[${DOM_IDS.attrActive}="1"] body [data-agy-lgc-drag-item="1"],
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-drag-item="1"] {
  transform: var(--lgc-drag-transform, none) !important;
  transform-origin: center center !important;
  backface-visibility: hidden !important;
  contain: layout style !important;
  transition-property: background, background-color, border-color, box-shadow, opacity !important;
  touch-action: none;
}

html[${DOM_IDS.attrActive}="1"] body [data-agy-lgc-drag-item="1"][data-agy-lgc-dragging="1"],
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-drag-item="1"][data-agy-lgc-dragging="1"] {
  will-change: transform !important;
  position: relative !important;
  z-index: 24 !important;
  background-color: transparent !important;
  background-image:
    radial-gradient(
      180px circle at var(--lgc-mouse-x, 50%) var(--lgc-mouse-y, 50%),
      rgba(255, 255, 255, calc(0.16 + var(--lgc-drag-glow, 0) * 0.14)) 0%,
      transparent 72%
    ),
    var(--lgc-sb-active-row-bg) !important;
  border-color: var(--lgc-rim-bright, rgba(255, 255, 255, 0.38)) !important;
  box-shadow:
    0 10px 26px -8px rgba(0, 0, 0, 0.56),
    inset 0 1px 0.8px rgba(255, 255, 255, 0.42) !important;
}

/* ==========================================================================
   Right-Center Vertical Menu Bar Floating Liquid Glass Capsule
   (Antigravity / 工作区 / 视图 / 窗口) + Top-Left Tri-Switch Fill
   ========================================================================== */
/* Elevate top titlebar row above left glass sidebar AND conversation header tabs so menu popups are NEVER occluded! */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-titlebar-row="1"] {
  position: relative !important;
  z-index: 9000 !important;
}

html[${DOM_IDS.attrActive}="1"] body .agy-shell [data-testid="title-menu-bar"],
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] {
  position: relative !important;
  z-index: 9000 !important;
  padding-left: 11px !important;
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  border-bottom: 0 !important;
  box-shadow: none !important;
}

/* Each menu item wrapper docked vertically along right-center edge (zero React reparenting!) */
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > [data-agy-lgc-menubar-slot="1"] {
  position: fixed !important;
  z-index: 9020 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 28px !important;
  margin: 0 !important;
  padding: 0 !important;
  -webkit-app-region: no-drag !important;
  app-region: no-drag !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > [data-agy-lgc-menubar-slot="1"][data-agy-lgc-slot-open="1"],
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > [data-agy-lgc-menubar-slot="1"]:focus-within {
  z-index: 9120 !important;
}

/* Menu Bar Dropdown Popups & Submenus — Tier 2 Liquid Glass Material, opens cleanly to the LEFT of the right-center capsule */
html[${DOM_IDS.attrActive}="1"] body .agy-shell [data-testid="title-menu-bar"] [data-browser-occluder="true"],
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] [data-browser-occluder="true"],
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > [data-agy-lgc-menubar-slot="1"] > div.surface-opaque,
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > [data-agy-lgc-menubar-slot="1"] > div.bg-sidebar {
  writing-mode: horizontal-tb !important;
  left: auto !important;
  right: calc(100% + 12px) !important;
  top: 0 !important;
  bottom: auto !important;
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(20px) saturate(140%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(20px) saturate(140%)) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.16)) !important;
  border-radius: var(--lgc-g2-radius, 14px) !important;
  padding: 6px !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  overflow: visible !important;
  transform-origin: top right !important;
  animation: agy-lgc-panel-reveal var(--lgc-anim-panel, 300ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}="light"] body [data-testid="title-menu-bar"] [data-browser-occluder="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}="light"] body [data-testid="title-menu-bar"] > .relative > div.surface-opaque {
  box-shadow: var(--lgc-g2-shadow) !important;
}

/* Tier 3 Glass Secondary Menu Items inside Dropdown Popups */
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] [data-browser-occluder="true"] button,
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > .relative > div.surface-opaque button {
  border-radius: var(--lgc-g3-radius, 9px) !important;
  border: 1px solid transparent !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

/* ==========================================================================
   Global Portal Dropdown Menus (Three-Dot More Actions, Submenus, Context Menus)
   Tier 2 Liquid Glass Surface + Tier 3 Interactive Menu Items
   High specificity beats dark-box overrides cleanly across all portals & submenus
   ========================================================================== */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="menu"].agy-overlay.surface-glass,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="menu"].agy-overlay,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="menu"][data-open],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="menu"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="listbox"].agy-overlay.surface-glass,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="listbox"].agy-overlay,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="presentation"].agy-overlay.surface-glass,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .om-st-more-menu,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .ag-cs-nav-outline-popover {
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.16)) !important;
  border-radius: var(--lgc-g2-radius, 14px) !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  padding: 5px !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="menu"].agy-overlay::before,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="menu"]::before,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="presentation"].agy-overlay.surface-glass::before {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  opacity: 0 !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitem"],
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitemcheckbox"],
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitemradio"],
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="listbox"] [role="option"] {
  border-radius: var(--lgc-g3-radius, 9px) !important;
  border: 1px solid transparent !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  background-color: transparent !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitem"]:hover,
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitem"][data-highlighted],
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitemcheckbox"]:hover,
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitemcheckbox"][data-highlighted],
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitemradio"]:hover,
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitemradio"][data-highlighted],
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="listbox"] [role="option"]:hover,
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="listbox"] [role="option"][data-highlighted] {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.11)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitem"]:active,
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="listbox"] [role="option"]:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="separator"],
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] hr {
  background-color: var(--lgc-outer-hairline, rgba(255, 255, 255, 0.12)) !important;
  border-color: var(--lgc-outer-hairline, rgba(255, 255, 255, 0.12)) !important;
}

/* ==========================================================================
   Stabilize Conversation Outline Trigger (☰ 提问导航) — Fixed, Unoccluded, Consistent
   Prevents drifting or occlusion by headers/tabs/messages when switching conversations
   ========================================================================== */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-conv-nav-wrap="1"],
html[${DOM_IDS.attrActive}="1"] [data-testid="conversation-navigator"] {
  z-index: 55 !important;
}

html[${DOM_IDS.attrActive}="1"] button.ag-cs-nav-outline-trigger {
  position: fixed !important;
  left: var(--lgc-outline-left, 268px) !important;
  top: var(--lgc-outline-top, 118px) !important;
  right: auto !important;
  bottom: auto !important;
  z-index: 62 !important;
  visibility: visible !important;
  opacity: 1 !important;
  width: 28px !important;
  height: 28px !important;
  border-radius: 10px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  pointer-events: auto !important;
  background: var(--lgc-g3-bg, rgba(255, 255, 255, 0.04)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.12)) !important;
  -webkit-backdrop-filter: var(--lgc-g3-backdrop, blur(10px) saturate(125%)) !important;
  backdrop-filter: var(--lgc-g3-backdrop, blur(10px) saturate(125%)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  transform: none !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"] button.ag-cs-nav-outline-trigger:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.12)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.22)) !important;
}

html[${DOM_IDS.attrActive}="1"] button.ag-cs-nav-outline-trigger:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

html[${DOM_IDS.attrActive}="1"] .ag-cs-nav-outline-popover {
  z-index: 65 !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] [data-browser-occluder="true"] button:hover,
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > .relative > div.surface-opaque button:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.12)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] [data-browser-occluder="true"] button:active,
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > .relative > div.surface-opaque button:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

/* ==========================================================================
   Unified Liquid Glass Navigation System (Center Page Nav & Right Toolbar)
   Preserves 100% of native Antigravity controls (zero hidden/merged buttons)
   ========================================================================== */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-header="1"] {
  padding-left: 8px !important;
  padding-right: 10px !important;
  gap: 10px !important;
}

/* Center Page Navigation: Unified Typography, Icon Scale & Tier 3 Active/Hover Capsule */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] {
  font-size: 13px !important;
  font-weight: 540 !important;
  letter-spacing: -0.01em !important;
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] nav[aria-label="Breadcrumb"] {
  padding: 3px 10px !important;
  border-radius: 999px !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  background: var(--lgc-g3-bg, rgba(255, 255, 255, 0.04)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.09)) !important;
  -webkit-backdrop-filter: var(--lgc-g3-backdrop, blur(12px) saturate(125%)) !important;
  backdrop-filter: var(--lgc-g3-backdrop, blur(12px) saturate(125%)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
  transition: background var(--lgc-anim-fast, 165ms) ease, border-color var(--lgc-anim-fast, 165ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] nav[aria-label="Breadcrumb"] span,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] nav[aria-label="Breadcrumb"] a,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] nav[aria-label="Breadcrumb"] li,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] nav[aria-label="Breadcrumb"] ol {
  color: var(--lgc-text-color, #f5f5f7) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] nav[aria-label="Breadcrumb"]:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.09)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.16)) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] svg {
  width: 15px !important;
  height: 15px !important;
  flex-shrink: 0 !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] a,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] button,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] [role="tab"] {
  font-size: 13px !important;
  border-radius: 999px !important;
  transition: background var(--lgc-anim-fast, 165ms) ease, color var(--lgc-anim-fast, 165ms) ease, transform var(--lgc-anim-fast, 165ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] [aria-current="page"],
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] [aria-selected="true"] {
  color: var(--lgc-text-color, #f5f5f7) !important;
  font-weight: 600 !important;
}

/* Right Toolbar: Unified Icon Sizes, Spacing & Tactile Click */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"]:not([data-agy-lgc-ctb="1"]) {
  display: inline-flex !important;
  align-items: center !important;
  gap: 5px !important;
  height: 34px !important;
  padding: 0 10px !important;
  border-radius: 999px !important;
  background: var(--lgc-g3-bg, rgba(255, 255, 255, 0.03)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.08)) !important;
  -webkit-backdrop-filter: var(--lgc-g3-backdrop, blur(8px) saturate(120%)) !important;
  backdrop-filter: var(--lgc-g3-backdrop, blur(8px) saturate(120%)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
}

/* ==========================================================================
   Liquid Glass Collapsible Toolbar + Runway Reveal (Two-Layer Linear Sync)
   LAYER 1: .agy-lgc-ctb-runway -> Tier 1 (G1) Liquid Glass Runway
   LAYER 2: Native toolbar items -> Tier 3 (G3) Lightweight Interactive Items
   ========================================================================== */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"][data-agy-lgc-ctb="1"] {
  position: relative !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: flex-end !important;
  gap: 5px !important;
  height: 36px !important;
  max-height: 36px !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  padding-left: 10px !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  overflow: visible !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"][data-agy-lgc-ctb="1"][data-agy-lgc-ctb-state="collapsed"] {
  pointer-events: none !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"][data-agy-lgc-ctb="1"][data-agy-lgc-ctb-state="expanded"] {
  -webkit-app-region: no-drag !important;
  app-region: no-drag !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"][data-agy-lgc-ctb="1"][data-agy-lgc-ctb-compact="1"] {
  gap: 3px !important;
}

/* LAYER 1: Tier 1 Liquid Glass Runway (anchored on right, rolls left linearly at T=0ms) */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > .agy-lgc-ctb-runway {
  position: absolute !important;
  top: 50% !important;
  transform: translateY(-50%) !important;
  height: 34px !important;
  border-radius: 999px !important;
  pointer-events: none !important;
  -webkit-app-region: no-drag !important;
  app-region: no-drag !important;
  z-index: 0 !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
  background: var(--lgc-g1-bg) !important;
  border: 1px solid var(--lgc-g1-border) !important;
  -webkit-backdrop-filter: var(--lgc-g1-backdrop) !important;
  backdrop-filter: var(--lgc-g1-backdrop) !important;
  box-shadow:
    var(--lgc-g1-shadow),
    inset 0 1px 0.5px var(--lgc-g1-rim, rgba(255, 255, 255, 0.36)) !important;
  contain: layout style !important;
  transition: border-color var(--lgc-anim-fast, 165ms) ease, filter var(--lgc-anim-fast, 165ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"][data-agy-lgc-ctb-state="expanding"] > .agy-lgc-ctb-runway,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"][data-agy-lgc-ctb-state="collapsing"] > .agy-lgc-ctb-runway {
  will-change: width !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > .agy-lgc-ctb-runway::before {
  content: "" !important;
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  pointer-events: none !important;
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.20) 0%,
    rgba(255, 255, 255, 0.04) 40%,
    transparent 70%
  ) !important;
  opacity: 0.72 !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > .agy-lgc-ctb-runway::after {
  content: "" !important;
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  padding: 1px !important;
  pointer-events: none !important;
  background: linear-gradient(
    155deg,
    var(--lgc-g1-rim, rgba(255, 255, 255, 0.44)) 0%,
    rgba(255, 255, 255, 0.08) 46%,
    var(--lgc-g1-border, rgba(255, 255, 255, 0.22)) 100%
  ) !important;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0) !important;
  -webkit-mask-composite: xor !important;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0) !important;
  mask-composite: exclude !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"]:hover > .agy-lgc-ctb-runway {
  border-color: var(--lgc-g1-rim, rgba(255, 255, 255, 0.44)) !important;
  filter: brightness(1.04) !important;
}

/* Compact Right-Anchor Chevron Toggle Button */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > button.agy-lgc-ctb-toggle {
  position: relative !important;
  z-index: 6 !important;
  flex: 0 0 auto !important;
  width: 28px !important;
  min-width: 28px !important;
  height: 28px !important;
  margin: 0 0 0 2px !important;
  padding: 0 !important;
  border-radius: 999px !important;
  background: transparent !important;
  border: 1px solid transparent !important;
  box-shadow: none !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  pointer-events: auto !important;
  outline: none !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > button.agy-lgc-ctb-toggle:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.10)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > button.agy-lgc-ctb-toggle:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > button.agy-lgc-ctb-toggle .agy-lgc-ctb-chevron {
  width: 14px !important;
  height: 14px !important;
  display: block !important;
  transform: rotate(0deg) !important;
  transition: transform 220ms var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > button.agy-lgc-ctb-toggle.is-expanded .agy-lgc-ctb-chevron {
  transform: rotate(180deg) !important;
}

html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] [data-agy-lgc-ctb="1"] > button.agy-lgc-ctb-toggle .agy-lgc-ctb-chevron {
  transition: none !important;
}

/* LAYER 2: Native Toolbar Items rolling linearly inside the Tier-1 Runway */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > :not([data-agy-lgc-ctb-own]):not(style):not(script) {
  position: relative !important;
  z-index: 2 !important;
  -webkit-app-region: no-drag !important;
  app-region: no-drag !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"][data-agy-lgc-ctb-state="expanding"] > :not([data-agy-lgc-ctb-own]):not(style):not(script),
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"][data-agy-lgc-ctb-state="collapsing"] > :not([data-agy-lgc-ctb-own]):not(style):not(script) {
  will-change: transform, clip-path !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > :not([data-agy-lgc-ctb-own]) button,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > :not([data-agy-lgc-ctb-own]) [role="button"],
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > :not([data-agy-lgc-ctb-own]) [data-testid="app-update-button"],
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > :not([data-agy-lgc-ctb-own]) #ag-om-main-capsule-host {
  -webkit-app-region: no-drag !important;
  app-region: no-drag !important;
}

/* Keep native aux-sidebar toggle outside toolbar clean (no opaque dark box cutout) */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-aux-wrap="1"] {
  background: transparent !important;
}

html[${DOM_IDS.attrActive}="1"] [data-testid="toggle-aux-sidebar"] {
  border-radius: 999px !important;
  background: var(--lgc-g3-bg, rgba(255, 255, 255, 0.025)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.08)) !important;
  -webkit-backdrop-filter: var(--lgc-g3-backdrop, blur(6px) saturate(118%)) !important;
  backdrop-filter: var(--lgc-g3-backdrop, blur(6px) saturate(118%)) !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-testid="toggle-aux-sidebar"]:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.10)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.18)) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-testid="toggle-aux-sidebar"]:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

/* Sub-group visual rhythm inside Right Toolbar */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] > div:not(.agy-lgc-ctb-runway) {
  display: inline-flex !important;
  align-items: center !important;
  gap: 4px !important;
}

/* Uniform Icon Button Sizing (28x28px), Lightweight Tier 3 Glass Hover & Tactile Click Scale */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] button:not([data-testid="open-editor-empty"]):not([data-testid="app-update-button"]):not(.agy-lgc-ctb-toggle) {
  min-width: 28px !important;
  height: 28px !important;
  border-radius: 999px !important;
  background: transparent !important;
  border: 1px solid transparent !important;
  box-shadow: none !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] button:not([data-testid="open-editor-empty"]):not([data-testid="app-update-button"]):not(.agy-lgc-ctb-toggle) svg {
  width: 15px !important;
  height: 15px !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] button:not([data-testid="open-editor-empty"]):not([data-testid="app-update-button"]):not(.agy-lgc-ctb-toggle):hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.10)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] button:active,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] [role="button"]:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

/* Primary / Important Actions in Right Toolbar ("打开 IDE", "重启以更新 →") — Clear Visual Hierarchy */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] [data-testid="open-editor-empty"],
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] [data-testid="app-update-button"] {
  height: 26px !important;
  padding: 0 11px !important;
  border-radius: 999px !important;
  font-size: 12px !important;
  font-weight: 560 !important;
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.13)) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.24)) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  box-shadow: inset 0 1px 0.5px var(--lgc-g2-rim, rgba(255, 255, 255, 0.32)), 0 2px 8px -2px rgba(0, 0, 0, 0.28) !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] [data-testid="open-editor-empty"]:hover,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] [data-testid="app-update-button"]:hover {
  background: var(--lgc-sb-active-row-bg) !important;
  border-color: var(--lgc-g1-rim, rgba(255, 255, 255, 0.42)) !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] [data-browser-occluder="true"] hr,
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] [data-browser-occluder="true"] .border-b {
  border-color: var(--lgc-outer-hairline, rgba(255, 255, 255, 0.12)) !important;
  margin: 4px 6px !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > .agy-lgc-menubar-pill {
  position: fixed !important;
  z-index: 9010 !important;
  pointer-events: auto !important;
  -webkit-app-region: no-drag !important;
  app-region: no-drag !important;
  cursor: grab !important;
  border-radius: 999px !important;
  border: 1px solid var(--lgc-outer-hairline, rgba(255, 255, 255, 0.16)) !important;
  background-color: transparent !important;
  background-image:
    linear-gradient(
      180deg,
      var(--lgc-sb-bg-top, rgba(255, 255, 255, 0.12)) 0%,
      var(--lgc-sb-bg-mid, rgba(24, 25, 30, 0.36)) 48%,
      var(--lgc-sb-bg-bottom, rgba(24, 25, 30, 0.42)) 100%
    ),
    linear-gradient(
      180deg,
      var(--lgc-env-left, transparent) 0%,
      var(--lgc-env-center, transparent) 50%,
      var(--lgc-env-right, transparent) 100%
    ) !important;
  -webkit-backdrop-filter: var(--lgc-backdrop-filter, blur(24px) saturate(150%)) !important;
  backdrop-filter: var(--lgc-backdrop-filter, blur(24px) saturate(150%)) !important;
  box-shadow:
    0 8px 24px -6px rgba(0, 0, 0, 0.48),
    0 2px 6px rgba(0, 0, 0, 0.24),
    inset 0 1px 0.5px rgba(255, 255, 255, 0.30),
    inset 0 -0.5px 0.5px rgba(255, 255, 255, 0.10) !important;
  overflow: hidden !important;
  transform: var(--lgc-drag-transform, none) !important;
  transform-origin: center center !important;
  contain: layout style !important;
  transition: top 160ms ease, height 160ms ease, box-shadow var(--lgc-anim-fast, 140ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > .agy-lgc-menubar-pill:active {
  cursor: grabbing !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > .agy-lgc-menubar-pill > .agy-lgc-rim-layer {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  padding: 1px !important;
  pointer-events: none !important;
  z-index: 2 !important;
  background: linear-gradient(
    var(--lgc-drag-light-angle, var(--lgc-light-angle, 135deg)),
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.62)) 0%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.18)) var(--lgc-light-pos, 24%),
    var(--lgc-rim-dim, rgba(255, 255, 255, 0.04)) 56%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.16)) 86%,
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.48)) 100%
  ) !important;
  opacity: calc(0.85 + var(--lgc-drag-glow, 0) * 0.15) !important;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
}

html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > .agy-lgc-menubar-pill > .agy-lgc-light-layer {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  pointer-events: none !important;
  z-index: 1 !important;
  background:
    radial-gradient(
      140px circle at var(--lgc-mouse-x, 50%) var(--lgc-mouse-y, 35%),
      rgba(255, 255, 255, calc((0.12 + var(--lgc-drag-glow, 0) * 0.18) * var(--lgc-mouse-active, 0))) 0%,
      transparent 72%
    ),
    radial-gradient(
      100% 65% at 50% 0%,
      rgba(255, 255, 255, var(--lgc-ambient-alpha, 0.10)) 0%,
      transparent 70%
    ) !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] #ag-theme-tri-switch-host {
  margin-left: 0 !important;
  position: relative !important;
  z-index: 3 !important;
}

/* Vertical menu bar items inside the right-center Liquid Glass Capsule */
html[${DOM_IDS.attrActive}="1"] body .agy-shell [data-testid="title-menu-bar-item"],
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar-item"] {
  writing-mode: vertical-rl !important;
  text-orientation: mixed !important;
  width: 28px !important;
  min-width: 28px !important;
  height: auto !important;
  min-height: 36px !important;
  padding: 7px 3px !important;
  font-size: 12px !important;
  line-height: 1 !important;
  letter-spacing: 0.04em !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  white-space: nowrap !important;
  border-radius: 999px !important;
  border: 1px solid transparent !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  transition: background var(--lgc-anim-fast, 140ms) ease, border-color var(--lgc-anim-fast, 140ms) ease, box-shadow var(--lgc-anim-fast, 140ms) ease !important;
}

/* Top-Left 5-Icon Cluster Aligned Precisely with Floating Glass Sidebar Task List Below */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-sb-topbar="1"] {
  left: var(--lgc-sb-topbar-left, 17px) !important;
  top: var(--lgc-sb-topbar-top, 12px) !important;
  width: var(--lgc-sb-topbar-width, 226px) !important;
  height: 28px !important;
  display: flex !important;
  align-items: center !important;
  box-sizing: border-box !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-sb-topbar="1"] > div {
  width: 100% !important;
  padding: 0 2px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 0 !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-sb-topbar="1"] > div > div,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-sb-topbar="1"] > div > div > div {
  display: contents !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-sb-topbar="1"] button {
  width: 28px !important;
  min-width: 28px !important;
  height: 28px !important;
  padding: 0 !important;
  margin: 0 !important;
  border-radius: 999px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  flex: 0 0 28px !important;
  border: 1px solid transparent !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-sb-topbar="1"] button:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.10)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-sb-topbar="1"] button:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-sb-topbar="1"] [data-testid="app-icon-new-conversation-button"] svg {
  width: 18px !important;
  height: 18px !important;
}

html[${DOM_IDS.attrActive}="1"] body .agy-shell [data-testid="title-menu-bar-item"]:hover,
html[${DOM_IDS.attrActive}="1"] body .agy-shell [data-testid="title-menu-bar-item"][data-popup-open],
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar-item"]:hover,
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar-item"][data-popup-open] {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.14)) !important;
  background-color: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.14)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.22)) !important;
  box-shadow: inset 0 1px 0.5px rgba(255, 255, 255, 0.24) !important;
}

  /* Bottom Collapse ("收起") & Utility Buttons inside Sidebar */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarList}="1"] button:not([data-testid="sidebar-add-project-button"]):not([data-testid="customize-sidebar-button"]),
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] > div:last-child button,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] > div:last-child a {
  border-radius: 10px !important;
  border: 1px solid transparent !important;
  transition: background var(--lgc-anim-fast, 140ms) ease, border-color var(--lgc-anim-fast, 140ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarList}="1"] button:not([data-testid="sidebar-add-project-button"]):not([data-testid="customize-sidebar-button"]):hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] > div:last-child button:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] > div:last-child a:hover {
  background: var(--lgc-btn-bg-hover) !important;
  border-color: var(--lgc-btn-border) !important;
}

/* ==========================================================================
   Native Liquid Glass Sliding Capsule Lens (Left Taskbar & Top-Left Menu Bar)
   ========================================================================== */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarLens}="1"] [${DOM_IDS.attrSidebarList}="1"] {
  position: relative !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarLens}="1"] [${DOM_IDS.attrSidebarList}="1"] [data-testid="conversation-row-sidebar"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarLens}="1"] [${DOM_IDS.attrSidebarList}="1"] .agy-sidebar-row {
  position: relative !important;
  z-index: 3 !important;
  touch-action: pan-y;
}

/* When Native Sliding Lens is active, let the physical gliding glass lens be the sole active capsule (zero double-border!) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarLens}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"][data-selected="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarLens}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"][data-selected="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarLens}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] .agy-sidebar-row[data-selected="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarLens}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"].bg-background {
  background-color: transparent !important;
  background-image: none !important;
  border-color: transparent !important;
  box-shadow: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarLens}="1"] [data-testid="conversation-row-sidebar"][data-agy-lgc-lens-target="1"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarLens}="1"] .agy-sidebar-row[data-agy-lgc-lens-target="1"] {
  color: var(--lgc-text-color, #ffffff) !important;
  border-color: rgba(255, 255, 255, 0.22) !important;
}

/* Neutralize static hover pill on menu items when Menubar Liquid Lens glides across them */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrMenubarLens}="1"] body .agy-shell [data-testid="title-menu-bar-item"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrMenubarLens}="1"] body .agy-shell [data-testid="title-menu-bar-item"][data-popup-open],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrMenubarLens}="1"] body [data-testid="title-menu-bar-item"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrMenubarLens}="1"] body [data-testid="title-menu-bar-item"][data-popup-open] {
  background: transparent !important;
  border-color: transparent !important;
  box-shadow: none !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrMenubarLens}="1"] [data-testid="title-menu-bar-item"][data-agy-lgc-lens-target="1"] {
  color: var(--lgc-text-color, #ffffff) !important;
}

/* Sliding Liquid Glass Lens Element (shared by Left Taskbar & Top-Left Menu Bar) */
html[${DOM_IDS.attrActive}="1"] .agy-lgc-native-lens {
  position: absolute !important;
  top: 0 !important;
  left: 0 !important;
  pointer-events: none !important;
  z-index: 2 !important;
  border-radius: 11px !important;
  background-color: transparent !important;
  background-image: var(--lgc-sb-active-row-bg) !important;
  box-shadow: var(--lgc-sb-active-row-shadow) !important;
  transform-origin: center center !important;
  backface-visibility: hidden !important;
  contain: layout style !important;
}

/* Shadow-DOM Host wrapper for Native Liquid Lens: zero Light-DOM style mutations during 165Hz spring glide */
html[${DOM_IDS.attrActive}="1"] .agy-lgc-native-lens[data-agy-lgc-shadow-lens="1"] {
  inset: 0 !important;
  width: auto !important;
  height: auto !important;
  border-radius: 0 !important;
  background: none !important;
  background-color: transparent !important;
  background-image: none !important;
  box-shadow: none !important;
  overflow: visible !important;
  contain: layout style !important;
}

html[${DOM_IDS.attrActive}="1"] .agy-lgc-native-lens[data-axis="horizontal"] {
  border-radius: 999px !important;
  z-index: 2 !important;
}

html[${DOM_IDS.attrActive}="1"] .agy-lgc-native-lens[data-dragging="1"] {
  will-change: transform, width, height !important;
  box-shadow:
    0 12px 28px -8px rgba(0, 0, 0, 0.56),
    inset 0 1.2px 1px rgba(255, 255, 255, 0.52),
    inset 0 -0.5px 0.6px rgba(255, 255, 255, 0.14) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}="light"] .agy-lgc-native-lens[data-dragging="1"] {
  box-shadow:
    0 10px 24px -8px rgba(15, 23, 42, 0.22),
    inset 0 1.2px 1px #ffffff !important;
}

html[${DOM_IDS.attrActive}="1"] .agy-lgc-native-lens-rim {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  padding: 1px !important;
  pointer-events: none !important;
  background: linear-gradient(
    var(--lgc-lens-angle, 135deg),
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.66)) 0%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.18)) 28%,
    var(--lgc-rim-dim, rgba(255, 255, 255, 0.04)) 55%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.18)) 85%,
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.52)) 100%
  ) !important;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
}

html[${DOM_IDS.attrActive}="1"] .agy-lgc-native-lens-spot {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  pointer-events: none !important;
  background: radial-gradient(
    130px circle at var(--lgc-lens-spot-x, 50%) var(--lgc-lens-spot-y, 30%),
    rgba(255, 255, 255, var(--lgc-lens-spot-alpha, 0.16)) 0%,
    transparent 70%
  ) !important;
}

/* Adjacent Capsule Liquid Fusion Bridge */
html[${DOM_IDS.attrActive}="1"] .agy-lgc-native-bridge {
  position: absolute !important;
  top: 0 !important;
  left: 0 !important;
  pointer-events: none !important;
  z-index: 1 !important;
  border-radius: 999px !important;
  opacity: 0;
  background: radial-gradient(ellipse at center, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0.05) 70%, transparent 100%) !important;
  filter: blur(5px) !important;
  contain: layout style !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}="light"] .agy-lgc-native-bridge {
  background: radial-gradient(ellipse at center, rgba(255, 255, 255, 0.72) 0%, rgba(15, 23, 42, 0.08) 70%, transparent 100%) !important;
}

/* ==========================================================================
   Antigravity Settings Modal — Unified 3-Tier Liquid Glass & Animation System
   Tier 1 (G1): Outer Floating Settings Sheet, Active Sliding Nav Lens,
                Active Segmented Pill, Selected Mode Radio Card, Focused Inputs
   Tier 2 (G2): Settings Sidebar Rail, Setting Group Cards (.agy-card),
                Floating Select Popups & Nested Dialogs
   Tier 3 (G3): Regular Buttons, Select Triggers, Segmented Track Wells,
                Unselected Radios, Inactive Nav Items, Idle Inputs, Keycaps
   ========================================================================== */

/* Keep right-center vertical menubar safely beneath open Settings modal backdrop (scoped directly to titlebar nodes — zero <html> churn!) */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-titlebar-row="1"][data-agy-lgc-settings-open="1"],
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"][data-agy-lgc-settings-open="1"] > .agy-lgc-menubar-pill {
  z-index: 4900 !important;
}
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"][data-agy-lgc-settings-open="1"] > [data-agy-lgc-menubar-slot="1"] {
  z-index: 4910 !important;
}

@keyframes agy-lgc-settings-backdrop-in {
  0% { opacity: 0; }
  100% { opacity: 1; }
}

@keyframes agy-lgc-settings-modal-in {
  0% {
    opacity: 0;
    transform: translate3d(0, 12px, 0) scale(0.968);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}

@keyframes agy-lgc-settings-pane-in {
  0% {
    opacity: 0;
    transform: translate3d(0, 8px, 0);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

@keyframes agy-lgc-settings-pane-in-b {
  0% {
    opacity: 0;
    transform: translate3d(0, 8px, 0);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

@keyframes agy-lgc-settings-card-in {
  0% {
    opacity: 0;
    transform: translate3d(0, 10px, 0) scale(0.992);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}

@keyframes agy-lgc-settings-card-in-b {
  0% {
    opacity: 0;
    transform: translate3d(0, 10px, 0) scale(0.992);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}
`;
  if (includeSettings) out += `
/* Soft Atmospheric Backdrop Scrim (lets live wallpaper / app glow subtly behind glass sheet) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-agy-lgc-settings-backdrop="1"] {
  background-color: rgba(6, 7, 11, 0.34) !important;
  -webkit-backdrop-filter: blur(6px) saturate(118%) !important;
  backdrop-filter: blur(6px) saturate(118%) !important;
  animation: agy-lgc-settings-backdrop-in var(--lgc-anim-panel, 300ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}="light"] body [data-base-ui-portal] [data-agy-lgc-settings-backdrop="1"] {
  background-color: rgba(15, 23, 42, 0.16) !important;
}

/* TIER 1 (G1): Floating Settings Window Container (SVG dynamic refraction + Fresnel rim + dynamic ambient light) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="dialog"].agy-dialog.settings-modal-container,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .agy-dialog.settings-modal-container {
  position: relative !important;
  background-color: transparent !important;
  background-image:
    var(--lgc-g1-bg),
    linear-gradient(
      125deg,
      var(--lgc-env-left, transparent) 0%,
      var(--lgc-env-center, transparent) 50%,
      var(--lgc-env-right, transparent) 100%
    ) !important;
  -webkit-backdrop-filter: var(--lgc-g1-backdrop, blur(24px) saturate(150%)) !important;
  backdrop-filter: var(--lgc-g1-backdrop, blur(24px) saturate(150%)) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.22)) !important;
  border-radius: var(--lgc-g1-radius, 22px) !important;
  box-shadow: var(--lgc-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  overflow: hidden !important;
  isolation: isolate !important;
  animation: agy-lgc-settings-modal-in var(--lgc-anim-panel, 320ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

/* Strip opaque Obsidian/Host pseudo-overlays on Settings Dialog */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .agy-dialog.settings-modal-container::before {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  opacity: 0 !important;
}

/* Optical Specular Rim & Dynamic Pointer Light inside Settings Modal (leaf containment prevents 1000+ child recalcs!) */
html[${DOM_IDS.attrActive}="1"] .settings-modal-container > .agy-lgc-light-layer {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  pointer-events: none !important;
  contain: strict !important;
  z-index: 1 !important;
  background:
    radial-gradient(
      420px circle at var(--lgc-mouse-x, 50%) var(--lgc-mouse-y, 20%),
      rgba(255, 255, 255, calc(var(--lgc-mouse-glow-alpha, 0.10) * var(--lgc-mouse-active, 0) * 0.72)) 0%,
      transparent 70%
    ),
    radial-gradient(
      95% 45% at 50% 0%,
      rgba(255, 255, 255, calc(var(--lgc-ambient-alpha, 0.10) * 0.75)) 0%,
      transparent 72%
    ) !important;
}

/* When light layer renders via Shadow DOM inner node, suppress outer background to prevent double-paint while keeping 0 Light DOM mutations on hover */
html[${DOM_IDS.attrActive}="1"] .settings-modal-container > .agy-lgc-light-layer[data-agy-lgc-shadow-light="1"] {
  background: none !important;
}

html[${DOM_IDS.attrActive}="1"] .settings-modal-container > .agy-lgc-rim-layer {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  padding: 1px !important;
  pointer-events: none !important;
  contain: strict !important;
  z-index: 40 !important;
  background: linear-gradient(
    var(--lgc-light-angle, 135deg),
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.56)) 0%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.16)) var(--lgc-light-pos, 24%),
    var(--lgc-rim-dim, rgba(255, 255, 255, 0.04)) 56%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.14)) 86%,
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.44)) 100%
  ) !important;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0) !important;
  -webkit-mask-composite: xor !important;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0) !important;
  mask-composite: exclude !important;
}

/* Keep modal content cleanly above the ambient light layer without disturbing absolute Close button */
html[${DOM_IDS.attrActive}="1"] .settings-modal-container > :not(.agy-lgc-light-layer):not(.agy-lgc-rim-layer):not(.absolute):not(button) {
  position: relative;
  z-index: 2;
}

/* Transparent Pass-Through Canvas inside Settings so Tier-1 backdrop shines cleanly */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container .bg-background,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-agy-lgc-settings-canvas="1"] {
  background-color: transparent !important;
  background-image: none !important;
}

/* TIER 1 Floating Circular Close Capsule inside Settings (locale-agnostic: works for "Close", "关闭", etc.) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container > button.agy-button-icon-lg,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container > button.absolute,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container > button[aria-label="Close"] {
  position: absolute !important;
  top: 14px !important;
  right: 14px !important;
  z-index: 45 !important;
  border-radius: 999px !important;
  background: var(--lgc-g3-bg, rgba(255, 255, 255, 0.05)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  box-shadow: var(--lgc-g3-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container > button.agy-button-icon-lg:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container > button.absolute:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container > button[aria-label="Close"]:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.14)) !important;
  border-color: var(--lgc-g1-border, rgba(255, 255, 255, 0.28)) !important;
  box-shadow: var(--lgc-g3-shadow), inset 0 1px 0.5px var(--lgc-g1-rim, rgba(255, 255, 255, 0.36)) !important;
  transform: scale(1.06) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container > button.agy-button-icon-lg:active,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container > button.absolute:active,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container > button[aria-label="Close"]:active {
  transform: scale(var(--lgc-press-scale, 0.94)) !important;
}

/* Strip opaque dark wrapper divs behind Settings sidebar so real blurred wallpaper shines through! */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) [data-agy-lgc-settings-sb-wrap="1"] {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
}

/* TIER 2 (G2): Settings Left Navigation Sidebar — Translucent Smoked Liquid Glass Rail
   Visibly transmits live blurred wallpaper while preserving crisp Tier-2 vs Tier-1 split-pane contrast against the right pane */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) [data-testid="settings-sidebar"] {
  contain: layout paint style !important;
  background-color: transparent !important;
  background-image: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.065) 0%,
    rgba(14, 16, 22, 0.24) 46%,
    rgba(10, 12, 18, 0.32) 100%
  ) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(17px) saturate(140%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(17px) saturate(140%)) !important;
  border-right: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.16)) !important;
  box-shadow:
    inset -1px 0 0 rgba(255, 255, 255, 0.09),
    inset 0 1px 0.6px rgba(255, 255, 255, 0.22) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}="light"] body :is(#agy-lgc-sp, .settings-modal-container) [data-testid="settings-sidebar"] {
  background-image: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.50) 0%,
    rgba(235, 240, 248, 0.36) 100%
  ) !important;
  box-shadow:
    inset -1px 0 0 rgba(255, 255, 255, 0.72),
    inset 0 1px 0.6px rgba(255, 255, 255, 0.90) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-testid="settings-sidebar"] > div:last-child {
  border-top-color: var(--lgc-outer-hairline, rgba(255, 255, 255, 0.12)) !important;
}

/* Settings Nav List holding Draggable Vertical Liquid Lens */
html[${DOM_IDS.attrActive}="1"] .settings-modal-container [data-agy-lgc-settings-nav-list="1"] {
  position: relative !important;
}

/* TIER 3 (G3): Inactive Settings Sidebar Nav Items (including host-injected custom Settings tabs) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-testid="settings-sidebar"] button[data-testid^="settings-nav-item-"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-testid="settings-sidebar"] button[id^="ag-cm-host-settings-"] {
  position: relative !important;
  z-index: 3 !important;
  border-radius: 10px !important;
  border: 1px solid transparent !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  background-color: transparent !important;
  background-image: none !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-testid="settings-sidebar"] button[data-testid^="settings-nav-item-"]:not(.bg-sidebar-secondary):hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-testid="settings-sidebar"] button[id^="ag-cm-host-settings-"][data-active="false"]:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.08)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.10)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-testid="settings-sidebar"] button[data-testid^="settings-nav-item-"]:active,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-testid="settings-sidebar"] button[id^="ag-cm-host-settings-"]:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

/* When Settings Nav Liquid Lens is active, let the physical gliding Tier-1 lens render the sole active capsule in the upper list */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-agy-lgc-settings-nav-list="1"][data-agy-lgc-settings-lens="1"] button[data-testid^="settings-nav-item-"].bg-sidebar-secondary,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-agy-lgc-settings-nav-list="1"][data-agy-lgc-settings-lens="1"] button[id^="ag-cm-host-settings-"][data-active="true"] {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  border-color: transparent !important;
  box-shadow: none !important;
  font-weight: 560 !important;
}

/* Fallback / Footer Account Active Item (outside scrollable upper lens track) -> Matching Tier-1 Active Glass Capsule */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-testid="settings-sidebar"] > div:last-child button[data-testid^="settings-nav-item-"].bg-sidebar-secondary,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-agy-lgc-settings-nav-list="1"]:not([data-agy-lgc-settings-lens="1"]) button[data-testid^="settings-nav-item-"].bg-sidebar-secondary {
  background-color: transparent !important;
  background-image: var(--lgc-sb-active-row-bg) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.22)) !important;
  box-shadow: var(--lgc-sb-active-row-shadow) !important;
  font-weight: 560 !important;
}

/* Hide upper nav lens smoothly when bottom Account tab is active */
html[${DOM_IDS.attrActive}="1"] .settings-modal-container [data-agy-lgc-settings-nav-list="1"][data-agy-lgc-lens-hidden="1"] > .agy-lgc-native-lens,
html[${DOM_IDS.attrActive}="1"] .settings-modal-container [data-agy-lgc-settings-nav-list="1"][data-agy-lgc-lens-hidden="1"] > .agy-lgc-native-bridge {
  opacity: 0 !important;
  transition: opacity var(--lgc-anim-fast, 165ms) ease !important;
}

/* TIER 2 (G2): Setting Group Cards & Quota/Plan Cards (.agy-card)
   Note: .settings-modal-container is already an isolated Tier-1 Backdrop Root (isolation: isolate + blur(24px)),
   so omitting redundant per-card GPU backdrop-filter eliminates 50+ offscreen RenderPasses on tab switch with 0 visual change! */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container .agy-card {
  contain: layout style !important;
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.16)) !important;
  border-radius: min(var(--lgc-g2-radius, 16px), 16px) !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  transition:
    border-color var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container .agy-card:hover {
  border-color: var(--lgc-g1-border, rgba(255, 255, 255, 0.24)) !important;
}

/* Hairline inner row dividers inside .agy-card */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container .agy-card > div + div {
  border-top-color: var(--lgc-outer-hairline, rgba(255, 255, 255, 0.10)) !important;
}

/* Subtle Tier-3 row hover tint inside setting cards (no per-row backdrop-filter so long lists scroll at 60fps) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container .agy-card > div {
  transition: background-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container .agy-card > div:hover {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.035)) !important;
}

/* TIER 3 (G3) -> TIER 1 (G1) on Active: Mode Selection Radio Cards (Knowledge Work / Software Engineering) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [role="radio"] {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.038)) !important;
  background-image: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.10)) !important;
  border-radius: 14px !important;
  box-shadow: var(--lgc-g3-shadow) !important;
  transition:
    background var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [role="radio"]:hover {
  background-color: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.095)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.20)) !important;
  transform: translate3d(0, var(--lgc-hover-lift, -1.5px), 0) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [role="radio"]:active {
  transform: scale(var(--lgc-press-scale, 0.975)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [role="radio"][aria-checked="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [role="radio"][data-checked] {
  background-color: transparent !important;
  background-image: var(--lgc-sb-active-row-bg) !important;
  border: 1px solid var(--lgc-g1-rim, rgba(255, 255, 255, 0.42)) !important;
  box-shadow: var(--lgc-sb-active-row-shadow), 0 0 0 1px var(--lgc-g1-border, rgba(255, 255, 255, 0.22)) !important;
  --tw-ring-shadow: 0 0 #0000 !important;
}

/* TIER 3 (G3) Track Well + TIER 1 (G1) Sliding Glass Pill: Segmented Controls ([data-slot="toggle-group"]) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) [data-slot="toggle-group"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body[data-agy-theme] :is(#agy-lgc-sp, .settings-modal-container) [data-slot="toggle-group"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body[data-agy-theme].dark :is(#agy-lgc-sp, .settings-modal-container) [data-slot="toggle-group"] {
  position: relative !important;
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.038)) !important;
  background-image: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.11)) !important;
  border-radius: 10px !important;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.16), inset 0 -0.5px 0 rgba(255, 255, 255, 0.08) !important;
  overflow: hidden !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) [data-slot="toggle-group"] > .agy-lgc-seg-pill {
  position: absolute !important;
  top: 2px !important;
  left: 0 !important;
  height: calc(100% - 4px) !important;
  border-radius: 7px !important;
  pointer-events: none !important;
  z-index: 1 !important;
  background-color: transparent !important;
  background-image: var(--lgc-sb-active-row-bg) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.24)) !important;
  box-shadow: var(--lgc-sb-active-row-shadow) !important;
  contain: layout style !important;
  transition:
    transform var(--lgc-anim-micro, 220ms) var(--lgc-ease-spring, cubic-bezier(0.22, 1.08, 0.36, 1)),
    width var(--lgc-anim-micro, 220ms) var(--lgc-ease-spring, cubic-bezier(0.22, 1.08, 0.36, 1)),
    opacity var(--lgc-anim-fast, 165ms) ease !important;
}

/* Beat ID-specificity third-party :is(..., #ag-cs-settings-sec ...) pressed-button dark fill so sliding Tier-1 glass pill shines through */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) [data-slot="toggle-group"] > button,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) [data-slot="toggle-group"] > button[data-pressed],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) [data-slot="toggle-group"] > button[aria-pressed="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body[data-agy-theme].dark :is(#agy-lgc-sp, .settings-modal-container) [data-slot="toggle-group"] > button[data-pressed] {
  position: relative !important;
  z-index: 2 !important;
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  box-shadow: none !important;
  border-radius: 7px !important;
  transition: color var(--lgc-anim-fast, 165ms) ease, transform var(--lgc-anim-fast, 165ms) ease !important;
}

/* Fallback active style if a toggle-group does not yet have its sliding pill mounted */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-slot="toggle-group"]:not([data-agy-lgc-seg="1"]) button[aria-pressed="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-slot="toggle-group"]:not([data-agy-lgc-seg="1"]) button[data-pressed] {
  background-image: var(--lgc-sb-active-row-bg) !important;
  box-shadow: var(--lgc-sb-active-row-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-slot="toggle-group"] button[aria-pressed="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-slot="toggle-group"] button[data-pressed] {
  color: var(--lgc-text-color, #ffffff) !important;
  font-weight: 560 !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-slot="toggle-group"] button:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

/* TIER 3 (G3): Select Dropdown Triggers (.agy-select-trigger) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="combobox"].agy-select-trigger,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container .agy-select-trigger {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.04)) !important;
  background-image: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.12)) !important;
  border-radius: var(--lgc-g3-radius, 10px) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="combobox"].agy-select-trigger:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container .agy-select-trigger:hover {
  background-color: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.11)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.22)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="combobox"].agy-select-trigger[data-popup-open],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="combobox"].agy-select-trigger[aria-expanded="true"] {
  background-image: var(--lgc-sb-active-row-bg) !important;
  border-color: var(--lgc-g1-border, rgba(255, 255, 255, 0.28)) !important;
  box-shadow: var(--lgc-sb-active-row-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="combobox"].agy-select-trigger:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

/* TIER 3 (G3): Regular & Secondary Action Buttons inside Settings */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button.agy-button:not(.agy-button-icon-lg):not(.absolute):not([aria-label="Close"]):not([data-testid="delete-all-user-data-button"]):not(.bg-red-500):not(.bg-destructive) {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.04)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.11)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button.agy-button:not(.agy-button-icon-lg):not(.absolute):not([aria-label="Close"]):not([data-testid="delete-all-user-data-button"]):not(.bg-red-500):not(.bg-destructive):hover {
  background-color: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.12)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.22)) !important;
  box-shadow: var(--lgc-g3-shadow), inset 0 1px 0.5px var(--lgc-g2-rim, rgba(255, 255, 255, 0.28)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button.agy-button:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

/* Destructive Liquid Glass Buttons ("Delete All Data") — unmistakable semantic red tint + glass depth */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[data-testid="delete-all-user-data-button"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button.agy-button.bg-red-500,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button.agy-button.bg-destructive {
  background-color: rgba(224, 72, 72, 0.34) !important;
  background-image: linear-gradient(180deg, rgba(255, 132, 132, 0.28) 0%, rgba(212, 54, 54, 0.38) 100%) !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  border: 1px solid rgba(255, 148, 148, 0.42) !important;
  box-shadow: 0 4px 14px -4px rgba(220, 48, 48, 0.42), inset 0 1px 0.5px rgba(255, 210, 210, 0.44) !important;
  color: #ffffff !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[data-testid="delete-all-user-data-button"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button.agy-button.bg-red-500:hover {
  background-color: rgba(232, 76, 76, 0.50) !important;
  border-color: rgba(255, 172, 172, 0.62) !important;
  box-shadow: 0 6px 18px -4px rgba(224, 56, 56, 0.55), inset 0 1px 0.5px rgba(255, 224, 224, 0.56) !important;
}

/* Toggle Switches inside Settings — Tier 3 Idle Track / Luminous Tier-1 Glass Active State + Spring Thumb */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="switch"] {
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.24), inset 0 -0.5px 0 rgba(255, 255, 255, 0.08) !important;
  transition:
    background-color var(--lgc-anim-micro, 220ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-micro, 220ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-micro, 220ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="switch"][aria-checked="false"] {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.08)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="switch"][aria-checked="true"] {
  background-color: rgba(102, 162, 255, 0.58) !important;
  background-image: linear-gradient(180deg, rgba(164, 204, 255, 0.36) 0%, rgba(88, 148, 250, 0.56) 100%) !important;
  border-color: rgba(186, 218, 255, 0.54) !important;
  box-shadow:
    0 2px 12px -2px rgba(96, 156, 255, 0.45),
    inset 0 1px 0.6px rgba(255, 255, 255, 0.48) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="switch"] > span {
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.32), inset 0 1px 0.5px rgba(255, 255, 255, 0.95) !important;
  transition: transform var(--lgc-anim-micro, 220ms) var(--lgc-ease-spring, cubic-bezier(0.22, 1.08, 0.36, 1)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="switch"]:active {
  transform: scale(0.96) !important;
}

/* Search & Text Inputs inside Settings — Tier 3 Idle -> Tier 1 Rim Light Boost on Focus */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-agy-lgc-settings-search="1"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container input[type="text"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container input[type="search"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container input:not([type]),
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container textarea {
  border-radius: 10px !important;
  transition:
    background var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) [data-agy-lgc-settings-search="1"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) input.bg-muted,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) input.bg-secondary,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) textarea {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.04)) !important;
  background-image: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.12)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) [data-agy-lgc-settings-search="1"]:focus-within,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) input.bg-muted:focus,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) input.bg-secondary:focus,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) textarea:focus {
  background-color: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.09)) !important;
  border-color: var(--lgc-g1-rim, rgba(255, 255, 255, 0.42)) !important;
  box-shadow: var(--lgc-shadow-focus) !important;
}

/* Shortcut Keycaps (kbd) — Tier 3 Tactile Glass Chips */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container kbd {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.05)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.13)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
  border-radius: 7px !important;
}

/* Nested Sub-Dialogs opened from inside Settings (e.g., Voice / Rules Editor) -> Tier 2 Glass */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="dialog"].agy-dialog:not(.settings-modal-container) {
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.18)) !important;
  border-radius: var(--lgc-g2-radius, 18px) !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  animation: agy-lgc-settings-modal-in var(--lgc-anim-micro, 240ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

/* Smooth Tab-Switch Pane Glide & Staggered Card Cascade Animation (dual A/B keyframes avoid forced sync offsetWidth reflow!) */
html[${DOM_IDS.attrActive}="1"] .settings-modal-container .agy-lgc-settings-pane-enter {
  animation: agy-lgc-settings-pane-in var(--lgc-anim-panel, 280ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}
html[${DOM_IDS.attrActive}="1"] .settings-modal-container .agy-lgc-settings-pane-enter-b {
  animation: agy-lgc-settings-pane-in-b var(--lgc-anim-panel, 280ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

html[${DOM_IDS.attrActive}="1"] .settings-modal-container .agy-lgc-settings-card-enter {
  animation: agy-lgc-settings-card-in var(--lgc-anim-panel, 280ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
  animation-delay: calc(var(--lgc-card-i, 0) * 28ms) !important;
}
html[${DOM_IDS.attrActive}="1"] .settings-modal-container .agy-lgc-settings-card-enter-b {
  animation: agy-lgc-settings-card-in-b var(--lgc-anim-panel, 280ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
  animation-delay: calc(var(--lgc-card-i, 0) * 28ms) !important;
}

/* Reduced Motion Respect across Settings Modal & Global Surfaces (explicit targets — zero '*' bucket!) */
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] .settings-modal-container,
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] .settings-modal-container .agy-lgc-settings-pane-enter,
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] .settings-modal-container .agy-lgc-settings-pane-enter-b,
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] .settings-modal-container .agy-lgc-settings-card-enter,
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] .settings-modal-container .agy-lgc-settings-card-enter-b,
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] [data-agy-lgc-settings-backdrop="1"],
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] [data-base-ui-portal] .agy-overlay,
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] [data-testid="fastpick"],
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] [data-testid="toast-notification"],
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] .agy-toast {
  animation-duration: 0.01ms !important;
  animation-delay: 0ms !important;
  transition-duration: 0.01ms !important;
}
`;
  if (includeGlobal) out += `
/* ==========================================================================
   GLOBAL ANTIGRAVITY LIQUID GLASS SUITE (MODULES 1 - 5)
   Covers 100% of Antigravity UI surfaces & GPU-composited Apple animations:
   1. Ambient Atmospheric Depth Backdrop & Transparent Shell Pass-Through
   2. Conversation Stream (User Bubbles, Step Plans, Tool/Thinking Collapsibles,
      Code Blocks, Markdown Tables, Callouts, Artifact & Action Cards, Scrollbars)
   3. Global Modals, Command Palette (FastPick / Spotlight), Popovers, Model &
      Permission Panels, Context Menus, Hover Cards, Tooltips, Toasts & Voice Dock
   4. Workbench Panes (Right Aux Split Pane, Overview / Swarm Panel, Browser
      Omnibox Chrome, PDF Floating Toolbar & Bottom Terminal Header)
   5. Secondary Pages (Plugins / Customizations Marketplace, Automations,
      Running / Feeds Views, Home Screen & Global Sliding Segmented Pills)
   ========================================================================== */

@keyframes agy-lgc-popover-bloom {
  0% {
    opacity: 0;
    transform: translate3d(0, -4px, 0) scale(0.968);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}

@keyframes agy-lgc-toast-in {
  0% {
    opacity: 0;
    transform: translate3d(0, 14px, 0) scale(0.96);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}

@keyframes agy-lgc-sheet-up {
  0% {
    opacity: 0;
    transform: translate3d(0, 22px, 0);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

/* --------------------------------------------------------------------------
   MODULE 1: Global Atmospheric Depth Canvas & Shell Pass-Through
   Provides out-of-the-box optical depth when used standalone on GitHub, and
   yields seamlessly when Wallpaper Engine (data-agy-we-active="1") is active.
   -------------------------------------------------------------------------- */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"]:not([data-agy-we-active="1"]) body {
  background-color: #0b0d13 !important;
  background-image:
    radial-gradient(68% 54% at 16% 12%, rgba(94, 128, 214, 0.14) 0%, transparent 72%),
    radial-gradient(62% 50% at 86% 18%, rgba(142, 118, 212, 0.11) 0%, transparent 70%),
    radial-gradient(75% 58% at 52% 92%, rgba(64, 138, 178, 0.10) 0%, transparent 74%),
    linear-gradient(180deg, #0e1118 0%, #090b10 100%) !important;
  background-attachment: fixed !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"][${DOM_IDS.attrTheme}="light"]:not([data-agy-we-active="1"]) body {
  background-color: #eef2f8 !important;
  background-image:
    radial-gradient(68% 54% at 14% 10%, rgba(132, 168, 248, 0.20) 0%, transparent 72%),
    radial-gradient(60% 48% at 88% 16%, rgba(186, 164, 246, 0.16) 0%, transparent 70%),
    radial-gradient(72% 56% at 50% 94%, rgba(140, 206, 232, 0.16) 0%, transparent 74%),
    linear-gradient(180deg, #f5f7fc 0%, #e9eef7 100%) !important;
  background-attachment: fixed !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"]:not([data-agy-we-active="1"]) #root,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"]:not([data-agy-we-active="1"]) .agy-shell:not(.browser-hole-ancestor),
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"]:not([data-agy-we-active="1"]) .agy-inset-shell:not(.browser-hole-ancestor),
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"] [data-testid="conversation-view"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"] [data-testid="autoscroll-viewport"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"] [data-testid="bundles-page"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"] [data-testid="page-container"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"] [data-testid="running-page"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"] [data-testid="feeds-view"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"] [data-testid="sidecars-view"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"] [data-testid="workspace-customizations-view"] {
  background-color: transparent !important;
}

/* --------------------------------------------------------------------------
   MODULE 2: Conversation Stream — Bubbles, Plans, Collapsibles, Code & Cards
   Zero per-item backdrop-filter inside scrolling chat for locked 165 FPS!
   -------------------------------------------------------------------------- */

/* Neutralize outer 1px wrapper frame around user message bubbles so glass bevel is crisp */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .agy-user-bubble-frame {
  background: transparent !important;
  background-color: transparent !important;
  padding: 0 !important;
}

/* User & Teammate Message Bubbles — Luminous Tier-2 Apple Liquid Glass */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="user-message-bubble"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .agy-user-bubble,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="teammate-message-bubble"] {
  contain: layout style !important;
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.18)) !important;
  border-radius: 18px !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  transition:
    border-color var(--lgc-anim-micro, 200ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-micro, 200ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-micro, 200ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="user-message-bubble"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .agy-user-bubble:hover {
  border-color: var(--lgc-g1-border, rgba(255, 255, 255, 0.28)) !important;
}

/* Attachment, Context, Mention & Document Micro-Pills inside Messages & Composer */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="user-message-document-chip"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="attached-context-pill"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="chat-composer-attachment"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="input-attachment"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="chat-mention-chip"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="entity-pill"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="session-ref-pill"] {
  background: var(--lgc-g3-bg, rgba(255, 255, 255, 0.06)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
  border-radius: 10px !important;
  transition:
    background var(--lgc-anim-fast, 160ms) ease,
    border-color var(--lgc-anim-fast, 160ms) ease,
    transform var(--lgc-anim-fast, 160ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="attached-context-pill"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="user-message-document-chip"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="session-ref-pill"]:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.12)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.22)) !important;
}

/* Message Hover Action Buttons (Copy, Edit, Revert, More) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="user-message-actions"] button,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="bubble-floating-actions"] button,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="session-message-hover-actions"] button {
  border-radius: 8px !important;
  border: 1px solid transparent !important;
  transition:
    background var(--lgc-anim-fast, 150ms) ease,
    border-color var(--lgc-anim-fast, 150ms) ease,
    transform var(--lgc-anim-fast, 150ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="user-message-actions"] button:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="bubble-floating-actions"] button:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="session-message-hover-actions"] button:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.10)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="user-message-actions"] button:active,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="bubble-floating-actions"] button:active {
  transform: scale(var(--lgc-press-scale, 0.95)) !important;
}

/* Live Step Checklist Card ([data-testid="step-plan"]) & Step Plan Chips */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="step-plan"] {
  contain: layout style !important;
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.17)) !important;
  border-radius: 15px !important;
  box-shadow: var(--lgc-g2-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="step-plan-chip"] {
  border-radius: 999px !important;
  padding: 2px 8px !important;
  background: var(--lgc-g3-bg, rgba(255, 255, 255, 0.05)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.12)) !important;
  transition: background var(--lgc-anim-fast, 160ms) ease, border-color var(--lgc-anim-fast, 160ms) ease, transform var(--lgc-anim-fast, 160ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="step-plan-chip"]:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.11)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.22)) !important;
}

/* Tool Groups, Thinking & Worked-For Collapsible Triggers */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="tool-group-collapsible"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="thinking-collapsible-trigger"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="worked-for-collapsible"] {
  border-radius: 10px !important;
  border: 1px solid transparent !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="tool-group-collapsible"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="thinking-collapsible-trigger"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="worked-for-collapsible"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="tool-group-collapsible"][aria-expanded="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="thinking-collapsible-trigger"][aria-expanded="true"] {
  background: var(--lgc-g3-bg, rgba(255, 255, 255, 0.048)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.11)) !important;
  box-shadow: inset 0 1px 0.5px rgba(255, 255, 255, 0.12) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="tool-group-collapsible"]:active,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="thinking-collapsible-trigger"]:active,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="worked-for-collapsible"]:active {
  transform: scale(0.988) !important;
}

/* Conversation Code Blocks (<pre>), Markdown Tables (.agy-md-table), Inline Code & Callouts */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="conversation-view"] pre {
  contain: layout style !important;
  background-color: rgba(12, 14, 20, 0.52) !important;
  background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.035) 0%, rgba(10, 12, 18, 0.18) 100%) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.12)) !important;
  border-radius: 13px !important;
  box-shadow: inset 0 1px 0.5px rgba(255, 255, 255, 0.14), 0 6px 20px -10px rgba(0, 0, 0, 0.36) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}="light"] body [data-testid="conversation-view"] pre {
  background-color: rgba(255, 255, 255, 0.68) !important;
  background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.86) 0%, rgba(238, 242, 250, 0.54) 100%) !important;
  border-color: rgba(15, 23, 42, 0.10) !important;
  box-shadow: inset 0 1px 0.5px #ffffff, 0 6px 18px -10px rgba(15, 23, 42, 0.10) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="conversation-view"] :not(pre) > code {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.065)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.11)) !important;
  border-radius: 6px !important;
  padding: 1px 5px !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .agy-md-table {
  contain: layout style !important;
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.15)) !important;
  border-radius: 13px !important;
  box-shadow: var(--lgc-g2-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .agy-md-table thead th {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.055)) !important;
  border-bottom: 1px solid var(--lgc-outer-hairline, rgba(255, 255, 255, 0.12)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .agy-md-table tbody tr {
  transition: background-color 140ms ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .agy-md-table tbody tr:hover {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.04)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="markdown-table-menu"] {
  background: var(--lgc-g2-bg) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.18)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="conversation-view"] blockquote,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .agy-callout {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.038)) !important;
  border-radius: 11px !important;
  padding: 8px 14px !important;
  box-shadow: inset 0 1px 0.5px rgba(255, 255, 255, 0.10) !important;
}

/* Artifact Cards, Changed-Files Strips, Inline Permission, Ask-Question & Credential Cards */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="artifact-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .artifact-card,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="bubble-artifact-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="changed-files-card-header"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="inline-permission-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="inline-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="chat-credential-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="interaction-takeover-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="queued-messages-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="session-ref-card"] {
  contain: layout style !important;
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.16)) !important;
  border-radius: 15px !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  transition:
    border-color var(--lgc-anim-micro, 200ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-micro, 200ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-micro, 200ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="artifact-card"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="bubble-artifact-card"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="changed-files-card-header"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="session-ref-card"]:hover {
  border-color: var(--lgc-g1-border, rgba(255, 255, 255, 0.28)) !important;
  transform: translate3d(0, -1.5px, 0) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="artifact-card"]:active,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="bubble-artifact-card"]:active {
  transform: scale(0.986) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="ask-question-option"] {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.042)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.12)) !important;
  border-radius: 12px !important;
  transition:
    background var(--lgc-anim-fast, 165ms) ease,
    border-color var(--lgc-anim-fast, 165ms) ease,
    transform var(--lgc-anim-fast, 165ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="ask-question-option"]:hover {
  background-color: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.095)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.22)) !important;
}

/* Floating Scroll-to-Bottom & Load-Older Capsules + Pearl Glass Overlay Scrollbars */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .agy-scroll-bottom,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="load-older-messages-button"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="load-more-status-pill"] {
  background-color: transparent !important;
  background-image: var(--lgc-g1-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.24)) !important;
  border-radius: 999px !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  transition:
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body .agy-scroll-bottom:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="load-older-messages-button"]:hover {
  transform: translate3d(0, -1.5px, 0) scale(1.03) !important;
  border-color: var(--lgc-g1-rim, rgba(255, 255, 255, 0.42)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body .agy-scroll-bottom:active,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="load-older-messages-button"]:active {
  transform: scale(0.95) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="overlay-scrollbar-thumb"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="vertical-scrollbar-thumb"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="horizontal-scrollbar-thumb"] {
  background-color: rgba(255, 255, 255, 0.24) !important;
  border: 0.5px solid rgba(255, 255, 255, 0.28) !important;
  border-radius: 999px !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}="light"] body [data-testid="overlay-scrollbar-thumb"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}="light"] body [data-testid="vertical-scrollbar-thumb"] {
  background-color: rgba(15, 23, 42, 0.22) !important;
  border-color: rgba(255, 255, 255, 0.55) !important;
}

/* --------------------------------------------------------------------------
   MODULE 3: Global Modals, Command Palette (FastPick), Popovers, Toasts & Voice
   -------------------------------------------------------------------------- */

/* Global Modal & Drawer Backdrops */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="modal-backdrop"]:not([data-agy-lgc-settings-backdrop="1"]),
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="bottom-sheet-backdrop"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body .aux-drawer-backdrop {
  background-color: rgba(6, 7, 11, 0.34) !important;
  -webkit-backdrop-filter: blur(6px) saturate(118%) !important;
  backdrop-filter: blur(6px) saturate(118%) !important;
  animation: agy-lgc-settings-backdrop-in var(--lgc-anim-panel, 260ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

/* Command Palette / FastPick (Ctrl+K / Search) & Spotlight Panels — Tier 1 Liquid Glass */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="fastpick"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body .agy-fastpick,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body .agy-spotlight-panel,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body .agy-spotlight-card,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="agent-remote-session-search"] {
  background-color: transparent !important;
  background-image: var(--lgc-g1-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g1-backdrop, blur(24px) saturate(155%)) !important;
  backdrop-filter: var(--lgc-g1-backdrop, blur(24px) saturate(155%)) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.24)) !important;
  border-radius: 20px !important;
  box-shadow: var(--lgc-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  isolation: isolate !important;
  animation: agy-lgc-settings-modal-in var(--lgc-anim-micro, 220ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="fastpick"] [role="option"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body .agy-fastpick [role="option"] {
  border-radius: 10px !important;
  border: 1px solid transparent !important;
  transition: background 140ms ease, border-color 140ms ease, transform 140ms ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="fastpick"] [role="option"][data-highlighted],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="fastpick"] [role="option"][aria-selected="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="fastpick"] [role="option"]:hover {
  background-color: transparent !important;
  background-image: var(--lgc-sb-active-row-bg) !important;
  border-color: var(--lgc-g1-border, rgba(255, 255, 255, 0.22)) !important;
  box-shadow: var(--lgc-sb-active-row-shadow) !important;
}

/* Bottom Sheets & Media Lightbox Modal */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="bottom-sheet"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="media-modal"] {
  background-color: transparent !important;
  background-image: var(--lgc-g1-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g1-backdrop, blur(24px) saturate(155%)) !important;
  backdrop-filter: var(--lgc-g1-backdrop, blur(24px) saturate(155%)) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.22)) !important;
  box-shadow: var(--lgc-shadow) !important;
  animation: agy-lgc-sheet-up var(--lgc-anim-panel, 280ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

/* Portaled Popovers, Context Menus, Model/Permission Pickers, Hover Cards & Tooltips */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="context-menu-popup"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="context-menu-submenu-popup"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] .agy-overlay.surface-glass,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="side-panel-popover"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="url-security-popover"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="dictation-languages-popover"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="session-ref-hover-popover"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="scrollbar-markers-popover"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="conversation-navigator-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="conversation-navigator-group-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="sidebar-agent-hover-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="coordinator-hover-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="lsp-symbol-hover-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="tooltip"] {
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.18)) !important;
  border-radius: var(--lgc-g2-radius, 14px) !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  animation: agy-lgc-popover-bloom 175ms var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-base-ui-portal] [role="menu"][data-open],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-base-ui-portal] [role="listbox"][data-open] {
  animation: agy-lgc-popover-bloom 175ms var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

/* Model Picker Items & Effort Options inside Model Selector Panel */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="model-selector-item"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="model-selector-custom-item"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="model-selector-effort-option"] {
  border-radius: 9px !important;
  border: 1px solid transparent !important;
  transition: background 145ms ease, border-color 145ms ease, transform 145ms ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="model-selector-item"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="model-selector-item"][data-highlighted],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="model-selector-custom-item"]:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.10)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
}

/* Toast Notifications & Voice Call Dock — Tier 1 Floating Liquid Glass */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="toast-notification"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="toast-permission"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body .agy-toast {
  background-color: transparent !important;
  background-image: var(--lgc-g1-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(20px) saturate(150%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(20px) saturate(150%)) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.24)) !important;
  border-radius: 16px !important;
  box-shadow: var(--lgc-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  animation: agy-lgc-toast-in 240ms var(--lgc-ease-spring, cubic-bezier(0.22, 1.08, 0.36, 1)) both !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="voice-dock"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="voice-call-controls"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="voice-live-pill"] {
  background-color: transparent !important;
  background-image: var(--lgc-g1-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.24)) !important;
  box-shadow: var(--lgc-g2-shadow) !important;
}

/* --------------------------------------------------------------------------
   MODULE 4: Auxiliary Split Pane, Overview / Swarm Panel, Browser & Terminal
   Carefully preserves native <webview>, Monaco & xterm render canvases!
   -------------------------------------------------------------------------- */

/* Right Aux Split Pane Tabs, Artifact Header, Side-Question Drawer & Mini Floating Composer */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body .agy-aux-tab {
  border-radius: 9px !important;
  border: 1px solid transparent !important;
  transition: background 150ms ease, border-color 150ms ease, transform 150ms ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body .agy-aux-tab:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.08)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.12)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body .agy-aux-tab[aria-selected="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body .agy-aux-tab[data-active="true"] {
  background-color: transparent !important;
  background-image: var(--lgc-sb-active-row-bg) !important;
  border-color: var(--lgc-g1-border, rgba(255, 255, 255, 0.22)) !important;
  box-shadow: var(--lgc-sb-active-row-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="artifact-editor-header"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="overview-panel-host-header"] {
  background-color: transparent !important;
  background-image: var(--lgc-g3-bg) !important;
  border-bottom: 1px solid var(--lgc-outer-hairline, rgba(255, 255, 255, 0.10)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="side-question-panel"] {
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.18)) !important;
  border-radius: 16px !important;
  box-shadow: var(--lgc-g2-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="aux-pane-floating-composer"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body .agy-floating-composer-pill {
  background-color: transparent !important;
  background-image: var(--lgc-g1-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g1-backdrop, blur(22px) saturate(155%)) !important;
  backdrop-filter: var(--lgc-g1-backdrop, blur(22px) saturate(155%)) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.24)) !important;
  box-shadow: var(--lgc-shadow) !important;
}

/* Overview / Swarm / Coordinator / Running Subagent Cards */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="overview-panel-overview-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="coordinator-worker-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="running-items-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="subagent-node"] {
  contain: layout style !important;
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.16)) !important;
  border-radius: 14px !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  transition: border-color 180ms ease, transform 180ms ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="overview-panel-overview-card"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="coordinator-worker-card"]:hover {
  border-color: var(--lgc-g1-border, rgba(255, 255, 255, 0.26)) !important;
}

/* Built-in Browser Omnibox & PDF Floating Toolbar */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="browser-omnibox-pill"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="browser-url-bar"] input {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.055)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
  border-radius: 999px !important;
  box-shadow: var(--lgc-g3-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="pdf-floating-toolbar"] {
  background-color: transparent !important;
  background-image: var(--lgc-g1-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.22)) !important;
  border-radius: 999px !important;
  box-shadow: var(--lgc-shadow) !important;
}

/* Bottom Terminal Panel Header & Sidebar + Sash Resize Handle */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="bottom-terminal-panel"] {
  border-top: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.16)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="bottom-terminal-panel-sidebar"] {
  background-color: transparent !important;
  background-image: var(--lgc-g3-bg) !important;
  border-left: 1px solid var(--lgc-outer-hairline, rgba(255, 255, 255, 0.10)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"] body [data-testid="sidebar-sash"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"] body [data-testid="tiling-splitter"]:hover {
  background-color: rgba(255, 255, 255, 0.18) !important;
}

/* --------------------------------------------------------------------------
   MODULE 5: Secondary Pages (Plugins / Customizations, Automations, Home)
   & Global Segmented Control Sliding Glass Pill
   -------------------------------------------------------------------------- */

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="customization-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="plugin-grant-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="mcp-server-row"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="sidecar-row"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="automation-group"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="automation-schedule-editor"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="automation-settings"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="cloud-trigger-row"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="feed-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="running-row"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="nux-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body .agy-tip-card,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="featured-carousel-member-tile"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="new-tab-card-extensions"] {
  contain: layout style !important;
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.16)) !important;
  border-radius: 15px !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  transition:
    border-color var(--lgc-anim-micro, 200ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-micro, 200ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-micro, 200ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="customization-card"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="mcp-server-row"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="sidecar-row"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="feed-card"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="nux-card"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body .agy-tip-card:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="featured-carousel-member-tile"]:hover {
  border-color: var(--lgc-g1-border, rgba(255, 255, 255, 0.28)) !important;
  transform: translate3d(0, -1.5px, 0) !important;
}

/* Search & Filter Inputs on Plugins Marketplace, Automations & Side Panels */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="marketplace-search-bundles"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="skills-rules-filter"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="file-tree-filter-input"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="new-tab-search-input"] {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.045)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.13)) !important;
  border-radius: 11px !important;
  box-shadow: var(--lgc-g3-shadow) !important;
}

/* Global Segmented Controls ([data-agy-lgc-global-seg="1"]) — Track Well + Spring Sliding Glass Pill */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-slot="toggle-group"][data-agy-lgc-global-seg="1"] {
  position: relative !important;
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.042)) !important;
  background-image: none !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.12)) !important;
  border-radius: 10px !important;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.16), inset 0 -0.5px 0 rgba(255, 255, 255, 0.08) !important;
  overflow: hidden !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-slot="toggle-group"][data-agy-lgc-global-seg="1"] > .agy-lgc-seg-pill {
  position: absolute !important;
  top: 2px !important;
  left: 0 !important;
  height: calc(100% - 4px) !important;
  border-radius: 7px !important;
  pointer-events: none !important;
  z-index: 1 !important;
  background-color: transparent !important;
  background-image: var(--lgc-sb-active-row-bg) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.24)) !important;
  box-shadow: var(--lgc-sb-active-row-shadow) !important;
  contain: layout style !important;
  transition:
    transform var(--lgc-anim-micro, 220ms) var(--lgc-ease-spring, cubic-bezier(0.22, 1.08, 0.36, 1)),
    width var(--lgc-anim-micro, 220ms) var(--lgc-ease-spring, cubic-bezier(0.22, 1.08, 0.36, 1)),
    opacity var(--lgc-anim-fast, 165ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-slot="toggle-group"][data-agy-lgc-global-seg="1"] > button,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-slot="toggle-group"][data-agy-lgc-global-seg="1"] > [role="tab"] {
  position: relative !important;
  z-index: 2 !important;
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  box-shadow: none !important;
  border-radius: 7px !important;
}

@media (prefers-reduced-motion: reduce) {
  html[${DOM_IDS.attrActive}="1"] .settings-modal-container,
  html[${DOM_IDS.attrActive}="1"] .settings-modal-container .agy-lgc-settings-pane-enter,
  html[${DOM_IDS.attrActive}="1"] .settings-modal-container .agy-lgc-settings-pane-enter-b,
  html[${DOM_IDS.attrActive}="1"] .settings-modal-container .agy-lgc-settings-card-enter,
  html[${DOM_IDS.attrActive}="1"] .settings-modal-container .agy-lgc-settings-card-enter-b,
  html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-settings-backdrop="1"],
  html[${DOM_IDS.attrActive}="1"] [data-base-ui-portal] .agy-overlay,
  html[${DOM_IDS.attrActive}="1"] [data-testid="fastpick"],
  html[${DOM_IDS.attrActive}="1"] [data-testid="toast-notification"] {
    animation: none !important;
  }
}
`;
  return out;
}

export function buildSettingsLiquidGlassCss() {
  return buildHostLiquidGlassCss({ includeCore: false, includeSettings: true, includeGlobal: false });
}
