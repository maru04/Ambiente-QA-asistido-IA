# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: generated/login-generated.spec.js >> TC_02_Contraseña_incorrecta - Contraseña incorrecta
- Location: generated/login-generated.spec.js:42:3

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator:  getByRole('status')
Expected: "Credenciales inválidas"
Received: "Usuario y contraseña son obligatorios"
Timeout:  5000ms

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for getByRole('status')
    5 × locator resolved to <p id="status" role="status">Procesando...</p>
      - unexpected value "Procesando..."
    9 × locator resolved to <p id="status" role="status">Usuario y contraseña son obligatorios</p>
      - unexpected value "Usuario y contraseña son obligatorios"

```

```yaml
- status: Usuario y contraseña son obligatorios
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | /*
  4  |  * Archivo generado automáticamente desde:
  5  |  * requirements/login-v1.txt
  6  |  *
  7  |  * No editar manualmente para el laboratorio 1.
  8  |  */
  9  | 
  10 | const testCases = [
  11 |   {
  12 |     "id": "TC_01_Inicio_de_sesion_correcto",
  13 |     "title": "Inicio de sesión correcto",
  14 |     "username": "admin",
  15 |     "password": "Secreto123",
  16 |     "expectedMessage": "Bienvenido, Administrador"
  17 |   },
  18 |   {
  19 |     "id": "TC_02_Contraseña_incorrecta",
  20 |     "title": "Contraseña incorrecta",
  21 |     "username": "",
  22 |     "password": "Secreto123",
  23 |     "expectedMessage": "Credenciales inválidas"
  24 |   },
  25 |   {
  26 |     "id": "TC_03_Usuario_vacio",
  27 |     "title": "Usuario vacío",
  28 |     "username": "",
  29 |     "password": "",
  30 |     "expectedMessage": "Usuario y contraseña son obligatorios"
  31 |   },
  32 |   {
  33 |     "id": "TC_04_Contraseña_vacia",
  34 |     "title": "Contraseña vacía",
  35 |     "username": "",
  36 |     "password": "",
  37 |     "expectedMessage": "Usuario y contraseña son obligatorios"
  38 |   }
  39 | ];
  40 | 
  41 | for (const testCase of testCases) {
  42 |   test(`${testCase.id} - ${testCase.title}`, async ({ page }) => {
  43 |     await page.goto('/');
  44 | 
  45 |     await page
  46 |       .getByLabel('Usuario', { exact: true })
  47 |       .fill(testCase.username);
  48 | 
  49 |     await page
  50 |       .getByLabel('Contraseña', { exact: true })
  51 |       .fill(testCase.password);
  52 | 
  53 |     await page
  54 |       .getByRole('button', {
  55 |         name: 'Ingresar',
  56 |         exact: true
  57 |       })
  58 |       .click();
  59 | 
  60 |     await expect(
  61 |       page.getByRole('status')
> 62 |     ).toHaveText(testCase.expectedMessage);
     |       ^ Error: expect(locator).toHaveText(expected) failed
  63 |   });
  64 | }
  65 | 
```