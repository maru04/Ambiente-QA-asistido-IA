import { test, expect } from '@playwright/test';

/*
 * Archivo generado automáticamente desde:
 * requirements/login-v1.txt
 *
 * No editar manualmente para el laboratorio 1.
 */

const testCases = [
  {
    "id": "TC_01_Inicio_de_sesion_correcto",
    "title": "Inicio de sesión correcto",
    "username": "admin",
    "password": "Secreto123",
    "expectedMessage": "Bienvenido, Administrador"
  },
  {
    "id": "TC_02_Contraseña_incorrecta",
    "title": "Contraseña incorrecta",
    "username": "",
    "password": "Secreto123",
    "expectedMessage": "Credenciales inválidas"
  },
  {
    "id": "TC_03_Usuario_vacio",
    "title": "Usuario vacío",
    "username": "",
    "password": "",
    "expectedMessage": "Usuario y contraseña son obligatorios"
  },
  {
    "id": "TC_04_Contraseña_vacia",
    "title": "Contraseña vacía",
    "username": "",
    "password": "",
    "expectedMessage": "Usuario y contraseña son obligatorios"
  }
];

for (const testCase of testCases) {
  test(`${testCase.id} - ${testCase.title}`, async ({ page }) => {
    await page.goto('/');

    await page
      .getByLabel('Usuario', { exact: true })
      .fill(testCase.username);

    await page
      .getByLabel('Contraseña', { exact: true })
      .fill(testCase.password);

    await page
      .getByRole('button', {
        name: 'Ingresar',
        exact: true
      })
      .click();

    await expect(
      page.getByRole('status')
    ).toHaveText(testCase.expectedMessage);
  });
}
