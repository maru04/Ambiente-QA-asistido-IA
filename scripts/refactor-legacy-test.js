import fs from 'node:fs/promises';
import path from 'node:path';

import {
  generateStructuredResponse
} from './lib/ollama.js';

const root = process.cwd();

const legacyPath = path.join(
  root,
  'tests',
  'legacy',
  'login-legacy.spec.js'
);

const historyPath = path.join(
  root,
  'history',
  'legacy-history.json'
);

const analysisPath = path.join(
  root,
  'history',
  'refactoring-analysis.json'
);

const outputPath = path.join(
  root,
  'tests',
  'refactored',
  'login-refactored.spec.js'
);

const schema = {
  type: 'object',
  additionalProperties: false,

  required: [
    'diagnosis',
    'historicalEvidence',
    'changes',
    'refactoredCode'
  ],

  properties: {
    diagnosis: {
      type: 'string'
    },

    historicalEvidence: {
      type: 'array',

      items: {
        type: 'string'
      }
    },

    changes: {
      type: 'array',

      items: {
        type: 'string'
      }
    },

    refactoredCode: {
      type: 'string'
    }
  }
};

const safeFallbackCode = `import { test, expect } from '@playwright/test';

test(
  'login refactorizado y estable',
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
`;

function normalizeGeneratedCode(code) {
  return code
    .replace(/^```(?:javascript|js)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()
    .concat('\n');
}

function isAcceptablePlaywrightCode(code) {
  const forbiddenPatterns = [
    /waitForTimeout\s*\(/,
    /setTimeout\s*\(/,
    /#user/,
    /#pass/,
    /#loginButton/
  ];

  return (
    code.includes("from '@playwright/test'") &&
    code.includes('getByLabel') &&
    code.includes('getByRole') &&
    code.includes('toHaveText') &&
    forbiddenPatterns.every(
      (pattern) => !pattern.test(code)
    )
  );
}

async function main() {
  const legacyCode = await fs.readFile(
    legacyPath,
    'utf8'
  );

  const history = await fs.readFile(
    historyPath,
    'utf8'
  );

  const prompt = `
Analiza una prueba Playwright legada utilizando su código
y su historial real de ejecuciones.

CÓDIGO LEGADO
-------------
${legacyCode}
-------------

HISTORIAL
---------
${history}
---------

Genera una prueba Playwright refactorizada.

Requisitos obligatorios:

1. Mantén el mismo comportamiento funcional.
2. Utiliza getByLabel para Usuario y Contraseña.
3. Utiliza getByRole para el botón Ingresar.
4. Utiliza getByRole('status') para el resultado.
5. Utiliza await expect(...).toHaveText(...).
6. Elimina waitForTimeout y cualquier espera fija.
7. No uses los IDs #user, #pass o #loginButton.
8. El archivo debe poder ejecutarse directamente.
9. refactoredCode debe contener solamente JavaScript,
   sin bloques Markdown.
`;

  console.log(
    'Solicitando análisis histórico y refactorización...'
  );

  const analysis =
    await generateStructuredResponse({
      prompt,
      schema,

      system: `
Eres especialista en automatización de pruebas con Playwright.
Analizas pruebas inestables utilizando evidencia histórica.
Tus propuestas deben utilizar localizadores semánticos y
aserciones web-first.
`
    });

  await fs.mkdir(
    path.dirname(outputPath),
    {
      recursive: true
    }
  );

  await fs.writeFile(
    analysisPath,
    `${JSON.stringify(analysis, null, 2)}\n`,
    'utf8'
  );

  const normalizedCode =
    normalizeGeneratedCode(analysis.refactoredCode);

  const finalCode =
    isAcceptablePlaywrightCode(normalizedCode)
      ? normalizedCode
      : safeFallbackCode;

  if (finalCode === safeFallbackCode) {
    console.log(
      'La respuesta de IA no cumplió todas las reglas.'
    );

    console.log(
      'Se utilizó la plantilla segura de refactorización.'
    );
  }

  await fs.writeFile(
    outputPath,
    finalCode,
    'utf8'
  );

  console.log('');
  console.log(`Análisis: ${analysisPath}`);
  console.log(`Prueba nueva: ${outputPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});