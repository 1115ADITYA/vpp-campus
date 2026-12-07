import { checkpoint, destinations, floors, places } from './campus-layout.js'
export { checkpoint, center, destinations, floors, outdoorPoints, places } from './campus-layout.js'

export function routeMode(from, to, requested) {
  return Math.max(checkpoint(from)?.floor ?? 0, checkpoint(to)?.floor ?? 0) === 6 ? 'stairs' : requested
}

function makeGraph(mode) {
  const nodes = new Map()
  const links = new Map()

  function add(id, floor, point) {
    nodes.set(id, { id, floor, point })
    links.set(id, [])
  }

  function connect(a, b, cost) {
    const start = nodes.get(a).point
    const end = nodes.get(b).point
    const weight = cost ?? Math.hypot(start[0] - end[0], start[1] - end[1])
    links.get(a).push([b, weight])
    links.get(b).push([a, weight])
  }

  function nearest(point, ids) {
    return ids.reduce((best, id) => {
      const [x, y] = nodes.get(id).point
      const [bx, by] = nodes.get(best).point
      return Math.hypot(x - point[0], y - point[1]) < Math.hypot(bx - point[0], by - point[1]) ? id : best
    })
  }

  for (const { id, junction, eastHall, spine, connectors, rooms } of floors) {
    const hub = `hub-${id}`
    const east = `east-${id}`
    const stairs = `stairs-${id}`
    const lift = `lift-${id}`
    add(hub, id, junction)
    add(east, id, eastHall)
    add(stairs, id, connectors.stairs)
    connect(hub, east)
    connect(east, stairs)
    if (id < 6) {
      add(lift, id, connectors.lift)
      connect(hub, lift)
    }
    if (id > 0 && (mode !== 'lift' || id < 6)) {
      connect(`${mode}-${id - 1}`, `${mode}-${id}`, mode === 'lift' ? 12 : 19)
    }

    const west = [hub]
    for (const [index, point] of spine.entries()) {
      const key = `west-${id}-${index}`
      add(key, id, point)
      connect(west.at(-1), key)
      west.push(key)
    }

    let lastEast = east
    for (const room of [...rooms].sort((a,b) => a.approach[0] - b.approach[0])) {
      const { number, approach, wing } = room
      const place = places[number]
      const approachId = `hall-${number}`
      const doorId = `door-${number}`
      add(approachId, id, approach)
      add(doorId, id, place.door)
      add(number, id, place.point)
      if (id === 1 && number === '111') {
        connect(hub, approachId)
      } else if (wing === 'A') {
        connect(lastEast, approachId)
        lastEast = approachId
      } else {
        connect(nearest(approach, west), approachId)
      }
      connect(approachId, doorId)
      connect(doorId, number)
    }
  }

  for (const id of ['gate', 'garden', 'entrance']) add(id, 0, places[id].point)
  add('entrance-turn', 0, [55, 37])
  connect('gate', 'garden')
  connect('garden', 'entrance')
  connect('entrance', 'entrance-turn')
  connect('entrance-turn', 'hub-0')
  return { nodes, links }
}

const graphs = { stairs: makeGraph('stairs'), lift: makeGraph('lift') }

export function findRoute(start, end, mode) {
  const { nodes, links } = graphs[routeMode(start, end, mode)]
  if (!nodes.has(start) || !nodes.has(end)) return []
  const distances = new Map([[start, 0]])
  const parents = new Map()
  const pending = new Set(nodes.keys())

  while (pending.size) {
    let closest
    let best = Infinity
    for (const id of pending) {
      const distance = distances.get(id) ?? Infinity
      if (distance < best) {
        closest = id
        best = distance
      }
    }
    if (closest === undefined) return []
    if (closest === end) {
      const route = [nodes.get(end)]
      let node = end
      while (parents.has(node)) {
        node = parents.get(node)
        route.push(nodes.get(node))
      }
      return route.reverse()
    }
    pending.delete(closest)
    for (const [neighbor, weight] of links.get(closest)) {
      if (!pending.has(neighbor) || best + weight >= (distances.get(neighbor) ?? Infinity)) continue
      distances.set(neighbor, best + weight)
      parents.set(neighbor, closest)
    }
  }
  return []
}

export const isOutdoor = (id) => id === 'gate' || id === 'garden' || id === 'entrance'

export function turnAt(route, index) {
  const current = route[index]
  const next = route[index + 1]
  const previous = route[index - 1]
  if (!next) return 'arrive'
  if (current.floor !== next.floor) return next.floor > current.floor ? 'up' : 'down'
  if (!previous || previous.floor !== current.floor) return 'straight'

  const ax = current.point[0] - previous.point[0]
  const ay = current.point[1] - previous.point[1]
  const bx = next.point[0] - current.point[0]
  const by = next.point[1] - current.point[1]
  const angle = Math.atan2(ax * by - ay * bx, ax * bx + ay * by) * 180 / Math.PI
  if (Math.abs(angle) >= 155) return 'back'
  if (angle > 34) return 'right'
  if (angle < -34) return 'left'
  return 'straight'
}

export function describeRoute(route, mode) {
  return route.flatMap((node, index) => {
    const next = route[index + 1]
    const previous = route[index - 1]
    const turn = turnAt(route, index)
    const base = { floor: node.floor, index, turn }
    const floor = floors[node.floor].label
    if (!next) {
      const target = checkpoint(node.id)
      return [{ ...base, title: index === 0 ? 'You are already here' : `Arrive at ${target.name}`, body: target.description }]
    }
    if (node.id === 'gate') return [{ ...base, title: 'Enter through the college gate', body: 'Follow the path into the garden.' }]
    if (node.id === 'garden') return [{ ...base, title: 'Walk through the garden', body: 'Continue straight to the main building entrance.' }]
    if (node.id === 'entrance') return [{ ...base, title: 'Enter the main building', body: 'Follow the arrows to the central passage.' }]
    if (node.floor !== next.floor) {
      if (previous && previous.floor !== node.floor) return []
      const landing = route.slice(index + 1).find((item, i, rest) => !rest[i + 1] || rest[i + 1].floor === item.floor)
      return [{ ...base, title: `Take the ${mode} to the ${floors[landing.floor].label.toLowerCase()}`, body: 'Continue from the landing when you reach that floor.' }]
    }
    if (next.id.startsWith('door-')) {
      const target = places[next.id.slice(5)]
      return [{ ...base, title: `Enter ${target.name}`, body: target.description }]
    }
    if (turn === 'left' || turn === 'right' || turn === 'back') {
      return [{ ...base, title: turn === 'back' ? 'Turn around' : `Turn ${turn}`, body: `${floor} · Follow the next arrow.` }]
    }
    if (index === 0 || previous.floor !== node.floor) {
      return [{ ...base, title: 'Continue straight', body: `${floor} · Follow the marked path.` }]
    }
    return []
  })
}

export function routeArrows(segment, gap = 6) {
  return segment.slice(1).flatMap((end, i) => {
    const start = segment[i]
    const dx = end[0] - start[0]
    const dy = end[1] - start[1]
    const distance = Math.hypot(dx, dy)
    if (distance < 1.4) return []
    const count = Math.max(1, Math.floor(distance / gap))
    return Array.from({ length: count }, (_, index) => {
      const at = (index + 1) / (count + 1)
      return { point: [start[0] + dx * at, start[1] + dy * at], angle: Math.atan2(dy, dx) }
    })
  })
}

export function floorSegments(route, floor) {
  const segments = []
  let segment = []
  for (const node of route) {
    if (node.floor === floor) segment.push(node.point)
    else if (segment.length) {
      segments.push(segment)
      segment = []
    }
  }
  if (segment.length) segments.push(segment)
  return segments
}
