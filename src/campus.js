const common = [
  [6, 39], [18, 39], [34, 22], [51, 11], [61, 24], [66, 21],
  [108, 21], [108, 39], [65, 39], [60, 42], [51, 31], [39, 40],
  [37, 45], [25, 52], [6, 52],
]

const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]

export const floors = [
  {
    id: 0, label: 'Ground floor', short: 'G', outline: common,
    rooms: [
      { name: 'Workshop', number: '001', points: rect(7, 40, 16, 11), wing: 'B' },
      { name: 'Exam Section', number: '003', points: [[25, 44], [31, 40], [35, 46], [27, 51]], wing: 'B' },
      { name: 'Tutorial Room', number: '004', points: [[32, 39], [39, 35], [43, 41], [36, 45]], wing: 'B' },
      { name: 'Laboratory', number: '005', points: [[36, 23], [42, 19], [48, 27], [41, 32]], wing: 'B' },
      { name: 'Canteen', number: '006-B', points: [[43, 18], [51, 12], [57, 22], [49, 27]], wing: 'B' },
      { name: 'Administration', number: '012', points: rect(70, 22, 9, 12), wing: 'A' },
      { name: 'Reception', number: '016', points: rect(80, 22, 9, 12), wing: 'A' },
      { name: 'First Aid', number: '018', points: rect(90, 22, 6, 12), wing: 'A' },
      { name: 'Computer Centre', number: '019', points: rect(97, 22, 10, 12), wing: 'A' },
    ],
  },
  {
    id: 1, label: 'First floor', short: '1', outline: common,
    rooms: [
      { name: 'Laboratory', number: '101', points: rect(7, 40, 5, 11), wing: 'B' },
      { name: 'Laboratory', number: '102', points: rect(13, 40, 5, 11), wing: 'B' },
      { name: 'Laboratory', number: '103', points: rect(19, 40, 5, 11), wing: 'B' },
      { name: 'Laboratory', number: '107', points: [[34, 23], [40, 19], [45, 26], [39, 30]], wing: 'B' },
      { name: 'Laboratory', number: '108', points: [[41, 19], [46, 15], [52, 23], [46, 26]], wing: 'B' },
      { name: 'Laboratory', number: '109', points: [[47, 15], [51, 12], [57, 21], [53, 23]], wing: 'B' },
      { name: 'Laboratory', number: '112', points: rect(70, 22, 9, 12), wing: 'A' },
      { name: 'Library & Reading Room', number: '113', points: rect(80, 22, 27, 12), wing: 'A' },
    ],
  },
  {
    id: 2, label: 'Second floor', short: '2', outline: common,
    rooms: [
      { name: 'Laboratory', number: '201', points: rect(7, 40, 5, 11), wing: 'B' },
      { name: 'Classroom', number: '202', points: rect(13, 40, 5, 11), wing: 'B' },
      { name: 'Classroom', number: '203', points: rect(19, 40, 5, 11), wing: 'B' },
      { name: 'Mechanics Lab', number: '206', points: [[34, 23], [40, 19], [45, 26], [39, 30]], wing: 'B' },
      { name: 'Physics Lab', number: '207', points: [[41, 19], [46, 15], [52, 23], [46, 26]], wing: 'B' },
      { name: 'Classroom', number: '208', points: [[47, 15], [51, 12], [57, 21], [53, 23]], wing: 'B' },
      { name: 'Classroom', number: '211', points: rect(70, 22, 5, 12), wing: 'A' },
      { name: 'Classroom', number: '212', points: rect(76, 22, 5, 12), wing: 'A' },
      { name: 'Classroom', number: '213', points: rect(82, 22, 5, 12), wing: 'A' },
      { name: 'Classroom', number: '214', points: rect(88, 22, 5, 12), wing: 'A' },
      { name: 'Placement Office', number: '215', points: rect(94, 22, 5, 12), wing: 'A' },
      { name: 'Seminar Hall', number: '216', points: rect(100, 22, 7, 12), wing: 'A' },
    ],
  },
]

export const places = {
  entrance: { name: 'Building Entrance', description: 'Ground floor', floor: 0, point: [55, 43] },
  '016': { name: 'Reception', description: 'A Wing · Ground floor · Room 016', floor: 0, point: [84.5, 30] },
  '018': { name: 'First Aid', description: 'A Wing · Ground floor · Room 018', floor: 0, point: [93, 30] },
  '113': { name: 'Library & Reading Room', description: 'A Wing · First floor · Room 113', floor: 1, point: [93.5, 30] },
  '215': { name: 'Placement Office', description: 'A Wing · Second floor · Room 215', floor: 2, point: [96.5, 30] },
  '216': { name: 'Seminar Hall', description: 'A Wing · Second floor · Room 216', floor: 2, point: [103.5, 29.5] },
}

export const connections = {
  lift: { name: 'Lift', point: [57.5, 28] },
  stairs: { name: 'Stairs', point: [64.5, 26] },
}

export function checkpoint(id) {
  if (Object.hasOwn(places, id)) return places[id]
  const match = /^(lift|stairs)-([0-2])$/.exec(id)
  if (!match) return null
  const floor = Number(match[2])
  const connection = connections[match[1]]
  return { ...connection, floor, description: floors[floor].label }
}

export const destinations = Object.keys(places).filter((id) => id !== 'entrance')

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

  for (const { id } of floors) {
    add(`hub-${id}`, id, [61, 35.8])
    add(`lift-${id}`, id, connections.lift.point)
    add(`stairs-turn-${id}`, id, [64.5, 35.8])
    add(`stairs-${id}`, id, connections.stairs.point)
    connect(`hub-${id}`, `lift-${id}`)
    connect(`hub-${id}`, `stairs-turn-${id}`)
    connect(`stairs-turn-${id}`, `stairs-${id}`)

    if (id > 0) {
      connect(`${mode}-${id - 1}`, `${mode}-${id}`, mode === 'lift' ? 12 : 19)
    }

    const onFloor = destinations.filter((key) => places[key].floor === id)
      .sort((a, b) => places[a].point[0] - places[b].point[0])
    let previous = `stairs-turn-${id}`
    for (const key of onFloor) {
      const place = places[key]
      add(`corridor-${key}`, id, [place.point[0], 37])
      add(key, id, place.point)
      connect(previous, `corridor-${key}`)
      connect(`corridor-${key}`, key)
      previous = `corridor-${key}`
    }
  }

  add('entrance', 0, places.entrance.point)
  add('entrance-turn', 0, [55, 37])
  connect('entrance', 'entrance-turn')
  connect('entrance-turn', 'hub-0')

  return { nodes, links }
}

export function findRoute(start, end, mode) {
  const { nodes, links } = makeGraph(mode)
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

export function describeRoute(start, end, mode) {
  const source = checkpoint(start)
  const target = checkpoint(end)
  if (!source || !target) return []
  if (start === end) return [{ floor: source.floor, title: 'You are already here', body: source.description }]

  const steps = []
  if (source.floor !== target.floor) {
    if (start !== `${mode}-${source.floor}`) {
      steps.push({
        floor: source.floor,
        title: `Head to the central ${mode}`,
        body: `${source.name} to the central ${mode} on the ${floors[source.floor].label.toLowerCase()}.`,
      })
    }
    steps.push({
      floor: target.floor,
      title: `Take the ${mode} to the ${floors[target.floor].label.toLowerCase()}`,
      body: 'Then follow the corridor signs for A Wing.',
    })
  }
  steps.push({
    floor: target.floor,
    title: `Arrive at ${target.name}`,
    body: target.description,
  })
  return steps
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

export function center(points) {
  const [x, y] = points.reduce(([sx, sy], [px, py]) => [sx + px, sy + py], [0, 0])
  return [x / points.length, y / points.length]
}
