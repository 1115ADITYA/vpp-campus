import React from 'react'
import { center, floorSegments, routeArrows } from './campus'

const points = (polygon) => polygon.map((point) => point.join(',')).join(' ')

export default function Campus2D({ floor, route, target, waypoint }) {
  const segments = floorSegments(route, floor.id)
  return (
    <svg className="floor-svg" viewBox={floor.id === 0 ? '0 8 116 84' : '0 0 116 64'} role="img" aria-label={`${floor.label} campus floor plan`}>
      {floor.id === 0 && <g>
        <rect x="29" y="43" width="52" height="47" rx="2" fill="#d7eedf" />
        <rect x="51" y="43" width="8" height="47" fill="#d7dbE5" />
        <rect x="50" y="80" width="10" height="1" fill="#6571a4" />
        <text x="42" y="67" className="svg-wing">GARDEN</text>
        <text x="63" y="85" className="svg-room">COLLEGE GATE</text>
      </g>}
      <polygon points={points(floor.outline)} fill="#e4e9ff" stroke="#8d9dc7" strokeWidth=".38" />
      {floor.rooms.map((room) => {
        const [x, y] = center(room.points)
        return (
          <g key={room.number}>
            <title>{room.name} {room.number}</title>
            <polygon points={points(room.points)} fill={room.number === target ? '#ffdfa9' : room.wing === 'A' ? '#c3dcfa' : '#d9ccfa'} stroke={room.number === target ? '#cf8f33' : '#9ba9d0'} strokeWidth=".28" />
            <text x={x} y={y + 0.65} textAnchor="middle" className="svg-room">{room.number}</text>
          </g>
        )
      })}
      {Object.entries(floor.connectors).filter(([id]) => id !== "lift" || floor.id < 6).map(([id, point]) => (
        <g key={id} transform={`translate(${point.join(' ')})`}>
          <rect x="-1.65" y="-1.55" width="3.3" height="3.1" rx=".55" fill="#a7b7df" />
          <text y="-2.25" textAnchor="middle" className="svg-room">{id === 'lift' ? 'Lift' : 'Stairs'}</text>
        </g>
      ))}
      {segments.map((segment, i) => (
        <g key={i}>
          <polyline points={points(segment)} fill="none" stroke="#6039f6" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" />
          {routeArrows(segment).map(({ point, angle }, index) => (
            <path key={index} d="M-.35 -.4L.25 0l-.6 .4" fill="none" stroke="white" strokeWidth=".21"
              strokeLinecap="round" strokeLinejoin="round" transform={`translate(${point.join(' ')}) rotate(${angle * 180 / Math.PI})`} />
          ))}
        </g>
      ))}
      {route[waypoint]?.floor === floor.id && <circle cx={route[waypoint].point[0]} cy={route[waypoint].point[1]} r="1.5" fill="none" stroke="#6039f6" strokeWidth=".38" />}
      {[route[0], route.at(-1)].map((node, i) => node?.floor === floor.id && (
        <circle key={i} cx={node.point[0]} cy={node.point[1]} r="1.05" fill={i ? '#6039f6' : '#188b68'} stroke="white" strokeWidth=".38" />
      ))}
      <text x="15" y="36" className="svg-wing">WING B</text>
      <text x="84" y="18" className="svg-wing">WING A</text>
    </svg>
  )
}

