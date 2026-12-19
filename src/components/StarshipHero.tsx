"use client";

import { useEffect, useRef, useState } from "react";
import { EnterAcademyButton } from "./EnterAcademyButton";
import { trackEvent } from "@/lib/ga";

type WarpModeKey = "impulse" | "warp4" | "warp9";
type CamModeKey = "hero" | "chase";

const WARP_MODES: Record<
  WarpModeKey,
  { speed: number; streak: number; fov: number; glow: number; label: string }
> = {
  impulse: {
    speed: 0.25,
    streak: 0.25,
    fov: 42,
    glow: 1.4,
    label: "USS INQUIRY · IMPULSE 0.5c"
  },
  warp4: {
    speed: 1.65,
    streak: 3.4,
    fov: 50,
    glow: 3.2,
    label: "USS INQUIRY · WARP FACTOR 4"
  },
  warp9: {
    speed: 4.8,
    streak: 14.5,
    fov: 64,
    glow: 5.8,
    label: "USS INQUIRY · MAXIMUM WARP 9.6"
  }
};

export function StarshipHero() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [warpMode, setWarpModeState] = useState<WarpModeKey>("impulse");
  const [camMode, setCamModeState] = useState<CamModeKey>("hero");

  const modeRef = useRef<WarpModeKey>("impulse");
  const camRef = useRef<CamModeKey>("hero");
  const pulseTriggerRef = useRef<boolean>(false);

  function selectWarp(mode: WarpModeKey) {
    modeRef.current = mode;
    setWarpModeState(mode);
    if (mode === "warp9") {
      pulseTriggerRef.current = true;
    }
    trackEvent("hero_warp_mode", { mode });
  }

  function toggleCamera() {
    const next: CamModeKey = camRef.current === "hero" ? "chase" : "hero";
    camRef.current = next;
    setCamModeState(next);
    trackEvent("hero_camera_toggle", { view: next });
  }

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    let disposed = false;
    let rafId = 0;
    let cleanupFns: (() => void)[] = [];

    // Dynamically import Three.js after initial paint so landing page First Load JS stays tiny
    import("three").then((THREE) => {
      if (disposed || !stage || !canvas) return;

      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
          stencil: false
        });
      } catch {
        return;
      }

      // Cap DPR at 1.25 to cut GPU pixel fill-rate by ~60% on retina/HiDPI displays
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
      renderer.setClearColor(0x070b14, 1);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x070b14, 0.012);

      const camera = new THREE.PerspectiveCamera(
        42,
        Math.max(1, stage.clientWidth) / Math.max(1, stage.clientHeight),
        0.1,
        250
      );

      // Lightweight 3-point space lighting (no expensive dynamic PointLight)
      scene.add(new THREE.AmbientLight(0x94a3b8, 0.72));

      const keyLight = new THREE.DirectionalLight(0xe2e8f0, 2.2);
      keyLight.position.set(12, 16, 14);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.45);
      rimLight.position.set(-14, -4, -12);
      scene.add(rimLight);

      const warmRim = new THREE.DirectionalLight(0xd4a853, 0.65);
      warmRim.position.set(8, -10, 6);
      scene.add(warmRim);

      // Procedural Federation-style Star Trek Starship (optimized segment counts)
      const ship = new THREE.Group();

      const hullMat = new THREE.MeshStandardMaterial({
        color: 0xdbe3ee,
        metalness: 0.6,
        roughness: 0.28
      });
      const darkHullMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        metalness: 0.7,
        roughness: 0.35
      });
      const nacelleGlowMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 1.6,
        roughness: 0.15
      });
      const bussardMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd4a853,
        emissiveIntensity: 1.5,
        roughness: 0.2
      });
      const deflectorMat = new THREE.MeshStandardMaterial({
        color: 0x60a5fa,
        emissive: 0x0056d2,
        emissiveIntensity: 2.0,
        roughness: 0.15
      });

      // 1. Primary Hull (Saucer Section)
      const saucerGroup = new THREE.Group();
      const saucerUpper = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.55, 0.24, 32), hullMat);
      saucerUpper.position.y = 0.12;
      saucerGroup.add(saucerUpper);

      const saucerLower = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 1.55, 0.2, 32), hullMat);
      saucerLower.position.y = -0.1;
      saucerGroup.add(saucerLower);

      const saucerRim = new THREE.Mesh(new THREE.TorusGeometry(2.53, 0.035, 8, 40), darkHullMat);
      saucerRim.rotation.x = Math.PI / 2;
      saucerGroup.add(saucerRim);

      const bridgeDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 0.16, 20), hullMat);
      bridgeDeck.position.y = 0.3;
      saucerGroup.add(bridgeDeck);

      const bridgeDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        nacelleGlowMat
      );
      bridgeDome.position.y = 0.36;
      saucerGroup.add(bridgeDome);

      const impulseGlow = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.1, 0.12), bussardMat);
      impulseGlow.position.set(0, 0.14, 2.35);
      saucerGroup.add(impulseGlow);

      saucerGroup.position.set(0, 0.65, -2.05);
      ship.add(saucerGroup);

      // 2. Dorsal Connecting Neck
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.35, 1.35), hullMat);
      neck.position.set(0, -0.05, -0.35);
      neck.rotation.x = 0.42;
      ship.add(neck);

      // 3. Secondary Engineering Hull
      const engHull = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 3.6, 20), hullMat);
      engHull.rotation.x = Math.PI / 2;
      engHull.position.set(0, -0.68, 0.95);
      ship.add(engHull);

      const aftCone = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.25, 0.85, 20), darkHullMat);
      aftCone.rotation.x = Math.PI / 2;
      aftCone.position.set(0, -0.68, 3.15);
      ship.add(aftCone);

      const deflectorRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.07, 10, 24), darkHullMat);
      deflectorRing.position.set(0, -0.68, -0.86);
      ship.add(deflectorRing);

      const deflectorDish = new THREE.Mesh(new THREE.CircleGeometry(0.52, 24), deflectorMat);
      deflectorDish.rotation.y = Math.PI;
      deflectorDish.position.set(0, -0.68, -0.87);
      ship.add(deflectorDish);

      // 4. Twin Swept Pylons & Warp Nacelles
      const nacelleBodyGeo = new THREE.CylinderGeometry(0.26, 0.22, 4.3, 16);
      const coilOuterGeo = new THREE.BoxGeometry(0.08, 0.14, 3.35);
      const coilInnerGeo = new THREE.BoxGeometry(0.08, 0.12, 3.15);
      const bussardGeo = new THREE.SphereGeometry(0.265, 16, 12);
      const aftCapGeo = new THREE.ConeGeometry(0.22, 0.55, 14);
      const pylonGeo = new THREE.BoxGeometry(0.14, 2.25, 0.85);

      [-1, 1].forEach((side) => {
        const pylon = new THREE.Mesh(pylonGeo, hullMat);
        pylon.position.set(side * 1.18, 0.1, 1.55);
        pylon.rotation.z = side * -0.78;
        pylon.rotation.y = side * -0.12;
        ship.add(pylon);

        const nacelle = new THREE.Group();
        const body = new THREE.Mesh(nacelleBodyGeo, hullMat);
        body.rotation.x = Math.PI / 2;
        nacelle.add(body);

        const coilOuter = new THREE.Mesh(coilOuterGeo, nacelleGlowMat);
        coilOuter.position.set(side * 0.23, 0.02, 0.1);
        nacelle.add(coilOuter);

        const coilInner = new THREE.Mesh(coilInnerGeo, nacelleGlowMat);
        coilInner.position.set(side * -0.23, 0.02, 0.1);
        nacelle.add(coilInner);

        const bussard = new THREE.Mesh(bussardGeo, bussardMat);
        bussard.position.z = -2.15;
        nacelle.add(bussard);

        const aftCap = new THREE.Mesh(aftCapGeo, darkHullMat);
        aftCap.rotation.x = Math.PI / 2;
        aftCap.position.z = 2.4;
        nacelle.add(aftCap);

        nacelle.position.set(side * 2.05, 0.92, 1.95);
        ship.add(nacelle);
      });

      ship.position.set(2.45, -0.15, 0);
      ship.rotation.set(0.14, -0.58, 0.08);
      scene.add(ship);

      // 3D Streaking Warp Starfield (240 crisp streaks — less CPU/GPU buffer traffic)
      const STAR_COUNT = 240;
      const starPositions = new Float32Array(STAR_COUNT * 6);
      const starSeeds: { x: number; y: number; z: number }[] = [];
      for (let i = 0; i < STAR_COUNT; i++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = 3.5 + Math.random() * 26;
        starSeeds.push({
          x: Math.cos(angle) * radius,
          y: Math.sin(angle) * radius * 0.7,
          z: (Math.random() - 0.5) * 130
        });
      }

      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
      const starMat = new THREE.LineBasicMaterial({
        color: 0xbfdbfe,
        transparent: true,
        opacity: 0.78
      });
      scene.add(new THREE.LineSegments(starGeo, starMat));

      // Warp Tunnel Pulse Ring
      const pulseRingGeo = new THREE.RingGeometry(2.6, 2.95, 40);
      const pulseRingMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0
      });
      const pulseRing = new THREE.Mesh(pulseRingGeo, pulseRingMat);
      pulseRing.position.set(2.35, -0.15, -3);
      scene.add(pulseRing);

      const CAM_TARGETS = {
        hero: { pos: new THREE.Vector3(-0.8, 1.5, 9.6), look: new THREE.Vector3(1.1, 0.0, 0) },
        chase: { pos: new THREE.Vector3(2.35, 2.4, 9.8), look: new THREE.Vector3(2.35, 0.2, -4) }
      };
      camera.position.copy(CAM_TARGETS.hero.pos);

      let curSpeed = WARP_MODES.impulse.speed;
      let curStreak = WARP_MODES.impulse.streak;
      let curFov = WARP_MODES.impulse.fov;
      let curGlow = WARP_MODES.impulse.glow;
      let pulseScale = 0;

      // Drag-to-orbit hull inspection
      let isDragging = false;
      let lastX = 0;
      let lastY = 0;
      let userRotY = 0;
      let userRotX = 0;
      let targetRotY = 0;
      let targetRotX = 0;

      const onPointerDown = (e: PointerEvent) => {
        isDragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
      };
      const onPointerUp = () => {
        isDragging = false;
      };
      const onPointerMove = (e: PointerEvent) => {
        if (!isDragging) return;
        targetRotY += (e.clientX - lastX) * 0.008;
        targetRotX = Math.max(-0.55, Math.min(0.55, targetRotX + (e.clientY - lastY) * 0.006));
        lastX = e.clientX;
        lastY = e.clientY;
      };

      canvas.addEventListener("pointerdown", onPointerDown, { passive: true });
      window.addEventListener("pointerup", onPointerUp, { passive: true });
      window.addEventListener("pointermove", onPointerMove, { passive: true });

      const handleResize = () => {
        if (!stage) return;
        const w = Math.max(1, stage.clientWidth);
        const h = Math.max(1, stage.clientHeight);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        ship.position.x = w < 900 ? 0.4 : 2.45;
      };
      handleResize();
      window.addEventListener("resize", handleResize);

      // Pause WebGL completely when scrolled off-screen or tab is hidden!
      let isVisible = true;
      let isTabActive = !document.hidden;

      const observer = new IntersectionObserver(
        (entries) => {
          isVisible = entries[0]?.isIntersecting ?? true;
          if (isVisible && isTabActive && rafId === 0) {
            rafId = requestAnimationFrame(animate);
          }
        },
        { threshold: 0.02 }
      );
      observer.observe(stage);

      const onVisibilityChange = () => {
        isTabActive = !document.hidden;
        if (isVisible && isTabActive && rafId === 0) {
          rafId = requestAnimationFrame(animate);
        }
      };
      document.addEventListener("visibilitychange", onVisibilityChange);

      const clock = new THREE.Clock();

      const animate = () => {
        if (disposed || !isVisible || !isTabActive) {
          rafId = 0;
          return;
        }
        rafId = requestAnimationFrame(animate);

        const t = clock.getElapsedTime();
        const targetMode = WARP_MODES[modeRef.current];

        if (pulseTriggerRef.current) {
          pulseTriggerRef.current = false;
          pulseScale = 0.01;
          pulseRingMat.opacity = 0.75;
        }

        curSpeed += (targetMode.speed - curSpeed) * 0.04;
        curStreak += (targetMode.streak - curStreak) * 0.045;
        curGlow += (targetMode.glow - curGlow) * 0.06;

        // Only recalculate projection matrix when FOV is actively changing
        const fovDelta = targetMode.fov - curFov;
        if (Math.abs(fovDelta) > 0.01) {
          curFov += fovDelta * 0.04;
          camera.fov = curFov;
          camera.updateProjectionMatrix();
        }

        userRotY += (targetRotY - userRotY) * 0.08;
        userRotX += (targetRotX - userRotX) * 0.08;

        const camGoal = CAM_TARGETS[camRef.current];
        const shake = curSpeed > 2.5 ? (Math.random() - 0.5) * 0.035 : 0;
        camera.position.lerp(camGoal.pos, 0.045);
        camera.position.x += shake;
        camera.position.y += shake;
        camera.lookAt(camGoal.look);

        ship.position.y = -0.15 + Math.sin(t * 1.15) * 0.14;
        const baseRotY = camRef.current === "chase" ? 0 : -0.58;
        ship.rotation.y = baseRotY + userRotY + Math.sin(t * 0.5) * 0.06;
        ship.rotation.x = 0.12 + userRotX + Math.cos(t * 0.7) * 0.03;
        ship.rotation.z = 0.06 + Math.sin(t * 0.9) * 0.04;

        nacelleGlowMat.emissiveIntensity = curGlow + Math.sin(t * 6) * 0.25;
        deflectorMat.emissiveIntensity = curGlow * 0.85;

        if (pulseScale > 0) {
          pulseScale += 0.28;
          pulseRing.scale.set(pulseScale, pulseScale, 1);
          pulseRing.position.z = -3 + pulseScale * 2.5;
          pulseRingMat.opacity = Math.max(0, 0.75 - pulseScale * 0.08);
          if (pulseRingMat.opacity <= 0.01) pulseScale = 0;
        }

        const posAttr = starGeo.getAttribute("position");
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < STAR_COUNT; i++) {
          const s = starSeeds[i];
          s.z += curSpeed;
          if (s.z > 40) s.z = -90;

          const idx = i * 6;
          arr[idx] = s.x;
          arr[idx + 1] = s.y;
          arr[idx + 2] = s.z;
          arr[idx + 3] = s.x;
          arr[idx + 4] = s.y;
          arr[idx + 5] = s.z - curStreak;
        }
        posAttr.needsUpdate = true;

        renderer.render(scene, camera);
      };

      rafId = requestAnimationFrame(animate);

      cleanupFns = [
        () => {
          if (rafId) cancelAnimationFrame(rafId);
        },
        () => observer.disconnect(),
        () => document.removeEventListener("visibilitychange", onVisibilityChange),
        () => canvas.removeEventListener("pointerdown", onPointerDown),
        () => window.removeEventListener("pointerup", onPointerUp),
        () => window.removeEventListener("pointermove", onPointerMove),
        () => window.removeEventListener("resize", handleResize),
        () => renderer.dispose()
      ];
    });

    return () => {
      disposed = true;
      cleanupFns.forEach((fn) => fn());
    };
  }, []);

  const currentTelemetry = WARP_MODES[warpMode].label;

  return (
    <div
      ref={stageRef}
      className="relative flex min-h-[90vh] items-center overflow-hidden bg-void text-white"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, rgba(7,11,20,0.92) 0%, rgba(7,11,20,0.68) 42%, rgba(7,11,20,0.12) 72%, rgba(7,11,20,0.28) 100%)"
        }}
      />

      <div className="pointer-events-none relative z-10 mx-auto w-full max-w-6xl px-6 py-24 sm:py-32">
        <div className="pointer-events-auto max-w-xl">
          <div className="mb-7 inline-flex items-center gap-3 rounded-full border border-white/15 bg-void-surface/95 px-4 py-1.5">
            <span
              className={
                warpMode === "warp9"
                  ? "h-1.5 w-1.5 rounded-full bg-sky-400 shadow-[0_0_12px_#38BDF8]"
                  : "h-1.5 w-1.5 rounded-full bg-warp-gold shadow-[0_0_8px_#D4A853]"
              }
            />
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-300">
              {currentTelemetry}
            </span>
          </div>

          <h1 className="phi-h1 font-semibold text-white">
            To seek what lies beyond the{" "}
            <span className="font-serif font-normal italic text-[#93C5FD]">
              edge of the known.
            </span>
          </h1>

          <p className="mt-7 max-w-lg text-base leading-[1.72] text-slate-300 sm:text-lg">
            Every leap in human civilization began with an unanswered question. We built this quiet
            academic sanctuary to train young scholars in first-principles thinking, rigorous
            methodology, and honest discovery.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <EnterAcademyButton label="Enter the Academy →" location="hero" />
            <a
              href="#why-research"
              onClick={() => trackEvent("hero_scroll_manifesto")}
              className="rounded-md border border-white/20 bg-void-surface/85 px-7 py-3.5 text-sm font-medium text-slate-200 transition hover:border-white/40 hover:bg-void-surface"
            >
              Why Research Matters
            </a>
          </div>
        </div>

        {/* Interactive Starfleet Bridge Console Bar */}
        <div className="pointer-events-auto mt-20 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
          <div className="flex items-center gap-3 font-mono text-[11px] tracking-widest text-slate-400">
            <span className="text-warp-gold">HELM //</span>
            <span>DRAG TO INSPECT 3D HULL · ENGAGE WARP DRIVE</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center rounded-md border border-white/15 bg-void-surface/95 p-1">
              {(
                [
                  { id: "impulse", label: "IMPULSE" },
                  { id: "warp4", label: "WARP 4" },
                  { id: "warp9", label: "ENGAGE WARP 9" }
                ] as const
              ).map((item) => {
                const active = warpMode === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => selectWarp(item.id)}
                    className={
                      active
                        ? "rounded bg-cobalt px-3.5 py-1.5 font-mono text-[11px] font-medium tracking-wider text-white transition"
                        : "rounded px-3.5 py-1.5 font-mono text-[11px] tracking-wider text-slate-300 transition hover:text-white"
                    }
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <button
              onClick={toggleCamera}
              className="rounded-md border border-warp-gold/40 bg-void-surface/95 px-3.5 py-2 font-mono text-[11px] tracking-wider text-warp-gold transition hover:border-warp-gold hover:bg-warp-gold/10"
            >
              {camMode === "hero" ? "CAM: HERO" : "CAM: CHASE"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
