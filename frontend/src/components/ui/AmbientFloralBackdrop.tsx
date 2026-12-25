import { motion } from 'framer-motion';

const LEAVES = [
  { id: 1, left: '5%', size: 22, delay: 0, duration: 20, color: '#0B4A44', rotateStart: -20 },
  { id: 2, left: '16%', size: 16, delay: 4, duration: 24, color: '#B99A62', rotateStart: 15 },
  { id: 3, left: '32%', size: 20, delay: 7, duration: 21, color: '#135E60', rotateStart: -10 },
  { id: 4, left: '52%', size: 24, delay: 2, duration: 26, color: '#B99A62', rotateStart: 30 },
  { id: 5, left: '70%', size: 18, delay: 6, duration: 22, color: '#0B4A44', rotateStart: -25 },
  { id: 6, left: '85%', size: 20, delay: 1, duration: 23, color: '#CBA86A', rotateStart: 10 },
  { id: 7, left: '94%', size: 15, delay: 8, duration: 25, color: '#0B4A44', rotateStart: -15 },
];

export function AmbientFloralBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Soft Emerald & Antique Gold Ambient Colour Auras */}
      <div className="absolute -top-32 -left-32 w-[460px] h-[460px] rounded-full bg-[#D8E6DF]/35 blur-3xl" />
      <div className="absolute top-1/3 -right-40 w-[420px] h-[420px] rounded-full bg-[#E4D2B0]/25 blur-3xl" />
      <div className="absolute bottom-0 left-1/4 w-[380px] h-[380px] rounded-full bg-[#0B4A44]/5 blur-3xl" />

      {/* Drifting Botanical Leaves with Vein Detail */}
      {LEAVES.map((leaf) => (
        <motion.svg
          key={leaf.id}
          viewBox="0 0 32 32"
          width={leaf.size}
          height={leaf.size}
          style={{ left: leaf.left, top: '-6%' }}
          className="absolute opacity-20"
          animate={{
            y: ['0vh', '110vh'],
            x: [0, 32, -24, 18, 0],
            rotate: [leaf.rotateStart, leaf.rotateStart + 90, leaf.rotateStart + 180, leaf.rotateStart + 360],
          }}
          transition={{
            duration: leaf.duration,
            delay: leaf.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
        >
          <path
            d="M16 3C22 8 26 15 24 22C22 26 18 28 16 29C14 28 10 26 8 22C6 15 10 8 16 3Z"
            fill={leaf.color}
          />
          <path
            d="M16 5V28M16 12L21 15M16 17L11 19M16 22L20 24"
            stroke="#FBF8F2"
            strokeWidth="0.9"
            strokeLinecap="round"
            opacity="0.65"
          />
        </motion.svg>
      ))}
    </div>
  );
}
