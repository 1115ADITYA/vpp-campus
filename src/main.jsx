import React from 'react'
import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowLeft, ArrowRight, ArrowUp, Box, ChevronDown, Eye, CircleHelp, Compass, Expand,
  Footprints, Layers3, LocateFixed, Map, MapPin, QrCode, Route, RotateCcw, ScanLine, X,
} from 'lucide-react'
import Campus2D from './Campus2D'
import { checkpoint, describeRoute, destinations, findRoute, floors, places } from './campus'
import './style.css'

const Campus3D = lazy(() => import('./Campus3D'))

class MapBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function getInitialRoute() {
  const query = new URLSearchParams(location.search)
  const from = query.get('from')
  const to = query.get('to')
  return {
    from: checkpoint(from) ? from : 'entrance',
    to: destinations.includes(to) ? to : '216',
    mode: query.get('via') === 'lift' ? 'lift' : 'stairs',
    view: ['2d', '3d', 'walk'].includes(query.get('view')) ? query.get('view') : '3d',
  }
}

function CheckpointDialog({ from, to, mode, close }) {
  const dialog = useRef(null)
  const [image, setImage] = useState('')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState(false)
  const [point, setPoint] = useState(from)
  const link = useMemo(() => {
    const url = new URL(location.pathname, location.origin)
    url.search = new URLSearchParams({ from: point, to, via: mode })
    return url.href
  }, [point, to, mode])

  useEffect(() => { dialog.current.showModal() }, [])
  useEffect(() => {
    let active = true
    setImage('')
    setCopied(false)
    setError(false)
    import('qrcode').then(({ default: QR }) => QR.toDataURL(link, { width: 224, margin: 2 })).then((data) => {
      if (active) setImage(data)
    }).catch(() => {
      if (active) setError(true)
    })
    return () => { active = false }
  }, [link])

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      dialog.current.querySelector('input').select()
    }
  }

  return (
    <dialog className="dialog" ref={dialog} onClose={close}>
      <button className="icon-button dialog-close" onClick={close} aria-label="Close QR dialog"><X size={20} /></button>
      <QrCode className="dialog-symbol" size={24} />
      <h2>Checkpoint QR</h2>
      <p>Scanning opens this route from the selected checkpoint.</p>
      <label className="field">Checkpoint
        <span className="select-wrap">
          <select aria-label="Checkpoint" value={point} onChange={(event) => setPoint(event.target.value)}>
            <option value="entrance">Building Entrance</option>
            {floors.flatMap(({ id, label }) => ['stairs', 'lift'].map((type) => (
              <option key={`${type}-${id}`} value={`${type}-${id}`}>{checkpoint(`${type}-${id}`).name} · {label}</option>
            )))}
            {destinations.map((id) => <option key={id} value={id}>{places[id].name} {id}</option>)}
          </select>
          <ChevronDown size={16} />
        </span>
      </label>
      <div className="qr-image">{image ? <img src={image} width="224" height="224" alt={`QR code for ${checkpoint(point).name}`} /> : <span>{error ? 'Use the checkpoint link below.' : 'Generating QR code…'}</span>}</div>
      <input aria-label="Checkpoint link" readOnly value={link} onFocus={(event) => event.target.select()} />
      <button className="primary full" onClick={copyLink}>{copied ? 'Link copied' : 'Copy checkpoint link'}</button>
    </dialog>
  )
}

function App() {
  const [initial] = useState(getInitialRoute)
  const [from, setFrom] = useState(initial.from)
  const [to, setTo] = useState(initial.to)
  const [mode, setMode] = useState(initial.mode)
  const [floor, setFloor] = useState(checkpoint(initial.from).floor)
  const [view, setView] = useState(initial.view)
  const [waypoint, setWaypoint] = useState(0)
  const [step, setStep] = useState(0)
  const [reset, setReset] = useState(0)
  const [qrOpen, setQrOpen] = useState(false)
  const [help, setHelp] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const route = useMemo(() => findRoute(from, to, mode), [from, to, mode])
  const steps = useMemo(() => describeRoute(from, to, mode), [from, to, mode])
  const source = checkpoint(from)
  const destination = places[to]
  const activePoint = route[waypoint]?.floor === floor ? route[waypoint] : null
  const mapProps = { floor: floors[floor], route, target: to, reset, walk: view === 'walk', waypoint: activePoint ? waypoint : null }
  const walkCaption = activePoint?.id === to ? `${destination.name} ${to}`
    : activePoint?.id === from ? source.name
      : /^(lift|stairs)-[0-2]$/.test(activePoint?.id) ? checkpoint(activePoint.id).name
        : floor === 0 ? 'Entrance and ground-floor corridor' : 'A Wing corridor'

  function showFloor(nextFloor) {
    setFloor(nextFloor)
    const nextWaypoint = route.findIndex((node) => node.floor === nextFloor)
    if (nextWaypoint !== -1) setWaypoint(nextWaypoint)
  }

  function moveTo(nextWaypoint) {
    const next = route[nextWaypoint]
    if (!next) return
    setWaypoint(nextWaypoint)
    setFloor(next.floor)
    const direction = nextWaypoint === route.length - 1 ? steps.length - 1
      : next.floor === destination.floor && source.floor !== destination.floor ? steps.length - 2 : 0
    setStep(Math.max(0, direction))
  }

  function changeRoute(nextFrom, nextTo, nextMode) {
    setFrom(nextFrom)
    setTo(nextTo)
    setMode(nextMode)
    setStep(0)
    setWaypoint(0)
    setFloor(checkpoint(nextFrom).floor)
    const url = new URL(location.href)
    for (const [key, value] of Object.entries({ from: nextFrom, to: nextTo, via: nextMode })) url.searchParams.set(key, value)
    history.replaceState(null, '', url)
  }

  function showStep(index) {
    setStep(index)
    if (index === steps.length - 1) {
      setWaypoint(Math.max(0, route.length - 1))
      setFloor(steps[index].floor)
    } else {
      showFloor(steps[index].floor)
    }
  }

  useEffect(() => {
    const exitExpanded = (event) => { if (event.key === 'Escape') setExpanded(false) }
    window.addEventListener('keydown', exitExpanded)
    return () => window.removeEventListener('keydown', exitExpanded)
  }, [])

  return (
    <>
      <header className="header">
        <div className="brand">
          <div className="brand-icon"><Compass size={25} strokeWidth={2.1} /></div>
          <div><strong>VPP Campus</strong><span>VPPCOE &amp; Visual Arts</span></div>
        </div>
        <div className="header-actions">
          <button className="button subtle" aria-expanded={help} onClick={() => setHelp(!help)}><CircleHelp size={17} /><span>Map help</span></button>
          <button className="button qr-button" onClick={() => setQrOpen(true)}><QrCode size={17} /><span>Checkpoint QR</span></button>
        </div>
      </header>

      <main className="workspace">
        <div className="page-heading">
          <div><h1>Campus wayfinding</h1><p>Find your way through A Wing and B Wing.</p></div>
          <div className="heading-meta"><Layers3 size={17} /> Ground–Floor 2</div>
        </div>
        {help && <div className="help-panel"><CircleHelp size={19} /><span>Drag to rotate the 3D model and pinch or scroll to zoom. In Walk view, drag to look around and use Forward or Back to move along the route. A checkpoint QR sets your starting location.</span></div>}
        <div className="workspace-grid">
          <section className={`map-card${expanded ? ' is-expanded' : ''}`} aria-label="Campus map">
            <div className="map-toolbar">
              <div className="map-title"><Map size={18} /><div><strong>Campus map</strong><span>{floors[floor].label}</span></div></div>
              <div className="map-actions">
                <div className="segmented" aria-label="Map view">
                  <button aria-pressed={view === '2d'} onClick={() => setView('2d')}><Map size={15} /> 2D</button>
                  <button aria-pressed={view === '3d'} onClick={() => setView('3d')}><Box size={16} /> 3D</button>
                  <button aria-pressed={view === 'walk'} onClick={() => setView('walk')}><Eye size={16} /> Walk</button>
                </div>
                <button className="icon-button maximize" aria-label={expanded ? 'Close expanded map' : 'Expand map'} onClick={() => setExpanded(!expanded)}>{expanded ? <X size={19} /> : <Expand size={17} />}</button>
              </div>
            </div>
            <div className={`map-stage${view === 'walk' ? ' walk-stage' : ''}`}>
              <div className="floor-switch" aria-label="Map floor">
                <Layers3 size={18} className="floor-icon" />
                {[...floors].reverse().map((item) => (
                  <button key={item.id} aria-label={item.label} aria-pressed={item.id === floor} onClick={() => showFloor(item.id)}>{item.short}</button>
                ))}
              </div>
              <div className="map-render">
                {view !== '2d' ? (
                  <MapBoundary fallback={<><Campus2D {...mapProps} /><div className="map-error">Showing 2D because 3D could not load.</div></>}>
                    <Suspense fallback={<Campus2D {...mapProps} />}><Campus3D {...mapProps} /></Suspense>
                  </MapBoundary>
                ) : <Campus2D {...mapProps} />}
              </div>
              {view === 'walk' && (
                <div className="walk-ui">
                  <div className="walk-location" aria-live="polite"><small>{floors[floor].label}</small><strong>{walkCaption}</strong><span>{activePoint ? 'Drag to look around' : 'Choose a floor on your route to continue walking'}</span></div>
                  <div className="walk-controls" aria-label="Walk controls">
                    <button className="icon-button" aria-label="Walk back" disabled={!activePoint || waypoint === 0} onClick={() => moveTo(waypoint - 1)}><ArrowLeft size={18} /></button>
                    <button className="primary" disabled={!activePoint || waypoint >= route.length - 1} onClick={() => moveTo(waypoint + 1)}>{activePoint?.id === to ? 'Arrived' : 'Walk forward'} <ArrowRight size={17} /></button>
                  </div>
                </div>
              )}
              {view !== '2d' && <button className="icon-button reset" title="Reset camera" aria-label="Reset camera" onClick={() => setReset(reset + 1)}><RotateCcw size={19} /></button>}
            </div>
            <footer className="map-footer">
              <div className="legend"><span><i className="legend-route" /> Route</span><span><i className="legend-start" /> Start</span><span><i className="legend-room" /> Destination room</span></div>
              <span className="map-note">Illustrated floor plan</span>
            </footer>
          </section>

          <aside className="route-card" aria-label="Route planner">
            <div className="route-header"><div className="route-icon"><Route size={20} /></div><div><h2>Route planner</h2><p>Choose a starting point and room.</p></div></div>
            <div className="route-form">
              <label className="field"><span><LocateFixed size={15} /> Starting point</span>
                <span className="select-wrap">
                  <select aria-label="Starting point" value={from} onChange={(event) => changeRoute(event.target.value, to, mode)}>
                    <option value="entrance">Building Entrance</option>
                    {destinations.map((key) => <option key={key} value={key}>{places[key].name} {key}</option>)}
                    {floors.flatMap(({ id, label }) => ['stairs', 'lift'].map((type) => (
                      <option key={`${type}-${id}`} value={`${type}-${id}`}>{checkpoint(`${type}-${id}`).name} · {label}</option>
                    )))}
                  </select><ChevronDown size={16} />
                </span>
              </label>
              <label className="field"><span><MapPin size={15} /> Destination</span>
                <span className="select-wrap">
                  <select aria-label="Destination" value={to} onChange={(event) => changeRoute(from, event.target.value, mode)}>
                    {destinations.map((key) => <option key={key} value={key}>{places[key].name} {key}</option>)}
                  </select><ChevronDown size={16} />
                </span>
              </label>
              {(source.floor !== destination.floor || from.includes('-')) && (
                <div className="mode-row" aria-label="Floor connection">
                  <button aria-pressed={mode === 'stairs'} onClick={() => changeRoute(from, to, 'stairs')}><Footprints size={16} /> Stairs</button>
                  <button aria-pressed={mode === 'lift'} onClick={() => changeRoute(from, to, 'lift')}><ArrowUp size={17} /> Lift</button>
                </div>
              )}
            </div>
            <div className="directions">
              <div className="directions-heading"><h3>Directions</h3><span>{steps.length} {steps.length === 1 ? 'step' : 'steps'}</span></div>
              <ol>
                {steps.map((item, index) => (
                  <li key={item.title}>
                    <button className={step === index ? 'current-step' : ''} aria-current={step === index ? 'step' : undefined} onClick={() => showStep(index)}>
                      <span className="step-number">{index + 1}</span>
                      <span className="step-copy"><strong>{item.title}</strong><span>{item.body}</span></span>
                    </button>
                  </li>
                ))}
              </ol>
              <div className="direction-actions">
                <button className="icon-button" aria-label="Previous direction" disabled={step === 0} onClick={() => showStep(step - 1)}><ArrowLeft size={18} /></button>
                <button className="primary" disabled={step >= steps.length - 1} onClick={() => showStep(step + 1)}>Next step <ArrowRight size={17} /></button>
              </div>
            </div>
          </aside>
        </div>
        <footer className="workspace-footer"><ScanLine size={16} /><span>Illustrated from the architectural plans. Room interiors are approximate. Verify access and lift availability on site.</span></footer>
      </main>
      {qrOpen && <CheckpointDialog from={from} to={to} mode={mode} close={() => setQrOpen(false)} />}
    </>
  )
}

createRoot(document.getElementById('root')).render(<App />)


