import React, { useEffect, useRef } from 'react';
import type { Wish } from '../types';

interface StarfieldCanvasProps {
  wishes: Wish[];
  selectedWishId?: string | null;
  launchingWish?: Wish | null;
  interactive?: boolean;
  onSelectWish?: (wish: Wish) => void;
  onLaunchComplete?: (wish: Wish) => void;
}

interface MicroStar {
  x: number;
  y: number;
  radius: number; // 0.6px - 1.6px
  depth: number;
  baseAlpha: number; // 0.15 - 0.6
  twinkleSpeed: number; // sangat pelan
  phase: number;
  tint: string;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  length: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  color: string;
}

interface RippleRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

interface ActiveLaunch {
  wish: Wish;
  startTime: number;
  duration: number;
  startX: number;
  startY: number;
  trail: { x: number; y: number }[];
}

const MICRO_STAR_TINTS = ['#F8FAFC', '#E2ECFF', '#DBEAFE', '#EEF2FF'];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 150 bintang latar mikro (radius 0.6px - 1.6px, putih kebiruan,
 * opacity acak 0.15 - 0.6, twinkle sangat pelan) tersebar alami dengan Mulberry32.
 */
function createMicroStars(count = 150): MicroStar[] {
  const rand = mulberry32(20270101);
  const stars: MicroStar[] = [];
  for (let i = 0; i < count; i += 1) {
    const depth = 0.2 + rand() * 0.8;
    stars.push({
      x: rand(),
      y: rand(),
      radius: 0.6 + rand() * 1.0, // 0.6px – 1.6px
      depth,
      baseAlpha: 0.15 + rand() * 0.45, // 0.15 – 0.60
      twinkleSpeed: 0.28 + rand() * 0.55, // sangat pelan
      phase: rand() * Math.PI * 2,
      tint: MICRO_STAR_TINTS[Math.floor(rand() * MICRO_STAR_TINTS.length)],
    });
  }
  return stars;
}

function hashFloat(id: string, salt = 0): number {
  let h = (2166136261 ^ salt) >>> 0;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/**
 * Ukuran bintang harapan bervariasi alami (tidak seragam):
 * gabungan variasi acak stabil per-ID + sedikit dorongan dari jumlah Aamiin.
 */
function getWishVisualSpec(wish: Wish): {
  size: number;
  phase: number;
  speed: number;
  isBrightWarm: boolean;
} {
  const rSize = hashFloat(wish.id, 11);
  const rPhase = hashFloat(wish.id, 29);
  const rSpeed = hashFloat(wish.id, 47);
  const rColor = hashFloat(wish.id, 71);
  const likeBoost = Math.min(1.15, Math.log10(Math.max(1, wish.likeCount) + 1) * 0.52);

  // Distribusi alami: banyak bintang kecil/sedang, sedikit bintang besar terang
  const organicBase = rSize < 0.58 ? 2.1 + rSize * 2.0 : 3.2 + (rSize - 0.58) * 3.8;
  return {
    size: organicBase + likeBoost,
    phase: rPhase * Math.PI * 2,
    speed: 0.65 + rSpeed * 0.95,
    isBrightWarm: rColor > 0.45,
  };
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export const StarfieldCanvas: React.FC<StarfieldCanvasProps> = ({
  wishes,
  selectedWishId = null,
  launchingWish = null,
  interactive = true,
  onSelectWish,
  onLaunchComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wishesRef = useRef<Wish[]>(wishes);
  const selectedIdRef = useRef<string | null>(selectedWishId);
  const interactiveRef = useRef<boolean>(interactive);
  const onSelectRef = useRef(onSelectWish);
  const onLaunchCompleteRef = useRef(onLaunchComplete);

  const hoveredIdRef = useRef<string | null>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });
  const activeLaunchRef = useRef<ActiveLaunch | null>(null);
  const particlesRef = useRef<BurstParticle[]>([]);
  const ripplesRef = useRef<RippleRing[]>([]);
  const sizeRef = useRef({ width: 1440, height: 900 });

  useEffect(() => {
    wishesRef.current = wishes;
  }, [wishes]);

  useEffect(() => {
    selectedIdRef.current = selectedWishId;
  }, [selectedWishId]);

  useEffect(() => {
    interactiveRef.current = interactive;
  }, [interactive]);

  useEffect(() => {
    onSelectRef.current = onSelectWish;
  }, [onSelectWish]);

  useEffect(() => {
    onLaunchCompleteRef.current = onLaunchComplete;
  }, [onLaunchComplete]);

  useEffect(() => {
    if (!launchingWish) return;
    const { width, height } = sizeRef.current;
    activeLaunchRef.current = {
      wish: launchingWish,
      startTime: performance.now(),
      duration: 1280,
      startX: width * 0.5,
      startY: height + 24,
      trail: [],
    };
  }, [launchingWish]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const microStars = createMicroStars(150);
    const shootingStars: ShootingStar[] = [];
    let nextMeteorAt = performance.now() + 7200;
    let rafId = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      sizeRef.current = { width, height };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const getWishPos = (wish: Wish, width: number, height: number) => ({
      x: wish.position.x * width + pointerCurrentRef.current.x * 14,
      y: wish.position.y * height + pointerCurrentRef.current.y * 10,
    });

    const findWishAt = (clientX: number, clientY: number): Wish | null => {
      if (!interactiveRef.current) return null;
      const { width, height } = sizeRef.current;
      let closest: Wish | null = null;
      let bestDist = 30;

      for (const wish of wishesRef.current) {
        const pos = getWishPos(wish, width, height);
        const dist = Math.hypot(clientX - pos.x, clientY - pos.y);
        if (dist < bestDist) {
          bestDist = dist;
          closest = wish;
        }
      }
      return closest;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const { width, height } = sizeRef.current;
      pointerTargetRef.current = {
        x: (e.clientX / width - 0.5) * 2,
        y: (e.clientY / height - 0.5) * 2,
      };
      const hit = findWishAt(e.clientX, e.clientY);
      hoveredIdRef.current = hit?.id ?? null;
      canvas.style.cursor = hit ? 'pointer' : 'default';
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!interactiveRef.current) return;
      const hit = findWishAt(e.clientX, e.clientY);
      if (hit) onSelectRef.current?.(hit);
    };

    const handleDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (prefersReducedMotion) return;
      if (e.gamma === null || e.beta === null) return;
      pointerTargetRef.current = {
        x: Math.max(-1, Math.min(1, e.gamma / 28)),
        y: Math.max(-1, Math.min(1, (e.beta - 38) / 36)),
      };
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    canvas.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('deviceorientation', handleDeviceOrientation, { passive: true });

    const drawFourPointSparkle = (
      x: number,
      y: number,
      outerR: number,
      color: string,
      alpha: number
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      const innerR = outerR * 0.19;
      for (let i = 0; i < 8; i += 1) {
        const angle = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? outerR : innerR;
        const px = x + Math.cos(angle) * r;
        const py = y + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const frame = (now: number) => {
      const { width, height } = sizeRef.current;
      const t = now * 0.001;

      const ease = prefersReducedMotion ? 0 : 0.04;
      pointerCurrentRef.current.x +=
        (pointerTargetRef.current.x - pointerCurrentRef.current.x) * ease;
      pointerCurrentRef.current.y +=
        (pointerTargetRef.current.y - pointerCurrentRef.current.y) * ease;

      const px = pointerCurrentRef.current.x;
      const py = pointerCurrentRef.current.y;

      // ===== LAYER 1: Deep navy sky (#060B19 -> #0F172A) + subtle indigo nebula + faint warm gold horizon (5–8%) =====
      const baseSky = ctx.createLinearGradient(0, 0, 0, height);
      baseSky.addColorStop(0, '#060B19');
      baseSky.addColorStop(0.58, '#0A1228');
      baseSky.addColorStop(1, '#0F172A');
      ctx.fillStyle = baseSky;
      ctx.fillRect(0, 0, width, height);

      // Soft indigo-blue nebula washes
      const nebulaA = ctx.createRadialGradient(
        width * 0.24 - px * 16,
        height * 0.22 - py * 12,
        10,
        width * 0.24 - px * 16,
        height * 0.22 - py * 12,
        Math.max(width, height) * 0.56
      );
      nebulaA.addColorStop(0, 'rgba(79, 98, 214, 0.14)');
      nebulaA.addColorStop(0.55, 'rgba(49, 64, 148, 0.05)');
      nebulaA.addColorStop(1, 'rgba(6, 11, 25, 0)');
      ctx.fillStyle = nebulaA;
      ctx.fillRect(0, 0, width, height);

      const nebulaB = ctx.createRadialGradient(
        width * 0.78 - px * 12,
        height * 0.34 - py * 10,
        10,
        width * 0.78 - px * 12,
        height * 0.34 - py * 10,
        Math.max(width, height) * 0.5
      );
      nebulaB.addColorStop(0, 'rgba(56, 110, 198, 0.11)');
      nebulaB.addColorStop(1, 'rgba(6, 11, 25, 0)');
      ctx.fillStyle = nebulaB;
      ctx.fillRect(0, 0, width, height);

      // Very faint warm gold glow along bottom edge (opacity 0.07)
      const bottomGold = ctx.createRadialGradient(
        width * 0.5,
        height * 1.06,
        20,
        width * 0.5,
        height * 1.06,
        Math.max(width, height) * 0.62
      );
      bottomGold.addColorStop(0, 'rgba(245, 183, 0, 0.075)');
      bottomGold.addColorStop(0.45, 'rgba(234, 179, 8, 0.032)');
      bottomGold.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = bottomGold;
      ctx.fillRect(0, 0, width, height);

      // ===== LAYER 2: 150 micro background stars (0.6–1.6px, bluish-white, alpha 0.15–0.6, slow twinkle) =====
      for (const s of microStars) {
        const sx = ((s.x * width + px * 18 * s.depth) % width + width) % width;
        const sy = ((s.y * height + py * 13 * s.depth) % height + height) % height;
        const twinkle = prefersReducedMotion
          ? 1
          : 0.62 + 0.38 * Math.sin(t * s.twinkleSpeed + s.phase);
        ctx.beginPath();
        ctx.arc(sx, sy, s.radius, 0, Math.PI * 2);
        ctx.fillStyle = s.tint;
        ctx.globalAlpha = s.baseAlpha * twinkle;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Occasional poetic shooting star
      if (!prefersReducedMotion && now > nextMeteorAt) {
        nextMeteorAt = now + 7800 + Math.random() * 8200;
        shootingStars.push({
          x: Math.random() * width * 0.72,
          y: Math.random() * height * 0.28,
          vx: 4.8 + Math.random() * 2.5,
          vy: 2.0 + Math.random() * 1.6,
          life: 0,
          maxLife: 48 + Math.random() * 20,
          length: 92 + Math.random() * 68,
        });
      }

      for (let i = shootingStars.length - 1; i >= 0; i -= 1) {
        const m = shootingStars[i];
        m.x += m.vx;
        m.y += m.vy;
        m.life += 1;
        const p = m.life / m.maxLife;
        if (p >= 1) {
          shootingStars.splice(i, 1);
          continue;
        }
        const alpha = Math.sin(p * Math.PI) * 0.56;
        const spd = Math.hypot(m.vx, m.vy);
        const tx = m.x - (m.vx / spd) * m.length;
        const ty = m.y - (m.vy / spd) * m.length;
        const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
        grad.addColorStop(0, `rgba(254, 240, 138, ${alpha})`);
        grad.addColorStop(1, 'rgba(245, 183, 0, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }

      // ===== LAYER 3: Interactive mustard/warm-gold wish stars (#F5B700 & #FEF08A) =====
      const wishList = wishesRef.current;
      const launchingId = activeLaunchRef.current?.wish.id ?? null;

      for (let i = 0; i < wishList.length; i += 1) {
        const wish = wishList[i];
        if (wish.id === launchingId) continue;

        const { x, y } = getWishPos(wish, width, height);
        const spec = getWishVisualSpec(wish);
        const isSelected = wish.id === selectedIdRef.current;
        const isHovered = wish.id === hoveredIdRef.current;
        const pulse = prefersReducedMotion
          ? 1
          : 0.78 + 0.22 * Math.sin(t * spec.speed + spec.phase);
        const radius = spec.size * (isSelected ? 1.4 : isHovered ? 1.26 : 1) * pulse;

        // Soft radial halo
        const haloR = radius * (isSelected ? 7.8 : isHovered ? 6.6 : 4.8);
        const halo = ctx.createRadialGradient(x, y, 0, x, y, haloR);
        if (spec.isBrightWarm) {
          halo.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
          halo.addColorStop(0.32, 'rgba(245, 183, 0, 0.24)');
        } else {
          halo.addColorStop(0, 'rgba(245, 183, 0, 0.68)');
          halo.addColorStop(0.35, 'rgba(234, 179, 8, 0.2)');
        }
        halo.addColorStop(1, 'rgba(245, 183, 0, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(x, y, haloR, 0, Math.PI * 2);
        ctx.fill();

        if (isSelected || isHovered) {
          ctx.save();
          ctx.strokeStyle = '#FEF08A';
          ctx.globalAlpha = isSelected ? 0.78 : 0.48;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(x, y, radius * 3.9, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Soft 4-point sparkle
        const sparkleColor = spec.isBrightWarm ? '#FEF08A' : '#F5B700';
        const sparkleAlpha = isSelected || isHovered ? 0.96 : 0.7 + 0.2 * pulse;
        drawFourPointSparkle(x, y, radius * 2.55, sparkleColor, sparkleAlpha);

        // Luminous warm-white center
        ctx.fillStyle = '#FFFBEB';
        ctx.globalAlpha = isSelected || isHovered ? 1 : 0.9;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1.15, radius * 0.48), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Subtle desktop hover snippet
        if (isHovered && interactiveRef.current) {
          const snippet =
            wish.message.length > 38 ? `${wish.message.slice(0, 38)}…` : wish.message;
          ctx.save();
          ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
          const tw = ctx.measureText(snippet).width;
          const bw = tw + 24;
          const bh = 30;
          const bx = Math.max(12, Math.min(width - bw - 12, x - bw / 2));
          const by = y - bh - 16 < 12 ? y + 16 : y - bh - 16;

          ctx.fillStyle = 'rgba(6, 11, 25, 0.88)';
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.28)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, bh, 999);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#F8FAFC';
          ctx.textBaseline = 'middle';
          ctx.textAlign = 'left';
          ctx.fillText(snippet, bx + 12, by + bh / 2);
          ctx.restore();
        }
      }

      // Active wish-launch orb (rising from horizon into its organic star spot)
      const launch = activeLaunchRef.current;
      if (launch) {
        const elapsed = now - launch.startTime;
        const progress = Math.min(1, elapsed / launch.duration);
        const eased = easeOutCubic(progress);

        const target = getWishPos(launch.wish, width, height);
        const ctrlX = (launch.startX + target.x) / 2 + (target.x > width / 2 ? -56 : 56);
        const ctrlY = Math.min(launch.startY, target.y) - 86;

        const inv = 1 - eased;
        const lx = inv * inv * launch.startX + 2 * inv * eased * ctrlX + eased * eased * target.x;
        const ly = inv * inv * launch.startY + 2 * inv * eased * ctrlY + eased * eased * target.y;

        launch.trail.push({ x: lx, y: ly });
        if (launch.trail.length > 28) launch.trail.shift();

        for (let i = 0; i < launch.trail.length; i += 1) {
          const pt = launch.trail[i];
          const ratio = (i + 1) / launch.trail.length;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.3 + ratio * 4.8, 0, Math.PI * 2);
          ctx.fillStyle = ratio > 0.65 ? '#FEF08A' : '#F5B700';
          ctx.globalAlpha = ratio * 0.72;
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        const orbGlow = ctx.createRadialGradient(lx, ly, 0, lx, ly, 42);
        orbGlow.addColorStop(0, '#FFFBEB');
        orbGlow.addColorStop(0.32, '#F5B700');
        orbGlow.addColorStop(1, 'rgba(245, 183, 0, 0)');
        ctx.fillStyle = orbGlow;
        ctx.beginPath();
        ctx.arc(lx, ly, 42, 0, Math.PI * 2);
        ctx.fill();

        drawFourPointSparkle(lx, ly, 20, '#FEF08A', 0.98);

        if (progress >= 1) {
          for (let p = 0; p < 22; p += 1) {
            const angle = (Math.PI * 2 * p) / 22 + Math.random() * 0.2;
            const speed = 1.1 + Math.random() * 3.1;
            particlesRef.current.push({
              x: target.x,
              y: target.y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              life: 0,
              maxLife: 38 + Math.random() * 20,
              radius: 1.4 + Math.random() * 2.2,
              color: p % 2 === 0 ? '#FEF08A' : '#F5B700',
            });
          }
          ripplesRef.current.push(
            { x: target.x, y: target.y, radius: 6, maxRadius: 92, alpha: 0.85 },
            { x: target.x, y: target.y, radius: 4, maxRadius: 52, alpha: 0.9 }
          );

          const finished = launch.wish;
          activeLaunchRef.current = null;
          onLaunchCompleteRef.current?.(finished);
        }
      }

      // Burst particles
      for (let i = particlesRef.current.length - 1; i >= 0; i -= 1) {
        const pt = particlesRef.current[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vx *= 0.95;
        pt.vy *= 0.95;
        pt.life += 1;
        const alpha = 1 - pt.life / pt.maxLife;
        if (alpha <= 0) {
          particlesRef.current.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius * alpha, 0, Math.PI * 2);
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = alpha;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Ripples
      for (let i = ripplesRef.current.length - 1; i >= 0; i -= 1) {
        const rp = ripplesRef.current[i];
        rp.radius += (rp.maxRadius - rp.radius) * 0.08 + 0.7;
        rp.alpha *= 0.93;
        if (rp.alpha < 0.02 || rp.radius >= rp.maxRadius) {
          ripplesRef.current.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.strokeStyle = '#FEF08A';
        ctx.globalAlpha = rp.alpha;
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('deviceorientation', handleDeviceOrientation);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Kanvas bintang interaktif Skyear 2026"
      className="fixed inset-0 z-0 h-full w-full touch-manipulation"
    />
  );
};
