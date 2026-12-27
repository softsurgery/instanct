export const permissionEntitiesSeed = [
  'Permission',
  'Role',
  'User',
  'Bug',
  'Feedback',
  'Devices',
  'Upload',
  'Logger',
  'Configuration',
  'Content',
  'RefType',
  'RefParam',
  'Template',
  'Geolocation',
  'Experimental_Map',
  'Session',
  'Request',
  'Notification',
  'Conversation',
  'StorageFolder',
];
export const permissionActionsSeed = ['create', 'read', 'update', 'delete'];

export const extraPermissionsSeed = [
  {
    id: 'DESTROY_USER',
    label: 'DESTROY_USER',
    description: 'Can permanently destroy User',
  },
  {
    id: 'ACTIVATE_USER',
    label: 'ACTIVATE_USER',
    description: 'Can activate User',
  },
  {
    id: 'DEACTIVATE_USER',
    label: 'DEACTIVATE_USER',
    description: 'Can deactivate User',
  },
  {
    id: 'APPROVE_USER',
    label: 'APPROVE_USER',
    description: 'Can approve User',
  },
  {
    id: 'DISAPPROVE_USER',
    label: 'DISAPPROVE_USER',
    description: 'Can disapprove User',
  },
  {
    id: 'UPDATE_USER_MAP_CONFIGURATION',
    label: 'UPDATE_USER_MAP_CONFIGURATION',
    description: 'Can update User map configuration',
  },
  {
    id: 'DUPLICATE_ROLE',
    label: 'DUPLICATE_ROLE',
    description: 'Can duplicate Role',
  },
  {
    id: 'READ_PERMISSION_EVALUATION',
    label: 'READ_PERMISSION_EVALUATION',
    description: 'Can read Permission Evaluation configuration',
  },
  {
    id: 'UPDATE_PERMISSION_EVALUATION',
    label: 'UPDATE_PERMISSION_EVALUATION',
    description: 'Can update Permission Evaluation configuration',
  },
  {
    id: 'READ_SYSTEM_STORAGE',
    label: 'READ_SYSTEM_STORAGE',
    description: 'Can read system storage driver info',
  },
  {
    id: 'UPDATE_BUG_STATUS',
    label: 'UPDATE_BUG_STATUS',
    description: 'Can update Bug status',
  },
  {
    id: 'UPDATE_EXPERIMENTAL_MAP_FLAGS',
    label: 'UPDATE_EXPERIMENTAL_MAP_FLAGS',
    description: 'Can update Experimental Map flags',
  },
  {
    id: 'MANAGE_EXPERIMENTAL_MAP_USERS',
    label: 'MANAGE_EXPERIMENTAL_MAP_USERS',
    description: 'Can manage Experimental Map users',
  },
];
