"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import styles from "./vayn-viewer.module.css";

const greeting = "Hi, I’m Vayn, your AI assistant.";
const clickable = "a[href], button, input[type=button], input[type=submit], input[type=reset], input[type=checkbox], input[type=radio], select, summary, [role=button], [role=link], [role=menuitem], [role=tab], [role=switch], label[for]";
const idleLooks = [
  [0, 0],
  [-.9, -.3],
  [-.38, .72],
  [.84, .25],
  [.55, -.66],
  [0, 0],
];
const lookStepMs = 1300;
const inactivityDelay = 2500;

function getIdleLook(elapsed) {
  const step = (elapsed / lookStepMs) % idleLooks.length;
  const index = Math.floor(step);
  const from = idleLooks[index];
  const to = idleLooks[(index + 1) % idleLooks.length];
  const progress = Math.min(1, (step - index) / .72);
  const eased = progress * progress * (3 - 2 * progress);
  return [
    from[0] + (to[0] - from[0]) * eased,
    from[1] + (to[1] - from[1]) * eased,
  ];
}
const layers = [0, 1, 2, 3, 4];
const faceParts = [
  { depth: 0, path: "M0,102L0,0L464,0L464,102L425,102L425,47L39,47L39,102Z" },
  { depth: 32, path: "M144,207L184.27,187.79L167.77,159.21L131,184.48L134.5,140L101.5,140L105,184.48L68.23,159.21L51.73,187.79L92,207L51.73,226.21L68.23,254.79L105,229.52L101.5,274L134.5,274L131,229.52L167.77,254.79L184.27,226.21Z" },
  { depth: 32, path: "M373,207L413.27,187.79L396.77,159.21L360,184.48L363.5,140L330.5,140L334,184.48L297.23,159.21L280.73,187.79L321,207L280.73,226.21L297.23,254.79L334,229.52L330.5,274L363.5,274L360,229.52L396.77,254.79L413.27,226.21Z" },
  { depth: 0, path: "M32,295L0,295L0.17,306.12L0.69,316.5L1.59,326.14L2.88,335.07L4.57,343.29L6.7,350.81L9.28,357.66L12.33,363.84L15.88,369.37L19.92,374.27L24.5,378.53L29.63,382.19L35.32,385.24L41.61,387.71L48.5,389.61L56.01,390.95L64.17,391.74L73,392L180,392L183.36,392.22L186.46,392.85L189.3,393.87L191.9,395.26L194.26,396.98L196.41,399L198.34,401.3L200.08,403.85L201.63,406.62L203,409.59L204.2,412.73L205.26,416L206.17,419.38L206.95,422.85L207.62,426.37L208.17,429.93L208.63,433.48L209,437L255,437L255.37,433.48L255.83,429.93L256.38,426.37L257.05,422.85L257.83,419.38L258.74,416L259.8,412.73L261,409.59L262.37,406.62L263.92,403.85L265.66,401.3L267.59,399L269.74,396.98L272.1,395.26L274.7,393.87L277.54,392.85L280.64,392.22L284,392L391,392L399.83,391.74L407.99,390.95L415.5,389.61L422.39,387.71L428.68,385.24L434.37,382.19L439.5,378.53L444.08,374.27L448.12,369.37L451.67,363.84L454.72,357.66L457.3,350.81L459.43,343.29L461.12,335.07L462.41,326.14L463.31,316.5L463.83,306.12L464,295L432,295L431.77,299.43L431.4,303.72L430.9,307.86L430.25,311.83L429.46,315.62L428.52,319.22L427.42,322.62L426.17,325.8L424.75,328.75L423.17,331.46L421.41,333.92L419.48,336.11L417.37,338.03L415.08,339.65L412.6,340.97L409.93,341.98L407.07,342.66L404,343L397.55,343.48L390.89,343.93L384.06,344.34L377.07,344.73L369.97,345.08L362.78,345.41L355.53,345.71L348.26,345.99L341,346.25L333.77,346.49L326.62,346.72L319.56,346.93L312.63,347.12L305.86,347.31L299.28,347.49L292.92,347.66L286.82,347.83L281,348L275.98,348.64L271.26,349.56L266.83,350.76L262.69,352.24L258.85,354.02L255.3,356.07L252.03,358.42L249.06,361.06L246.37,364L243.98,367.23L241.86,370.76L240.04,374.59L238.49,378.73L237.23,383.16L236.25,387.91L235.56,392.96L235.14,398.32L235,404L232,404L229,404L228.86,398.32L228.44,392.96L227.75,387.91L226.77,383.16L225.51,378.73L223.96,374.59L222.14,370.76L220.02,367.23L217.63,364L214.94,361.06L211.97,358.42L208.7,356.07L205.15,354.02L201.31,352.24L197.17,350.76L192.74,349.56L188.02,348.64L183,348L177.18,347.83L171.08,347.66L164.72,347.49L158.14,347.31L151.37,347.12L144.44,346.93L137.38,346.72L130.23,346.49L123,346.25L115.74,345.99L108.47,345.71L101.22,345.41L94.03,345.08L86.93,344.73L79.94,344.34L73.11,343.93L66.45,343.48L60,343L56.93,342.66L54.07,341.98L51.4,340.97L48.92,339.65L46.63,338.03L44.52,336.11L42.59,333.92L40.83,331.46L39.25,328.75L37.83,325.8L36.58,322.62L35.48,319.22L34.54,315.62L33.75,311.83L33.1,307.86L32.6,303.72L32.23,299.43Z" },
];

function VaynGeometry() {
  return faceParts.map(({ depth, path }, index) => (
    <span key={index} className={styles.part} data-eye-blink={depth > 0 ? "" : undefined} style={{ "--eye-origin": index === 1 ? "25.43% 47.52%" : "74.78% 47.52%" }}>
      <span className={styles.part} data-eye-spin={depth > 0 ? "" : undefined}>
        {layers.map(layer => {
          const surface = layer === 0 || layer === layers.length - 1;
          const id = `vayn-glass-${index}-${layer}`;
          return (
            <svg
              key={layer}
              viewBox="0 -13.5 464 464"
              className={styles.plane}
              style={{ "--depth": `${-(depth + layer)}px` }}
            >
              {surface ? (
                <>
                  <defs>
                    <linearGradient id={`${id}-body`} x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#effaff" stopOpacity=".63" />
                      <stop offset="29%" stopColor="#b8d2e5" stopOpacity=".32" />
                      <stop offset="50%" stopColor="#73889c" stopOpacity=".13" />
                      <stop offset="76%" stopColor="#bacbd9" stopOpacity=".22" />
                      <stop offset="100%" stopColor="#e8f6ff" stopOpacity=".48" />
                    </linearGradient>
                    <linearGradient id={`${id}-edge`} x1="0%" y1="0%" x2="75%" y2="100%">
                      <stop offset="0%" stopColor="#ffffff" stopOpacity=".95" />
                      <stop offset="24%" stopColor="#e1f4ff" stopOpacity=".78" />
                      <stop offset="48%" stopColor="#8096ab" stopOpacity=".28" />
                      <stop offset="74%" stopColor="#d2e0eb" stopOpacity=".52" />
                      <stop offset="100%" stopColor="#ffffff" stopOpacity=".82" />
                    </linearGradient>
                    <linearGradient id={`${id}-reflection`} x1="0%" y1="100%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#fff" stopOpacity="0" />
                      <stop offset="34%" stopColor="#fff" stopOpacity="0" />
                      <stop offset="44%" stopColor="#e0f2ff" stopOpacity=".16" />
                      <stop offset="51%" stopColor="#fff" stopOpacity=".28" />
                      <stop offset="55%" stopColor="#fff" stopOpacity=".04" />
                      <stop offset="100%" stopColor="#fff" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d={path} fill={`url(#${id}-body)`} stroke={`url(#${id}-edge)`} strokeWidth="3.2" strokeLinejoin="round" />
                  <path d={path} fill={`url(#${id}-reflection)`} />
                </>
              ) : (
                <path d={path} fill="#9db6ca" fillOpacity=".045" stroke="#e5f4ff" strokeOpacity=".22" strokeWidth="1.15" strokeLinejoin="round" />
              )}
            </svg>
          );
        })}
      </span>
    </span>
  ));
}

function usePrismaticGlass(canvasRef, faceRef, pose) {
  useEffect(() => {
    const canvas = canvasRef.current;
    const fallback = faceRef.current;
    if (!canvas || !fallback) return;
    let renderer, material, frame, observer;
    const geometries = [];
    let stopped = false;
    const showFallback = () => {
      fallback.style.opacity = "";
      canvas.style.opacity = "0";
    };
    function dispose() {
      stopped = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      for (const geometry of geometries) geometry.dispose();
      material?.dispose();
      renderer?.dispose();
      showFallback();
    }
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x080808, 0);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.35;
      const scene = new THREE.Scene();
      material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: true,
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vWorld;
          void main() {
            vNormal = normalize(mat3(modelMatrix) * normal);
            vec4 world = modelMatrix * vec4(position, 1.0);
            vWorld = world.xyz;
            gl_Position = projectionMatrix * viewMatrix * world;
          }
        `,
        fragmentShader: `
          varying vec3 vNormal;
          varying vec3 vWorld;
          const vec3 vaynGold = vec3(0.82279, 0.70838, 0.31855); // #eadb99
          const vec3 vaynMint = vec3(0.31855, 0.82279, 0.44520); // #99eab2
          const vec3 vaynBlue = vec3(0.02122, 0.06480, 0.55201); // #2848c4
          const vec3 vaynPeriwinkle = vec3(0.31855, 0.39157, 0.82279); // #99a8ea
          const vec3 vaynWhite = vec3(0.91310, 0.91310, 0.91310); // #f5f5f5
          vec3 tint(vec3 hue) {
            return mix(vaynWhite, hue, 0.36);
          }
          vec3 rainbow(float phase) {
            float band = fract(phase) * 4.0;
            float blend = smoothstep(0.0, 1.0, fract(band));
            if (band < 1.0) return tint(mix(vaynGold, vaynMint, blend));
            if (band < 2.0) return tint(mix(vaynMint, vaynBlue, blend));
            if (band < 3.0) return tint(mix(vaynBlue, vaynPeriwinkle, blend));
            return tint(mix(vaynPeriwinkle, vaynGold, blend));
          }
          vec3 studio(vec3 d) {
            d = normalize(d);
            vec3 c = vec3(0.005, 0.008, 0.017);
            float a = pow(max(0.0, dot(d, normalize(vec3(-0.75, 0.6, 0.35)))), 34.0);
            float b = pow(max(0.0, dot(d, normalize(vec3(0.72, -0.35, 0.45)))), 40.0);
            float e = pow(max(0.0, dot(d, normalize(vec3(0.25, 0.95, 0.15)))), 22.0);
            float f = pow(max(0.0, dot(d, normalize(vec3(-0.25, -0.45, -0.85)))), 15.0);
            float g = pow(max(0.0, dot(d, normalize(vec3(0.9, 0.1, -0.3)))), 20.0);
            c += a * tint(vaynMint) * 1.8;
            c += b * tint(vaynGold) * 1.6;
            c += e * vaynWhite * 2.4;
            c += f * tint(vaynBlue) * 1.0;
            c += g * tint(vaynPeriwinkle) * 1.2;
            return c;
          }
          void main() {
            vec3 n = normalize(vNormal);
            vec3 view = normalize(cameraPosition - vWorld);
            float nv = clamp(dot(n, view), 0.0, 1.0);
            float rim = pow(1.0 - nv, 0.72);
            float fresnel = 0.04 + 0.96 * pow(1.0 - nv, 3.0);
            vec3 reflected = reflect(-view, n);
            vec3 redRay = refract(-view, n, 1.0 / 1.47);
            vec3 greenRay = refract(-view, n, 1.0 / 1.52);
            vec3 blueRay = refract(-view, n, 1.0 / 1.60);
            vec3 dispersed = vec3(studio(redRay).r, studio(greenRay).g, studio(blueRay).b);
            float angle = atan(n.y, n.x + 0.00001);
            vec3 spectrum = rainbow(angle / 6.283185 + vWorld.z * 0.6);
            float bevel = smoothstep(0.035, 0.72, 1.0 - abs(n.z));
            float caustic = pow(max(0.0, sin(angle * 3.0 + vWorld.y * 2.8 + vWorld.x * 1.7)), 5.0);
            vec3 center = vec3(0.004, 0.006, 0.010) + dispersed * 0.20 + studio(reflected) * 0.08;
            vec3 glossy = studio(reflected) * (fresnel * 0.95 + bevel * 0.42);
            vec3 prism = spectrum * (rim * 0.37 + bevel * 0.32) + mix(vec3(dot(dispersed, vec3(0.2126, 0.7152, 0.0722))), dispersed, 0.35) * (rim * 0.3 + bevel * 0.21);
            vec3 glint = vec3(0.84, 0.94, 1.0) * caustic * (rim * 0.8 + bevel * 0.38);
            vec3 color = center + glossy * 1.2 + prism * 1.9 + glint * 1.45 + bevel * vec3(0.13, 0.15, 0.19);
            color = color / (1.0 + color * 0.38);
            float alpha = clamp(0.15 + rim * 1.1 + bevel * 1.15 + caustic * bevel * 0.24, 0.12, 0.98);
            gl_FragColor = vec4(color, alpha);
            #include <colorspace_fragment>
          }
        `,
      });
      const camera = new THREE.PerspectiveCamera(29, 1, .1, 30);
      camera.position.z = 4.8;
      const root = new THREE.Group();
      scene.add(root);
      const eyes = [];
      const loader = new SVGLoader();
      for (const { depth, path } of faceParts) {
        const parsed = loader.parse('<svg xmlns="http://www.w3.org/2000/svg"><path d="' + path + '"/></svg>');
        const shapes = parsed.paths.flatMap(item => item.toShapes(true));
        const geometry = new THREE.ExtrudeGeometry(shapes, {
          depth: 13, steps: 1, bevelEnabled: true,
          bevelThickness: 11, bevelSize: 10, bevelSegments: 9, curveSegments: 12,
        });
        geometry.computeBoundingBox();
        const center = geometry.boundingBox.getCenter(new THREE.Vector3());
        geometry.translate(-center.x, -center.y, -center.z);
        geometry.rotateX(Math.PI);
        geometry.scale(1 / 232, 1 / 232, 1 / 232);
        geometries.push(geometry);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set((center.x - 232) / 232, (218.5 - center.y) / 232, -depth / 232);
        root.add(mesh);
        if (depth > 0) eyes.push(mesh);
      }
      const ease = t => t * t * (3 - 2 * t);
      function resize() {
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(2.48 / camera.aspect / (2 * camera.position.z)));
        camera.updateProjectionMatrix();
      }
      function draw(now) {
        if (stopped) return;
        const state = pose.current;
        root.rotation.set(THREE.MathUtils.degToRad(-state.pitch), THREE.MathUtils.degToRad(state.yaw), 0);
        eyes.forEach((eye, index) => {
          const blink = Math.min(1, Math.max(0, (now - state.blink) / 460));
          const spin = Math.min(1, Math.max(0, (now - state.spins[index]) / 480));
          eye.rotation.x = Math.PI * 2 * ease(blink);
          eye.rotation.z = (index === 0 ? -1 : 1) * Math.PI * 2 * ease(spin);
        });
        if (canvas.clientWidth && canvas.clientHeight && !document.hidden) {
          renderer.render(scene, camera);
          canvas.style.opacity = "1";
          fallback.style.opacity = "0";
        }
        frame = requestAnimationFrame(draw);
      }
      observer = new ResizeObserver(resize);
      observer.observe(canvas);
      resize();
      const onLost = event => { event.preventDefault(); dispose(); };
      canvas.addEventListener("webglcontextlost", onLost, { once: true });
      frame = requestAnimationFrame(draw);
      return () => {
        canvas.removeEventListener("webglcontextlost", onLost);
        dispose();
      };
    } catch (error) {
      dispose();
      console.warn("Vayn glass renderer unavailable", error);
    }
  }, [canvasRef, faceRef, pose]);
}

export default function VaynViewer({ panelRef, canRise, onClose }) {
  const overlayRef = useRef(null);
  const faceRef = useRef(null);
  const canvasRef = useRef(null);
  const pose = useRef({ pitch: 0, yaw: 0, blink: -Infinity, spins: [-Infinity, -Infinity] });
  usePrismaticGlass(canvasRef, faceRef, pose);
  const headingRef = useRef(null);
  const interaction = useRef({ lastInput: -Infinity, lastPointer: -Infinity, x: 0, y: 0, flip: null });
  const [reducedMotion, setReducedMotion] = useState(null);
  const [landed, setLanded] = useState(false);
  const [heading, setHeading] = useState("");

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(motion.matches);
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (canRise && reducedMotion === true) setLanded(true);
  }, [canRise, reducedMotion]);

  useEffect(() => {
    if (!landed) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setHeading(greeting);
      return;
    }
    let length = 0;
    const timer = window.setInterval(() => {
      setHeading(greeting.slice(0, ++length));
      if (length === greeting.length) clearInterval(timer);
    }, 24);
    return () => clearInterval(timer);
  }, [landed]);

  useLayoutEffect(() => {
    const form = panelRef.current?.querySelector("form");
    if (!form) return;
    const viewport = window.visualViewport;
    const nav = document.querySelector('nav[aria-label="Main navigation"]');
    const headingElement = headingRef.current;
    let layoutFrame;
    function place() {
      const rect = form.getBoundingClientRect();
      const viewportTop = viewport?.offsetTop ?? 0;
      const viewportLeft = viewport?.offsetLeft ?? 0;
      const viewportWidth = viewport?.width ?? window.innerWidth;
      const visibleLeft = Math.max(rect.left, viewportLeft + 10);
      const visibleRight = Math.min(rect.right, viewportLeft + viewportWidth - 10);
      const overlay = overlayRef.current;
      if (!overlay || !headingElement) return;
      const compact = viewportWidth <= 640;
      overlay.style.setProperty("--heading-width", `${Math.max(0, viewportWidth - 32)}px`);

      const headingBottom = rect.top - 64;
      const headingTop = headingBottom - headingElement.getBoundingClientRect().height;
      const navBottom = Math.max(viewportTop, nav?.getBoundingClientRect().bottom ?? viewportTop);
      const available = Math.max(0, headingTop - navBottom);
      const width = compact ? 96 : 192;
      const height = compact ? 96 : 212;
      const preferredGap = compact ? 32 : 48;
      const faceGap = Math.min(preferredGap, Math.max(0, (available - 16) / 4));
      const scale = Math.max(0, Math.min(1, (visibleRight - visibleLeft) / width, (available - faceGap - 16) / height));
      const faceHeight = height * scale;
      const faceBottom = headingTop - faceGap;
      overlay.style.left = `${(visibleLeft + visibleRight) / 2}px`;
      overlay.style.bottom = `${window.innerHeight - faceBottom}px`;
      overlay.style.width = `${width * scale}px`;
      overlay.style.height = `${faceHeight}px`;
      overlay.style.setProperty("--heading-offset", `${faceBottom - headingBottom}px`);
      if (faceRef.current) faceRef.current.parentElement.style.visibility = scale > 0 ? "" : "hidden";
    }
    function schedulePlacement() {
      cancelAnimationFrame(layoutFrame);
      layoutFrame = requestAnimationFrame(place);
    }
    place();
    const observer = new ResizeObserver(schedulePlacement);
    observer.observe(form);
    observer.observe(panelRef.current);
    if (headingElement) observer.observe(headingElement);
    if (nav) observer.observe(nav);
    window.addEventListener("resize", schedulePlacement);
    window.addEventListener("scroll", schedulePlacement, true);
    viewport?.addEventListener("resize", schedulePlacement);
    viewport?.addEventListener("scroll", schedulePlacement);
    return () => {
      cancelAnimationFrame(layoutFrame);
      observer.disconnect();
      window.removeEventListener("resize", schedulePlacement);
      window.removeEventListener("scroll", schedulePlacement, true);
      viewport?.removeEventListener("resize", schedulePlacement);
      viewport?.removeEventListener("scroll", schedulePlacement);
    };
  }, [panelRef]);

  useEffect(() => {
    function escape(event) {
      if (event.key === "Escape" && !event.defaultPrevented) onClose();
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [onClose]);

  useEffect(() => {
    const form = panelRef.current?.querySelector("form");
    const input = form?.querySelector("textarea");
    const face = faceRef.current;
    const state = interaction.current;
    if (!landed || reducedMotion || !face) return;

    const blinkEyes = [...face.querySelectorAll("[data-eye-blink]")];
    const spinEyes = [...face.querySelectorAll("[data-eye-spin]")];

    function blink() {
      if (document.hidden) return;
      pose.current.blink = performance.now();
      for (const eye of blinkEyes) {
        eye.animate([{ transform: "rotateX(0deg)" }, { transform: "rotateX(360deg)" }], {
          duration: 460,
          easing: "cubic-bezier(.4,0,.6,1)",
        });
      }
    }

    function spinOnHover(event) {
      if (event.pointerType === "touch" || !(event.target instanceof Element)) return;
      const control = event.target.closest(clickable);
      if (!control || control.closest(":disabled, [aria-disabled=true], [inert]")) return;
      if (event.relatedTarget instanceof Node && control.contains(event.relatedTarget)) return;
      const available = spinEyes.filter(eye => eye.getAnimations().length === 0);
      const eye = available[Math.floor(Math.random() * available.length)];
      if (!eye) return;
      const direction = eye === spinEyes[0] ? 360 : -360;
      pose.current.spins[spinEyes.indexOf(eye)] = performance.now();
      eye.animate([{ transform: "rotateZ(0deg)" }, { transform: `rotateZ(${direction}deg)` }], {
        duration: 480,
        easing: "cubic-bezier(.2,.65,.3,1)",
      });
    }

    const blinkTimer = window.setInterval(blink, 4600);
    document.addEventListener("pointerover", spinOnHover);

    let yaw = 0;
    let pitch = 0;
    let previous = performance.now();
    let activeSince = previous;
    let frame;

    function track(event) {
      if (event.pointerType === "touch") return;
      const x = 2 * event.clientX / window.innerWidth - 1;
      const y = 2 * event.clientY / window.innerHeight - 1;
      if (x === state.x && y === state.y) return;
      state.lastPointer = performance.now();
      state.x = x;
      state.y = y;
    }
    const type = () => { state.lastInput = performance.now(); };

    function draw(now) {
      const elapsed = Math.min(50, now - previous);
      previous = now;
      if (state.flip !== null) activeSince = now;
      const lastActivity = Math.max(activeSince, state.lastPointer, state.lastInput);
      const idleElapsed = now - lastActivity - inactivityDelay;
      const pointerWasLast = state.lastPointer > state.lastInput && state.lastPointer >= activeSince;
      let lookX = pointerWasLast ? state.x : 0;
      let lookY = pointerWasLast ? state.y : 0;
      if (idleElapsed >= 0) [lookX, lookY] = getIdleLook(idleElapsed);
      const ease = 1 - Math.exp(-elapsed / 240);
      yaw += (lookX * 32 - yaw) * ease;
      pitch += (-lookY * 19 - pitch) * ease;
      const progress = state.flip === null ? 0 : Math.min(1, (now - state.flip) / 500);
      const flip = 360 * progress * progress * (3 - 2 * progress);
      pose.current.pitch = pitch;
      pose.current.yaw = yaw + flip;
      face.style.transform = `rotateX(${pitch.toFixed(2)}deg) rotateY(${(yaw + flip).toFixed(2)}deg)`;
      if (progress === 1) state.flip = null;
      frame = requestAnimationFrame(draw);
    }

    window.addEventListener("pointermove", track, { passive: true });
    input?.addEventListener("input", type);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(blinkTimer);
      document.removeEventListener("pointerover", spinOnHover);
      for (const eye of [...blinkEyes, ...spinEyes]) {
        for (const animation of eye.getAnimations()) animation.cancel();
      }
      face.style.removeProperty("transform");
      window.removeEventListener("pointermove", track);
      input?.removeEventListener("input", type);
    };
  }, [landed, panelRef, reducedMotion]);

  return createPortal(
    <div ref={overlayRef} id="vayn-recorder" className={styles.overlay} role="region" aria-label="Vayn">
      <button
        type="button"
        className={styles.avatar}
        data-shown={canRise}
        disabled={!canRise || reducedMotion !== false}
        aria-label="Turn Vayn"
        onAnimationEnd={event => { if (event.target === event.currentTarget) setLanded(true); }}
        onPointerDown={event => {
          if (event.pointerType === "touch") interaction.current.lastInput = performance.now();
        }}
        onClick={() => {
          const state = interaction.current;
          if (state.flip === null && performance.now() - state.lastInput >= 600) state.flip = performance.now();
        }}
      >
        <canvas ref={canvasRef} aria-hidden="true" style={{ position: "absolute", left: "-10%", top: "-10%", width: "120%", height: "120%", opacity: 0, pointerEvents: "none" }} />
        <span ref={faceRef} className={styles.face} aria-hidden="true">
          <VaynGeometry />
        </span>
      </button>
      <h2 ref={headingRef} className={styles.greeting} aria-label={greeting} aria-hidden={!landed}>
        <span className={styles.greetingMeasure} aria-hidden="true">{greeting}</span>
        {landed && <span className={styles.greetingText} aria-hidden="true">{heading}</span>}
      </h2>
    </div>,
    document.body,
  );
}
