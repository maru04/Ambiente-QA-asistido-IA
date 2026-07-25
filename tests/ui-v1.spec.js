import { test, expect } from '@playwright/test';

test(
  'prueba diseñada únicamente para la interfaz V1',
  async ({ page }) => {
    await page.goto('/');

    await page
      .getByLabel('Usuario', { exact: true })
      .fill('admin');

    await page
      .getByLabel('Contraseña', { exact: true })
      .fill('Secreto123');

    await page
      .getByRole('button', {
        name: 'Ingresar',
        exact: true
      })
      .click();

    await expect(
      page.getByRole('status')
    ).toHaveText('Bienvenido, Administrador');
  }
);