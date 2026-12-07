import { useId, useMemo, useState } from 'react'
import { Box, Typography } from '@mui/material'
import { alpha } from '@mui/material/styles'
import { useTranslation } from 'react-i18next'
import type { DraftTopology } from '../types'
import {
  projectTopology,
  routeMidpoint,
  topologyViewBox,
  type CanvasPoint,
} from '../utils/projectTopology'

const routeColors = [
  '#2196f3',
  '#e45d35',
  '#169b76',
  '#b16acc',
  '#ca8b00',
  '#4b72d0',
]
type Connection = DraftTopology['connections'][number]

function layoutRoutes(nodes: DraftTopology['nodes']) {
  const withGeometry = nodes.flatMap((node, index) =>
    node.coordinates && node.coordinates.length >= 2
      ? [
          {
            node,
            coordinates: node.coordinates,
            color:
              routeColors[index] ?? `hsl(${(index * 137.5) % 360} 66% 48%)`,
          },
        ]
      : [],
  )
  const geometry = projectTopology(
    withGeometry.map(({ coordinates }) => coordinates),
  )
  const routes = withGeometry.map(({ node, color }, index) => {
    const points = geometry[index]
    return {
      ...node,
      name: node.name?.trim() || node.nodeId,
      color,
      points,
      center: routeMidpoint(points),
    }
  })
  const groups = new Map<
    string,
    { nodeId: string; end: boolean; point: CanvasPoint }[]
  >()
  for (const route of routes) {
    for (const end of [false, true]) {
      const point = route.points[end ? route.points.length - 1 : 0]
      const key = Math.round(point.x) + ':' + Math.round(point.y)
      const entry = { nodeId: route.nodeId, end, point }
      const group = groups.get(key)
      if (group) group.push(entry)
      else groups.set(key, [entry])
    }
  }
  // Fan out overlapping anchors so both roads remain selectable at a junction.
  const anchors = [...groups.values()].flatMap((group) =>
    group.map((anchor, index) => {
      const angle = (index / group.length) * 2 * Math.PI
      const radius = group.length > 1 ? 28 : 0
      return {
        ...anchor,
        x: anchor.point.x + radius * Math.cos(angle),
        y: anchor.point.y + radius * Math.sin(angle),
      }
    }),
  )
  return { routes, anchors }
}

const edgeKey = ({ source, target }: Connection) => source + ':' + target

export function TopologyCanvas({
  nodes,
  connections,
  disabled,
  onConnect,
}: DraftTopology & {
  disabled: boolean
  onConnect: (connection: Connection) => Promise<boolean>
}) {
  const { t } = useTranslation()
  const markerId = useId()
  const { routes, anchors } = useMemo(() => layoutRoutes(nodes), [nodes])
  const byId = new Map(routes.map((route) => [route.nodeId, route]))
  const edges = new Set(connections.map(edgeKey))
  const [connectingFrom, setConnectingFrom] = useState<string | null>(null)
  const [hoveredNode, setHoveredNode] = useState<string | null>(null)
  const source = connectingFrom ? byId.get(connectingFrom) : undefined

  async function selectAnchor(nodeId: string) {
    if (disabled) return
    if (!source || source.nodeId === nodeId) {
      setConnectingFrom(source ? null : nodeId)
      return
    }
    if (await onConnect({ source: source.nodeId, target: nodeId })) {
      setConnectingFrom(null)
    }
  }

  return (
    <Box
      sx={(theme) => {
        const dark = theme.palette.mode === 'dark'
        const grid = alpha(theme.palette.text.primary, dark ? 0.12 : 0.09)
        return {
          position: 'relative',
          display: 'grid',
          placeItems: 'center',
          minHeight: 300,
          overflow: 'hidden',
          border: 1,
          borderColor: 'divider',
          borderRadius: 2,
          bgcolor: dark ? 'background.default' : '#faf9f5',
          backgroundImage: `linear-gradient(to right, ${grid} 1px, transparent 1px), linear-gradient(to bottom, ${grid} 1px, transparent 1px)`,
          backgroundSize: '20px 20px',
        }
      }}
    >
      {!routes.length ? (
        <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>
          {t('agents.topology_missing_coordinates')}
        </Typography>
      ) : (
        <>
          <Typography
            variant="caption"
            role="status"
            sx={{
              position: 'absolute',
              top: 1,
              left: 1,
              right: 1,
              px: 1,
              py: 0.25,
              width: 'fit-content',
              maxWidth: 'calc(100% - 16px)',
              borderRadius: 1,
              color: 'text.secondary',
              bgcolor: 'background.paper',
              pointerEvents: 'none',
              overflowWrap: 'anywhere',
            }}
          >
            {source
              ? t('agents.topology_select_target', { node: source.name })
              : t(
                  routes.length < 2
                    ? 'agents.topology_add_second'
                    : 'agents.topology_select_source',
                )}
          </Typography>
          <Box
            component="svg"
            viewBox={`0 0 ${topologyViewBox.width} ${topologyViewBox.height}`}
            aria-label={t('agents.routes_and_nodes')}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setConnectingFrom(null)
                setHoveredNode(null)
              }
            }}
            sx={{
              display: 'block',
              width: '100%',
              minHeight: 240,
              mt: 4,
              color: 'text.secondary',
              '& .topology-anchor:focus-visible': {
                outline: 'none',
                stroke: 'currentColor',
                strokeWidth: 2,
              },
            }}
          >
            <defs>
              <marker
                id={markerId}
                markerWidth="7"
                markerHeight="7"
                refX="6"
                refY="3.5"
                orient="auto-start-reverse"
              >
                <path d="M0 0 L7 3.5 L0 7 Z" fill="currentColor" />
              </marker>
            </defs>
            {connections.map((edge) => {
              const from = byId.get(edge.source)?.center
              const to = byId.get(edge.target)?.center
              const twoWay = edges.has(
                edgeKey({ source: edge.target, target: edge.source }),
              )
              if (!from || !to || (twoWay && edge.source > edge.target))
                return null
              return (
                <line
                  key={edgeKey(edge)}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  vectorEffect="non-scaling-stroke"
                  markerEnd={`url(#${markerId})`}
                  markerStart={twoWay ? `url(#${markerId})` : undefined}
                />
              )
            })}
            {routes.map((route) => (
              <polyline
                key={route.nodeId}
                points={route.points.map(({ x, y }) => x + ',' + y).join(' ')}
                fill="none"
                stroke={route.color}
                strokeWidth={
                  hoveredNode === route.nodeId ||
                  source?.nodeId === route.nodeId
                    ? 6
                    : 4
                }
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                onMouseEnter={() => setHoveredNode(route.nodeId)}
                onMouseLeave={() => setHoveredNode(null)}
              >
                <title>{route.name}</title>
              </polyline>
            ))}
            {anchors.map(({ nodeId, end, point, x, y }) => {
              const route = byId.get(nodeId)!
              const selected = source?.nodeId === nodeId
              const label = t(
                end ? 'agents.topology_end' : 'agents.topology_start',
                { node: route.name },
              )
              return (
                <g key={nodeId + ':' + end}>
                  <line
                    x1={point.x}
                    y1={point.y}
                    x2={x}
                    y2={y}
                    stroke={route.color}
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r={selected || hoveredNode === nodeId ? 11 : 8}
                    fill={selected ? 'currentColor' : route.color}
                    stroke={route.color}
                    strokeWidth={selected ? 3 : 1}
                    vectorEffect="non-scaling-stroke"
                  />
                  <circle
                    className="topology-anchor"
                    cx={x}
                    cy={y}
                    r={13}
                    fill="transparent"
                    stroke="transparent"
                    strokeWidth={10}
                    vectorEffect="non-scaling-stroke"
                    role="button"
                    tabIndex={disabled ? -1 : 0}
                    aria-label={label}
                    aria-pressed={selected}
                    aria-disabled={disabled}
                    style={{ cursor: disabled ? 'wait' : 'pointer' }}
                    onMouseEnter={() => setHoveredNode(nodeId)}
                    onMouseLeave={() => setHoveredNode(null)}
                    onClick={() => void selectAnchor(nodeId)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        if (!event.repeat) void selectAnchor(nodeId)
                      }
                    }}
                  >
                    <title>{label}</title>
                  </circle>
                </g>
              )
            })}
          </Box>
        </>
      )}
    </Box>
  )
}
