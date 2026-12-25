import { motion } from 'framer-motion';

const PETALS = [
  { id: 1, left: '6%', size: 16, delay: 0, duration: 18, color: '#B99A62' },
  { id: 2, left: '18%', size: 12, delay: 3, duration: 22, color: '#0B4A44' },
  { id: 3, left: '34%', size: 14, delay: 6, duration: 20, color: '#CBA86A' },
  { id: 4, left: '55%', size: 18, delay: 2, duration: 24, color: '#D8E6DF' },
  { id: 5, left: '72%', size: 13, delay: 5, duration: 19, color: '#B99A62' },
  { id: 6, left: '88%', size: 15, delay: 1, duration: 21, color: '#0B4A44' },
];

export function AmbientFloralBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Soft Emerald & Antique Gold Ambient Colour Auras */}
      <div className="absolute -top-32 -left-32 w-[460px] h-[460px] rounded-full bg-[#D8E6DF]/35 blur-3xl" />
      <div className="absolute top-1/3 -right-40 w-[420px] h-[420px] rounded-full bg-[#E4D2B0]/25 blur-3xl" />
      <div className="absolute bottom-0 left-1/4 w-[380px] h-[380px] rounded-full bg-[#0B4A44]/5 blur-3xl" />

      {/* Subtle Floating Floral Petals */}
      {PETALS.map((p) => (
        <motion.svg
          key={p.id}
          viewBox="0 0 24 24"
          width={p.size}
          height={p.size}
          style={{ left: p.left, top: '-5%' }}
          className="absolute opacity-20"
          animate={{
            y: ['0vh', '108vh'],
            x: [0, 24, -18, 12, 0],
            rotate: [0, 120, 240, 360],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
        >
          <path
            d="M12 2C14.8 6.2 18 9.8 18 14C18 17.3 15.3 20 12 20C8.7 20 6 17.3 6 14C6 9.8 9.2 6.2 12 2Z"
            fill={p.color}
          />
        </motion.svg>
      ))}
    </div>
  );
}
