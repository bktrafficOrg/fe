import { useState } from 'react'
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
  Typography,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { useAction } from '../../../utils/forms'
import type { DraftTopology, NamedRoute } from '../types'
import { NodeJsonDialog } from './NodeJsonDialog'
import { NodeRegistrationModal } from './NodeRegistrationModal'
import { TopologyCanvas } from './TopologyCanvas'

type Connection = DraftTopology['connections'][number]

export function StepTopology({
  nodes,
  singleNode = false,
  connections,
  disabled,
  onAddNode,
  onRemoveNode,
  onAddConnection,
  onRemoveConnection,
}: DraftTopology & {
  disabled: boolean
  singleNode?: boolean
  onAddNode: (route: NamedRoute) => Promise<void>
  onRemoveNode: (id: string) => Promise<void>
  onAddConnection: (edge: Connection & { twoWay: boolean }) => Promise<void>
  onRemoveConnection: (edge: Connection) => Promise<void>
}) {
  const { t } = useTranslation()
  const [editor, setEditor] = useState<'map' | 'json' | null>(null)
  const [twoWay, setTwoWay] = useState(false)
  const action = useAction()
  const busy = disabled || action.busy
  const addDisabled = busy || (singleNode && nodes.length > 0)
  const nodeById = new Map(nodes.map((node) => [node.nodeId, node]))
  const label = (nodeId: string) => {
    const node = nodeById.get(nodeId)
    return node?.name?.trim() || nodeId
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
          <Button
            size="small"
            variant="text"
            startIcon={<MapOutlined />}
            sx={{ borderRadius: 1, mr: { sm: 1 } }}
            disabled={addDisabled}
            onClick={() => setEditor('map')}
          >
            {t('agents.wizard_select_map')}
          </Button>
          <Button
            size="small"
            variant="text"
            startIcon={<UploadFileOutlined />}
            sx={{ borderRadius: 1 }}
            disabled={addDisabled}
            onClick={() => setEditor('json')}
          >
            {t('agents.wizard_upload_json')}
          </Button>
        </Stack>
      </Stack>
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
                primary={node.name?.trim() || node.nodeId}
                secondary={node.id === node.nodeId ? undefined : node.id}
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
      {editor === 'map' && (
        <NodeRegistrationModal
          title={t('agents.wizard_select_map')}
          confirmLabel={t('agents.wizard_add_node')}
          onClose={() => setEditor(null)}
          onSave={onAddNode}
        />
      )}
      {editor === 'json' && (
        <NodeJsonDialog
          onClose={() => setEditor(null)}
          onSave={([route]) => onAddNode(route)}
        />
      )}
    </Stack>
  )
}
