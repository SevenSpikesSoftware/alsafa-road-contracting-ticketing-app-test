"use client";

import { useEffect, useId, useState } from "react";
import { motion, useReducedMotion, type Transition } from "framer-motion";

export type AvatarState = "idle" | "thinking" | "speaking" | "happy";

interface AvatarProps {
  state?: AvatarState;
  size?: number;
  /** Soft cyan halo behind the character. */
  glow?: boolean;
  className?: string;
}

// Mouth shapes share one command structure so they morph smoothly.
const MOUTH = {
  idle: "M52 73 Q60 78 68 73",
  thinking: "M54 74 Q60 75 66 74",
  talkOpen: "M52 72 Q60 81 68 72",
  talkClosed: "M53 73 Q60 76 67 73",
  happy: "M49 70 Q60 84 71 70",
};

const CENTER = { transformBox: "fill-box" as const, transformOrigin: "center" };

/**
 * The IT Bot: a friendly robot in a safety hard hat and hi-vis vest.
 * Idle: breathes and blinks. Thinking: tilts its head and glances up.
 * Speaking: talks. Happy: big smile and squinting eyes.
 */
export default function Avatar({ state = "idle", size = 120, glow = true, className }: AvatarProps) {
  const reduce = useReducedMotion();
  const [blink, setBlink] = useState(false);
  const uid = useId().replace(/:/g, "");

  // Blink at random intervals, a little more often while thinking.
  useEffect(() => {
    if (reduce) return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const wait = (state === "thinking" ? 1800 : 2600) + Math.random() * 3000;
      timer = setTimeout(() => {
        setBlink(true);
        timer = setTimeout(() => {
          setBlink(false);
          schedule();
        }, 140);
      }, wait);
    };
    schedule();
    return () => clearTimeout(timer);
  }, [reduce, state]);

  const loop = (duration: number): Transition =>
    reduce ? { duration: 0 } : { duration, repeat: Infinity, ease: "easeInOut" };

  const headRotate = {
    idle: reduce ? 0 : [0, 1.5, 0, -1.5, 0],
    thinking: reduce ? -7 : [-7, -9, -7],
    speaking: reduce ? 0 : [0, 2, 0, -1, 0],
    happy: 5,
  }[state];

  const mouth =
    state === "speaking" && !reduce
      ? [MOUTH.talkClosed, MOUTH.talkOpen, MOUTH.talkClosed, MOUTH.idle]
      : state === "happy"
        ? MOUTH.happy
        : state === "thinking"
          ? MOUTH.thinking
          : MOUTH.idle;

  const glance = state === "thinking" ? { x: 3, y: -3 } : { x: 0, y: 0 };
  const squint = state === "happy";

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="IT Bot Assistant"
    >
      <defs>
        <radialGradient id={`glow-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.55" />
          <stop offset="70%" stopColor="#22d3ee" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`hat-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#f5b700" />
        </linearGradient>
        <linearGradient id={`head-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>
      </defs>

      {glow && (
        <motion.circle
          cx="60"
          cy="62"
          r="58"
          fill={`url(#glow-${uid})`}
          animate={{
            opacity:
              state === "thinking"
                ? reduce ? 0.9 : [0.55, 1, 0.55]
                : state === "idle"
                  ? reduce ? 0.6 : [0.45, 0.7, 0.45]
                  : 0.85,
            scale: state === "thinking" && !reduce ? [0.96, 1.04, 0.96] : 1,
          }}
          transition={loop(state === "thinking" ? 1.4 : 4)}
          style={CENTER}
        />
      )}

      {/* Breathing: the whole character rises and settles. */}
      <motion.g
        animate={{ y: reduce ? 0 : [0, -1.6, 0], scaleY: reduce ? 1 : [1, 1.012, 1] }}
        transition={loop(3.6)}
        style={{ transformBox: "fill-box", transformOrigin: "bottom" }}
      >
        {/* Hi-vis vest */}
        <path d="M26 118 Q28 96 46 92 L74 92 Q92 96 94 118 Z" fill="#f97316" />
        <path d="M42 93 L48 118 M78 93 L72 118" stroke="#fed7aa" strokeWidth="4" />
        <path d="M30 108 L90 108" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" />
        <path d="M54 92 L60 100 L66 92" fill="#0f172a" />

        {/* Head, hat and headset tilt together. */}
        <motion.g
          animate={{ rotate: headRotate }}
          transition={state === "happy" ? { type: "spring", stiffness: 200, damping: 12 } : loop(state === "thinking" ? 2.4 : 7)}
          style={{ transformBox: "fill-box", transformOrigin: "50% 90%" }}
        >
          <rect x="26" y="36" width="68" height="58" rx="26" fill={`url(#head-${uid})`} stroke="#cbd5e1" strokeWidth="1.5" />

          {/* Face screen */}
          <rect x="34" y="48" width="52" height="36" rx="16" fill="#0f172a" />
          <rect x="37" y="50" width="22" height="5" rx="2.5" fill="#ffffff" opacity="0.08" />

          {/* Eyes: open, or happy arcs */}
          <motion.g animate={glance} transition={{ type: "spring", stiffness: 120, damping: 14 }}>
            {!squint ? (
              <>
                <motion.rect
                  x="46" y="57" width="8" height="12" rx="4" fill="#22d3ee"
                  animate={{ scaleY: blink ? 0.12 : 1 }}
                  transition={{ duration: 0.08 }}
                  style={CENTER}
                />
                <motion.rect
                  x="66" y="57" width="8" height="12" rx="4" fill="#22d3ee"
                  animate={{ scaleY: blink ? 0.12 : 1 }}
                  transition={{ duration: 0.08 }}
                  style={CENTER}
                />
              </>
            ) : (
              <g stroke="#22d3ee" strokeWidth="3.5" strokeLinecap="round" fill="none">
                <path d="M45 65 Q50 58 55 65" />
                <path d="M65 65 Q70 58 75 65" />
              </g>
            )}
          </motion.g>

          {/* Cheeks */}
          <motion.g animate={{ opacity: state === "happy" || state === "speaking" ? 0.7 : 0.25 }}>
            <circle cx="41" cy="74" r="3.5" fill="#f472b6" />
            <circle cx="79" cy="74" r="3.5" fill="#f472b6" />
          </motion.g>

          {/* Mouth */}
          <motion.path
            fill="none"
            stroke="#22d3ee"
            strokeWidth="3"
            strokeLinecap="round"
            initial={false}
            animate={{ d: mouth }}
            transition={
              state === "speaking" && !reduce
                ? { duration: 0.6, repeat: Infinity, ease: "easeInOut" }
                : { type: "spring", stiffness: 180, damping: 14 }
            }
          />

          {/* Headset */}
          <rect x="21" y="58" width="8" height="16" rx="4" fill="#1e293b" />
          <path d="M25 74 Q27 86 42 84" fill="none" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
          <motion.circle
            cx="43" cy="84" r="2.6"
            fill="#22d3ee"
            animate={{ opacity: state === "speaking" && !reduce ? [1, 0.4, 1] : 1 }}
            transition={loop(0.8)}
          />

          {/* Hard hat */}
          <path d="M30 42 Q30 14 60 14 Q90 14 90 42 Z" fill={`url(#hat-${uid})`} />
          <rect x="55" y="13" width="10" height="29" rx="5" fill="#fef08a" opacity="0.7" />
          <rect x="22" y="39" width="76" height="7" rx="3.5" fill="#eab308" />
          <path d="M38 24 Q44 18 52 17" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
        </motion.g>
      </motion.g>
    </svg>
  );
}
