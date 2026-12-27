'use client';

import { useEffect, useRef } from 'react';

import { SHIP_APPEAR_INTERVAL_MS } from './starry-sky-encounters';

interface Star {
  x: number;
  y: number;
  radius: number;
  phase: number;
  speed: number;
  color: string;
}

interface ShootingStar {
  x: number;
  y: number;
  length: number;
  speed: number;
  opacity: number;
  active: boolean;
}

interface Nebula {
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  hue: number;
  opacity: number;
  phase: number;
  driftX: number;
  driftY: number;
}

interface Starship {
  variant: 'scout' | 'voyager';
  x: number;
  y: number;
  width: number;
  speed: number;
  phase: number;
  drift: number;
  angle: number;
  trailLength: number;
}

const MAX_SHIP_SCREEN_RATIO = 0.045;
const ENGINE_PARTICLES = 6;
const SHOOTING_STAR_INTERVAL_FRAMES = 520;

const randomBetween = (min: number, max: number) => min + Math.random() * (max - min);

const createNebulae = (width: number, height: number): Nebula[] =>
  Array.from({ length: 4 }, (_, index) => ({
    driftX: randomBetween(8, 24) * (index % 2 === 0 ? 1 : -1),
    driftY: randomBetween(6, 18) * (index % 2 === 0 ? -1 : 1),
    hue: [190, 205, 168, 260][index] ?? 205,
    opacity: randomBetween(0.08, 0.16),
    phase: randomBetween(0, Math.PI * 2),
    radiusX: width * randomBetween(0.22, 0.42),
    radiusY: height * randomBetween(0.18, 0.34),
    x: width * randomBetween(0.08, 0.92),
    y: height * randomBetween(0.08, 0.82),
  }));

const createExplorationFleet = (width: number, height: number): Starship[] => {
  const maxShipWidth = Math.max(18, Math.min(width * MAX_SHIP_SCREEN_RATIO, 46));

  const fleet: Starship[] = [
    {
      angle: randomBetween(-0.07, 0.04),
      drift: randomBetween(6, 12),
      phase: randomBetween(0, Math.PI * 2),
      speed: randomBetween(0.18, 0.28),
      trailLength: randomBetween(34, 58),
      variant: 'scout',
      width: maxShipWidth * randomBetween(0.66, 0.78),
      x: width * randomBetween(0.12, 0.26),
      y: height * randomBetween(0.18, 0.36),
    },
    {
      angle: randomBetween(-0.04, 0.08),
      drift: randomBetween(10, 18),
      phase: randomBetween(0, Math.PI * 2),
      speed: randomBetween(0.14, 0.24),
      trailLength: randomBetween(74, 104),
      variant: 'voyager',
      width: maxShipWidth,
      x: width * randomBetween(0.56, 0.78),
      y: height * randomBetween(0.52, 0.78),
    },
  ];

  const ship = fleet[Math.floor(Math.random() * fleet.length)];
  return ship ? [ship] : [];
};

export function StarrySkyCanvas({ className = '', showFleet = true, active = true }: { className?: string; showFleet?: boolean; active?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');

    if (!canvas || !context) {
      return undefined;
    }

    let animationId = 0;
    let stars: Star[] = [];
    let nebulae: Nebula[] = [];
    let activeSmallStarship: Starship | null = null;
    let nextShipAt = window.performance.now() + SHIP_APPEAR_INTERVAL_MS;
    let time = 0;
    const shootingStar: ShootingStar = {
      active: false,
      length: 0,
      opacity: 0,
      speed: 0,
      x: 0,
      y: 0,
    };

    const colors = ['#e0f2fe', '#22d3ee', '#2dd4bf', '#a78bfa', '#f0abfc'] as const;
    const pickColor = () => colors[Math.floor(Math.random() * colors.length)] ?? colors[0];

    const resizeCanvas = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.offsetWidth || window.innerWidth;
      const height = canvas.offsetHeight || window.innerHeight;

      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      const density = Math.min(1, width / 1280);
      stars = Array.from({ length: Math.floor(190 * density) + 70 }, () => ({
        color: pickColor(),
        phase: Math.random() * Math.PI * 2,
        radius: Math.random() * 1.45 + 0.35,
        speed: 0.006 + Math.random() * 0.014,
        x: Math.random() * width,
        y: Math.random() * height * 0.92,
      }));

      nebulae = createNebulae(width, height);
      activeSmallStarship = null;
      nextShipAt = window.performance.now() + SHIP_APPEAR_INTERVAL_MS;
    };

    const triggerShootingStar = () => {
      if (shootingStar.active) {
        return;
      }

      shootingStar.active = true;
      shootingStar.length = 88 + Math.random() * 90;
      shootingStar.opacity = 0.85;
      shootingStar.speed = 7 + Math.random() * 5;
      shootingStar.x = Math.random() * canvas.offsetWidth * 0.55;
      shootingStar.y = Math.random() * canvas.offsetHeight * 0.3;
    };

    const drawNebula = (nebula: Nebula) => {
      const driftTime = time * 0.002;
      const x = nebula.x + Math.sin(driftTime + nebula.phase) * nebula.driftX;
      const y = nebula.y + Math.cos(driftTime * 0.86 + nebula.phase) * nebula.driftY;

      context.save();
      context.globalCompositeOperation = 'screen';
      context.translate(x, y);
      context.scale(1, nebula.radiusY / nebula.radiusX);

      const gradient = context.createRadialGradient(0, 0, 0, 0, 0, nebula.radiusX);
      gradient.addColorStop(0, `hsla(${nebula.hue}, 86%, 72%, ${nebula.opacity})`);
      gradient.addColorStop(0.42, `hsla(${nebula.hue + 18}, 76%, 58%, ${nebula.opacity * 0.38})`);
      gradient.addColorStop(1, 'rgba(2, 4, 11, 0)');

      context.fillStyle = gradient;
      context.beginPath();
      context.arc(0, 0, nebula.radiusX, 0, Math.PI * 2);
      context.fill();
      context.restore();
    };

    const drawEngineTrail = (ship: Starship, shipHeight: number, intensity = 1) => {
      const trail = context.createLinearGradient(-ship.width * 0.36, 0, -ship.trailLength, 0);
      trail.addColorStop(0, `rgba(125, 223, 255, ${0.34 * intensity})`);
      trail.addColorStop(0.38, `rgba(34, 211, 238, ${0.14 * intensity})`);
      trail.addColorStop(1, 'rgba(34, 211, 238, 0)');

      context.fillStyle = trail;
      context.beginPath();
      context.moveTo(-ship.width * 0.34, -shipHeight * 0.16);
      context.bezierCurveTo(-ship.trailLength * 0.48, -shipHeight * 0.28, -ship.trailLength * 0.82, -3, -ship.trailLength, 0);
      context.bezierCurveTo(-ship.trailLength * 0.82, 3, -ship.trailLength * 0.48, shipHeight * 0.28, -ship.width * 0.34, shipHeight * 0.16);
      context.closePath();
      context.fill();

      for (let index = 0; index < ENGINE_PARTICLES; index += 1) {
        const local = (time * 0.012 + ship.phase + index * 0.17) % 1;
        const particleX = -ship.width * 0.45 - local * ship.trailLength;
        const particleY = Math.sin(local * Math.PI * 2 + index) * shipHeight * 0.26;
        const opacity = (1 - local) * 0.32 * intensity;

        context.globalAlpha = opacity;
        context.fillStyle = index % 2 === 0 ? '#8beafe' : '#67e8f9';
        context.beginPath();
        context.arc(particleX, particleY, 0.9 + (1 - local) * 1.4, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
    };

    const drawScoutStarship = (ship: Starship, shipHeight: number) => {
      const bodyGradient = context.createLinearGradient(-ship.width * 0.52, 0, ship.width * 0.52, 0);
      bodyGradient.addColorStop(0, 'rgba(89, 116, 154, 0.2)');
      bodyGradient.addColorStop(0.46, 'rgba(182, 220, 255, 0.42)');
      bodyGradient.addColorStop(1, 'rgba(226, 246, 255, 0.72)');

      context.fillStyle = bodyGradient;
      context.strokeStyle = 'rgba(125, 223, 255, 0.4)';
      context.lineWidth = 0.85;
      context.beginPath();
      context.moveTo(ship.width * 0.55, 0);
      context.bezierCurveTo(ship.width * 0.2, -shipHeight * 0.72, -ship.width * 0.3, -shipHeight * 0.54, -ship.width * 0.52, -shipHeight * 0.12);
      context.lineTo(-ship.width * 0.36, 0);
      context.lineTo(-ship.width * 0.52, shipHeight * 0.12);
      context.bezierCurveTo(-ship.width * 0.3, shipHeight * 0.54, ship.width * 0.2, shipHeight * 0.72, ship.width * 0.55, 0);
      context.closePath();
      context.fill();
      context.stroke();

      context.fillStyle = 'rgba(179, 245, 255, 0.58)';
      context.beginPath();
      context.ellipse(ship.width * 0.14, 0, ship.width * 0.12, shipHeight * 0.18, 0, 0, Math.PI * 2);
      context.fill();

      context.strokeStyle = 'rgba(167, 139, 250, 0.18)';
      context.beginPath();
      context.moveTo(-ship.width * 0.08, -shipHeight * 0.38);
      context.lineTo(-ship.width * 0.28, -shipHeight * 0.88);
      context.moveTo(-ship.width * 0.08, shipHeight * 0.38);
      context.lineTo(-ship.width * 0.28, shipHeight * 0.88);
      context.stroke();
    };

    const drawVoyagerStarship = (ship: Starship, shipHeight: number) => {
      const glow = context.createRadialGradient(ship.width * 0.06, 0, 0, ship.width * 0.06, 0, ship.width * 0.76);
      glow.addColorStop(0, 'rgba(103, 232, 249, 0.2)');
      glow.addColorStop(0.42, 'rgba(59, 130, 246, 0.08)');
      glow.addColorStop(1, 'rgba(59, 130, 246, 0)');

      context.fillStyle = glow;
      context.beginPath();
      context.arc(ship.width * 0.06, 0, ship.width * 0.76, 0, Math.PI * 2);
      context.fill();

      const wingGradient = context.createLinearGradient(-ship.width * 0.34, -shipHeight, ship.width * 0.36, shipHeight);
      wingGradient.addColorStop(0, 'rgba(45, 212, 191, 0.12)');
      wingGradient.addColorStop(0.52, 'rgba(148, 163, 184, 0.28)');
      wingGradient.addColorStop(1, 'rgba(167, 139, 250, 0.18)');

      context.fillStyle = wingGradient;
      context.strokeStyle = 'rgba(103, 232, 249, 0.34)';
      context.lineWidth = 0.8;

      context.beginPath();
      context.moveTo(ship.width * 0.5, 0);
      context.bezierCurveTo(ship.width * 0.18, -shipHeight * 1.18, -ship.width * 0.4, -shipHeight * 1.02, -ship.width * 0.58, -shipHeight * 0.2);
      context.bezierCurveTo(-ship.width * 0.25, -shipHeight * 0.34, ship.width * 0.12, -shipHeight * 0.16, ship.width * 0.5, 0);
      context.closePath();
      context.fill();
      context.stroke();

      context.beginPath();
      context.moveTo(ship.width * 0.5, 0);
      context.bezierCurveTo(ship.width * 0.18, shipHeight * 1.18, -ship.width * 0.4, shipHeight * 1.02, -ship.width * 0.58, shipHeight * 0.2);
      context.bezierCurveTo(-ship.width * 0.25, shipHeight * 0.34, ship.width * 0.12, shipHeight * 0.16, ship.width * 0.5, 0);
      context.closePath();
      context.fill();
      context.stroke();

      const hullGradient = context.createLinearGradient(-ship.width * 0.48, 0, ship.width * 0.58, 0);
      hullGradient.addColorStop(0, 'rgba(30, 41, 59, 0.42)');
      hullGradient.addColorStop(0.46, 'rgba(186, 230, 253, 0.48)');
      hullGradient.addColorStop(1, 'rgba(245, 253, 255, 0.82)');

      context.fillStyle = hullGradient;
      context.strokeStyle = 'rgba(203, 251, 255, 0.5)';
      context.beginPath();
      context.moveTo(ship.width * 0.62, 0);
      context.bezierCurveTo(ship.width * 0.3, -shipHeight * 0.5, -ship.width * 0.28, -shipHeight * 0.36, -ship.width * 0.5, 0);
      context.bezierCurveTo(-ship.width * 0.28, shipHeight * 0.36, ship.width * 0.3, shipHeight * 0.5, ship.width * 0.62, 0);
      context.closePath();
      context.fill();
      context.stroke();

      context.strokeStyle = 'rgba(34, 211, 238, 0.56)';
      context.lineWidth = 1.1;
      context.beginPath();
      context.moveTo(-ship.width * 0.32, 0);
      context.lineTo(ship.width * 0.34, 0);
      context.stroke();

      context.fillStyle = 'rgba(236, 254, 255, 0.78)';
      context.beginPath();
      context.ellipse(ship.width * 0.16, 0, ship.width * 0.13, shipHeight * 0.2, 0, 0, Math.PI * 2);
      context.fill();

      context.strokeStyle = 'rgba(103, 232, 249, 0.24)';
      context.lineWidth = 0.7;
      context.beginPath();
      context.ellipse(-ship.width * 0.2, 0, ship.width * 0.44, shipHeight * 0.82, 0, 0, Math.PI * 2);
      context.stroke();
    };

    const drawStarship = (ship: Starship, width: number) => {
      const shipHeight = ship.width * (ship.variant === 'voyager' ? 0.38 : 0.34);
      const driftY = Math.sin(time * 0.015 + ship.phase) * ship.drift;
      const liftAngle = ship.angle + Math.sin(time * 0.009 + ship.phase) * 0.035;

      context.save();
      context.translate(ship.x, ship.y + driftY);
      context.rotate(liftAngle);

      drawEngineTrail(ship, shipHeight, ship.variant === 'voyager' ? 1.35 : 1);
      if (ship.variant === 'voyager') {
        drawVoyagerStarship(ship, shipHeight);
      } else {
        drawScoutStarship(ship, shipHeight);
      }

      context.restore();
      ship.x += ship.speed;
      return ship.x <= width + ship.width + ship.trailLength;
    };

    const draw = () => {
      const width = canvas.offsetWidth || window.innerWidth;
      const height = canvas.offsetHeight || window.innerHeight;
      time += 1;

      context.clearRect(0, 0, width, height);

      nebulae.forEach(drawNebula);

      stars.forEach((star) => {
        const opacity = 0.35 + Math.sin(time * star.speed + star.phase) * 0.26 + 0.28;
        context.globalAlpha = Math.max(0.18, Math.min(1, opacity));
        context.fillStyle = star.color;
        context.beginPath();
        context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        context.fill();
      });
      context.globalAlpha = 1;

      if (time % SHOOTING_STAR_INTERVAL_FRAMES === 0 && Math.random() > 0.36) {
        triggerShootingStar();
      }

      if (shootingStar.active) {
        const gradient = context.createLinearGradient(
          shootingStar.x,
          shootingStar.y,
          shootingStar.x - shootingStar.length,
          shootingStar.y - shootingStar.length * 0.28,
        );
        gradient.addColorStop(0, `rgba(226, 232, 240, ${shootingStar.opacity})`);
        gradient.addColorStop(0.38, `rgba(34, 211, 238, ${shootingStar.opacity * 0.72})`);
        gradient.addColorStop(1, 'rgba(34, 211, 238, 0)');
        context.strokeStyle = gradient;
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(shootingStar.x, shootingStar.y);
        context.lineTo(shootingStar.x - shootingStar.length, shootingStar.y - shootingStar.length * 0.28);
        context.stroke();

        shootingStar.x += shootingStar.speed;
        shootingStar.y += shootingStar.speed * 0.28;
        shootingStar.opacity -= 0.018;

        if (shootingStar.opacity <= 0) {
          shootingStar.active = false;
        }
      }

      if (showFleet) {
        const now = window.performance.now();
        if (!activeSmallStarship && now >= nextShipAt) {
          activeSmallStarship = createExplorationFleet(width, height)[0] ?? null;
          if (activeSmallStarship) {
            activeSmallStarship.x = -activeSmallStarship.width - activeSmallStarship.trailLength;
          }
        }

        if (activeSmallStarship) {
          const stillVisible = drawStarship(activeSmallStarship, width);
          if (!stillVisible) {
            activeSmallStarship = null;
            nextShipAt = now + SHIP_APPEAR_INTERVAL_MS;
          }
        }
      }

      animationId = window.requestAnimationFrame(draw);
    };

    resizeCanvas();
    if (!active) {
      const width = canvas.offsetWidth || window.innerWidth;
      const height = canvas.offsetHeight || window.innerHeight;

      context.clearRect(0, 0, width, height);
      return undefined;
    }

    animationId = window.requestAnimationFrame(draw);
    window.addEventListener('resize', resizeCanvas);

    return () => {
      if (animationId) {
        window.cancelAnimationFrame(animationId);
      }
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [showFleet, active]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
