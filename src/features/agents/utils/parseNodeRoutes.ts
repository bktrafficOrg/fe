import type { NamedRoute } from '../types'

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parsePath(input: unknown): NamedRoute['path'] {
  if (!Array.isArray(input)) throw new Error('Expected a coordinate array')
  const path = input.map((point): [number, number] => {
    const [lat, lng] =
      Array.isArray(point) && point.length === 2
        ? point
        : isObject(point)
          ? [point.lat, point.lng]
          : []
    if (
      typeof lat !== 'number' ||
      typeof lng !== 'number' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180
    ) {
      throw new Error('Invalid coordinates')
    }
    return [lat, lng]
  })
  if (!path.some(([lat, lng]) => lat !== path[0][0] || lng !== path[0][1])) {
    throw new Error('Expected two distinct points')
  }
  return path
}

function readName(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

export function parseNodeRoutes(raw: string, fileName = ''): NamedRoute[] {
  const input: unknown = JSON.parse(raw)
  const records = isObject(input)
    ? (input.nodes ?? input.paths ?? [input])
    : [input]
  if (!Array.isArray(records) || !records.length)
    throw new Error('Expected at least one segment')

  const fileStem = fileName.replace(/\.json$/i, '').trim()
  const sharedName = isObject(input)
    ? readName(input.nodeName) || readName(input.name) || fileStem
    : fileStem

  return records.map((record, index) => {
    const suffix = records.length > 1 ? ` ${index + 1}` : ''
    const suggestedName = sharedName
      ? sharedName.slice(0, 100 - suffix.length) + suffix
      : ''
    const path = parsePath(isObject(record) ? record.path : record)
    if (!isObject(record)) return { path, nodeName: suggestedName }

    const nodeName =
      readName(record.nodeName) || readName(record.name) || suggestedName
    const freeFlowSpeed = record.freeFlowSpeed
    if (freeFlowSpeed === undefined) return { path, nodeName }
    if (
      typeof freeFlowSpeed !== 'number' ||
      !Number.isFinite(freeFlowSpeed) ||
      freeFlowSpeed <= 0
    ) {
      throw new Error('Invalid free-flow speed')
    }
    return { path, nodeName, freeFlowSpeed }
  })
}
