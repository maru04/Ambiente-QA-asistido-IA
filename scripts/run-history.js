import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';

const root = process.cwd();

const outputPath = path.join(
  root,
  'history',
  'legacy-history.json'
);

const rawOutputPath = path.join(
  root,
  'history',
  'legacy-playwright-report.json'
);

function runCommand(command, args, environment) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,

      env: {
        ...process.env,
        ...environment
      },

      stdio: [
        'ignore',
        'pipe',
        'pipe'
      ]
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    child.on('error', reject);

    child.on('close', (exitCode) => {
      resolve({
        exitCode,
        stdout,
        stderr
      });
    });
  });
}

function collectResults(suites, results = []) {
  for (const suite of suites ?? []) {
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        for (const result of test.results ?? []) {
          results.push({
            title: spec.title,
            status: result.status,
            duration: result.duration ?? 0,

            error:
              result.error?.message ??
              result.errors?.[0]?.message ??
              null
          });
        }
      }
    }

    collectResults(
      suite.suites,
      results
    );
  }

  return results;
}

async function main() {
  await fs.mkdir(
    path.dirname(outputPath),
    {
      recursive: true
    }
  );

  console.log(
    'Ejecutando 12 repeticiones de la prueba legada...'
  );

  const execution = await runCommand(
    'npx',
    [
      'playwright',
      'test',
      'tests/legacy/login-legacy.spec.js',
      '--repeat-each=12',
      '--workers=1',
      '--reporter=json'
    ],
    {
      APP_VERSION: 'v1'
    }
  );

  if (!execution.stdout.trim()) {
    console.error(execution.stderr);

    throw new Error(
      'Playwright no produjo un reporte JSON.'
    );
  }

  let report;

  try {
    report = JSON.parse(execution.stdout);
  } catch (error) {
    console.error(execution.stdout);
    console.error(execution.stderr);

    throw new Error(
      'No fue posible interpretar el reporte de Playwright.',
      {
        cause: error
      }
    );
  }

  const results = collectResults(report.suites);

  const passed = results.filter(
    (result) => result.status === 'passed'
  ).length;

  const failed = results.filter(
    (result) => result.status !== 'passed'
  ).length;

  const averageDuration =
    results.length === 0
      ? 0
      : Math.round(
          results.reduce(
            (total, result) => total + result.duration,
            0
          ) / results.length
        );

  const summary = {
    generatedAt: new Date().toISOString(),
    totalExecutions: results.length,
    passed,
    failed,
    failureRate:
      results.length === 0
        ? 0
        : Number(
            (
              (failed / results.length) *
              100
            ).toFixed(2)
          ),
    averageDurationMilliseconds: averageDuration,
    executions: results
  };

  await fs.writeFile(
    rawOutputPath,
    `${JSON.stringify(report, null, 2)}\n`,
    'utf8'
  );

  await fs.writeFile(
    outputPath,
    `${JSON.stringify(summary, null, 2)}\n`,
    'utf8'
  );

  console.log('');
  console.log('Historial creado.');
  console.log(`Ejecuciones: ${summary.totalExecutions}`);
  console.log(`Exitosas: ${summary.passed}`);
  console.log(`Fallidas: ${summary.failed}`);
  console.log(`Tasa de fallos: ${summary.failureRate}%`);
  console.log(`Archivo: ${outputPath}`);

  // El comando Playwright puede terminar con código 1 porque
  // deliberadamente esperamos fallos. No se propaga ese código.
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});