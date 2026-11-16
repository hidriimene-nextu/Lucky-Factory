"use client";
/**
 * Scène WebGL des objets chromés (chargée uniquement côté client).
 * Environnement de reflets généré localement (RoomEnvironment + PMREM),
 * flottaison douce, rotation lente et parallaxe au pointeur.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createFlowerGeometry, createHeartGeometry, createStarGeometry } from "./geometry";
import { createChromeMaterial } from "./material";
import { layoutObjects, type LayoutObject, type ShapeKind } from "./layout";

export interface FloatingCanvasProps {
  density: number;
  interactive: boolean;
  shapes?: ShapeKind[];
  seed: number;
}

/** Environnement de reflets procédural, sans fichier HDR. */
function LocalEnvironment(): null {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = pmrem.fromScene(room, 0.04);
    const previous = scene.environment;
    scene.environment = target.texture;
    return () => {
      scene.environment = previous;
      target.dispose();
      room.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

interface FloatersProps {
  items: LayoutObject[];
  interactive: boolean;
}

/** Les objets eux-mêmes, animés dans useFrame. */
function Floaters({ items, interactive }: FloatersProps): React.JSX.Element {
  const group = useRef<THREE.Group>(null);
  const meshes = useRef<(THREE.Mesh | null)[]>([]);

  // Géométries et matériaux partagés, libérés au démontage.
  const resources = useMemo(
    () => ({
      geometries: {
        star: createStarGeometry(),
        heart: createHeartGeometry(),
        flower: createFlowerGeometry(),
      } satisfies Record<ShapeKind, THREE.BufferGeometry>,
      materials: [createChromeMaterial(), createChromeMaterial({ tint: "#E4DAF5" }), createChromeMaterial({ tint: "#DCE5F2" })],
    }),
    [],
  );
  useEffect(
    () => () => {
      Object.values(resources.geometries).forEach((g) => g.dispose());
      resources.materials.forEach((m) => m.dispose());
    },
    [resources],
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    items.forEach((o, i) => {
      const mesh = meshes.current[i];
      if (!mesh) return;
      // Flottaison sinusoïdale lente + rotation douce.
      mesh.position.y = o.position[1] + Math.sin(t * 0.6 * o.speed + o.phase) * 0.18;
      mesh.rotation.y += delta * 0.25 * o.speed;
      mesh.rotation.x = o.rotation[0] + Math.sin(t * 0.4 + o.phase) * 0.12;
    });
    // Parallaxe : le groupe suit légèrement le pointeur.
    if (group.current) {
      const tx = interactive ? state.pointer.y * 0.12 : 0;
      const ty = interactive ? state.pointer.x * 0.18 : 0;
      group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, -tx, 0.05);
      group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, ty, 0.05);
    }
  });

  return (
    <group ref={group}>
      {items.map((o, i) => (
        <mesh
          key={i}
          ref={(m) => {
            meshes.current[i] = m;
          }}
          geometry={resources.geometries[o.shape]}
          material={resources.materials[i % resources.materials.length]}
          position={o.position}
          rotation={o.rotation}
          scale={o.scale}
        />
      ))}
    </group>
  );
}

export default function FloatingCanvas({ density, interactive, shapes, seed }: FloatingCanvasProps): React.JSX.Element {
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const items = useMemo(() => layoutObjects(density, seed, shapes), [density, seed, shapes]);

  // Met la boucle de rendu en pause quand la scène sort de l'écran.
  useEffect(() => {
    const el = container.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      const entry = entries[0];
      if (entry) setVisible(entry.isIntersecting);
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={container} style={{ position: "absolute", inset: 0 }}>
      <Canvas
        dpr={[1, 2]}
        frameloop={visible ? "always" : "never"}
        camera={{ position: [0, 0, 7], fov: 45 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.4} />
        <directionalLight position={[3, 4, 5]} intensity={1.2} />
        <directionalLight position={[-4, -2, 3]} intensity={0.5} color="#C6B5E5" />
        <LocalEnvironment />
        <Floaters items={items} interactive={interactive} />
      </Canvas>
    </div>
  );
}
