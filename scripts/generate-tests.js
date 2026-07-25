import fs from 'node:fs/promises';
import path from 'node:path';

import {
  generateStructuredResponse
} from './lib/ollama.js';

const root = process.cwd();

const requirementsPath = path.join(
  root,
  'requirements',
  'login-v1.txt'
);

const casesOutputPath = path.join(
  root,
  'generated',
  'login-test-cases.json'
);

const testOutputPath = path.join(
  root,
  'generated',
  'login-generated.spec.js'
);

const schema = {
  type: 'object',
  additionalProperties: false,

  required: ['feature', 'testCases'],

  properties: {
    feature: {
      type: 'string'
    },

    testCases: {
      type: 'array',
      minItems: 4,
      maxItems: 4,

      items: {
        type: 'object',
        additionalProperties: false,

        required: [
          'id',
          'title',
          'username',
          'password',
          'expectedMessage'
        ],

        properties: {
          id: {
            type: 'string'
          },

          title: {
            type: 'string'
          },

          username: {
            type: 'string'
          },

          password: {
            type: 'string'
          },

          expectedMessage: {
            type: 'string'
          }
        }
      }
    }
  }
};

function escapeJavaScript(value) {
  return JSON.stringify(String(value));
}

function createPlaywrightCode(generatedCases) {
  const casesLiteral = JSON.stringify(
    generatedCases.testCases,
    null,
    2
  );

  return `import { test, expect } from '@playwright/test';

/*
 * Archivo generado automáticamente desde:
 * requirements/login-v1.txt
 *
 * No editar manualmente para el laboratorio 1.
 */

const testCases = ${casesLiteral};

for (const testCase of testCases) {
  test(\`\${testCase.id} - \${testCase.title}\`, async ({ page }) => {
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
`;
}

async function main() {
  const functionalDescription = await fs.readFile(
    requirementsPath,
    'utf8'
  );

  const prompt = `
Analiza la siguiente descripción funcional y genera exactamente
cuatro casos de prueba funcionales para Playwright.

DESCRIPCIÓN FUNCIONAL
---------------------
${functionalDescription}
---------------------

Condiciones obligatorias:

- Respeta exactamente los datos y mensajes indicados.
- No inventes credenciales adicionales.
- Para un campo vacío utiliza una cadena vacía.
- El primer caso debe ser el inicio de sesión correcto.
- El segundo debe usar una contraseña incorrecta.
- El tercero debe tener el usuario vacío.
- El cuarto debe tener la contraseña vacía.
- Los identificadores deben ser CP-001, CP-002, CP-003 y CP-004.
`;

  console.log('Solicitando casos de prueba a Ollama...');

  const generatedCases =
    await generateStructuredResponse({
      prompt,
      schema,

      system: `
Eres un ingeniero de QA.
Transformas descripciones funcionales en casos de prueba.
Debes respetar exactamente el esquema JSON solicitado.
`
    });

  await fs.mkdir(
    path.dirname(casesOutputPath),
    {
      recursive: true
    }
  );

  await fs.writeFile(
    casesOutputPath,
    `${JSON.stringify(generatedCases, null, 2)}\n`,
    'utf8'
  );

  const generatedCode =
    createPlaywrightCode(generatedCases);

  // Verificación sencilla para impedir la generación
  // de un archivo completamente vacío.
  if (!generatedCode.includes('testCases')) {
    throw new Error(
      'No fue posible generar el archivo Playwright.'
    );
  }

  await fs.writeFile(
    testOutputPath,
    generatedCode,
    'utf8'
  );

  console.log('');
  console.log('Generación terminada.');
  console.log(`Casos: ${casesOutputPath}`);
  console.log(`Script: ${testOutputPath}`);
}

main().catch((error) => {
  console.error('');
  console.error('Error durante la generación:');
  console.error(error);
  process.exitCode = 1;
});