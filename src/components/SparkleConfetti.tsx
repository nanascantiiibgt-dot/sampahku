/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import confetti from 'canvas-confetti';

interface SparkleConfettiProps {
  active: boolean;
  onComplete?: () => void;
  type?: 'confetti' | 'leaves';
}

export default function SparkleConfetti({ active, onComplete, type = 'confetti' }: SparkleConfettiProps) {
  useEffect(() => {
    if (!active) return;

    // Rich modern color palette (hijau, biru, kuning, oranye)
    const colors = type === 'leaves'
      ? ['#4ade80', '#22c55e', '#10b981', '#86efac', '#bbf7d0'] // Leafy greens
      : [
          '#10b981', '#22c55e', '#34d399', // Hijau
          '#3b82f6', '#60a5fa', '#06b6d4', // Biru
          '#fbbf24', '#f59e0b', '#facc15', // Kuning
          '#f97316', '#fb923c'             // Oranye
        ];

    // Playful duration set to exactly 3 seconds
    const duration = 3000;
    const animationEnd = Date.now() + duration;

    const intervalId = setInterval(() => {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        clearInterval(intervalId);
        if (onComplete) {
          onComplete();
        }
        return;
      }

      // Smooth falling stream starting above viewport top edge
      confetti({
        particleCount: type === 'leaves' ? 2 : 4,
        angle: 270, // Fall downwards
        spread: 90, // Natural side-to-side drift
        startVelocity: 12, // Not a massive explosion, very natural
        origin: { x: Math.random(), y: -0.15 }, // Spawn slightly offscreen
        colors: colors,
        gravity: type === 'leaves' ? 0.6 : 0.75, // Graceful drift gravity
        scalar: type === 'leaves' ? 1.2 : 1.05, // Playful varying size of flakes
        drift: Math.sin(Date.now() / 200) * 0.4, // Slight wind oscillation
        ticks: 250 // Long lifespan to float all the way down
      });

      // Occasional small side bursts to make it feel extra festive but lightweight
      if (type !== 'leaves' && Math.random() > 0.75) {
        confetti({
          particleCount: 2,
          angle: 50,
          spread: 25,
          origin: { x: 0.05, y: 0.6 },
          colors: colors,
          startVelocity: 20,
          gravity: 0.8,
          scalar: 0.9
        });
        confetti({
          particleCount: 2,
          angle: 130,
          spread: 25,
          origin: { x: 0.95, y: 0.6 },
          colors: colors,
          startVelocity: 20,
          gravity: 0.8,
          scalar: 0.9
        });
      }
    }, 150);

    return () => {
      clearInterval(intervalId);
    };
  }, [active, onComplete, type]);

  return null;
}

