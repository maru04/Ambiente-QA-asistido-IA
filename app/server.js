import express from 'express';

const app = express();

const port = Number(process.env.PORT ?? 3000);
const version = process.env.APP_VERSION ?? 'v1';

app.use(express.json());

function sleep(milliseconds) {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

function renderVersion1() {
  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta
    name="viewport"
    content="width=device-width, initial-scale=1.0"
  >
  <title>Portal de acceso V1</title>

  <style>
    body {
      font-family: Arial, sans-serif;
      max-width: 520px;
      margin: 60px auto;
      padding: 24px;
    }

    form {
      display: grid;
      gap: 16px;
      border: 1px solid #ccc;
      padding: 24px;
      border-radius: 8px;
    }

    label {
      font-weight: bold;
    }

    input,
    button {
      box-sizing: border-box;
      width: 100%;
      padding: 12px;
    }

    #status {
      min-height: 24px;
      font-weight: bold;
    }
  </style>
</head>

<body>
  <main>
    <h1>Acceso al sistema</h1>

    <form id="loginForm">
      <div>
        <label for="user">Usuario</label>
        <input
          id="user"
          name="username"
          type="text"
          autocomplete="username"
        >
      </div>

      <div>
        <label for="pass">Contraseña</label>
        <input
          id="pass"
          name="password"
          type="password"
          autocomplete="current-password"
        >
      </div>

      <button id="loginButton" type="submit">
        Ingresar
      </button>

      <p id="status" role="status"></p>
    </form>
  </main>

  <script>
    const form = document.querySelector('#loginForm');
    const status = document.querySelector('#status');

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      status.textContent = 'Procesando...';

      const response = await fetch('/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          username: document.querySelector('#user').value,
          password: document.querySelector('#pass').value
        })
      });

      const result = await response.json();
      status.textContent = result.message;
    });
  </script>
</body>
</html>
`;
}

function renderVersion2() {
  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta
    name="viewport"
    content="width=device-width, initial-scale=1.0"
  >
  <title>Portal de acceso V2</title>

  <style>
    body {
      font-family: Arial, sans-serif;
      max-width: 520px;
      margin: 60px auto;
      padding: 24px;
    }

    .access-panel {
      display: grid;
      gap: 16px;
      border: 1px solid #999;
      padding: 24px;
      border-radius: 8px;
    }

    label {
      font-weight: bold;
    }

    input,
    button {
      box-sizing: border-box;
      width: 100%;
      padding: 12px;
    }

    [role="status"] {
      min-height: 24px;
      font-weight: bold;
    }
  </style>
</head>

<body>
  <main>
    <h1>Portal corporativo</h1>

    <form class="access-panel" id="corporateAccess">
      <div>
        <label for="corporateEmail">Correo corporativo</label>
        <input
          id="corporateEmail"
          name="email"
          type="email"
          autocomplete="username"
        >
      </div>

      <div>
        <label for="accessKey">Clave de acceso</label>
        <input
          id="accessKey"
          name="accessKey"
          type="password"
          autocomplete="current-password"
        >
      </div>

      <button id="accessAction" type="submit">
        Acceder al portal
      </button>

      <div id="accessResult" role="status"></div>
    </form>
  </main>

  <script>
    const form = document.querySelector('#corporateAccess');
    const status = document.querySelector('#accessResult');

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      status.textContent = 'Validando acceso...';

      const response = await fetch('/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: document.querySelector('#corporateEmail').value,
          accessKey: document.querySelector('#accessKey').value
        })
      });

      const result = await response.json();
      status.textContent = result.message;
    });
  </script>
</body>
</html>
`;
}

app.get('/', (request, response) => {
  response
    .type('html')
    .send(version === 'v2' ? renderVersion2() : renderVersion1());
});

app.get('/health', (request, response) => {
  response.json({
    status: 'ok',
    version
  });
});

app.post('/api/login', async (request, response) => {
  // Retardo variable para simular un sistema real y producir
  // comportamiento intermitente en la prueba legada.
  const randomDelay = 200 + Math.floor(Math.random() * 800);

  await sleep(randomDelay);

  if (version === 'v1') {
    const username = request.body.username ?? '';
    const password = request.body.password ?? '';

    if (!username || !password) {
      return response.status(400).json({
        success: false,
        message: 'Usuario y contraseña son obligatorios'
      });
    }

    if (username === 'admin' && password === 'Secreto123') {
      return response.json({
        success: true,
        message: 'Bienvenido, Administrador'
      });
    }

    return response.status(401).json({
      success: false,
      message: 'Credenciales inválidas'
    });
  }

  const email = request.body.email ?? '';
  const accessKey = request.body.accessKey ?? '';

  if (!email || !accessKey) {
    return response.status(400).json({
      success: false,
      message: 'Correo corporativo y clave son obligatorios'
    });
  }

  if (
    email === 'admin@demo.local' &&
    accessKey === 'Secreto456'
  ) {
    return response.json({
      success: true,
      message: 'Sesión iniciada para Administrador'
    });
  }

  return response.status(401).json({
    success: false,
    message: 'Acceso corporativo rechazado'
  });
});

app.listen(port, '0.0.0.0', () => {
  console.log(
    `Aplicación ${version} disponible en http://localhost:${port}`
  );
});