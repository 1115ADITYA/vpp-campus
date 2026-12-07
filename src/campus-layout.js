
const standardOutline = [
  [6, 39], [18, 39], [34, 22], [51, 11], [61, 24], [66, 21],
  [108, 21], [108, 39], [65, 39], [60, 42], [51, 31], [39, 40],
  [37, 45], [25, 52], [6, 52],
]

const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
const trace = ([x, y]) => [(x - 114) * 0.08 + 6, (y - 360) * 0.09 + 11]

function tracedRoom(number, name, wing, points, doorEdge, approach, kind) {
  return { number, name, wing, points: points.map(trace), doorEdge, approach: trace(approach), kind }
}

const tracedFirst = [
  tracedRoom('101', 'Laboratory', 'B', [[116,711],[210,711],[210,847],[116,847]], 0, [165,700], 'lab'),
  tracedRoom('102', 'Laboratory', 'B', [[214,743],[332,743],[332,848],[214,848]], 0, [273,727], 'lab'),
  tracedRoom('103', 'Laboratory', 'B', [[337,744],[452,744],[452,850],[337,850]], 0, [394,727], 'lab'),
  tracedRoom('104', 'Department Office', 'B', [[496,762],[534,738],[570,811],[533,835]], 0, [506,741]),
  tracedRoom('105', 'Laboratory', 'B', [[535,735],[634,674],[686,763],[575,819]], 0, [574,696], 'lab'),
  tracedRoom('106', 'Faculty Room', 'B', [[364,613],[402,590],[453,683],[412,700]], 2, [440,706]),
  tracedRoom('107', 'Laboratory', 'B', [[385,547],[477,486],[532,596],[441,651]], 2, [492,642], 'lab'),
  tracedRoom('108', 'Laboratory', 'B', [[480,484],[572,432],[629,540],[536,594]], 2, [586,590], 'lab'),
  tracedRoom('109', 'Laboratory', 'B', [[575,430],[670,364],[729,478],[635,537]], 2, [686,527], 'lab'),
  tracedRoom('110-A', 'Faculty Room', 'B', [[730,479],[779,449],[807,506],[755,535]], 2, [788,542]),
  tracedRoom('111', 'Faculty Room', 'A', [[771,617],[862,556],[861,680],[808,702]], 0, [829,583]),
  tracedRoom('112', 'Laboratory', 'A', rect(919, 447, 77, 188), 2, [958,648], 'lab'),
  tracedRoom('113', 'Library & Reading Room', 'A', rect(1000, 447, 388, 188), 2, [1194,648], 'library'),
]

const wingA = (items) => {
  const width = 38 / items.length
  return items.map(([number, name], i) => ({
    number, name, wing: 'A', doorEdge: 2, points: rect(69.5 + i * width, 22, width - 0.36, 12),
    approach: [69.5 + (i + 0.5) * width - 0.18, 37],
  }))
}

const wingB = (items) => {
  const bays = [
    [rect(7, 43, 5.25, 8), 0, [9.6, 41.3]], [rect(12.8, 43, 5.25, 8), 0, [15.4, 41.3]],
    [rect(18.6, 43, 5.25, 8), 0, [21.2, 41.3]],
    [[[27, 43], [31, 40.5], [34, 45.2], [29, 49]], 0, [27.9, 40]],
    [[[31.5, 40], [37, 36.2], [39.7, 40.1], [34.5, 44.7]], 0, [33.6, 36.9]],
    [[[29, 29], [35, 24], [41, 31], [35, 35]], 2, [39, 35.7]],
    [[[35.5, 23.6], [41, 19.1], [47, 27.2], [41.4, 30.8]], 2, [45.5, 32]],
    [[[41.5, 18.7], [46.5, 14.5], [52.5, 23.5], [47.5, 26.8]], 2, [51, 28.3]],
    [[[47, 14], [51, 11.7], [57.3, 21.5], [53, 23]], 2, [55, 25.3]],
  ]
  return items.flatMap((item, i) => item ? [{
    number: item[0], name: item[1], wing: 'B',
    points: bays[i][0], doorEdge: bays[i][1], approach: bays[i][2],
  }] : [])
}

const floorNames = ['Ground floor', 'First floor', 'Second floor', 'Third floor', 'Fourth floor', 'Fifth floor', 'Sixth floor']
const schedule = [
  [
    [['001','Workshop'], null, null, ['003','Exam Section'], ['004','Tutorial Room'], ['002','Central Stores'], ['005','Laboratory'], ['006-A','Language Lab'], ['006-B','Canteen']],
    [['010','Principal Office'],['011','Admin Office'],['012','Administration'],['013','Registrar'],['014','Accounts'],['015','Board Room'],['016','Reception'],['018','First Aid'],['019','Computer Centre']],
  ],
  null,
  [
    [['201','Laboratory'],['202','Classroom'],['203','Classroom'],['204','Department Office'],['205','Laboratory'],['205-A','Faculty Room'],['206','Mechanics Lab'],['207','Physics Lab'],['208','Classroom']],
    [['211','Classroom'],['212','Classroom'],['213','Classroom'],['214','Classroom'],['215','Placement Office'],['216','Seminar Hall']],
  ],
  [
    [['301','Laboratory'],['302','Laboratory'],['303','Laboratory'],['304','Department Office'],['305','Laboratory'],['303-A','Tutorial Room'],['306','Laboratory'],['307','Laboratory'],['308','Classroom']],
    [['311','Classroom'],['312','Classroom'],['313','Classroom'],['314','Workshop / Studio'],['315','Girls’ Common Room'],['316','Laboratory'],['317','Laboratory']],
  ],
  [
    [['401','Laboratory'],['402–403','Drawing Hall'],null,['404','Department Office'],['405','Workshop / Studio'],['403-A','Faculty Room'],['406-A','Language Lab'],['407','Laboratory'],['408','Classroom']],
    [['411–412','Studio / Display Room'],['413','Applied Art Classroom'],['414','Classroom'],['415','Craft Centre'],['416','Workshop / Studio'],['417','Classroom']],
  ],
  [
    [['507','Workshop / Studio'],['502','Classroom'],['503','Classroom'],null,['504','Common Workshop / Studio'],['505','Tutorial Room'],['506','Workshop / Studio'],['501','Classroom'],['508','Applied Art Classroom']],
    [['510','Classroom'],['511','Classroom'],['512','Classroom'],['513','Classroom'],['514','Office'],['515','Applied Art Studio'],['516','Fine Art Studio']],
  ],
  [
    [['601','Classroom'],['602','Seminar Hall'],null,null,['603–604','Boys’ Common Room'],['602-A','Tutorial Room'],['605','Tutorial Room'],['607','Computer Centre'],['609','Classroom']],
    [['612','Classroom'],['613','Classroom'],['614','Classroom'],['615','Principal Office'],['616','Library & Digital Library']],
  ],
]

const standardSpine = [[60, 35.8], [56.5, 25.6], [50.8, 28.4], [44.8, 32.3], [39.5, 35.7], [33, 37.9], [26.8, 41], [18.7, 41], [8, 41]]
const firstOutline = [[116,708],[215,708],[184,639],[228,615],[266,683],[302,658],[271,607],[670,362],[730,474],[794,434],[810,452],[1390,444],[1390,675],[865,667],[807,702],[717,522],[486,662],[535,746],[638,666],[694,769],[517,860],[116,855]]
const firstBend = [[805,598],[756,560],[715,505],[604,571],[505,626],[474,651],[520,765],[490,794],[449,744],[250,726],[164,726]]

export const floors = floorNames.map((label, id) => ({
  id, label, short: id ? String(id) : 'G',
  outline: id === 1 ? firstOutline.map(trace) : standardOutline,
  rooms: id === 1 ? tracedFirst : [...wingB(schedule[id][0]), ...wingA(schedule[id][1])],
  spine: id === 1 ? firstBend.map(trace) : standardSpine,
  junction: id === 1 ? trace([838, 624]) : [60, 35.8],
  eastHall: id === 1 ? trace([885, 649]) : [65, 37],
  connectors: id === 1
    ? { lift: trace([787, 583]), stairs: trace([883, 534]) }
    : { lift: [57.5, 28], stairs: [64.5, 26] },
}))

export function center(points) {
  const [x, y] = points.reduce(([sx, sy], [px, py]) => [sx + px, sy + py], [0, 0])
  return [x / points.length, y / points.length]
}

export const places = {
  gate: { name: 'College Gate', description: 'Outdoor · Visitor entrance', floor: 0, point: [55, 86] },
  garden: { name: 'Garden Walk', description: 'Outdoor · Path to the building', floor: 0, point: [55, 65] },
  entrance: { name: 'Building Entrance', description: 'Ground floor entrance', floor: 0, point: [55, 43] },
}

for (const floor of floors) {
  for (const room of floor.rooms) {
    const door = center([room.points[room.doorEdge], room.points[(room.doorEdge + 1) % room.points.length]])
    const interior = center(room.points)
    places[room.number] = {
      name: room.name, room, floor: floor.id, point: interior, door, approach: room.approach,
      description: `${room.wing} Wing · ${floor.label} · Room ${room.number}`,
    }
  }
}

export const destinations = floors.flatMap((floor) => floor.rooms.map((room) => room.number))
export const outdoorPoints = ['gate', 'garden', 'entrance']

export function checkpoint(id) {
  if (Object.hasOwn(places, id)) return places[id]
  const match = /^(lift|stairs)-([0-6])$/.exec(id)
  if (!match) return null
  const floor = Number(match[2])
  if (match[1] === 'lift' && floor === 6) return null
  return { name: match[1] === 'lift' ? 'Lift' : 'Stairs', point: floors[floor].connectors[match[1]], floor, description: floors[floor].label }
}

