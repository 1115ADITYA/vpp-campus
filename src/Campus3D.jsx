import React from 'react'
import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Line, OrbitControls } from '@react-three/drei'
import { CanvasTexture, Shape, SRGBColorSpace } from 'three'
import Campus2D from './Campus2D'
import { center, connections, floorSegments } from './campus'

const palette = { A: '#b7d8ff', B: '#c9b8fb', active: '#ffd99d', route: '#6039f6' }
const world = ([x, y], height = 0) => [x - 57, height, y - 32]

function Polygon({ points, color, depth = 0.2, height = 0 }) {
  const shape = useMemo(() => new Shape(points.map(([x, y]) => ({ x: x - 57, y: 32 - y }))), [points])
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={height} receiveShadow>
      <extrudeGeometry args={[shape, { depth, bevelEnabled: false }]} />
      <meshStandardMaterial color={color} roughness={0.85} />
    </mesh>
  )
}

function Wall({ a, b, height, color, gap = 0 }) {
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  const length = Math.hypot(dx, dz)
  const point = center([a, b])
  const parts = gap ? [-1, 1] : [0]
  const partLength = gap ? (length - gap) / 2 : length
  return (
    <group position={world(point, height / 2 + 0.12)} rotation-y={-Math.atan2(dz, dx)}>
      {parts.map((side) => (
        <mesh key={side} position-x={side * (partLength + gap) / 2}>
          <boxGeometry args={[partLength + 0.12, height, 0.4]} />
          <meshStandardMaterial color={color} roughness={0.83} />
        </mesh>
      ))}
    </group>
  )
}

function MapLabel({ point, height = 2.8, text, foreground = '#35466d', background = '#ffffff' }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 72
    const context = canvas.getContext('2d')
    context.fillStyle = background
    context.beginPath()
    context.roundRect(4, 4, 248, 64, 15)
    context.fill()
    context.font = 'bold 34px system-ui, sans-serif'
    context.textBaseline = 'middle'
    context.textAlign = 'center'
    context.fillStyle = foreground
    context.fillText(text, 128, 36, 221)
    const label = new CanvasTexture(canvas)
    label.colorSpace = SRGBColorSpace
    return label
  }, [text, foreground, background])

  useEffect(() => () => texture.dispose(), [texture])

  return (
    <sprite position={world(point, height)} scale={[8.4, 2.36, 1]} renderOrder={3}>
      <spriteMaterial map={texture} transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </sprite>
  )
}

function Tree({ at, tint }) {
  return (
    <group position={world(at, -1.5)}>
      <mesh position-y={1}><cylinderGeometry args={[0.25, 0.32, 2, 7]} /><meshStandardMaterial color="#a58982" /></mesh>
      <mesh position-y={2.9} rotation-y={0.2}><icosahedronGeometry args={[1.75, 0]} /><meshStandardMaterial color={tint} flatShading /></mesh>
      <mesh position={[-0.7, 2.1, 0.25]}><icosahedronGeometry args={[0.95, 0]} /><meshStandardMaterial color="#8ac4ad" flatShading /></mesh>
    </group>
  )
}

function Camera({ reset }) {
  const { camera, size, invalidate } = useThree()
  const controls = useRef(null)
  useEffect(() => {
    camera.zoom = Math.min(size.width / 117, size.height / 68)
    camera.updateProjectionMatrix()
    invalidate()
  }, [camera, size.width, size.height, invalidate])
  useEffect(() => {
    camera.position.set(10, 77, 83)
    controls.current.target.set(0, 0, 1)
    controls.current.update()
    invalidate()
  }, [camera, invalidate, reset])
  return <OrbitControls ref={controls} makeDefault enableDamping minPolarAngle={0.12} maxPolarAngle={1.35} minZoom={1} maxZoom={30} />
}

function CampusModel({ floor, route, target, reset }) {
  const segments = floorSegments(route, floor.id)
  const startHere = route[0]?.floor === floor.id
  const finishHere = route.at(-1)?.floor === floor.id
  return (
    <>
      <Camera reset={reset} />
      <hemisphereLight args={['#ffffff', '#a5acdc', 2.7]} />
      <directionalLight position={[-30, 40, 15]} intensity={2.1} />
      <Polygon points={[[2, 35], [15, 35], [32, 18], [52, 7], [62, 19], [111, 18], [112, 43], [67, 44], [62, 48], [49, 40], [37, 49], [26, 56], [2, 55]]} color="#b7c0df" depth={0.7} height={-1.55} />
      <Polygon points={floor.outline} color="#e6eaff" depth={0.83} height={-0.76} />
      {floor.outline.map((a, i, all) => (
        <Wall key={i} a={a} b={all[(i + 1) % all.length]} height={0.79} color="#808cba" gap={i === 8 && floor.id === 0 ? 3 : 0} />
      ))}
      {floor.rooms.map((room) => {
        const active = room.number === target
        const tint = active ? palette.active : palette[room.wing]
        return (
          <group key={room.number}>
            <Polygon points={room.points} color={tint} depth={0.16} height={0.09} />
            {room.points.map((a, i, all) => (
              <Wall key={i} a={a} b={all[(i + 1) % all.length]} height={active ? 2.0 : 1.55} color={tint} gap={room.wing === 'A' && i === 2 ? 1.75 : 0} />
            ))}
            {active && <MapLabel point={center(room.points)} height={2.7} text={`ROOM ${room.number}`} foreground="#613c02" background="#ffebc8" />}
          </group>
        )
      })}
      {Object.entries(connections).map(([key, item]) => (
        <group key={key} position={world(item.point, 0.2)}>
          <mesh position-y={0.14}><boxGeometry args={[3.4, 0.28, 3.1]} /><meshStandardMaterial color="#9ca9d8" /></mesh>
          {key === 'stairs' && [0, 1, 2, 3].map((step) => (
            <mesh key={step} position={[0, 0.18 + step * 0.18, -1.05 + step * 0.65]}>
              <boxGeometry args={[2.65, 0.21 + step * 0.36, 0.69]} />
              <meshStandardMaterial color="#cbd5f8" />
            </mesh>
          ))}
          {key === 'lift' && <mesh position-y={1.0}><boxGeometry args={[2.6, 1.6, 1.9]} /><meshStandardMaterial color="#bceede" /></mesh>}
        </group>
      ))}
      {[[3.6, 47], [13, 54], [30, 48.4], [70, 41.5], [88, 41.8], [108.4, 41.4]].map((at, i) => (
        <Tree key={i} at={at} tint={i % 2 ? '#73b6a5' : '#8ac4ad'} />
      ))}
      {segments.filter((segment) => segment.length > 1).map((segment, i) => (
        <Line key={i} points={segment.map((point) => world(point, 1.15))} color={palette.route} lineWidth={5} />
      ))}
      {startHere && <Marker point={route[0].point} color="#188b68" label="START" />}
      {finishHere && <Marker point={route.at(-1).point} color="#6039f6" />}
      <MapLabel point={[13, 37.7]} text="WING B" />
      <MapLabel point={[86, 19]} text="WING A" />
    </>
  )
}

function Marker({ point, color, label }) {
  return (
    <group position={world(point, 1.22)}>
      <mesh rotation-x={-Math.PI / 2}><circleGeometry args={[1.28, 24]} /><meshBasicMaterial color="white" /></mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.02}><circleGeometry args={[0.88, 24]} /><meshBasicMaterial color={color} /></mesh>
      {label && <MapLabel point={[57, 32]} height={3.7} text={label} foreground="white" background="#157b60" />}
    </group>
  )
}

export default function Campus3D(props) {
  return (
    <Canvas orthographic camera={{ position: [10, 77, 83], near: 0.1, far: 400, zoom: 6 }} frameloop="demand" dpr={[1, 1.5]} gl={{ antialias: true, powerPreference: 'low-power' }} aria-label={`Interactive 3D map, ${props.floor.label}`} fallback={<><Campus2D {...props} /><div className="map-error">Showing 2D because 3D is unavailable.</div></>}>
      <CampusModel {...props} />
    </Canvas>
  )
}

