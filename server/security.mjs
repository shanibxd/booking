const rolePermissions = {
  customer: new Set(['customer:menu:read','customer:orders:read','customer:orders:create','customer:billing:read','customer:waiter:create']),
  waiter: new Set(['staff:orders:read','staff:orders:update','staff:requests:read','staff:requests:update']),
  kitchen: new Set(['kitchen:orders:read','kitchen:orders:update']),
  cashier: new Set(['manager:billing:read','manager:billing:checkout']),
  manager: new Set(['staff:orders:read','staff:orders:update','staff:requests:read','staff:requests:update','kitchen:orders:read','kitchen:orders:update','manager:ops:read','manager:billing:read','manager:billing:checkout']),
  admin: new Set(['*']),
};

export function hasPermission(role, permission) {
  return Boolean(rolePermissions[role]?.has('*') || rolePermissions[role]?.has(permission));
}

export function canAccess(role, permission) {
  return hasPermission(role, permission);
}

export function canReadOrder({ role, order, tableSessionId }) {
  if (!order) return false;
  if (role === 'customer') return order.tableSessionId === tableSessionId;
  return hasPermission(role, 'staff:orders:read') || hasPermission(role, 'kitchen:orders:read');
}

export function canSeePayment(role) {
  return role === 'customer' || role === 'admin';
}

export function roleCanAccessRoute(role, pathname) {
  if (pathname === '/kitchen') return ['kitchen','manager','admin'].includes(role);
  if (pathname === '/manager') return ['manager','admin'].includes(role);
  if (pathname === '/cashier') return role === 'cashier';
  if (pathname === '/admin') return role === 'admin';
  if (pathname === '/staff/dashboard') return ['waiter','manager','admin'].includes(role);
  return false;
}

export { rolePermissions };
