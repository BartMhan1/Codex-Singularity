"use client";

import { Environment, PerspectiveCamera, Text } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, ChromaticAberration, DepthOfField, EffectComposer, Vignette } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";

const vertexShader = `
  uniform float uTime;
  uniform float uScroll;
  uniform vec2 uPointer;
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying float vPulse;

  float ripple(vec3 p) {
    float a = sin((p.y * 5.8) + (uTime * 1.25) + (uScroll * 8.0));
    float b = sin((p.x * 7.2) - (uTime * 0.84) + (uPointer.x * 2.4));
    float c = cos((p.z * 6.4) + (uTime * 1.05) + (uPointer.y * 2.0));
    return (a + b + c) / 3.0;
  }

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec3 displaced = position;
    float pressure = ripple(position);
    float breathing = sin(uTime * 0.7 + uScroll * 3.14159) * 0.08;
    float memoryTide = smoothstep(0.08, 0.96, uScroll) * 0.16;
    displaced += normal * ((pressure * 0.18) + breathing + memoryTide);
    displaced.x += uPointer.x * 0.12 * sin(position.y * 2.0 + uTime);
    displaced.y += uPointer.y * 0.10 * cos(position.x * 2.0 - uTime);
    vPulse = pressure;
    vec4 world = modelMatrix * vec4(displaced, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = `
  uniform float uTime;
  uniform float uScroll;
  uniform vec3 uAmber;
  uniform vec3 uViolet;
  uniform vec3 uAqua;
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying float vPulse;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorld);
    float fresnel = pow(1.0 - max(dot(viewDir, normalize(vNormal)), 0.0), 2.65);
    float scan = sin((vWorld.y * 8.0) + (uTime * 1.7) + (uScroll * 9.0)) * 0.5 + 0.5;
    vec3 base = mix(uViolet, uAmber, smoothstep(-0.7, 0.9, vPulse + uScroll * 0.5));
    base = mix(base, uAqua, fresnel * 0.82 + scan * 0.12);
    float alpha = 0.52 + fresnel * 0.42;
    gl_FragColor = vec4(base * (0.7 + fresnel * 1.45), alpha);
  }
`;

type WorldProps = {
  progressRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
};

const cameraPath = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 1.4, 8.8),
  new THREE.Vector3(-3.8, 2.2, 5.2),
  new THREE.Vector3(3.6, 1.2, 2.6),
  new THREE.Vector3(-1.4, 3.0, -1.8),
  new THREE.Vector3(2.8, 1.6, -4.7),
  new THREE.Vector3(0, 1.1, -7.2)
]);

const lookPath = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0.25, 0),
  new THREE.Vector3(-0.5, 0.42, -0.2),
  new THREE.Vector3(0.6, 0.2, -0.8),
  new THREE.Vector3(-0.2, 0.38, -1.1),
  new THREE.Vector3(0.25, 0.1, -1.6)
]);

function NeuralCore({ progressRef, reducedMotion }: WorldProps) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uAmber: { value: new THREE.Color("#f2a65a") },
      uViolet: { value: new THREE.Color("#8f9cff") },
      uAqua: { value: new THREE.Color("#66ffe4") }
    }),
    []
  );

  useFrame(({ clock, pointer }) => {
    const t = reducedMotion ? 0.7 : clock.elapsedTime;
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = t;
      materialRef.current.uniforms.uScroll.value = progressRef.current;
      materialRef.current.uniforms.uPointer.value.lerp(pointer, 0.06);
    }
    if (meshRef.current && !reducedMotion) {
      meshRef.current.rotation.y = t * 0.11 + progressRef.current * 1.4;
      meshRef.current.rotation.x = Math.sin(t * 0.32) * 0.08;
    }
  });

  return (
    <mesh ref={meshRef} position={[0, 0.2, 0]}>
      <icosahedronGeometry args={[1.42, 48]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

function MemoryRings({ progressRef, reducedMotion }: WorldProps) {
  const group = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!group.current || reducedMotion) return;
    group.current.rotation.z = clock.elapsedTime * 0.075;
    group.current.rotation.y = progressRef.current * Math.PI * 1.1;
  });

  return (
    <group ref={group}>
      {[0, 1, 2, 3].map((index) => (
        <mesh key={index} rotation={[Math.PI / 2 + index * 0.28, index * 0.65, index * 0.18]}>
          <torusGeometry args={[2.08 + index * 0.38, 0.006 + index * 0.002, 12, 220]} />
          <meshBasicMaterial
            color={index % 2 ? "#66ffe4" : "#f2a65a"}
            transparent
            opacity={0.28 - index * 0.035}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  );
}

function DataStreams({ progressRef, reducedMotion }: WorldProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const count = reducedMotion ? 240 : 820;
  const curves = useMemo(
    () => [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-5.4, -1.8, 1.3),
        new THREE.Vector3(-2.2, 1.3, -0.8),
        new THREE.Vector3(0.4, -0.3, 1.6),
        new THREE.Vector3(3.6, 1.8, -1.0),
        new THREE.Vector3(5.3, -0.7, -2.8)
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(4.8, 2.1, 1.2),
        new THREE.Vector3(2.5, -1.4, -1.4),
        new THREE.Vector3(-0.3, 0.8, 1.0),
        new THREE.Vector3(-3.3, -1.2, -1.6),
        new THREE.Vector3(-5.6, 1.6, -3.2)
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.6, 2.9, -3.4),
        new THREE.Vector3(-1.4, 0.6, -0.4),
        new THREE.Vector3(1.4, 1.5, 0.9),
        new THREE.Vector3(3.2, -1.4, -0.7),
        new THREE.Vector3(5.4, 1.0, -2.4)
      ])
    ],
    []
  );

  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => ({
        curveIndex: index % curves.length,
        offset: (index * 0.61803398875) % 1,
        speed: 0.012 + ((index % 13) / 13) * 0.035,
        scale: 0.34 + ((index % 9) / 9) * 0.84
      })),
    [count, curves.length]
  );

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const time = reducedMotion ? 0.2 : clock.elapsedTime;
    for (let i = 0; i < count; i += 1) {
      const particle = particles[i];
      const curve = curves[particle.curveIndex];
      const t = (particle.offset + time * particle.speed + progressRef.current * 0.22) % 1;
      const point = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      dummy.position.copy(point);
      dummy.lookAt(point.clone().add(tangent));
      dummy.scale.setScalar(0.055 * particle.scale);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined as never, undefined as never, count]}>
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial color="#fff7e5" transparent opacity={0.72} blending={THREE.AdditiveBlending} depthWrite={false} />
    </instancedMesh>
  );
}

function CameraRig({ progressRef, reducedMotion }: WorldProps) {
  const { camera, size } = useThree();
  const current = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const p = reducedMotion ? 0.12 : THREE.MathUtils.clamp(progressRef.current, 0, 1);
    current.copy(cameraPath.getPointAt(p));
    current.x += size.width < 760 ? 0 : Math.sin(p * Math.PI * 2) * 0.35;
    target.copy(lookPath.getPointAt(Math.min(0.999, p * 0.9 + 0.05)));
    camera.position.lerp(current, reducedMotion ? 1 : 0.075);
    camera.lookAt(target);
  });

  return null;
}

function Scene({ progressRef, reducedMotion }: WorldProps) {
  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 1.4, 8.8]} fov={42} />
      <CameraRig progressRef={progressRef} reducedMotion={reducedMotion} />
      <ambientLight intensity={0.24} />
      <pointLight position={[3, 4, 5]} intensity={4.4} color="#f2a65a" />
      <pointLight position={[-4, -2, 2]} intensity={3.2} color="#8f9cff" />
      <NeuralCore progressRef={progressRef} reducedMotion={reducedMotion} />
      <MemoryRings progressRef={progressRef} reducedMotion={reducedMotion} />
      <DataStreams progressRef={progressRef} reducedMotion={reducedMotion} />
      <Text
        position={[0, -2.45, -0.6]}
        fontSize={0.16}
        letterSpacing={0.18}
        anchorX="center"
        color="#f8f1e7"
        fillOpacity={0.46}
      >
        MEMORY IS A PLACE YOU CAN RETURN TO
      </Text>
      <Environment preset="night" />
      {!reducedMotion && (
        <EffectComposer multisampling={0}>
          <Bloom intensity={0.95} luminanceThreshold={0.16} mipmapBlur />
          <DepthOfField focusDistance={0.02} focalLength={0.032} bokehScale={1.45} />
          <ChromaticAberration blendFunction={BlendFunction.NORMAL} offset={new THREE.Vector2(0.0012, 0.001)} />
          <Vignette eskil={false} offset={0.18} darkness={0.72} />
        </EffectComposer>
      )}
    </>
  );
}

export function GenesisWorld({ progressRef, reducedMotion }: WorldProps) {
  return (
    <Canvas
      dpr={[1, 1.65]}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
      role="img"
      aria-label="Interactive WebGL memory archive with shader-driven core, spline camera movement, and flowing data streams."
    >
      <Suspense fallback={null}>
        <Scene progressRef={progressRef} reducedMotion={reducedMotion} />
      </Suspense>
    </Canvas>
  );
}
