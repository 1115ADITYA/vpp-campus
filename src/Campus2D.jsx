import React from 'react'
import { center, connections, floorSegments } from './campus'

const points = (polygon) => polygon.map((point) => point.join(',')).join(' ')

export default function Campus2D({ floor, route, target }) {
  const segments = floorSegments(route, floor.id)
  return (
    <svg className="floor-svg" viewBox="0 0 116 64" role="img" aria-label={`${floor.label} campus floor plan`}>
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
      {Object.entries(connections).map(([id, item]) => (
        <g key={id} transform={`translate(${item.point.join(' ')})`}>
          <rect x="-1.65" y="-1.55" width="3.3" height="3.1" rx=".55" fill="#a7b7df" />
          <text y="-2.25" textAnchor="middle" className="svg-room">{item.name}</text>
        </g>
      ))}
      {segments.map((segment, i) => (
        <polyline key={i} points={points(segment)} fill="none" stroke="#6039f6" strokeWidth=".9" strokeLinejoin="round" strokeLinecap="round" />
      ))}
      {[route[0], route.at(-1)].map((node, i) => node?.floor === floor.id && (
        <circle key={i} cx={node.point[0]} cy={node.point[1]} r="1.05" fill={i ? '#6039f6' : '#188b68'} stroke="white" strokeWidth=".38" />
      ))}
      <text x="15" y="36" className="svg-wing">WING B</text>
      <text x="84" y="18" className="svg-wing">WING A</text>
    </svg>
  )
}

