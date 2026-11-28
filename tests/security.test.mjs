import test from 'node:test';
import assert from 'node:assert/strict';
import { canAccess, canReadOrder, canSeePayment, roleCanAccessRoute } from '../server/security.mjs';

test('customer cannot access staff or admin permissions', () => {
  assert.equal(canAccess('customer','customer:orders:create'), true);
  assert.equal(canAccess('customer','staff:orders:read'), false);
  assert.equal(canAccess('customer','admin:menu:write'), false);
});

test('role route boundaries are explicit', () => {
  assert.equal(roleCanAccessRoute('waiter','/staff/dashboard'), true);
  assert.equal(roleCanAccessRoute('waiter','/admin'), false);
  assert.equal(roleCanAccessRoute('kitchen','/kitchen'), true);
  assert.equal(roleCanAccessRoute('kitchen','/manager'), false);
  assert.equal(roleCanAccessRoute('manager','/manager'), true);
  assert.equal(roleCanAccessRoute('manager','/admin'), false);
  assert.equal(roleCanAccessRoute('cashier','/cashier'), true);
  assert.equal(roleCanAccessRoute('cashier','/manager'), false);
  assert.equal(canAccess('cashier','manager:billing:read'), true);
  assert.equal(canAccess('cashier','manager:ops:read'), false);
  assert.equal(roleCanAccessRoute('admin','/admin'), true);
});

test('customer order reads are isolated to the current table session', () => {
  const order={id:'LH-1',tableSessionId:'demo-table-T-07'};
  assert.equal(canReadOrder({role:'customer',order,tableSessionId:'demo-table-T-07'}), true);
  assert.equal(canReadOrder({role:'customer',order,tableSessionId:'demo-table-T-08'}), false);
});

test('kitchen and waiter responses do not include payment data', () => {
  assert.equal(canSeePayment('kitchen'), false);
  assert.equal(canSeePayment('waiter'), false);
  assert.equal(canSeePayment('cashier'), false);
  assert.equal(canSeePayment('manager'), false);
  assert.equal(canSeePayment('admin'), true);
  assert.equal(canSeePayment('customer'), true);
});
