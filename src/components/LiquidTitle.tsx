"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { onIntroDone } from "@/lib/intro";

/*
 * Repaints the hero's DOM headline onto a canvas, then runs it through a
 * small fluid sim so the letters smear and ripple behind the cursor, split
 * into colour fringes when moved fast, rise out of the noise on load, and
 * melt upward as the hero scrolls away.
 *
 * The DOM heading stays in place for layout, SEO and screen readers; this
 * only paints over it once WebGL is confirmed working (see onReady).
 */

const vert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Velocity field: advect last frame, decay it, splat the pointer's motion in.
const simFrag = /* glsl */ `
  precision highp float;
  uniform sampler2D uPrev;
  uniform vec2 uMouse;
  uniform vec2 uVel;
  uniform float uAspect;
  uniform float uRadius;
  varying vec2 vUv;
  void main() {
    vec2 v0 = texture2D(uPrev, vUv).xy;
    vec2 prev = texture2D(uPrev, vUv - v0 * 0.012).xy;
    vec2 d = vUv - uMouse;
    d.x *= uAspect;
    float splat = exp(-dot(d, d) / uRadius);
    vec2 v = prev * 0.955 + uVel * splat;
    gl_FragColor = vec4(clamp(v, -1.0, 1.0), 0.0, 1.0);
  }
`;

const renderFrag = /* glsl */ `
  precision highp float;
  uniform sampler2D uText;
  uniform sampler2D uFlow;
  uniform vec3 uBg;
  uniform vec3 uAccent;
  uniform float uTime;
  uniform float uReveal;
  uniform float uScroll;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }

  void main() {
    vec2 flow = texture2D(uFlow, vUv).xy;
    float intro = 1.0 - uReveal;
    vec2 uv = vUv;

    // Breathing: a barely-there wobble so the type never sits dead still.
    uv.x += sin(uv.y * 14.0 + uTime * 0.8) * 0.0012;

    // Load-in: heavy turbulence that settles into crisp type.
    float n = noise(vec2(vUv.x * 5.0, vUv.y * 9.0 - uTime * 0.6));
    uv += (vec2(n, noise(vUv * 7.0 + uTime * 0.3)) - 0.5) * 0.18 * intro * intro;

    // Scroll: drips stretch the letters upward as the hero leaves.
    float drip = noise(vec2(vUv.x * 18.0, 1.0)) * 0.7 + 0.3;
    uv.y -= uScroll * uScroll * drip * 0.45;

    // Pointer wake.
    uv -= flow * 0.07;

    // Fast strokes leave an accent-coloured ghost of the letters behind.
    float speed = length(flow);
    vec2 dir = normalize(flow + vec2(1e-4, 0.0));
    float lag = min(speed * 0.05, 0.035) + intro * 0.025 + uScroll * 0.03;
    vec4 text = texture2D(uText, uv);
    vec4 ghost = texture2D(uText, uv + dir * lag);

    // Bottom-up reveal with a ragged noisy edge.
    float edge = uReveal * 1.35 - 0.2;
    float mask = 1.0 - smoothstep(edge - 0.15, edge, vUv.y * 0.6 + noise(vUv * vec2(10.0, 3.0)) * 0.4);
    mask = uReveal >= 1.0 ? 1.0 : mask;

    float ghostAmt = ghost.a * (1.0 - text.a) * smoothstep(0.0, 0.25, speed + intro + uScroll) * mask;
    vec3 col = mix(uBg, uAccent, ghostAmt * 0.9);
    col = mix(col, text.rgb, text.a * mask);
    gl_FragColor = vec4(col, 1.0);
  }
`;

function cssColorToVec3(color: string): THREE.Color {
  const probe = document.createElement("canvas").getContext("2d")!;
  probe.fillStyle = color;
  const c = new THREE.Color();
  c.setStyle(probe.fillStyle as string, THREE.LinearSRGBColorSpace);
  return c;
}

type Props = {
  container: React.RefObject<HTMLElement | null>;
  title: React.RefObject<HTMLElement | null>;
  onReady: () => void;
  onLost: () => void;
};

export default function LiquidTitle({ container, title, onReady, onLost }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = container.current;
    const heading = title.current;
    if (!canvas || !host || !heading) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
    } catch {
      return; // No WebGL: the DOM heading stays visible.
    }
    const halfFloatOk = renderer.capabilities.isWebGL2 || renderer.extensions.has("OES_texture_half_float");
    if (!halfFloatOk) {
      renderer.dispose();
      return;
    }
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    const dpr = Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(dpr);

    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new THREE.PlaneGeometry(2, 2);

    // Text texture painted from the DOM.
    const textCanvas = document.createElement("canvas");
    const textCtx = textCanvas.getContext("2d")!;
    const textTex = new THREE.CanvasTexture(textCanvas);
    textTex.colorSpace = THREE.NoColorSpace;
    textTex.minFilter = THREE.LinearFilter;
    textTex.generateMipmaps = false;

    // Ping-pong velocity buffers at quarter resolution.
    const rtOpts = {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
    } as const;
    let rtA = new THREE.WebGLRenderTarget(1, 1, rtOpts);
    let rtB = new THREE.WebGLRenderTarget(1, 1, rtOpts);

    const simMat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: simFrag,
      uniforms: {
        uPrev: { value: rtA.texture },
        uMouse: { value: new THREE.Vector2(-10, -10) },
        uVel: { value: new THREE.Vector2() },
        uAspect: { value: 1 },
        uRadius: { value: 0.0035 },
      },
    });
    const simScene = new THREE.Scene();
    simScene.add(new THREE.Mesh(quad, simMat));

    const renderMat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: renderFrag,
      uniforms: {
        uText: { value: textTex },
        uFlow: { value: rtB.texture },
        uBg: { value: new THREE.Color() },
        uAccent: { value: new THREE.Color() },
        uTime: { value: 0 },
        uReveal: { value: 0 },
        uScroll: { value: 0 },
      },
    });
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(quad, renderMat));

    let width = 0;
    let height = 0;

    function paintText() {
      const hostRect = host!.getBoundingClientRect();
      textCanvas.width = Math.max(1, Math.round(width * dpr));
      textCanvas.height = Math.max(1, Math.round(height * dpr));
      textCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      textCtx.clearRect(0, 0, width, height);

      // Colours come from the theme variables, which switch instantly. The
      // element's computed `color` can't be used: body fades its colour
      // over 0.4s on a theme change, so right after a toggle it still
      // reports the old theme's text colour, which is almost exactly the
      // new background, and the name would be painted invisible.
      const rootStyle = getComputedStyle(document.documentElement);
      const themeColor = (name: string, fallback: string) => rootStyle.getPropertyValue(`--${name}`).trim() || fallback;

      heading!.querySelectorAll<HTMLElement>("[data-run]").forEach((run) => {
        const cs = getComputedStyle(run);
        const rect = run.getBoundingClientRect();
        textCtx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        textCtx.fillStyle = run.dataset.run === "accent" ? themeColor("accent", "#ff5b23") : themeColor("fg", "#ebe5d9");
        (textCtx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
        textCtx.textBaseline = "alphabetic";
        const m = textCtx.measureText(run.textContent ?? "");
        const baseline = rect.top - hostRect.top + (rect.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
        textCtx.fillText(run.textContent ?? "", rect.left - hostRect.left, baseline);
      });
      textTex.needsUpdate = true;

      renderMat.uniforms.uBg.value.copy(cssColorToVec3(themeColor("bg", "#0f0e0c")));
      renderMat.uniforms.uAccent.value.copy(cssColorToVec3(themeColor("accent", "#ff5b23")));
    }

    function resize() {
      const rect = host!.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      renderer.setSize(width, height, false);
      canvas!.style.width = `${width}px`;
      canvas!.style.height = `${height}px`;
      const sw = Math.max(8, Math.round(width / 4));
      const sh = Math.max(8, Math.round(height / 4));
      rtA.setSize(sw, sh);
      rtB.setSize(sw, sh);
      simMat.uniforms.uAspect.value = width / height;
      paintText();
    }

    // Pointer, in UV space (origin bottom-left).
    const pointer = { x: -10, y: -10, px: -10, py: -10, inside: false };
    function onPointer(e: PointerEvent) {
      const rect = host!.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = 1 - (e.clientY - rect.top) / rect.height;
      if (!pointer.inside) {
        pointer.px = x;
        pointer.py = y;
      }
      pointer.x = x;
      pointer.y = y;
      pointer.inside = x >= -0.1 && x <= 1.1 && y >= -0.1 && y <= 1.1;
    }

    let reveal = 0;
    let revealing = false;
    const offIntro = onIntroDone(() => {
      revealing = true;
    });

    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(host);

    const themeObserver = new MutationObserver(() => requestAnimationFrame(paintText));
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    let resizeTimer = 0;
    function onResize() {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 120);
    }

    let last = performance.now();
    let elapsed = 0;
    let raf = 0;
    let readyFired = false;

    function frame() {
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;
      const t = elapsed;

      if (revealing && reveal < 1) reveal = Math.min(1, reveal + dt / 1.6);
      const eased = 1 - Math.pow(1 - reveal, 3);

      const vx = pointer.inside ? (pointer.x - pointer.px) * 14 : 0;
      const vy = pointer.inside ? (pointer.y - pointer.py) * 14 : 0;
      pointer.px = pointer.x;
      pointer.py = pointer.y;

      simMat.uniforms.uPrev.value = rtA.texture;
      simMat.uniforms.uMouse.value.set(pointer.x, pointer.y);
      simMat.uniforms.uVel.value.set(vx, vy);
      renderer.setRenderTarget(rtB);
      renderer.render(simScene, camera);
      renderer.setRenderTarget(null);

      const scroll = Math.min(1, Math.max(0, window.scrollY / (height || 1)));
      renderMat.uniforms.uFlow.value = rtB.texture;
      renderMat.uniforms.uTime.value = t;
      renderMat.uniforms.uReveal.value = eased;
      renderMat.uniforms.uScroll.value = scroll;
      renderer.render(scene, camera);

      [rtA, rtB] = [rtB, rtA];

      if (!readyFired) {
        readyFired = true;
        onReady();
      }
    }

    function onContextLost(e: Event) {
      e.preventDefault();
      cancelAnimationFrame(raf);
      onLost();
    }
    canvas.addEventListener("webglcontextlost", onContextLost);

    let cancelled = false;
    document.fonts.ready.then(() => {
      if (cancelled) return;
      resize();
      window.addEventListener("pointermove", onPointer, { passive: true });
      window.addEventListener("resize", onResize);
      raf = requestAnimationFrame(frame);
    });

    return () => {
      cancelled = true;
      canvas.removeEventListener("webglcontextlost", onContextLost);
      offIntro();
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("resize", onResize);
      io.disconnect();
      themeObserver.disconnect();
      rtA.dispose();
      rtB.dispose();
      textTex.dispose();
      simMat.dispose();
      renderMat.dispose();
      quad.dispose();
      renderer.dispose();
    };
  }, [container, title, onReady, onLost]);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}
