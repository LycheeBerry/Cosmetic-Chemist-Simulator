import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { TITLE_DESK_CAMERA } from '../config/world';
import { CameraRig } from './CameraRig';
import { TitleDesk } from './TitleDesk';
import { SterilizationRoom } from './SterilizationRoom';
import { MainLabRoom } from './MainLabRoom';
import { CharacterController } from './CharacterController';

function StudioLighting() {
  return (
    <>
      <hemisphereLight args={['#fff6f0', '#eadce3', 0.9]} />
      <ambientLight intensity={0.25} />
      <directionalLight
        position={[7, 13, 9]}
        intensity={2.2}
        color="#fff4e6"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-near={1}
        shadow-camera-far={40}
      />
      {/* Local, download-free environment for glass reflections & transmission */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#fbf5f7']} />
        <Lightformer form="rect" intensity={3} color="#fffaf2" position={[0, 6, -6]} scale={[12, 4, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#ffe6f1" position={[-8, 3, 2]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#e6f6ff" position={[8, 3, 2]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} />
        <Lightformer form="circle" intensity={4} color="#ffffff" position={[0, 9, 0]} rotation-x={Math.PI / 2} scale={3} />
      </Environment>
    </>
  );
}

export function LabCanvas() {
  const p = TITLE_DESK_CAMERA.position;
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [p.x, p.y, p.z], fov: 42, near: 0.02, far: 200 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      onPointerMissed={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      <color attach="background" args={['#faf6f8']} />
      <fog attach="fog" args={['#faf6f8', 28, 70]} />
      <StudioLighting />
      <Suspense fallback={null}>
        <TitleDesk />
        <SterilizationRoom />
        <MainLabRoom />
        <CharacterController />
      </Suspense>
      {/* outdoor ground so nothing floats in a void */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#f4eef1" roughness={1} />
      </mesh>
      <CameraRig />
    </Canvas>
  );
}
