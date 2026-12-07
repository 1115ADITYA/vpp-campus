import React from 'react'
import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Line, OrbitControls } from '@react-three/drei'
import { CanvasTexture, Shape, SRGBColorSpace, Vector3 } from 'three'
import Campus2D from './Campus2D'
import { center, floorSegments, floors, isOutdoor, routeArrows } from './campus'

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

function MapLabel({ point, height = 2.8, text, foreground = '#35466d', background = '#ffffff', size = 8.4, occlude = false }) {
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
    <sprite position={world(point, height)} scale={[size, size * 0.28, 1]} renderOrder={3}>
      <spriteMaterial map={texture} transparent depthTest={occlude} depthWrite={false} toneMapped={false} />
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

function Camera({ reset, ground }) {
  const { camera, size, invalidate } = useThree()
  const controls = useRef(null)
  useEffect(() => {
    camera.zoom = Math.min(size.width / 117, size.height / (ground ? 103 : 68))
    camera.updateProjectionMatrix()
    invalidate()
  }, [camera, size.width, size.height, ground, invalidate])
  useEffect(() => {
    camera.position.set(10, 77, ground ? 101 : 83)
    controls.current.target.set(0, 0, ground ? 17 : 1)
    controls.current.update()
    invalidate()
  }, [camera, invalidate, reset, ground])
  return <OrbitControls ref={controls} makeDefault enableDamping minPolarAngle={0.12} maxPolarAngle={1.35} minZoom={1} maxZoom={30} />
}

function WalkCamera({ route, floor, waypoint, reset }) {
  const { camera, gl, invalidate } = useThree()
  const point = route[waypoint]?.point ?? floors[floor].connectors.stairs
  const next = waypoint === null ? null : route[waypoint + 1]
  const previous = route[waypoint - 1]
  const direction = next?.floor === floor ? [next.point[0] - point[0], next.point[1] - point[1]]
    : previous?.floor === floor ? [point[0] - previous.point[0], point[1] - previous.point[1]] : [1, 0]
  const facing = Math.atan2(direction[0], -direction[1])
  const heading = useRef({ yaw: 0, pitch: 0 })
  const previousFloor = useRef(null)
  const target = useRef(new Vector3())
  const look = useRef(new Vector3())

  useEffect(() => {
    target.current.set(...world(point, 1.73))
    if (previousFloor.current !== floor) camera.position.copy(target.current)
    previousFloor.current = floor
    heading.current = { yaw: facing, pitch: -0.04 }
    invalidate()
  }, [camera, invalidate, point, facing, floor, reset])

  useEffect(() => {
    const canvas = gl.domElement
    let drag = null
    const start = (event) => {
      if (drag !== null) return
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
      canvas.setPointerCapture(event.pointerId)
    }
    const move = (event) => {
      if (drag?.id !== event.pointerId) return
      const direction = heading.current
      direction.yaw -= (event.clientX - drag.x) * 0.005
      direction.pitch = Math.max(-1.08, Math.min(1.08, direction.pitch + (event.clientY - drag.y) * 0.004))
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
      invalidate()
    }
    const finish = (event) => { if (drag?.id === event.pointerId) drag = null }
    canvas.style.touchAction = 'none'
    canvas.style.cursor = 'grab'
    canvas.addEventListener('pointerdown', start)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('lostpointercapture', finish)
    return () => {
      canvas.style.touchAction = ''
      canvas.style.cursor = ''
      canvas.removeEventListener('pointerdown', start)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('lostpointercapture', finish)
    }
  }, [gl, invalidate])

  useFrame((_, delta) => {
    if (camera.position.distanceToSquared(target.current) > 0.0003) {
      camera.position.lerp(target.current, 1 - Math.exp(-Math.min(delta, 0.1) * 12))
      invalidate()
    } else camera.position.copy(target.current)

    const { yaw, pitch } = heading.current
    look.current.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch))
      .add(camera.position)
    camera.lookAt(look.current)
  })
  return null
}

function Block({ at, height, size, color }) {
  return (
    <mesh position={world(at, height)}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.9} />
    </mesh>
  )
}

function RoomDetails({ room, detailed }) {
  const [x, z] = center(room.points)
  const door = center([room.points[room.doorEdge], room.points[(room.doorEdge + 1) % room.points.length]])
  const sign = [door[0] + (room.approach[0] - door[0]) * 0.19, door[1] + (room.approach[1] - door[1]) * 0.19]
  const hall = room.name === 'Seminar Hall'
  const library = room.kind === 'library'
  const office = /Office|Reception|Faculty/.test(room.name)

  return (
    <>
      <Polygon points={room.points} color="#e6e9f2" depth={0.15} height={3.36} />
      <MapLabel point={sign} height={2.88} text={room.number} foreground="white" background="#374b7b" size={1.7} occlude />
      {hall && room.wing === 'A' && (
        <>
          <Block at={[x, z - 5.6]} height={2.3} size={[3.7, 1.45, 0.10]} color="#f2f5ff" />
          {[-3, -1.6, 0].flatMap((offsetZ) => [-1.3, 1.3].map((offsetX) => (
            <group key={`${offsetZ}-${offsetX}`}>
              <Block at={[x + offsetX, z + offsetZ]} height={0.44} size={[1.05, 0.38, 0.55]} color="#9aade2" />
              <Block at={[x + offsetX, z + offsetZ + 0.3]} height={0.82} size={[1.05, 0.52, 0.14]} color="#6a7cb7" />
            </group>
          )))}
        </>
      )}
      {library && [-11, -7, 7, 11].map((offset) => (
        <group key={offset}>
          <Block at={[x + offset, z - 2.5]} height={0.97} size={[1.1, 1.86, 4]} color="#9caed1" />
          {[0.38, 0.86, 1.34].map((height) => <Block key={height} at={[x + offset, z - 2.5]} height={height} size={[1.17, 0.09, 4.1]} color="#526a9d" />)}
        </group>
      ))}
      {library && <MapLabel point={[x, z - 5.8]} height={2.45} text="READING ROOM" size={4.1} foreground="white" background="#374b7b" occlude />}
      {library && [-3, 3].map((offset) => <Block key={offset} at={[x + offset, z + 2.8]} height={0.78} size={[2.6, 0.18, 1.35]} color="#ad8970" />)}
      {detailed && room.kind === 'lab' && [-1.2, 1.2].map((offset) => (
        <group key={offset}><Block at={[x + offset, z - 0.9]} height={0.56} size={[1.6, 1.05, 0.85]} color="#6a829e" />
          <Block at={[x + offset, z - 1.01]} height={1.24} size={[0.66, 0.43, 0.12]} color="#345178" /></group>
      ))}
      {office && <Block at={[x, z - 1.4]} height={0.52} size={[1.9, 0.96, 0.77]} color="#8ca4c4" />}
    </>
  )
}

const gardenBed = [[31,48],[79,48],[79,88],[31,88]]
const pathBounds = [[51,42],[59,42],[59,90],[51,90]]
const westFacade = [[[6,52],[25,52]],[[25,52],[37,45]],[[37,45],[40,40]]]
const gardenTrees = [[34,53],[44,55],[66,55],[76,52],[35,65],[45,69],[66,69],[76,66],[39,79],[69,79]]

function CampusGrounds({ walk, exterior }) {
  return (
    <>
      <Polygon points={gardenBed} color="#a8ccae" depth={0.28} height={-0.37} />
      <Polygon points={pathBounds} color="#d2d9e4" depth={0.26} height={-0.3} />
      <Polygon points={[[29,78],[81,78],[81,82],[29,82]]} color="#d2d9e4" depth={0.19} height={-0.26} />
      {gardenTrees.map((at, i) => <group key={i} position-y={1.48}><Tree at={at} tint={i % 2 ? '#70aa8d' : '#8ac4a1'} /></group>)}
      {[34, 42, 68, 76].map((x) => <group key={x}>
        <Block at={[x,74]} height={0.24} size={[5,0.56,3.1]} color="#b0a2a6" />
        <Block at={[x,74]} height={0.52} size={[4.6,0.12,2.7]} color="#67997c" />
        {[-1.4,0,1.4].map((offset) => <Block key={offset} at={[x + offset,74]} height={0.72} size={[.45,.32,.45]} color={offset ? '#f1b47e' : '#bc82a6'} />)}
      </group>)}
      {[47,63].map((x) => <group key={x}>
        <Block at={[x,68]} height={0.37} size={[3.9,.72,1.15]} color="#9c7b67" />
        <Block at={[x,67.55]} height={0.88} size={[3.9,.55,.22]} color="#b38b68" />
      </group>)}
      <Block at={[49.7,80]} height={1.92} size={[1.05,3.95,1.25]} color="#6d7daa" />
      <Block at={[60.3,80]} height={1.92} size={[1.05,3.95,1.25]} color="#6d7daa" />
      <Block at={[55,80]} height={3.9} size={[11.6,.63,1.32]} color="#6d7daa" />
      <MapLabel point={[55,80.73]} height={3.89} text="VPP CAMPUS" size={5.2} foreground="white" background="#4f43a1" occlude={walk} />
      {!walk && <MapLabel point={[44,64]} height={2} text="GARDEN" size={6.5} />}
      {exterior && [1, 2, 3, 4, 5, 6].flatMap((level) => westFacade.map(([from,to], i) => (
        <group key={`${level}-${i}`} position-y={level * 3.35}>
          <Wall a={from} b={to} height={3.24} color={level % 2 ? '#c6d1e7' : '#b3c3df'} />
          {[0.22,0.5,0.78].map((progress) => {
            const [x,z] = [from[0]+(to[0]-from[0])*progress, from[1]+(to[1]-from[1])*progress]
            return <Block key={progress} at={[x,z+0.25]} height={2.02} size={[i === 0 ? 2.95 : 1.1,1.36,.10]} color="#86aac8" />
          })}
        </group>
      )))}
      {exterior && [0, 1, 2, 3, 4, 5, 6].map((level) => (
        <group key={level}>
          <Block at={[86.75,38.86]} height={1.7 + level * 3.35} size={[42.2,3.28,.32]} color={level % 2 ? '#c6d1e7' : '#b3c3df'} />
          {[69.5,76.5,83.5,90.5,97.5,104.5].map((x) => <Block key={x} at={[x,39.08]} height={2 + level*3.35} size={[4.5,1.72,.095]} color="#86aac8" />)}
          <Block at={[86.75,39.07]} height={3.08 + level*3.35} size={[42.5,.24,.45]} color="#e7edfb" />
        </group>
      ))}
    </>
  )
}

function DirectionArrow({ point, angle }) {
  const shape = useMemo(() => new Shape([{x:-.44,y:-.13},{x:.02,y:-.13},{x:.02,y:-.34},{x:.50,y:0},{x:.02,y:.34},{x:.02,y:.13},{x:-.44,y:.13}]), [])
  return <group position={world(point, 0.37)} rotation-y={-angle}>
    <mesh rotation-x={-Math.PI / 2}><circleGeometry args={[.73,20]} /><meshBasicMaterial color="#6039f6" /></mesh>
    <mesh rotation-x={-Math.PI / 2} position-y={.016}><shapeGeometry args={[shape]} /><meshBasicMaterial color="white" /></mesh>
  </group>
}

function WalkDetails({ floor }) {
  const { lift, stairs } = floor.connectors
  return (
    <>
      <Block at={[87, 36.6]} height={3.46} size={[39.5, 0.15, 4.85]} color="#eceff9" />
      {[70, 78, 86, 94, 102].map((x) => (
        <group key={x}>
          <Block at={[x, 37.1]} height={3.34} size={[2.2, 0.05, 0.62]} color="#ffffff" />
          <Block at={[x, 38.77]} height={2.08} size={[3.05, 1.45, 0.08]} color="#a9dbe9" />
        </group>
      ))}
      {floor === 0 && [1, 2].flatMap((level) => (
        [72, 80, 88, 96, 104].map((x) => (
          <group key={`${level}-${x}`}>
            <Block at={[x, 38.91]} height={2 + level * 3.35} size={[8, 3.25, 0.44]} color="#c8d3ed" />
            <Block at={[x, 39.17]} height={2.2 + level * 3.35} size={[3.65, 1.55, 0.13]} color="#86aec9" />
          </group>
        ))
      ))}
      {floor.id < 6 && <><Block at={[lift[0], lift[1] - 2.2]} height={1.56} size={[3.05, 3.05, 0.58]} color="#6d8ca4" />
      <Block at={[lift[0], lift[1] - 1.87]} height={1.32} size={[1.75, 2.45, 0.12]} color="#a7c8d8" />
      <MapLabel point={[lift[0], lift[1] - 1.7]} height={2.9} text="LIFT" size={2.2} foreground="white" background="#374b7b" occlude /></>}
      <MapLabel point={[stairs[0], stairs[1] - 1.6]} height={2.62} text="STAIRS" size={2.5} foreground="white" background="#374b7b" occlude />
      {floor.id === 0 && <>
        <Polygon points={[[50, 40], [57, 34], [60, 38], [58.5, 45], [50, 45]]} height={-0.23} depth={0.24} color="#bdcae9" />
        <MapLabel point={[54.8, 38.3]} height={3.44} text="VPP CAMPUS" size={2.85} foreground="white" background="#4f43a1" occlude />
      </>}
    </>
  )
}

function CampusModel({ floor, route, target, reset, walk, waypoint }) {
  const segments = floorSegments(route, floor.id)
  const exterior = floor.id === 0 && walk && isOutdoor(route[waypoint]?.id)
  const startHere = route[0]?.floor === floor.id
  const finishHere = route.at(-1)?.floor === floor.id
  return (
    <>
      {walk ? <WalkCamera route={route} floor={floor.id} waypoint={waypoint} reset={reset} /> : <Camera reset={reset} ground={floor.id === 0} />}
      <hemisphereLight args={['#ffffff', '#a5acdc', walk ? 2 : 2.7]} />
      <directionalLight position={[-30, 40, 15]} intensity={walk ? 1.15 : 2.1} />
      <Polygon points={[[2, 35], [15, 35], [32, 18], [52, 7], [62, 19], [111, 18], [112, 43], [67, 44], [62, 48], [49, 40], [37, 49], [26, 56], [2, 55]]} color="#b7c0df" depth={0.7} height={-1.55} />
      {floor.id === 0 && <CampusGrounds walk={walk} exterior={exterior} />}
      <Polygon points={floor.outline} color="#e6eaff" depth={0.83} height={-0.76} />
      {floor.outline.map((a, i, all) => (
        <Wall key={i} a={a} b={all[(i + 1) % all.length]} height={walk ? 3.3 : 0.79} color={walk ? '#b9c6e2' : '#808cba'} gap={floor.id === 0 && i === (walk ? 9 : 8) ? 3.6 : 0} />
      ))}
      {floor.rooms.map((room) => {
        const active = room.number === target
        const tint = active ? palette.active : palette[room.wing]
        return (
          <group key={room.number}>
            <Polygon points={room.points} color={tint} depth={0.16} height={0.09} />
            {room.points.map((a, i, all) => (
              <Wall key={i} a={a} b={all[(i + 1) % all.length]} height={walk ? 3.25 : active ? 2.0 : 1.55} color={tint} gap={i === room.doorEdge ? 1.75 : 0} />
            ))}
            {walk && <RoomDetails room={room} detailed={floor.id === 1} />}
            {!walk && active && <MapLabel point={center(room.points)} height={2.7} text={`ROOM ${room.number}`} foreground="#613c02" background="#ffebc8" />}
          </group>
        )
      })}
      {walk && <WalkDetails floor={floor} />}
      {!walk && Object.entries(floor.connectors).filter(([key]) => key !== 'lift' || floor.id !== 6).map(([key, point]) => (
        <group key={key} position={world(point, 0.2)}>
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
        <Line key={i} points={segment.map((point) => world(point, walk ? 0.29 : 1.15))} color={palette.route} lineWidth={walk ? 7 : 5} />
      ))}
      {segments.flatMap((segment) => routeArrows(segment)).map((arrow, index) => <DirectionArrow key={index} {...arrow} />)}
      {!walk && startHere && <Marker point={route[0].point} color="#188b68" label="START" />}
      {!walk && finishHere && <Marker point={route.at(-1).point} color="#6039f6" />}
      {!walk && <MapLabel point={[13, 37.7]} text="WING B" />}
      {!walk && <MapLabel point={[86, 19]} text="WING A" />}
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
    <Canvas key={props.walk ? 'walk' : 'orbit'} orthographic={!props.walk} camera={props.walk ? { fov: 69, near: 0.07, far: 140 } : { position: [10, 77, 83], near: 0.1, far: 400, zoom: 6 }} frameloop="demand" dpr={[1, 1.5]} gl={{ antialias: true, powerPreference: 'low-power' }} aria-label={`${props.walk ? 'First-person walkthrough' : 'Interactive 3D map'}, ${props.floor.label}`} fallback={<><Campus2D {...props} /><div className="map-error">Showing 2D because 3D is unavailable.</div></>}>
      <CampusModel {...props} />
    </Canvas>
  )
}
