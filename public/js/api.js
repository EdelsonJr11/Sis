export async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({ ok: false, message: 'Resposta invalida do servidor.' }));

  if (!response.ok || data.ok === false) {
    throw new Error(data.message || `Erro HTTP ${response.status}`);
  }

  return data;
}
