import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';

import {
  chromium,
  expect
} from '@playwright/test';

import {
  generateStructuredResponse
} from './lib/ollama.js';

const root = process.cwd();

const requirementPath = path.join(
  root,
  'requirements',
  'login-v2.txt'
);

const planPath = path.join(
  root,
  'generated',
  'adaptive-plan.json'
);

const screenshotPath = path.join(
  root,
  'test-results',
  'adaptive',
  'adaptive-success.png'
);

const schema = {
  type: 'object',
  additionalProperties: false,

  required: [
    'identifierFieldLabel',
    'secretFieldLabel',
    'submitButtonName',
    'identifierValue',
    'secretValue',
    'expectedMessage',
    'reasoningSummary'
  ],

  properties: {
    identifierFieldLabel: {
      type: 'string'
    },

    secretFieldLabel: {
      type: 'string'
    },

    submitButtonName: {
      type: 'string'
    },

    identifierValue: {
      type: 'string'
    },

    secretValue: {
      type: 'string'
    },

    expectedMessage: {
      type: 'string'
    },

    reasoningSummary: {
      type: 'string'
    }
  }
};

function startApplication() {
  return spawn(
    'node',
    ['app/server.js'],
    {
      cwd: root,

      env: {
        ...process.env,
        APP_VERSION: 'v2',
        PORT: '3000'
      },

      stdio: [
        'ignore',
        'pipe',
        'pipe'
      ]
    }
  );
}

async function waitForApplication(
  url,
  timeoutMilliseconds = 15_000
) {
  const startedAt = Date.now();

  while (
    Date.now() - startedAt <
    timeoutMilliseconds
  ) {
    try {
      const response = await fetch(url);

      if (response.ok) {
        return;
      }
    } catch {
      // El servidor aún no está listo.
    }

    await new Promise((resolve) => {
      setTimeout(resolve, 250);
    });
  }

  throw new Error(
    `La aplicación no respondió en ${url}.`
  );
}

async function inspectPage(page) {
  return page.locator('body').evaluate(() => {
    const normalize = (value) =>
      String(value ?? '')
        .replace(/\s+/g, ' ')
        .trim();

    const labels = Array.from(
      document.querySelectorAll('label')
    ).map((label) => ({
      text: normalize(label.textContent),
      for: label.getAttribute('for')
    }));

    const inputs = Array.from(
      document.querySelectorAll('input')
    ).map((input) => ({
      id: input.id,
      name: input.name,
      type: input.type,
      placeholder: input.placeholder,
      autocomplete: input.autocomplete
    }));

    const buttons = Array.from(
      document.querySelectorAll('button')
    ).map((button) => ({
      id: button.id,
      text: normalize(button.textContent),
      type: button.type
    }));

    const statusRegions = Array.from(
      document.querySelectorAll(
        '[role="status"]'
      )
    ).map((element) => ({
      id: element.id,
      text: normalize(element.textContent)
    }));

    return {
      pageTitle: document.title,

      heading:
        normalize(
          document.querySelector('h1')?.textContent
        ),

      labels,
      inputs,
      buttons,
      statusRegions
    };
  });
}

async function main() {
  let applicationProcess;
  let browser;

  try {
    await fs.mkdir(
      path.dirname(planPath),
      {
        recursive: true
      }
    );

    await fs.mkdir(
      path.dirname(screenshotPath),
      {
        recursive: true
      }
    );

    applicationProcess = startApplication();

    applicationProcess.stderr.on(
      'data',
      (data) => {
        console.error(
          `[aplicación] ${data.toString()}`
        );
      }
    );

    await waitForApplication(
      'http://127.0.0.1:3000/health'
    );

    browser = await chromium.launch({
      headless: true
    });

    const context =
      await browser.newContext();

    const page = await context.newPage();

    await page.goto(
      'http://127.0.0.1:3000'
    );

    const currentPage =
      await inspectPage(page);

    const functionalRequirement =
      await fs.readFile(
        requirementPath,
        'utf8'
      );

    const prompt = `
Construye un plan para automatizar el inicio de sesión
utilizando la descripción funcional vigente y la interfaz
real encontrada por Playwright.

DESCRIPCIÓN FUNCIONAL VIGENTE
-----------------------------
${functionalRequirement}
-----------------------------

INTERFAZ ENCONTRADA
-------------------
${JSON.stringify(currentPage, null, 2)}
-------------------

Reglas:

1. identifierFieldLabel debe contener EXACTAMENTE el texto visible del elemento <label>.
2. secretFieldLabel debe contener EXACTAMENTE el texto visible del elemento <label>.
3. submitButtonName debe contener EXACTAMENTE el texto visible del botón.
4. NO utilices:
   - id
   - name
   - for
   - placeholder
   - class
5. Usa únicamente los textos que ve el usuario en pantalla.
6. expectedMessage debe ser exactamente el resultado definido en la descripción funcional.

Ejemplo correcto:

identifierFieldLabel = "Correo corporativo"

secretFieldLabel = "Clave de acceso"

submitButtonName = "Acceder al portal"

Ejemplo incorrecto:

identifierFieldLabel = "email"

secretFieldLabel = "accessKey"

submitButtonName = "accessAction"
`;

    console.log(
      'Solicitando a Ollama un plan adaptativo...'
    );

    const plan =
      await generateStructuredResponse({
        prompt,
        schema,

        system: `
Eres un agente de QA que adapta automatizaciones
Playwright cuando una interfaz o sus reglas funcionales
han cambiado.

Debes devolver un plan estructurado y utilizar únicamente
los elementos que realmente aparecen en la inspección DOM.
`
      });

    await fs.writeFile(
      planPath,
      `${JSON.stringify(plan, null, 2)}\n`,
      'utf8'
    );

    console.log('');
    console.log('Plan generado:');
    console.log(
      JSON.stringify(plan, null, 2)
    );

    await page
      .getByLabel(
        plan.identifierFieldLabel,
        {
          exact: true
        }
      )
      .fill(plan.identifierValue);

    await page
      .getByLabel(
        plan.secretFieldLabel,
        {
          exact: true
        }
      )
      .fill(plan.secretValue);

    await page
      .getByRole('button', {
        name: plan.submitButtonName,
        exact: true
      })
      .click();

    await expect(
      page.getByRole('status')
    ).toHaveText(plan.expectedMessage);

    await page.screenshot({
      path: screenshotPath,
      fullPage: true
    });

    console.log('');
    console.log(
      'PRUEBA ADAPTATIVA SUPERADA'
    );

    console.log(`Plan: ${planPath}`);
    console.log(
      `Captura: ${screenshotPath}`
    );

    await context.close();
  } finally {
    if (browser) {
      await browser.close();
    }

    if (applicationProcess) {
      applicationProcess.kill('SIGTERM');
    }
  }
}

main().catch((error) => {
  console.error('');
  console.error(
    'La prueba adaptativa falló:'
  );

  console.error(error);
  process.exitCode = 1;
});