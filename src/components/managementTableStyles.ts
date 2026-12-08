export const managementTableCardSx = {
  borderRadius: 2,
  boxShadow: 1,
  overflow: 'hidden',
} as const

export const managementTableViewportSx = {
  display: 'flex',
  flexDirection: 'column',
  minHeight: 174,
  maxHeight: 579,
  minWidth: 0,
} as const

export const managementTableGridSx = {
  border: 0,
  borderTop: 1,
  borderColor: 'divider',
  '& .MuiDataGrid-columnHeaderTitle': {
    fontSize: '1rem',
    fontWeight: 600,
  },
  '& .MuiDataGrid-cell': {
    display: 'flex',
    alignItems: 'center',
    fontSize: '0.95rem',
    py: 1.5,
  },
  '& .MuiDataGrid-row': { cursor: 'pointer' },
} as const

export const managementTableRowHeight = () => 'auto' as const
export const managementTableToolbarPadding = 1.5
