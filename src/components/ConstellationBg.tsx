import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

const PARTICLE_COUNT = 600;
const LINE_COUNT = 80;

function Particles() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const positions = useMemo(() => {
    const arr: [number, number, number][] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      arr.push([
        (Math.random() - 0.5) * 30,
        (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 15,
      ]);
    }
    return arr;
  }, []);

  const colors = useMemo(() => {
    const palette = [
      new THREE.Color("#00F5FF"),
      new THREE.Color("#B537F2"),
      new THREE.Color("#FF2E97"),
      new THREE.Color("#39FF14"),
      new THREE.Color("#FFD700"),
    ];
    return positions.map(() => palette[Math.floor(Math.random() * palette.length)]);
  }, [positions]);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = clock.getElapsedTime();
    positions.forEach(([x, y, z], i) => {
      dummy.position.set(
        x + Math.sin(t * 0.3 + i) * 0.2,
        y + Math.cos(t * 0.2 + i * 0.5) * 0.3,
        z
      );
      const s = 0.03 + Math.sin(t * 2 + i) * 0.015;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
      meshRef.current!.setColorAt(i, colors[i]);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, PARTICLE_COUNT]}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshBasicMaterial transparent opacity={0.8} />
    </instancedMesh>
  );
}

function Lines() {
  const ref = useRef<THREE.LineSegments>(null);

  const geometry = useMemo(() => {
    const points: number[] = [];
    for (let i = 0; i < LINE_COUNT; i++) {
      const x1 = (Math.random() - 0.5) * 25;
      const y1 = (Math.random() - 0.5) * 15;
      const z1 = (Math.random() - 0.5) * 10;
      const angle = Math.random() * Math.PI * 2;
      const len = 1 + Math.random() * 3;
      points.push(x1, y1, z1, x1 + Math.cos(angle) * len, y1 + Math.sin(angle) * len, z1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    return geo;
  }, []);

  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.rotation.z = Math.sin(clock.getElapsedTime() * 0.05) * 0.02;
    }
  });

  return (
    <lineSegments ref={ref} geometry={geometry}>
      <lineBasicMaterial color="#00F5FF" transparent opacity={0.08} />
    </lineSegments>
  );
}

export default function ConstellationBg() {
  return (
    <div className="fixed inset-0 -z-10">
      <Canvas camera={{ position: [0, 0, 12], fov: 60 }} gl={{ alpha: true }}>
        <Particles />
        <Lines />
      </Canvas>
    </div>
  );
}
