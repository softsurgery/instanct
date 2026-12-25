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
];
