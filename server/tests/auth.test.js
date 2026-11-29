const test = require('node:test');
const assert = require('node:assert/strict');
const { loginSchema, changePasswordSchema } = require('../src/validators/auth.validator');

test('Auth Validators', async (t) => {
  await t.test('loginSchema passes with valid email and password', () => {
    const validData = { email: 'admin@salesms.com', password: 'password123' };
    const parsed = loginSchema.parse(validData);
    assert.equal(parsed.email, 'admin@salesms.com');
  });

  await t.test('loginSchema fails with invalid email', () => {
    const invalidData = { email: 'notanemail', password: 'password123' };
    assert.throws(() => loginSchema.parse(invalidData));
  });

  await t.test('loginSchema fails with missing password', () => {
    const invalidData = { email: 'admin@salesms.com' };
    assert.throws(() => loginSchema.parse(invalidData));
  });

  await t.test('changePasswordSchema fails when newPassword is shorter than 6 chars', () => {
    const invalidData = { currentPassword: 'oldPass123', newPassword: '123' };
    assert.throws(() => changePasswordSchema.parse(invalidData));
  });

  await t.test('changePasswordSchema passes with valid passwords', () => {
    const validData = { currentPassword: 'oldPass123', newPassword: 'newStrongPass456' };
    const parsed = changePasswordSchema.parse(validData);
    assert.equal(parsed.newPassword, 'newStrongPass456');
  });
});
