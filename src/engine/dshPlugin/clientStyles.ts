// Stylesheet & Pure-ES5 Visual / Canvas / SVG / Audio helpers for the DSH Tavern Plugin

export const PLUGIN_CSS_TEXT = `
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=JetBrains+Mono:wght@400;500;600&family=Noto+Serif+SC:wght@400;600;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap');

@keyframes ac-chronicle-enter {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes ac-die-tumble {
  0% { opacity: 0; transform: translateY(-6px) rotate(-14deg) scale(0.86); }
  65% { opacity: 1; transform: translateY(1px) rotate(4deg) scale(1.04); }
  100% { opacity: 1; transform: translateY(0) rotate(0deg) scale(1); }
}
@keyframes ac-impact-shake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-4px); }
  40% { transform: translateX(4px); }
  65% { transform: translateX(-2px); }
  85% { transform: translateX(2px); }
}
@keyframes ac-stage-drift {
  0% { transform: scale(1.03) translate3d(0, 0, 0); }
  50% { transform: scale(1.08) translate3d(-1%, -1%, 0); }
  100% { transform: scale(1.03) translate3d(0, 0, 0); }
}
@keyframes ac-modal-pop {
  from { opacity: 0; transform: scale(0.96) translateY(6px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes ac-spin {
  to { transform: rotate(360deg); }
}
@keyframes ac-anchor-focus {
  0% { box-shadow: 0 0 0 0 rgba(216, 170, 96, 0.8); border-color: #f4d48c; }
  45% { box-shadow: 0 0 0 7px rgba(216, 170, 96, 0); border-color: #f4d48c; }
  100% { box-shadow: 0 0 0 0 rgba(216, 170, 96, 0); }
}
.ac-anchor-highlight {
  animation: ac-anchor-focus 1.3s ease-out 2;
}

@media (prefers-reduced-motion: reduce) {
  .ac-fs-root *, .ac-root *, .ac-overlay * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}

.ac-root {
  font-family: 'Source Serif 4', 'Noto Serif SC', Georgia, serif;
  color: #f4ecda;
  font-size: 14px;
  line-height: 1.6;
}

.ac-fs-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 100vh;
  background-color: #16131d;
  background-image:
    radial-gradient(ellipse at 50% 0%, rgba(228, 180, 102, 0.12), transparent 70%),
    url("data:image/svg+xml,%3Csvg viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='1' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.032'/%3E%3C/svg%3E");
  color: #f4ecda;
  font-family: 'Source Serif 4', 'Noto Serif SC', Georgia, serif;
  font-size: 14px;
  line-height: 1.6;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
}

.ac-fs-root *, .ac-overlay * {
  box-sizing: border-box;
}

.ac-fs-root ::-webkit-scrollbar,
.ac-overlay ::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.ac-fs-root ::-webkit-scrollbar-track,
.ac-overlay ::-webkit-scrollbar-track {
  background: rgba(24, 20, 30, 0.72);
}
.ac-fs-root ::-webkit-scrollbar-thumb,
.ac-overlay ::-webkit-scrollbar-thumb {
  background: rgba(224, 178, 98, 0.42);
  border-radius: 3px;
}
.ac-fs-root ::-webkit-scrollbar-thumb:hover,
.ac-overlay ::-webkit-scrollbar-thumb:hover {
  background: rgba(224, 178, 98, 0.68);
}

.ac-disp {
  font-family: 'Cinzel', 'Noto Serif SC', Georgia, serif;
}
.ac-mono {
  font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
  font-variant-numeric: tabular-nums;
}
.ac-chronicle-font {
  font-family: 'Source Serif 4', 'Noto Serif SC', Georgia, serif;
}
.ac-parchment {
  background-image:
    radial-gradient(ellipse at 50% 0%, rgba(228, 180, 102, 0.1), transparent 70%),
    url("data:image/svg+xml,%3Csvg viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='1' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.032'/%3E%3C/svg%3E");
}
.ac-vignette {
  box-shadow: inset 0 0 36px rgba(10, 9, 14, 0.25);
}

.ac-anim-enter {
  animation: ac-chronicle-enter 180ms cubic-bezier(0.16, 1, 0.3, 1) both;
}
.ac-anim-die {
  animation: ac-die-tumble 220ms cubic-bezier(0.16, 1, 0.3, 1) both;
}
.ac-anim-shake {
  animation: ac-impact-shake 220ms cubic-bezier(0.16, 1, 0.3, 1) both;
}
.ac-anim-drift {
  animation: ac-stage-drift 28s ease-in-out infinite;
  will-change: transform;
}
.ac-anim-pop {
  animation: ac-modal-pop 180ms cubic-bezier(0.16, 1, 0.3, 1) both;
}
.ac-anim-spin {
  animation: ac-spin 1.1s linear infinite;
}

.ac-topbar {
  height: 58px;
  padding: 0 18px;
  background: #1c1826;
  border-bottom: 1px solid #43394a;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-shrink: 0;
}
.ac-topbar-group {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.ac-telemetry {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: #c4b9a6;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ac-fs-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 286px minmax(0, 1fr) 416px;
  overflow: hidden;
  position: relative;
}
.ac-mobile-only { display: none !important; }
.ac-desktop-only { display: inline-flex; }

@media (max-width: 1180px) {
  .ac-fs-grid {
    grid-template-columns: 256px minmax(0, 1fr) 372px;
  }
}
@media (max-width: 980px) {
  .ac-fs-grid {
    grid-template-columns: 1fr;
  }
  .ac-col-left, .ac-col-right {
    display: none !important;
  }
  .ac-mobile-only { display: inline-flex !important; }
  .ac-telemetry { display: none; }
}
@media (max-width: 640px) {
  .ac-desktop-only { display: none !important; }
}

.ac-col {
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}
.ac-col-left {
  background: #1a1622;
  border-right: 1px solid #43394a;
}
.ac-col-center {
  background-color: #16131d;
  position: relative;
}
.ac-col-right {
  background: #1b1723;
  border-left: 1px solid #43394a;
}
.ac-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ac-stage-hero {
  position: relative;
  height: 184px;
  border-bottom: 1px solid #473c4a;
  overflow: hidden;
  flex-shrink: 0;
}
.ac-stage-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: brightness(1.16) contrast(1.05) saturate(1.06);
}
.ac-stage-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(22, 19, 29, 0.16) 0%, rgba(22, 19, 29, 0.35) 60%, #16131d 100%);
  pointer-events: none;
}
.ac-stage-inner {
  position: relative;
  z-index: 2;
  height: 100%;
  padding: 14px 20px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.ac-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 11px;
  border-radius: 6px;
  background: rgba(24, 20, 32, 0.82);
  border: 1px solid rgba(82, 70, 86, 0.85);
  font-size: 12.5px;
  color: #f4ecda;
}

.ac-chronicle {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 18px 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ac-chronicle-inner {
  max-width: 760px;
  width: 100%;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ac-entry {
  border-radius: 8px;
  padding: 11px 14px;
  border: 1px solid #3d3447;
  background: #1d1925;
}
.ac-entry-narr {
  background: #1d1925;
  border-color: #3d3447;
}
.ac-entry-player {
  background: #241e18;
  border-color: #635036;
  align-self: flex-end;
  max-width: 85%;
  border-top-right-radius: 3px;
}
.ac-entry-comp {
  background: #1e1a26;
  border-color: #42394c;
  display: flex;
  gap: 11px;
  align-items: flex-start;
}
.ac-entry-rule {
  background: #1a1722;
  border-color: #3a3242;
  padding: 10px 14px;
  border-radius: 6px;
  border: 1px solid #3a3242;
  color: #e3dac6;
  font-size: 13.5px;
}
.ac-entry-drift {
  background: #211b17;
  border-color: #614f38;
  color: #f0e7d5;
  font-size: 13.5px;
}
.ac-entry-reject {
  background: #28161a;
  border-color: #8c454a;
  color: #f6d3d0;
  font-size: 13.5px;
}

.ac-guidance-bar {
  padding: 9px 18px;
  border-top: 1px solid #4a3e2c;
  background: #1e1915;
  flex-shrink: 0;
}
.ac-guidance-inner {
  max-width: 760px;
  width: 100%;
  margin: 0 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.ac-composer-dock {
  border-top: 1px solid #43394a;
  background: #1c1826;
  padding: 11px 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex-shrink: 0;
}
.ac-dock-inner {
  max-width: 760px;
  width: 100%;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ac-input-row {
  display: flex;
  gap: 8px;
  align-items: center;
}
.ac-input {
  flex: 1;
  min-width: 0;
  padding: 10px 13px;
  border-radius: 6px;
  background: #131019;
  border: 1px solid #453b4e;
  color: #faf3e2;
  font-size: 14.5px;
  outline: none;
  font-family: inherit;
}
.ac-input:focus {
  border-color: #e0b86b;
}

.ac-tabs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
  padding: 8px;
  background: #17131e;
  border-bottom: 1px solid #3a3142;
  flex-shrink: 0;
}
.ac-tab {
  border: 1px solid transparent;
  background: transparent;
  color: #bfb4a2;
  padding: 8px 6px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
  text-align: center;
  white-space: nowrap;
}
.ac-tab:hover { color: #f4ecda; }
.ac-tab.active {
  background: #2f2838;
  border-color: rgba(224, 184, 107, 0.7);
  color: #faf3e2;
}

.ac-card {
  position: relative;
  border-radius: 8px;
  background: #211c26;
  border: 1px solid #3d3447;
  padding: 11px;
}
.ac-card-gold {
  border-color: #6e5638;
  background: #231e28;
}
.ac-card-crimson {
  border-color: #7c3e43;
  background: #24161a;
}

.ac-btn {
  border: 1px solid #463c4d;
  background: #25202d;
  color: #efe7d5;
  padding: 7px 13px;
  min-height: 36px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  line-height: 1.3;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: border-color 140ms ease, background-color 140ms ease, box-shadow 140ms ease;
  font-family: inherit;
}
.ac-btn:hover:not(:disabled) {
  border-color: #e0b86b;
  background: #2d2638;
}
.ac-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.ac-btn-sm {
  padding: 5px 10px;
  min-height: 30px;
  font-size: 12.5px;
}
.ac-btn-recommended {
  border-color: #e6c27a !important;
  box-shadow: 0 0 0 1px rgba(230, 194, 122, 0.45), 0 0 14px rgba(216, 170, 96, 0.22);
}
.ac-weakness-badge {
  padding: 1px 6px;
  border-radius: 4px;
  background: rgba(216, 170, 96, 0.22);
  color: #f5d58b;
  font-size: 11px;
  font-weight: 700;
}
.ac-popover-wrap {
  position: relative;
  display: inline-flex;
}
.ac-popover-menu {
  position: absolute;
  left: 0;
  bottom: calc(100% + 8px);
  min-width: 248px;
  max-width: 300px;
  border-radius: 8px;
  border: 1px solid #564838;
  background: #1a1622;
  box-shadow: 0 18px 42px rgba(0, 0, 0, 0.72);
  padding: 6px;
  z-index: 60;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ac-popover-menu.top-right {
  left: auto;
  right: 0;
  bottom: auto;
  top: calc(100% + 8px);
  min-width: 224px;
}
.ac-popover-item {
  width: 100%;
  border: none;
  background: transparent;
  color: #f4ecda;
  padding: 8px 11px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  font-family: inherit;
  text-align: left;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.ac-popover-item:hover:not(:disabled) {
  background: #272132;
}
.ac-popover-item:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}
.ac-btn-primary {
  background: #d4a456;
  border-color: #e6bd72;
  color: #141118;
  font-weight: 700;
}
.ac-btn-primary:hover:not(:disabled) {
  background: #e4b668;
  border-color: #f6d591;
}
.ac-btn-gold {
  background: #2a2117;
  border-color: #8c6e42;
  color: #f5dfb4;
}
.ac-btn-gold:hover:not(:disabled) {
  background: #36291b;
  border-color: #e6c27a;
}
.ac-btn-danger {
  background: #2e1719;
  border-color: #964242;
  color: #f6d9d7;
}
.ac-btn-danger:hover:not(:disabled) {
  background: #3d1d20;
  border-color: #e07670;
}
.ac-btn-emerald {
  background: #16231a;
  border-color: #4a7054;
  color: #d6ebd9;
}
.ac-btn-emerald:hover:not(:disabled) {
  background: #1c2e22;
  border-color: #7db388;
}
.ac-btn-azure {
  background: #16202d;
  border-color: #455c78;
  color: #d7e6f5;
}
.ac-btn-azure:hover:not(:disabled) {
  background: #1d2a3c;
  border-color: #8ab2d4;
}

.ac-portrait {
  width: 48px;
  height: 48px;
  border-radius: 6px;
  object-fit: cover;
  border: 1px solid #6c563a;
  flex-shrink: 0;
  background: #141118;
}
.ac-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.ac-gold { color: #e6c27a; }
.ac-green { color: #89c996; }
.ac-red { color: #eb837d; }
.ac-azure { color: #8ab8de; }
.ac-muted { color: #b8ae9c; font-size: 12px; }

.ac-overlay {
  position: fixed;
  inset: 0;
  z-index: 90;
  background: rgba(8, 7, 10, 0.88);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  font-family: 'Source Serif 4', 'Noto Serif SC', Georgia, serif;
  color: #f4ecda;
}
.ac-modal {
  position: relative;
  max-width: 1020px;
  width: 100%;
  max-height: 92vh;
  background: #1a1622;
  border: 1px solid #68533b;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65);
}
.ac-modal-head {
  padding: 12px 18px;
  border-bottom: 1px solid #382f3f;
  background: #15121c;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
}
.ac-modal-body {
  padding: 18px;
  overflow-y: auto;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.ac-origin-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}
.ac-origin-wrap {
  max-width: 1180px;
  margin: 0 auto;
  padding: 24px 20px 36px;
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(300px, 1fr);
  gap: 24px;
  align-items: start;
}
.ac-origin-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
@media (max-width: 960px) {
  .ac-origin-wrap { grid-template-columns: 1fr; }
  .ac-origin-cards { grid-template-columns: 1fr; }
}

.ac-diorama-wrap {
  position: relative;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #59493a;
  background: #14111a;
}
.ac-diorama {
  position: relative;
  aspect-ratio: 16 / 9;
  background: #14111a;
  overflow: hidden;
  user-select: none;
}
.ac-diorama-pin {
  position: absolute;
  transform: translate(-50%, -50%);
  padding: 3px 8px;
  border-radius: 4px;
  background: rgba(27, 22, 32, 0.92);
  border: 1px solid #8a6d43;
  color: #f8f0dc;
  font-size: 11.5px;
  cursor: pointer;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.45);
}
.ac-diorama-pin:hover { border-color: #f4d68c; background: #2a211a; }

.ac-map-box {
  position: relative;
  aspect-ratio: 4 / 3;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid #614d36;
  background: #1d1822;
  user-select: none;
}
.ac-map-node {
  position: absolute;
  transform: translate(-50%, -50%);
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
  color: #ede3ce;
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 2;
}
.ac-map-diamond {
  width: 24px;
  height: 24px;
  transform: rotate(45deg);
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #7c6a53;
  background: rgba(23, 20, 27, 0.94);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.55);
  transition: transform 140ms ease;
}
.ac-map-node:hover .ac-map-diamond {
  transform: rotate(45deg) scale(1.1);
}
.ac-map-tag {
  margin-top: 5px;
  padding: 2px 7px;
  border-radius: 4px;
  background: rgba(17, 15, 20, 0.9);
  border: 1px solid #3b3332;
  font-size: 11.5px;
  white-space: nowrap;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
}
.ac-map-tag.cur {
  background: rgba(27, 21, 14, 0.95);
  border-color: #d6ab5c;
  color: #ffe8b3;
}
.ac-map-tag.sel {
  background: rgba(28, 24, 29, 0.95);
  border-color: #e6dec8;
  color: #ffffff;
}

.ac-err {
  margin: 8px 14px 0;
  padding: 8px 12px;
  border-radius: 6px;
  background: #28161a;
  border: 1px solid #8c454a;
  color: #f6d3d0;
  font-size: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.ac-lobby {
  min-height: 100vh;
  background: #16131d;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  color: #f4ecda;
  font-family: 'Source Serif 4', 'Noto Serif SC', Georgia, serif;
}
.ac-drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 80;
  background: rgba(0, 0, 0, 0.72);
  display: flex;
  justify-content: flex-end;
}
.ac-drawer-sheet {
  width: min(390px, 94vw);
  height: 100%;
  background: #1b1723;
  border-left: 1px solid #43394a;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
`;

export const PLUGIN_VISUAL_HELPERS_JS = `
    function ensureStyles() {
      if (typeof document === 'undefined') return;
      if (document.getElementById('ashen-caravan-plugin-css')) return;
      var style = document.createElement('style');
      style.id = 'ashen-caravan-plugin-css';
      style.textContent = CSS_TEXT;
      document.head.appendChild(style);
    }

    var audioCtx = null;
    function getAudioCtx() {
      try {
        if (typeof window === 'undefined') return null;
        if (!audioCtx) {
          var Ctor = window.AudioContext || window.webkitAudioContext;
          if (!Ctor) return null;
          audioCtx = new Ctor();
        }
        if (audioCtx && audioCtx.state === 'suspended') {
          audioCtx.resume().catch(function () {});
        }
        return audioCtx;
      } catch (e) {
        return null;
      }
    }

    function playTone(kind, muted) {
      if (muted) return;
      try {
        var ac = getAudioCtx();
        if (!ac) return;
        var now = ac.currentTime;
        function beep(freq, dur, type, vol, delay) {
          var osc = ac.createOscillator();
          var g = ac.createGain();
          osc.type = type || 'triangle';
          osc.frequency.setValueAtTime(freq, now + (delay || 0));
          g.gain.setValueAtTime(0.0001, now + (delay || 0));
          g.gain.exponentialRampToValueAtTime(vol || 0.045, now + (delay || 0) + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, now + (delay || 0) + dur);
          osc.connect(g);
          g.connect(ac.destination);
          osc.start(now + (delay || 0));
          osc.stop(now + (delay || 0) + dur + 0.02);
        }
        if (kind === 'dice') {
          beep(320, 0.06, 'triangle', 0.05, 0);
          beep(460, 0.07, 'triangle', 0.05, 0.06);
          beep(610, 0.09, 'sine', 0.045, 0.12);
        } else if (kind === 'coin') {
          beep(880, 0.06, 'sine', 0.04, 0);
          beep(1180, 0.1, 'sine', 0.04, 0.055);
        } else if (kind === 'heal') {
          beep(440, 0.12, 'sine', 0.04, 0);
          beep(554, 0.14, 'sine', 0.04, 0.08);
          beep(659, 0.16, 'sine', 0.035, 0.16);
        } else if (kind === 'spell' || kind === 'scroll') {
          beep(523, 0.1, 'sine', 0.04, 0);
          beep(784, 0.18, 'triangle', 0.04, 0.06);
        } else if (kind === 'sword') {
          beep(220, 0.09, 'sawtooth', 0.04, 0);
          beep(150, 0.11, 'triangle', 0.045, 0.05);
        } else if (kind === 'travel') {
          beep(262, 0.12, 'triangle', 0.04, 0);
          beep(330, 0.14, 'triangle', 0.04, 0.09);
          beep(392, 0.18, 'sine', 0.035, 0.18);
        } else if (kind === 'warning') {
          beep(185, 0.12, 'sawtooth', 0.045, 0);
          beep(160, 0.14, 'sawtooth', 0.045, 0.11);
        } else {
          beep(420, 0.05, 'triangle', 0.032, 0);
        }
      } catch (e) {}
    }

    function exitToTavern() {
      try {
        if (typeof window !== 'undefined' && window.history && window.history.length > 1) {
          window.history.back();
        } else if (typeof window !== 'undefined') {
          window.location.href = '/';
        }
      } catch (e) {}
    }

    function pad2(n) {
      var s = String(n == null ? 0 : n);
      return s.length < 2 ? '0' + s : s;
    }

    function BrassCornerFiligree(tone) {
      var stroke = tone === 'crimson' ? '#b8544f' : '#c89b54';
      return h('div', {
        'aria-hidden': 'true',
        style: { position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 2 }
      },
        h('svg', { viewBox: '0 0 16 16', style: { position: 'absolute', top: 6, left: 6, width: 13, height: 13, opacity: 0.65 } },
          h('path', { d: 'M1 12 L1 1 L12 1', fill: 'none', stroke: stroke, strokeWidth: '1.1' }),
          h('rect', { x: '2.5', y: '2.5', width: '2', height: '2', fill: stroke, opacity: '0.7' })
        ),
        h('svg', { viewBox: '0 0 16 16', style: { position: 'absolute', top: 6, right: 6, width: 13, height: 13, opacity: 0.65 } },
          h('path', { d: 'M4 1 L15 1 L15 12', fill: 'none', stroke: stroke, strokeWidth: '1.1' }),
          h('rect', { x: '11.5', y: '2.5', width: '2', height: '2', fill: stroke, opacity: '0.7' })
        ),
        h('svg', { viewBox: '0 0 16 16', style: { position: 'absolute', bottom: 6, left: 6, width: 13, height: 13, opacity: 0.65 } },
          h('path', { d: 'M1 4 L1 15 L12 15', fill: 'none', stroke: stroke, strokeWidth: '1.1' })
        ),
        h('svg', { viewBox: '0 0 16 16', style: { position: 'absolute', bottom: 6, right: 6, width: 13, height: 13, opacity: 0.65 } },
          h('path', { d: 'M4 15 L15 15 L15 4', fill: 'none', stroke: stroke, strokeWidth: '1.1' })
        )
      );
    }

    function EngravedDivider(label) {
      return h('div', {
        style: { display: 'flex', alignItems: 'center', gap: 10, userSelect: 'none', margin: '4px 0' }
      },
        h('div', { style: { flex: 1, height: 1, background: 'linear-gradient(to right, transparent, #4b3e2e, #7a6342)' } }),
        label
          ? h('span', { className: 'ac-disp ac-gold', style: { fontSize: 12, letterSpacing: '0.08em', whiteSpace: 'nowrap' } }, label)
          : h('svg', { viewBox: '0 0 14 14', style: { width: 12, height: 12, opacity: 0.75, flexShrink: 0 } },
              h('path', { d: 'M7 1 L13 7 L7 13 L1 7 Z', fill: 'none', stroke: '#c89b54', strokeWidth: '1.2' }),
              h('circle', { cx: '7', cy: '7', r: '1.6', fill: '#c89b54' })
            ),
        h('div', { style: { flex: 1, height: 1, background: 'linear-gradient(to left, transparent, #4b3e2e, #7a6342)' } })
      );
    }

    var PIP_COORDS = {
      1: [[12, 12]],
      2: [[7, 7], [17, 17]],
      3: [[7, 7], [12, 12], [17, 17]],
      4: [[7, 7], [17, 7], [7, 17], [17, 17]],
      5: [[7, 7], [17, 7], [12, 12], [7, 17], [17, 17]],
      6: [[7, 6.5], [17, 6.5], [7, 12], [17, 12], [7, 17.5], [17, 17.5]]
    };

    function DieFaceSvg(value, dimmed, accent, animate) {
      var val = Math.max(1, Math.min(6, Number(value) || 1));
      var pips = PIP_COORDS[val] || PIP_COORDS[1];
      return h('svg', {
        viewBox: '0 0 24 24',
        className: animate ? 'ac-anim-die' : '',
        style: { width: 24, height: 24, flexShrink: 0, opacity: dimmed ? 0.35 : 1 },
        'aria-label': '骰面 ' + val
      },
        h('rect', {
          x: '1.5', y: '1.5', width: '21', height: '21', rx: '4',
          fill: dimmed ? '#19161b' : '#231e18',
          stroke: dimmed ? '#4b434f' : accent ? '#e6c27a' : '#9c7840',
          strokeWidth: '1.2'
        }),
        pips.map(function (pt, idx) {
          return h('circle', {
            key: idx,
            cx: pt[0],
            cy: pt[1],
            r: val === 1 ? 2.2 : 1.75,
            fill: dimmed ? '#7a7064' : val === 1 ? '#cf6863' : '#f4ecda'
          });
        })
      );
    }

    var GAUGE_TONES = {
      emerald: { fill: '#7db388', text: '#8ec99a' },
      crimson: { fill: '#cf5c57', text: '#e57b76' },
      brass: { fill: '#c89b54', text: '#e6c27a' },
      azure: { fill: '#6e9ec7', text: '#8ab8de' }
    };

    function StatGaugeBar(label, value, max, segments, tone, statusText, compact) {
      var safeMax = Math.max(1, Number(max) || 1);
      var valNum = Number(value) || 0;
      var pct = Math.max(0, Math.min(100, (valNum / safeMax) * 100));
      var pal = GAUGE_TONES[tone || 'brass'] || GAUGE_TONES.brass;
      var segCount = Math.max(1, Number(segments) || 4);
      var segEls = [];
      for (var i = 0; i < segCount; i++) {
        segEls.push(h('div', {
          key: i,
          style: {
            flex: 1,
            borderRight: i < segCount - 1 ? '1px solid rgba(20, 17, 26, 0.85)' : 'none'
          }
        }));
      }
      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: compact ? 3 : 5 } },
        h('div', { className: 'ac-row', style: { fontSize: 12 } },
          h('span', { style: { color: '#bfb4a2', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, label),
          h('span', { className: 'ac-mono', style: { color: pal.text, whiteSpace: 'nowrap' } },
            valNum + '/' + safeMax + (statusText ? ' · ' + statusText : '')
          )
        ),
        h('div', {
          style: {
            position: 'relative',
            height: 8,
            borderRadius: 3,
            background: '#292331',
            border: '1px solid #42394a',
            overflow: 'hidden'
          }
        },
          h('div', {
            style: {
              height: '100%',
              width: pct + '%',
              background: pal.fill,
              transition: 'width 200ms ease'
            }
          }),
          segCount > 1
            ? h('div', { style: { position: 'absolute', inset: 0, display: 'flex', pointerEvents: 'none' } }, segEls)
            : null
        )
      );
    }

    function RadialVitalDial(value, max, label, sublabel, tone, size) {
      var safeMax = Math.max(1, Number(max) || 1);
      var ratio = Math.max(0, Math.min(1, (Number(value) || 0) / safeMax));
      var pal = GAUGE_TONES[tone || 'brass'] || GAUGE_TONES.brass;
      var r = 24;
      var c = 2 * Math.PI * r;
      var dashOffset = c * (1 - ratio);
      var sz = size || 68;
      return h('div', {
        style: {
          padding: 9,
          borderRadius: 8,
          background: '#1d1924',
          border: '1px solid #3a3142',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 4
        }
      },
        h('div', { style: { position: 'relative', width: sz, height: sz, display: 'flex', alignItems: 'center', justifyContent: 'center' } },
          h('svg', { viewBox: '0 0 60 60', style: { width: '100%', height: '100%', transform: 'rotate(-90deg)' } },
            h('circle', { cx: '30', cy: '30', r: r, fill: 'none', stroke: '#2f2838', strokeWidth: '4.5' }),
            h('circle', {
              cx: '30', cy: '30', r: r, fill: 'none',
              stroke: pal.fill, strokeWidth: '4.5', strokeLinecap: 'round',
              strokeDasharray: c, strokeDashoffset: dashOffset
            })
          ),
          h('div', { style: { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' } },
            h('span', { className: 'ac-mono', style: { fontSize: 13.5, fontWeight: 700, color: '#f8f1e0', lineHeight: 1 } }, String(value)),
            h('span', { className: 'ac-mono', style: { fontSize: 10.5, color: '#afa492', lineHeight: 1, marginTop: 2 } }, '/' + safeMax)
          )
        ),
        h('div', { style: { fontSize: 12, fontWeight: 600, color: '#e6dcc8', lineHeight: 1.25 } }, label),
        sublabel ? h('div', { className: 'ac-mono', style: { fontSize: 11, color: pal.text, lineHeight: 1.25 } }, sublabel) : null
      );
    }

    function AttributePipSeal(label, value, max) {
      var cap = max || 5;
      var clamped = Math.max(0, Math.min(cap, Number(value) || 0));
      var pips = [];
      for (var i = 0; i < cap; i++) {
        pips.push(h('span', {
          key: i,
          style: {
            display: 'inline-block',
            width: 7,
            height: 7,
            transform: 'rotate(45deg)',
            border: '1px solid ' + (i < clamped ? '#f6d992' : '#4b4156'),
            background: i < clamped ? '#e0b464' : '#26202e'
          }
        }));
      }
      return h('div', {
        style: {
          padding: '6px 8px',
          borderRadius: 5,
          background: '#1a1622',
          border: '1px solid #393042',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6
        }
      },
        h('span', { style: { fontSize: 12, color: '#cfc5b0' } }, label),
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 5 } },
          h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 3 } }, pips),
          h('span', { className: 'ac-mono', style: { fontSize: 12.5, fontWeight: 700, color: '#f0cb7f' } }, '+' + (Number(value) || 0))
        )
      );
    }

    function OriginCrestSvg(originId) {
      var inner = null;
      if (originId === 'liquidator') {
        inner = [
          h('path', { key: '1', d: 'M12 24 L28 24 M20 10 L20 28', stroke: '#c89b54', strokeWidth: '1.4' }),
          h('path', { key: '2', d: 'M12 16 L20 12 L28 16', fill: 'none', stroke: '#e6dec8', strokeWidth: '1.2' }),
          h('circle', { key: '3', cx: '12', cy: '20', r: '2.2', fill: '#8f7854' }),
          h('circle', { key: '4', cx: '28', cy: '20', r: '2.2', fill: '#8f7854' })
        ];
      } else if (originId === 'quartermaster') {
        inner = [
          h('circle', { key: '1', cx: '20', cy: '20', r: '7.5', fill: 'none', stroke: '#c89b54', strokeWidth: '1.5' }),
          h('circle', { key: '2', cx: '20', cy: '20', r: '2.2', fill: '#e6dec8' }),
          h('path', { key: '3', d: 'M20 12.5 L20 27.5 M12.5 20 L27.5 20 M14.7 14.7 L25.3 25.3 M25.3 14.7 L14.7 25.3', stroke: '#9e7f4c', strokeWidth: '1.1' })
        ];
      } else {
        inner = [
          h('path', { key: '1', d: 'M20 9 L28 20 L20 31 L12 20 Z', fill: 'none', stroke: '#8ab2d4', strokeWidth: '1.3' }),
          h('circle', { key: '2', cx: '20', cy: '20', r: '3', fill: '#c89b54' }),
          h('path', { key: '3', d: 'M10 12 L30 28', stroke: '#cf5c57', strokeWidth: '1.3' })
        ];
      }
      return h('svg', { viewBox: '0 0 40 40', style: { width: 34, height: 34, flexShrink: 0 }, 'aria-hidden': 'true' },
        h('circle', { cx: '20', cy: '20', r: '18', fill: '#121015', stroke: '#5e4b30', strokeWidth: '1.2' }),
        h('circle', { cx: '20', cy: '20', r: '15', fill: 'none', stroke: '#c89b54', strokeWidth: '0.6', opacity: '0.45' }),
        inner
      );
    }

    function FactionSigilSvg(factionId) {
      var shape = null;
      if (factionId === 'iron_crown') {
        shape = h('path', { d: 'M6 16 L8 9 L12 13 L16 9 L18 16 Z', fill: 'none', stroke: '#cf6863', strokeWidth: '1.4' });
      } else if (factionId === 'silver_guild') {
        shape = h('path', { d: 'M12 6 L17 12 L12 18 L7 12 Z', fill: 'none', stroke: '#e6c27a', strokeWidth: '1.4' });
      } else if (factionId === 'ashen_see') {
        shape = h('path', { d: 'M12 5 L12 19 M8 10 L16 10', stroke: '#8ab2d4', strokeWidth: '1.5' });
      } else {
        shape = h('path', { d: 'M6 15 Q12 7 18 15 L12 12 Z', fill: '#9b9181', stroke: '#dcd2bd', strokeWidth: '0.9' });
      }
      return h('svg', { viewBox: '0 0 24 24', style: { width: 20, height: 20, flexShrink: 0 }, 'aria-hidden': 'true' },
        h('rect', { x: '2', y: '2', width: '20', height: '20', rx: '3', fill: '#141217', stroke: '#362f38', strokeWidth: '1' }),
        shape
      );
    }

    function ItemFallbackSvg(itemId) {
      var bgId = 'ac_ibg_' + itemId;
      var mtId = 'ac_imt_' + itemId;
      var body = null;
      if (itemId === 'torch') {
        body = [
          h('path', { key: '1', d: 'M19 6 C14 11, 16 17, 20 18 C24 17, 26 11, 21 6 C22 10, 20 12, 19 6 Z', fill: '#eb8a3e' }),
          h('path', { key: '2', d: 'M19.5 10 C17.5 13, 18.5 16.5, 20 17.2 C21.5 16.5, 22.5 13, 20.5 10 Z', fill: '#f7d883' }),
          h('rect', { key: '3', x: '17', y: '17', width: '6', height: '4', rx: '1', fill: '#4f3524', stroke: '#a67c46', strokeWidth: '0.9' }),
          h('path', { key: '4', d: 'M18.2 21 L21.8 21 L20.8 34 L19.2 34 Z', fill: '#5e402c', stroke: '#302016', strokeWidth: '0.8' })
        ];
      } else if (itemId === 'bandage') {
        body = [
          h('ellipse', { key: '1', cx: '20', cy: '21', rx: '10', ry: '7', fill: '#cfc3ab', stroke: '#7d715c', strokeWidth: '1' }),
          h('ellipse', { key: '2', cx: '20', cy: '18', rx: '9.5', ry: '5.2', fill: '#e6dcc6', stroke: '#998b73', strokeWidth: '0.9' }),
          h('ellipse', { key: '3', cx: '20', cy: '18', rx: '3.4', ry: '1.8', fill: '#53493e' }),
          h('path', { key: '4', d: 'M26 22 L33 27 L30 30 L21 25 Z', fill: '#d9ceb8', stroke: '#857864', strokeWidth: '0.8' }),
          h('path', { key: '5', d: 'M17 22 L23 22 M20 19.5 L20 24.5', stroke: '#a83b38', strokeWidth: '1.5' })
        ];
      } else if (itemId === 'smoke_powder') {
        body = [
          h('path', { key: '1', d: 'M13 18 C10 24, 11 32, 20 32 C29 32, 30 24, 27 18 L23 13 L17 13 Z', fill: '#4f4857', stroke: '#9d92a8', strokeWidth: '1' }),
          h('path', { key: '2', d: 'M15 13 L25 13 L23 10 L17 10 Z', fill: '#706678' }),
          h('line', { key: '3', x1: '16', y1: '15.5', x2: '24', y2: '15.5', stroke: '#c89b54', strokeWidth: '1.4' }),
          h('circle', { key: '4', cx: '14', cy: '10', r: '2.2', fill: '#b7b1bf', opacity: '0.45' }),
          h('circle', { key: '5', cx: '27', cy: '9', r: '1.8', fill: '#b7b1bf', opacity: '0.35' })
        ];
      } else if (itemId === 'silver_bolts') {
        body = [
          h('line', { key: '1', x1: '11', y1: '29', x2: '27', y2: '11', stroke: '#b5bec7', strokeWidth: '1.8' }),
          h('polygon', { key: '2', points: '29,9 23.5,11 27,14.5', fill: '#e3ecf5' }),
          h('line', { key: '3', x1: '14', y1: '31', x2: '30', y2: '13', stroke: '#9ea8b3', strokeWidth: '1.6' }),
          h('polygon', { key: '4', points: '32,11 26.5,13 30,16.5', fill: '#d6e2ed' }),
          h('path', { key: '5', d: 'M10 26 L13 29 L11 32 L8 29 Z', fill: '#8c3b38' }),
          h('path', { key: '6', d: 'M13 28 L16 31 L14 34 L11 31 Z', fill: '#a84844' })
        ];
      } else if (itemId === 'repair_kit') {
        body = [
          h('rect', { key: '1', x: '8', y: '15', width: '24', height: '15', rx: '2', fill: '#4a3425', stroke: 'url(#' + mtId + ')', strokeWidth: '1.2' }),
          h('path', { key: '2', d: 'M15 15 L15 11.5 L25 11.5 L25 15', fill: 'none', stroke: 'url(#' + mtId + ')', strokeWidth: '1.4' }),
          h('line', { key: '3', x1: '8', y1: '21', x2: '32', y2: '21', stroke: '#c89b54', strokeWidth: '1', opacity: '0.7' }),
          h('rect', { key: '4', x: '18', y: '19', width: '4', height: '5', rx: '0.6', fill: '#e6c27a' })
        ];
      } else if (itemId === 'iron_scrap') {
        body = [
          h('polygon', { key: '1', points: '9,24 14,15 26,15 31,24 27,29 13,29', fill: '#4b525c', stroke: '#8e9aa8', strokeWidth: '1' }),
          h('polygon', { key: '2', points: '14,15 26,15 24,20 16,20', fill: '#77828f' }),
          h('polygon', { key: '3', points: '12,18 19,11 29,12 24,18', fill: '#5e6773', stroke: '#a6b2bf', strokeWidth: '0.9' })
        ];
      } else if (itemId === 'ashen_salt') {
        body = [
          h('polygon', { key: '1', points: '15,28 19,11 23,12 21,28', fill: '#9da3b5', stroke: '#dce2f0', strokeWidth: '0.9' }),
          h('polygon', { key: '2', points: '21,29 25,15 29,18 25,29', fill: '#787d91', stroke: '#c4cae0', strokeWidth: '0.8' }),
          h('polygon', { key: '3', points: '11,29 13,18 17,20 16,29', fill: '#686e82', stroke: '#b8bfd6', strokeWidth: '0.8' }),
          h('circle', { key: '4', cx: '20', cy: '10', r: '1.4', fill: '#d98bf0', opacity: '0.7' })
        ];
      } else if (itemId === 'rations') {
        body = [
          h('ellipse', { key: '1', cx: '20', cy: '24', rx: '11', ry: '6.5', fill: '#9c6c39', stroke: '#d4a366', strokeWidth: '1' }),
          h('path', { key: '2', d: 'M11 22 C13 15, 27 15, 29 22 Z', fill: '#b88449' }),
          h('path', { key: '3', d: 'M15 17 L18 21 M20 16 L22 20 M24 17 L25 21', stroke: '#6b4420', strokeWidth: '1.2' }),
          h('path', { key: '4', d: 'M12 28 L28 28', stroke: '#52351a', strokeWidth: '1.4' })
        ];
      } else if (itemId === 'fuel') {
        body = [
          h('path', { key: '1', d: 'M13 12 L27 12 L29 29 L11 29 Z', fill: '#3a291f', stroke: 'url(#' + mtId + ')', strokeWidth: '1.1' }),
          h('line', { key: '2', x1: '12', y1: '18', x2: '28', y2: '18', stroke: '#b08443', strokeWidth: '1.2' }),
          h('line', { key: '3', x1: '11.5', y1: '24', x2: '28.5', y2: '24', stroke: '#b08443', strokeWidth: '1.2' }),
          h('circle', { key: '4', cx: '20', cy: '21', r: '2.2', fill: '#d97736' })
        ];
      } else {
        body = [
          h('circle', { key: '1', cx: '20', cy: '20', r: '9', fill: '#2c2420', stroke: 'url(#' + mtId + ')', strokeWidth: '1.4' }),
          h('polygon', { key: '2', points: '20,13 25,20 20,27 15,20', fill: '#c89b54' })
        ];
      }
      return h('svg', { viewBox: '0 0 40 40', style: { width: '100%', height: '100%' }, 'aria-hidden': 'true' },
        h('defs', null,
          h('radialGradient', { id: bgId, cx: '50%', cy: '40%', r: '65%' },
            h('stop', { offset: '0%', stopColor: '#2c2420' }),
            h('stop', { offset: '100%', stopColor: '#121014' })
          ),
          h('linearGradient', { id: mtId, x1: '0%', y1: '0%', x2: '100%', y2: '100%' },
            h('stop', { offset: '0%', stopColor: '#ead29a' }),
            h('stop', { offset: '55%', stopColor: '#b08443' }),
            h('stop', { offset: '100%', stopColor: '#5c4220' })
          )
        ),
        h('rect', { width: '40', height: '40', fill: 'url(#' + bgId + ')' }),
        body
      );
    }

    var ITEM_ART_FILES = {
      fire_oil: 'items/fire_oil.jpg',
      herb_poultice: 'items/herb_poultice.jpg',
      scroll_fireball: 'items/scroll_fireball.jpg',
      incense: 'items/incense.jpg',
      ancient_relic: 'items/ancient_relic.jpg'
    };

    function ItemArtPlate(props) {
      var stFail = useState(false);
      var failed = stFail[0], setFailed = stFail[1];
      var artRel = props.artFile || ITEM_ART_FILES[props.itemId];
      var px = props.size === 'xs' ? 20 : props.size === 'sm' ? 32 : props.size === 'lg' ? 54 : 40;
      var ring = props.category === 'tactical'
        ? '#966146'
        : props.category === 'medical'
        ? '#508261'
        : props.category === 'trade'
        ? '#947746'
        : '#554a5b';
      return h('div', {
        title: props.name || props.itemId,
        style: {
          width: px,
          height: px,
          borderRadius: props.size === 'xs' || props.size === 'sm' ? 4 : 6,
          overflow: 'hidden',
          border: '1px solid ' + ring,
          background: '#1b1721',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }
      },
        artRel && !failed
          ? h('img', {
              src: props.ui.assetUrl(artRel),
              alt: props.name || props.itemId,
              onError: function () { setFailed(true); },
              style: { width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(1.12) contrast(1.06)' }
            })
          : ItemFallbackSvg(props.itemId)
      );
    }

    function EnemyEmblemSvg(templateId, isBoss, px) {
      var sz = px || 44;
      var paths = null;
      if (templateId === 'goblin_pack') {
        paths = [
          h('path', { key: '1', d: 'M7 22 L13 13 L18 16 L23 13 L29 22 L18 28 Z', fill: '#46573b', stroke: '#8fa679', strokeWidth: '1.2' }),
          h('circle', { key: '2', cx: '14', cy: '19', r: '1.5', fill: '#e6c27a' }),
          h('circle', { key: '3', cx: '22', cy: '19', r: '1.5', fill: '#e6c27a' }),
          h('line', { key: '4', x1: '6', y1: '30', x2: '30', y2: '6', stroke: '#b5a898', strokeWidth: '1.4' })
        ];
      } else if (templateId === 'mine_ghouls') {
        paths = [
          h('path', { key: '1', d: 'M10 26 C10 12, 26 12, 26 26 L22 30 L14 30 Z', fill: '#3a2f32', stroke: '#c48f8b', strokeWidth: '1.2' }),
          h('path', { key: '2', d: 'M13 21 L16 25 M23 21 L20 25 M18 18 L18 27', stroke: '#e07670', strokeWidth: '1.5' })
        ];
      } else if (templateId === 'chapel_wraiths') {
        paths = [
          h('path', { key: '1', d: 'M18 6 C11 12, 10 23, 12 30 L18 26 L24 30 C26 23, 25 12, 18 6 Z', fill: '#232c3b', stroke: '#8ab2d4', strokeWidth: '1.3' }),
          h('circle', { key: '2', cx: '15.5', cy: '16', r: '1.3', fill: '#cfe7fa' }),
          h('circle', { key: '3', cx: '20.5', cy: '16', r: '1.3', fill: '#cfe7fa' })
        ];
      } else if (templateId === 'corrupt_taxmen' || templateId === 'iron_warlord') {
        paths = [
          h('path', { key: '1', d: 'M9 10 L27 10 L25 24 L18 30 L11 24 Z', fill: '#2c2930', stroke: isBoss ? '#e6c27a' : '#9c93a3', strokeWidth: '1.4' }),
          h('path', { key: '2', d: 'M12 16 L24 16 M18 11 L18 27', stroke: '#cf6863', strokeWidth: '1.4' })
        ];
      } else if (templateId === 'mire_scavengers') {
        paths = [
          h('path', { key: '1', d: 'M9 26 L18 9 L27 26 Z', fill: '#2b2623', stroke: '#b8986b', strokeWidth: '1.3' }),
          h('line', { key: '2', x1: '8', y1: '16', x2: '28', y2: '23', stroke: '#e07670', strokeWidth: '1.4' })
        ];
      } else if (templateId === 'renegade_deserters') {
        paths = [
          h('path', { key: '1', d: 'M10 28 L12 11 L18 8 L24 11 L26 28 Z', fill: '#332325', stroke: '#c89b54', strokeWidth: '1.3' }),
          h('line', { key: '2', x1: '12', y1: '17', x2: '24', y2: '17', stroke: '#f0b9b6', strokeWidth: '1.8' })
        ];
      } else {
        paths = [
          h('circle', { key: '1', cx: '18', cy: '18', r: '11', fill: '#361418', stroke: '#e07670', strokeWidth: '1.5' }),
          h('circle', { key: '2', cx: '14', cy: '15', r: '1.6', fill: '#f5d08a' }),
          h('circle', { key: '3', cx: '22', cy: '15', r: '1.6', fill: '#f5d08a' }),
          h('circle', { key: '4', cx: '18', cy: '21', r: '2.2', fill: '#cf5c57' }),
          h('path', { key: '5', d: 'M8 10 L13 13 M28 10 L23 13 M8 26 L13 23 M28 26 L23 23', stroke: '#c89b54', strokeWidth: '1.4' })
        ];
      }
      return h('div', {
        style: {
          width: sz,
          height: sz,
          borderRadius: 6,
          border: '1px solid ' + (isBoss ? '#c85a54' : '#663438'),
          background: isBoss ? '#2a1216' : '#231417',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0
        }
      },
        h('svg', { viewBox: '0 0 36 36', style: { width: Math.round(sz * 0.72), height: Math.round(sz * 0.72) }, 'aria-hidden': 'true' }, paths)
      );
    }

    var ENEMY_ART_FILES = {
      blood_altar_fiend: 'enemies/blood_altar_fiend.jpg',
      iron_warlord: 'enemies/iron_warlord.jpg',
      chapel_wraiths: 'enemies/chapel_wraiths.jpg',
      mine_ghouls: 'enemies/mine_ghouls.jpg'
    };

    function EnemyArtPlate(props) {
      var stFail = useState(false);
      var failed = stFail[0], setFailed = stFail[1];
      var rel = ENEMY_ART_FILES[props.templateId];
      var px = props.size === 'lg' ? 76 : props.size === 'sm' ? 44 : 56;
      if (!rel || failed) {
        return EnemyEmblemSvg(props.templateId, props.isBoss, px);
      }
      return h('div', {
        style: {
          width: px,
          height: px,
          borderRadius: 6,
          overflow: 'hidden',
          flexShrink: 0,
          background: '#1e1519',
          border: '1px solid ' + (props.isBoss ? '#e06d67' : '#8a5d52'),
          boxShadow: props.isBoss ? '0 0 16px rgba(224,109,103,0.3)' : 'none'
        }
      },
        h('img', {
          src: props.ui.assetUrl(rel),
          alt: props.name || props.templateId,
          onError: function () { setFailed(true); },
          style: { width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(1.1) contrast(1.05)' }
        })
      );
    }

    function makeGlowSprite(r, g, b) {
      var sp = document.createElement('canvas');
      sp.width = 16;
      sp.height = 16;
      var sctx = sp.getContext('2d');
      if (sctx) {
        var grad = sctx.createRadialGradient(8, 8, 0.5, 8, 8, 8);
        grad.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',1)');
        grad.addColorStop(0.5, 'rgba(' + r + ',' + g + ',' + b + ',0.45)');
        grad.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
        sctx.fillStyle = grad;
        sctx.fillRect(0, 0, 16, 16);
      }
      return sp;
    }

    function StageAtmosphereCanvas(props) {
      var canvasRef = useRef(null);
      var sceneMode = props.sceneMode || 'camp';
      var weather = props.weather || '冷雾';
      var paused = Boolean(props.paused);

      useEffect(function () {
        var canvas = canvasRef.current;
        if (!canvas || paused) return;
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        var ctx = canvas.getContext('2d');
        if (!ctx) return;

        var raf = 0;
        var width = 1;
        var height = 1;
        var isVisible = true;
        var lastDraw = 0;

        function resize() {
          var rect = canvas.getBoundingClientRect();
          var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          width = Math.max(1, Math.floor(rect.width));
          height = Math.max(1, Math.floor(rect.height));
          canvas.width = Math.round(width * dpr);
          canvas.height = Math.round(height * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        resize();

        var resizeObs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
        if (resizeObs) resizeObs.observe(canvas);
        var interObs = typeof IntersectionObserver !== 'undefined'
          ? new IntersectionObserver(function (entries) {
              isVisible = Boolean(entries && entries[0] && entries[0].isIntersecting);
            }, { threshold: 0.01 })
          : null;
        if (interObs) interObs.observe(canvas);

        function onVis() {
          if (!document.hidden) lastDraw = performance.now();
        }
        document.addEventListener('visibilitychange', onVis);

        var isRain = weather === '细雨';
        var isCrisis = sceneMode === 'crisis';
        var count = isRain ? 36 : isCrisis ? 22 : 18;
        var glow = isRain
          ? null
          : isCrisis
          ? makeGlowSprite(224, 108, 92)
          : sceneMode === 'camp'
          ? makeGlowSprite(230, 174, 86)
          : makeGlowSprite(205, 196, 178);

        function spawn(randomY) {
          if (isRain) {
            return {
              x: Math.random() * (width + 40),
              y: randomY ? Math.random() * height : -10,
              vx: -1.4 - Math.random() * 0.8,
              vy: 5.5 + Math.random() * 3.5,
              size: 7 + Math.random() * 7,
              alpha: 0.16 + Math.random() * 0.2,
              life: 0,
              maxLife: 120
            };
          }
          return {
            x: Math.random() * width,
            y: randomY ? Math.random() * height : height + 6,
            vx: (Math.random() - 0.5) * 0.45,
            vy: -(0.35 + Math.random() * 0.65),
            size: 1.3 + Math.random() * 2.1,
            alpha: 0.28 + Math.random() * 0.45,
            life: Math.random() * 80,
            maxLife: 130 + Math.random() * 90
          };
        }

        var parts = [];
        for (var i = 0; i < count; i++) parts.push(spawn(true));

        function tick(now) {
          raf = requestAnimationFrame(tick);
          if (document.hidden || !isVisible) return;
          var elapsed = now - lastDraw;
          if (elapsed < 27) return;
          var dt = Math.min(elapsed, 64) / 16.67;
          lastDraw = now;
          ctx.clearRect(0, 0, width, height);
          if (isRain) {
            ctx.strokeStyle = 'rgba(182, 198, 214, 0.24)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (var j = 0; j < parts.length; j++) {
              var p = parts[j];
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(p.x + p.vx * 1.4, p.y + p.size);
              if (p.y > height + 10 || p.x < -20) parts[j] = spawn(false);
            }
            ctx.stroke();
          } else if (glow) {
            for (var k = 0; k < parts.length; k++) {
              var m = parts[k];
              m.x += m.vx * dt;
              m.y += m.vy * dt;
              m.life += dt;
              var fade = Math.sin(Math.min(1, m.life / m.maxLife) * Math.PI);
              var alpha = sceneMode === 'camp' || isCrisis ? m.alpha * fade : m.alpha * 0.48 * fade;
              if (alpha > 0.02) {
                ctx.globalAlpha = alpha;
                var rr = m.size * 2.6;
                ctx.drawImage(glow, m.x - rr, m.y - rr, rr * 2, rr * 2);
              }
              if (m.life >= m.maxLife || m.y < -10) parts[k] = spawn(false);
            }
            ctx.globalAlpha = 1;
          }
        }

        lastDraw = performance.now();
        raf = requestAnimationFrame(tick);
        return function () {
          cancelAnimationFrame(raf);
          if (resizeObs) resizeObs.disconnect();
          if (interObs) interObs.disconnect();
          document.removeEventListener('visibilitychange', onVis);
        };
      }, [sceneMode, weather, paused]);

      return h('canvas', {
        ref: canvasRef,
        'aria-hidden': 'true',
        style: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 1 }
      });
    }

    function RouteInkCanvas(props) {
      var canvasRef = useRef(null);
      var fx = props.from[0], fy = props.from[1];
      var tx = props.to[0], ty = props.to[1];

      useEffect(function () {
        var canvas = canvasRef.current;
        if (!canvas) return;
        var ctx = canvas.getContext('2d');
        if (!ctx) return;
        var reduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        var raf = 0;
        var progress = 0;
        var lastTime = performance.now();

        function drawFrame(now) {
          var rect = canvas.getBoundingClientRect();
          var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          var w = Math.max(1, Math.floor(rect.width));
          var hgt = Math.max(1, Math.floor(rect.height));
          if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(hgt * dpr)) {
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(hgt * dpr);
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, w, hgt);

          var x1 = (fx / 100) * w;
          var y1 = (fy / 100) * hgt;
          var x2 = (tx / 100) * w;
          var y2 = (ty / 100) * hgt;
          var mx = (x1 + x2) / 2;
          var my = (y1 + y2) / 2 - Math.min(28, Math.hypot(x2 - x1, y2 - y1) * 0.14);

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.quadraticCurveTo(mx, my, x2, y2);
          ctx.strokeStyle = 'rgba(232, 190, 108, 0.28)';
          ctx.lineWidth = 4.5;
          ctx.lineCap = 'round';
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.quadraticCurveTo(mx, my, x2, y2);
          ctx.strokeStyle = 'rgba(248, 224, 166, 0.8)';
          ctx.lineWidth = 1.4;
          ctx.stroke();

          var dt = Math.min(48, now - lastTime) / 1000;
          lastTime = now;
          if (!reduced) {
            progress = (progress + dt * 0.45) % 1;
            var t = progress;
            var inv = 1 - t;
            var px = inv * inv * x1 + 2 * inv * t * mx + t * t * x2;
            var py = inv * inv * y1 + 2 * inv * t * my + t * t * y2;
            var g = ctx.createRadialGradient(px, py, 0.5, px, py, 9);
            g.addColorStop(0, 'rgba(255, 240, 196, 0.95)');
            g.addColorStop(0.45, 'rgba(230, 180, 92, 0.5)');
            g.addColorStop(1, 'rgba(230, 180, 92, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(px, py, 9, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          if (!reduced && !document.hidden) raf = requestAnimationFrame(drawFrame);
        }

        raf = requestAnimationFrame(drawFrame);
        return function () { cancelAnimationFrame(raf); };
      }, [fx, fy, tx, ty]);

      return h('canvas', {
        ref: canvasRef,
        'aria-hidden': 'true',
        style: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 1 }
      });
    }

    function EmberOverlayCanvas(props) {
      var canvasRef = useRef(null);
      var mood = props.mood || 'campfire';
      var weather = props.weather || '阴霾';
      var density = props.density || 'normal';

      useEffect(function () {
        var canvas = canvasRef.current;
        if (!canvas) return;
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        var ctx = canvas.getContext('2d');
        if (!ctx) return;

        var isVisible = true;
        var width = 1;
        var height = 1;
        var lastDraw = 0;
        var phaseClock = 0;

        function resize() {
          var rect = canvas.getBoundingClientRect();
          var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          width = Math.max(1, rect.width);
          height = Math.max(1, rect.height);
          canvas.width = Math.max(1, Math.round(width * dpr));
          canvas.height = Math.max(1, Math.round(height * dpr));
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        resize();

        var resizeObs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
        if (resizeObs) resizeObs.observe(canvas);
        var interObs = typeof IntersectionObserver !== 'undefined'
          ? new IntersectionObserver(function (entries) {
              isVisible = Boolean(entries && entries[0] && entries[0].isIntersecting);
            }, { threshold: 0.01 })
          : null;
        if (interObs) interObs.observe(canvas);

        var count = mood === 'day' ? (density === 'compact' ? 6 : 10) : (density === 'compact' ? 12 : 22);
        var sprite = mood === 'day' ? makeGlowSprite(235, 214, 175) : makeGlowSprite(248, 166, 76);
        var motes = [];
        for (var i = 0; i < count; i++) {
          motes.push({
            x: 0.2 + Math.random() * 0.65,
            y: 0.5 + Math.random() * 0.5,
            vx: (Math.random() - 0.5) * 0.00045,
            vy: -(0.00045 + Math.random() * 0.00075),
            size: 1.2 + Math.random() * 1.9,
            alpha: 0.38 + Math.random() * 0.52,
            phase: Math.random() * Math.PI * 2
          });
        }
        var isRain = weather === '细雨';
        var drops = [];
        if (isRain) {
          var dc = density === 'compact' ? 12 : 24;
          for (var j = 0; j < dc; j++) {
            drops.push({ x: Math.random(), y: Math.random(), speed: 0.007 + Math.random() * 0.006, len: 6 + Math.random() * 8 });
          }
        }

        var rafId = 0;
        function tick(now) {
          rafId = requestAnimationFrame(tick);
          if (document.hidden || !isVisible) return;
          var elapsed = now - lastDraw;
          if (elapsed < 27) return;
          var dt = Math.min(elapsed, 64) / 16.67;
          lastDraw = now;
          phaseClock += dt;
          ctx.clearRect(0, 0, width, height);

          for (var a = 0; a < motes.length; a++) {
            var m = motes[a];
            m.x += (m.vx + Math.sin(phaseClock * 0.03 + m.phase) * 0.00025) * dt;
            m.y += m.vy * dt;
            if (m.y < 0.08 || m.x < 0.05 || m.x > 0.95) {
              m.x = 0.24 + Math.random() * 0.58;
              m.y = 0.85 + Math.random() * 0.14;
            }
            var fl = 0.65 + 0.35 * Math.sin(phaseClock * 0.09 + m.phase);
            var px = m.x * width;
            var py = m.y * height;
            var r = m.size * 2.5;
            ctx.globalAlpha = mood === 'day' ? m.alpha * fl * 0.45 : m.alpha * fl;
            ctx.drawImage(sprite, px - r, py - r, r * 2, r * 2);
          }
          ctx.globalAlpha = 1;

          if (drops.length > 0) {
            ctx.strokeStyle = 'rgba(186, 206, 224, 0.24)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (var b = 0; b < drops.length; b++) {
              var dr = drops[b];
              dr.y += dr.speed * dt;
              dr.x -= dr.speed * 0.16 * dt;
              if (dr.y > 1.05 || dr.x < -0.05) {
                dr.y = -0.05;
                dr.x = Math.random() * 1.1;
              }
              var rx = dr.x * width;
              var ry = dr.y * height;
              ctx.moveTo(rx, ry);
              ctx.lineTo(rx - 2, ry + dr.len);
            }
            ctx.stroke();
          }
        }

        lastDraw = performance.now();
        rafId = requestAnimationFrame(tick);
        return function () {
          cancelAnimationFrame(rafId);
          if (resizeObs) resizeObs.disconnect();
          if (interObs) interObs.disconnect();
        };
      }, [mood, weather, density]);

      return h('canvas', {
        ref: canvasRef,
        'aria-hidden': 'true',
        style: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 1 }
      });
    }
`;
