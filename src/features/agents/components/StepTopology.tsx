import { useId, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import Add from '@mui/icons-material/Add'
import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import FileUploadOutlined from '@mui/icons-material/FileUploadOutlined'
import MapOutlined from '@mui/icons-material/MapOutlined'
import {
  Alert,
  Button,
  Chip,
  FormControl,
  IconButton,
  InputLabel,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Select,
  Stack,
  Typography,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { NodeRegistrationModal } from './NodeRegistrationModal'

export type DraftNode = { id: number; path: [number, number][] }
export type DraftConnection = { source: number; target: number }

function parsePath(raw: string): DraftNode['path'] {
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
  uploading,
  onUploading,
  onAddNode,
  onRemoveNode,
  onConnectionsChange,
}: {
  nodes: DraftNode[]
  connections: DraftConnection[]
  disabled: boolean
  uploading: boolean
  onUploading: (pending: boolean) => void
  onAddNode: (path: DraftNode['path']) => void
  onRemoveNode: (id: number) => void
  onConnectionsChange: (connections: DraftConnection[]) => void
}) {
  const { t } = useTranslation()
  const id = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [mapOpen, setMapOpen] = useState(false)
  const [uploadError, setUploadError] = useState(false)
  const [source, setSource] = useState<number | ''>('')
  const [target, setTarget] = useState<number | ''>('')
  const canConnect =
    source !== '' &&
    target !== '' &&
    source !== target &&
    connections.length < 2000 &&
    !connections.some(
      (edge) => edge.source === source && edge.target === target,
    )
  const label = (nodeId: number) =>
    t('agents.wizard_node', { number: nodeId + 1 })

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    onUploading(true)
    setUploadError(false)
    try {
      if (file.size > 1024 * 1024) throw new Error('File exceeds size limit')
      onAddNode(parsePath(await file.text()))
    } catch {
      setUploadError(true)
    } finally {
      onUploading(false)
    }
  }

  return (
    <Stack spacing={2.5}>
      <Stack spacing={1.25}>
        <Stack
          direction="row"
          sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}
        >
          <Typography component="h2" variant="h6">
            {t('agents.nodes')}
          </Typography>
          <Button
            size="small"
            variant="outlined"
            startIcon={<Add />}
            id={id + '-add-node'}
            aria-haspopup="menu"
            aria-expanded={Boolean(anchor)}
            aria-controls={anchor ? id + '-node-menu' : undefined}
            onClick={(event) => setAnchor(event.currentTarget)}
            disabled={disabled || uploading}
          >
            {t('agents.wizard_add_node')}
          </Button>
        </Stack>
        <Menu
          anchorEl={anchor}
          open={Boolean(anchor)}
          onClose={() => setAnchor(null)}
          slotProps={{
            list: {
              dense: true,
              id: id + '-node-menu',
              'aria-labelledby': id + '-add-node',
            },
          }}
        >
          <MenuItem
            onClick={() => {
              setAnchor(null)
              fileInput.current?.click()
            }}
          >
            <ListItemIcon>
              <FileUploadOutlined fontSize="small" />
            </ListItemIcon>
            {t('agents.wizard_upload_json')}
          </MenuItem>
          <MenuItem
            onClick={() => {
              setAnchor(null)
              setMapOpen(true)
            }}
          >
            <ListItemIcon>
              <MapOutlined fontSize="small" />
            </ListItemIcon>
            {t('agents.wizard_select_map')}
          </MenuItem>
        </Menu>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => void upload(event)}
        />
        {uploadError && (
          <Alert severity="error">{t('agents.wizard_upload_error')}</Alert>
        )}
        {nodes.length ? (
          <List dense disablePadding>
            {nodes.map((node) => (
              <ListItem
                key={node.id}
                divider
                disableGutters
                secondaryAction={
                  <IconButton
                    size="small"
                    disabled={disabled}
                    aria-label={t('agents.wizard_remove_node', {
                      node: label(node.id),
                    })}
                    onClick={() => {
                      if (source === node.id) setSource('')
                      if (target === node.id) setTarget('')
                      onRemoveNode(node.id)
                    }}
                  >
                    <DeleteOutlined fontSize="small" />
                  </IconButton>
                }
              >
                <ListItemText
                  primary={label(node.id)}
                  secondary={t('agents.wizard_point_count', {
                    count: node.path.length,
                  })}
                />
              </ListItem>
            ))}
          </List>
        ) : (
          <Typography variant="body2" color="text.secondary">
            {t('agents.wizard_nodes_required')}
          </Typography>
        )}
      </Stack>
      {nodes.length >= 2 && (
        <Stack spacing={1.25}>
          <Typography component="h2" variant="h6">
            {t('agents.wizard_connections')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t('agents.wizard_connections_hint')}
          </Typography>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            sx={{ alignItems: { sm: 'center' } }}
          >
            <FormControl size="small" sx={{ flex: 1 }} disabled={disabled}>
              <InputLabel id={id + '-source'}>
                {t('agents.wizard_source')}
              </InputLabel>
              <Select
                labelId={id + '-source'}
                label={t('agents.wizard_source')}
                value={source}
                onChange={(event) => setSource(Number(event.target.value))}
              >
                {nodes.map((node) => (
                  <MenuItem
                    key={node.id}
                    value={node.id}
                    disabled={node.id === target}
                  >
                    {label(node.id)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ flex: 1 }} disabled={disabled}>
              <InputLabel id={id + '-target'}>
                {t('agents.wizard_target')}
              </InputLabel>
              <Select
                labelId={id + '-target'}
                label={t('agents.wizard_target')}
                value={target}
                onChange={(event) => setTarget(Number(event.target.value))}
              >
                {nodes.map((node) => (
                  <MenuItem
                    key={node.id}
                    value={node.id}
                    disabled={node.id === source}
                  >
                    {label(node.id)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Button
              size="small"
              variant="outlined"
              startIcon={<Add />}
              disabled={disabled || !canConnect}
              onClick={() => {
                if (!canConnect) return
                onConnectionsChange([...connections, { source, target }])
                setSource('')
                setTarget('')
              }}
            >
              {t('agents.wizard_add_connection')}
            </Button>
          </Stack>
          <Stack
            direction="row"
            useFlexGap
            sx={{ flexWrap: 'wrap', gap: 0.75 }}
          >
            {connections.map((edge, index) => (
              <Chip
                key={`${edge.source}:${edge.target}`}
                size="small"
                disabled={disabled}
                label={`${label(edge.source)} → ${label(edge.target)}`}
                onDelete={() =>
                  onConnectionsChange(connections.filter((_, i) => i !== index))
                }
              />
            ))}
          </Stack>
        </Stack>
      )}
      {mapOpen && (
        <NodeRegistrationModal
          title={t('agents.wizard_select_map')}
          confirmLabel={t('agents.wizard_add_node')}
          center={nodes.at(-1)?.path[0]}
          onClose={() => setMapOpen(false)}
          onSave={async (path) => onAddNode(path)}
        />
      )}
    </Stack>
  )
}
