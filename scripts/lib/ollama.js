const defaultOllamaUrl =
  'http://host.docker.internal:11434';

//const defaultModel = 'qwen3:8b';
const defaultModel = 'llama3.2:1b ';

export async function generateStructuredResponse({
  prompt,
  schema,
  system = 'Responde únicamente con datos válidos.',
  temperature = 0
}) {
  const ollamaUrl =
    process.env.OLLAMA_URL ?? defaultOllamaUrl;

  const model =
    process.env.OLLAMA_MODEL ?? defaultModel;

  const response = await fetch(
    `${ollamaUrl}/api/generate`,
    {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json'
      },

      body: JSON.stringify({
        model,
        system,
        prompt,
        stream: false,
        think: false,
        format: schema,

        options: {
          temperature
        }
      })
    }
  );

  if (!response.ok) {
    const errorBody = await response.text();

    throw new Error(
      `Ollama respondió ${response.status}: ${errorBody}`
    );
  }

  const result = await response.json();

  if (!result.response) {
    throw new Error(
      'Ollama no regresó contenido en la propiedad response.'
    );
  }

  try {
    return JSON.parse(result.response);
  } catch (error) {
    throw new Error(
      `Ollama regresó JSON inválido: ${result.response}`,
      {
        cause: error
      }
    );
  }
}
