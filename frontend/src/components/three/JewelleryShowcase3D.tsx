import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, OrbitControls } from '@react-three/drei';
import { useRef, useState, useEffect, Suspense } from 'react';
import * as THREE from 'three';

function ProceduralStudioEnv() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#0d3b36');

    // Warm studio softboxes for realistic gold & diamond reflections
    const boxGeo = new THREE.PlaneGeometry(8, 8);
    const topMat = new THREE.MeshBasicMaterial({ color: '#fff8e7', side: THREE.DoubleSide });
    const topPanel = new THREE.Mesh(boxGeo, topMat);
    topPanel.position.set(0, 6, 0);
    topPanel.rotation.x = Math.PI / 2;
    envScene.add(topPanel);

    const sideMat = new THREE.MeshBasicMaterial({ color: '#ffe8b3', side: THREE.DoubleSide });
    const leftPanel = new THREE.Mesh(boxGeo, sideMat);
    leftPanel.position.set(-6, 2, 2);
    leftPanel.rotation.y = Math.PI / 2;
    envScene.add(leftPanel);

    const rightPanel = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }));
    rightPanel.position.set(6, 2, 2);
    rightPanel.rotation.y = -Math.PI / 2;
    envScene.add(rightPanel);

    const envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;

    return () => {
      scene.environment = null;
      envRT.dispose();
      pmrem.dispose();
      boxGeo.dispose();
      topMat.dispose();
      sideMat.dispose();
    };
  }, [gl, scene]);

  return null;
}

function SolitaireRingMesh({
  metalColor,
  stoneColor,
}: {
  metalColor: string;
  stoneColor: string;
}) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = state.clock.getElapsedTime() * 0.4;
    }
  });

  const goldProps = {
    color: metalColor,
    metalness: 0.96,
    roughness: 0.14,
    envMapIntensity: 1.8,
  };

  // Pavé side stones along the upper shoulders
  const paveAngles = [-0.52, -0.38, -0.24, 0.24, 0.38, 0.52];

  return (
    <Float speed={1.4} rotationIntensity={0.12} floatIntensity={0.18}>
      <group ref={groupRef} position={[0, -0.15, 0]} rotation={[0.25, 0, 0]} scale={0.95}>
        {/* Upright Gold Ring Band */}
        <mesh>
          <torusGeometry args={[0.92, 0.11, 32, 96]} />
          <meshStandardMaterial {...goldProps} />
        </mesh>

        {/* Inner Comfort-Fit Rim */}
        <mesh>
          <torusGeometry args={[0.85, 0.04, 16, 64]} />
          <meshStandardMaterial {...goldProps} />
        </mesh>

        {/* Pavé Shoulder Diamonds */}
        {paveAngles.map((ang, i) => (
          <mesh key={i} position={[Math.sin(ang) * 1.02, Math.cos(ang) * 1.02, 0]}>
            <octahedronGeometry args={[0.048, 0]} />
            <meshPhysicalMaterial
              color="#ffffff"
              metalness={0.1}
              roughness={0.02}
              transmission={0.6}
              ior={2.41}
              reflectivity={1}
              clearcoat={1}
            />
          </mesh>
        ))}

        {/* Setting Gallery Base (Collet) seated directly on top of band (y = 0.98) */}
        <mesh position={[0, 1.02, 0]}>
          <cylinderGeometry args={[0.26, 0.15, 0.16, 24]} />
          <meshStandardMaterial {...goldProps} />
        </mesh>

        {/* 4 Sculpted Prongs cradling the solitaire */}
        {[Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4].map((angle, i) => (
          <mesh
            key={i}
            position={[Math.cos(angle) * 0.24, 1.18, Math.sin(angle) * 0.24]}
            rotation={[Math.sin(angle) * 0.22, 0, -Math.cos(angle) * 0.22]}
          >
            <cylinderGeometry args={[0.028, 0.036, 0.34, 16]} />
            <meshStandardMaterial {...goldProps} />
          </mesh>
        ))}

        {/* Brilliant-Cut Center Solitaire (Crown + Pavilion) */}
        <group position={[0, 1.24, 0]}>
          {/* Crown (top facets) */}
          <mesh position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.18, 0.29, 0.14, 16]} />
            <meshPhysicalMaterial
              color={stoneColor}
              metalness={0.05}
              roughness={0.02}
              transmission={0.85}
              thickness={0.8}
              ior={2.417}
              reflectivity={1}
              clearcoat={1}
              envMapIntensity={2.5}
            />
          </mesh>
          {/* Pavilion (bottom cone) */}
          <mesh position={[0, -0.09, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.29, 0.2, 16]} />
            <meshPhysicalMaterial
              color={stoneColor}
              metalness={0.05}
              roughness={0.02}
              transmission={0.85}
              thickness={0.8}
              ior={2.417}
              reflectivity={1}
              clearcoat={1}
              envMapIntensity={2.5}
            />
          </mesh>
        </group>
      </group>
    </Float>
  );
}

const METAL_OPTIONS = [
  { label: '22K Yellow Gold', color: '#E8C476' },
  { label: '18K Rose Gold', color: '#E4A894' },
  { label: 'Platinum', color: '#E5E7EB' },
];

const STONE_OPTIONS = [
  { label: 'White Solitaire', color: '#FFFFFF' },
  { label: 'Zambian Emerald', color: '#10B981' },
];

export function JewelleryShowcase3D({
  metalColor: initialMetal = '#E8C476',
  heightClass = 'h-[380px] sm:h-[440px]',
}: {
  metalColor?: string;
  heightClass?: string;
}) {
  const [contextLost, setContextLost] = useState(false);
  const [metalColor, setMetalColor] = useState(initialMetal);
  const [stoneColor, setStoneColor] = useState('#FFFFFF');

  return (
    <div className={`relative w-full ${heightClass} rounded-[4px] overflow-hidden bg-gradient-to-br from-[#092522] via-[#0B4A44] to-[#083833] shadow-[0_14px_40px_-12px_rgba(9,37,34,0.45)]`}>
      {contextLost ? (
        <div className="h-full flex flex-col items-center justify-center p-6 text-center text-white space-y-4">
          <img
            src="https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=600&q=85"
            alt="Arnika Solitaire"
            className="w-40 h-40 object-cover rounded-full border-2 border-[#B99A62]"
          />
          <p className="font-serif text-2xl">Noor Solitaire 3D Atelier</p>
          <button onClick={() => setContextLost(false)} className="btn-gold py-2 px-4 text-[11px]">
            Reload 3D View
          </button>
        </div>
      ) : (
        <Canvas
          camera={{ position: [0, 0.55, 3.6], fov: 38 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, powerPreference: 'default', preserveDrawingBuffer: false }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            canvas.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
            canvas.addEventListener('webglcontextrestored', () => {
              setContextLost(false);
            });
          }}
        >
          <Suspense fallback={null}>
            <ProceduralStudioEnv />
            <ambientLight intensity={0.45} />
            <directionalLight position={[4, 6, 4]} intensity={2.4} color="#fff9eb" />
            <directionalLight position={[-4, 3, -3]} intensity={1.4} color="#e4d2b0" />
            <pointLight position={[0, -3, 3]} intensity={0.8} color="#d8e6df" />
            <SolitaireRingMesh metalColor={metalColor} stoneColor={stoneColor} />
            <OrbitControls target={[0, 0.15, 0]} enableZoom={true} minDistance={2.4} maxDistance={5.5} enablePan={false} />
          </Suspense>
        </Canvas>
      )}

      {/* Metal & Gemstone Customizer Pills */}
      <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-auto">
        <div className="flex gap-1.5">
          {METAL_OPTIONS.map((m) => (
            <button
              key={m.label}
              onClick={() => setMetalColor(m.color)}
              className={`px-2.5 py-1 text-[10px] uppercase tracking-wider rounded-[2px] border transition-colors ${
                metalColor === m.color ? 'bg-[#B99A62] text-white border-[#B99A62]' : 'bg-[#092522]/75 text-[#D8E6DF] border-white/20 hover:border-[#B99A62]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5">
          {STONE_OPTIONS.map((s) => (
            <button
              key={s.label}
              onClick={() => setStoneColor(s.color)}
              className={`px-2.5 py-1 text-[10px] uppercase tracking-wider rounded-[2px] border transition-colors ${
                stoneColor === s.color ? 'bg-white text-[#0B4A44] border-white font-semibold' : 'bg-[#092522]/75 text-[#D8E6DF] border-white/20'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex items-center justify-between text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-[#D8E6DF]/85">
        <span>Drag to rotate • Scroll to zoom</span>
        <span>Interactive 3D Atelier</span>
      </div>
    </div>
  );
}
