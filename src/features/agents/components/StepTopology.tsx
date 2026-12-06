import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import MapOutlined from '@mui/icons-material/MapOutlined'
import TimelineOutlined from '@mui/icons-material/TimelineOutlined'
import UploadFileOutlined from '@mui/icons-material/UploadFileOutlined'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { useAction } from '../../../utils/forms'
import type { DraftTopology } from '../types'
import { NodeRegistrationModal } from './NodeRegistrationModal'
import { TopologyCanvas } from './TopologyCanvas'

type Path = [number, number][]
type Connection = DraftTopology['connections'][number]

function parsePath(raw: string): Path {
  const input: unknown = JSON.parse(raw)
  if (!Array.isArray(input)) throw new Error('Expected an array')

  const path = input.map((point: unknown): [number, number] => {
    if (
      typeof point !== 'object' ||
      point === null ||
      !('lat' in point) ||
      !('lng' in point)
    ) {
      throw new Error('Expected lat and lng')
    }
    const { lat, lng } = point
    if (
      typeof lat !== 'number' ||
      typeof lng !== 'number' ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180
    ) {
      throw new Error('Coordinates out of range')
    }
    return [lat, lng]
  })

  if (!path.some(([lat, lng]) => lat !== path[0][0] || lng !== path[0][1])) {
    throw new Error('Expected distinct points')
  }
  return path
}

export function StepTopology({
  nodes,
  connections,
  disabled,
  onAddNode,
  onRemoveNode,
  onAddConnection,
  onRemoveConnection,
}: DraftTopology & {
  disabled: boolean
  onAddNode: (path: Path | Promise<Path>, name: string) => Promise<void>
  onRemoveNode: (id: string) => Promise<void>
  onAddConnection: (edge: Connection & { twoWay: boolean }) => Promise<void>
  onRemoveConnection: (edge: Connection) => Promise<void>
}) {
  const { t } = useTranslation()
  const fileInput = useRef<HTMLInputElement>(null)
  const [mapOpen, setMapOpen] = useState(false)
  const [name, setName] = useState('')
  const [twoWay, setTwoWay] = useState(false)
  const action = useAction()
  const busy = disabled || action.busy
  const nodeById = new Map(nodes.map((node) => [node.nodeId, node]))
  const label = (nodeId: string) => {
    const node = nodeById.get(nodeId)
    return node ? `${node.name} (${node.id})` : nodeId
  }

  async function addNode(path: Path | Promise<Path>) {
    await onAddNode(path, name.trim())
    setName('')
  }

  async function connect(edge: Connection) {
    const hasEdge = (source: string, target: string) =>
      connections.some(
        (item) => item.source === source && item.target === target,
      )
    return Boolean(
      await action.run(async () => {
        if (
          hasEdge(edge.source, edge.target) &&
          (!twoWay || hasEdge(edge.target, edge.source))
        ) {
          throw new Error(t('agents.topology_link_exists'))
        }
        await onAddConnection({ ...edge, twoWay })
        return true
      }),
    )
  }

  async function readFile(file: File) {
    try {
      if (file.size > 1024 * 1024) throw new Error()
      return parsePath(await file.text())
    } catch {
      throw new Error(t('agents.wizard_upload_error'))
    }
  }

  function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (file && name.trim()) void action.run(() => addNode(readFile(file)))
  }

  return (
    <Stack spacing={2}>
      <Stack
        direction="row"
        spacing={1.5}
        useFlexGap
        sx={{
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Box sx={{ flexShrink: 0 }}>
          <Typography component="h2" variant="h6" sx={{ fontWeight: 650 }}>
            {t('agents.routes_and_nodes')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t('agents.topology_node_count', { count: nodes.length })}
          </Typography>
        </Box>
        <Stack
          direction="row"
          useFlexGap
          sx={{ alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}
        >
          <TextField
            size="small"
            required
            label={t('agents.wizard_new_node_name')}
            value={name}
            disabled={busy}
            sx={{ width: { xs: '100%', sm: 230 } }}
            slotProps={{ htmlInput: { maxLength: 100 } }}
            onChange={(event) => setName(event.target.value)}
          />
          <Button
            size="small"
            variant="text"
            startIcon={<MapOutlined />}
            sx={{ borderRadius: 1, mr: { sm: 1 } }}
            disabled={busy || !name.trim()}
            onClick={() => setMapOpen(true)}
          >
            {t('agents.wizard_select_map')}
          </Button>
          <Button
            size="small"
            variant="text"
            startIcon={<UploadFileOutlined />}
            sx={{ borderRadius: 1 }}
            disabled={busy || !name.trim()}
            onClick={() => fileInput.current?.click()}
          >
            {t('agents.wizard_upload_json')}
          </Button>
        </Stack>
      </Stack>
      <input
        ref={fileInput}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={upload}
      />
      {action.error && <Alert severity="error">{action.error}</Alert>}
      {nodes.length ? (
        <TopologyCanvas
          nodes={nodes}
          connections={connections}
          disabled={busy}
          onConnect={connect}
        />
      ) : (
        <Stack
          spacing={0.75}
          sx={{
            minHeight: 300,
            p: 3,
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            border: 1,
            borderStyle: 'dashed',
            borderColor: 'divider',
            borderRadius: 2,
            bgcolor: 'action.hover',
          }}
        >
          <TimelineOutlined sx={{ fontSize: 38, color: 'text.disabled' }} />
          <Typography
            component="h3"
            variant="subtitle1"
            sx={{ fontWeight: 650 }}
          >
            {t('agents.topology_empty')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t('agents.topology_empty_hint')}
          </Typography>
        </Stack>
      )}
      {nodes.length >= 2 && (
        <Box>
          <FormControlLabel
            label={t('agents.wizard_two_way')}
            slotProps={{ typography: { variant: 'body2' } }}
            control={
              <Checkbox
                size="small"
                checked={twoWay}
                disabled={busy}
                onChange={(event) => setTwoWay(event.target.checked)}
              />
            }
          />
          {connections.length > 0 && (
            <Stack
              direction="row"
              useFlexGap
              sx={{ flexWrap: 'wrap', gap: 0.75 }}
              aria-label={t('agents.wizard_connections')}
            >
              {connections.map((edge) => (
                <Chip
                  key={edge.source + ':' + edge.target}
                  size="small"
                  disabled={busy}
                  label={`${label(edge.source)} → ${label(edge.target)}`}
                  sx={{ maxWidth: '100%' }}
                  onDelete={() =>
                    void action.run(() => onRemoveConnection(edge))
                  }
                />
              ))}
            </Stack>
          )}
        </Box>
      )}
      {nodes.length > 0 && (
        <List dense disablePadding aria-label={t('agents.routes_and_nodes')}>
          {nodes.map((node) => (
            <ListItem
              key={node.nodeId}
              divider
              disableGutters
              secondaryAction={
                <IconButton
                  size="small"
                  disabled={busy}
                  aria-label={t('agents.wizard_remove_node', {
                    node: label(node.nodeId),
                  })}
                  onClick={() =>
                    void action.run(() => onRemoveNode(node.nodeId))
                  }
                >
                  <DeleteOutlined fontSize="small" />
                </IconButton>
              }
            >
              <ListItemText
                primary={node.name}
                secondary={node.id}
                sx={{ overflowWrap: 'anywhere' }}
              />
              {node.matched !== undefined && (
                <Chip
                  size="small"
                  variant="outlined"
                  color={node.matched ? 'info' : 'success'}
                  label={t(
                    node.matched
                      ? 'agents.wizard_node_matched'
                      : 'agents.wizard_node_new',
                  )}
                  sx={{ flexShrink: 0, ml: 1, mr: 0.5 }}
                />
              )}
            </ListItem>
          ))}
        </List>
      )}
      {mapOpen && (
        <NodeRegistrationModal
          title={t('agents.wizard_select_map')}
          confirmLabel={t('agents.wizard_add_node')}
          onClose={() => setMapOpen(false)}
          onSave={addNode}
        />
      )}
    </Stack>
  )
}
