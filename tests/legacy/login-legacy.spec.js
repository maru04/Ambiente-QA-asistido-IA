import { test, expect } from '@playwright/test';

test(
  'login legado con espera fija',
  async ({ page }) => {
    await page.goto('/');

    // Selectores ligados a IDs de implementación.
    await page.locator('#user').fill('admin');
    await page.locator('#pass').fill('Secreto123');
    await page.locator('#loginButton').click();

    // Mala práctica: el backend tarda entre 200 y 1000 ms.
    // La prueba solamente espera 300 ms.
    await page.waitForTimeout(300);

    const result = await page
      .locator('#status')
      .textContent();

    // Aserción inmediata sin espera automática.
    expect(result).toBe('Bienvenido, Administrador');
  }
);