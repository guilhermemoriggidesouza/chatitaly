const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080'

async function authHeaders(extra = {}) {
  let token
  try {
    token = await window.Clerk?.session?.getToken?.()
  } catch {
    token = undefined
  }

  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

export async function generatePresignedUrl(filename) {
  const res = await fetch(`${API_BASE}/upload/presigned`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename })
  })

  if (!res.ok) {
    throw new Error('Falha ao gerar presigned URL')
  }

  return res.json()
}

export async function uploadToPresignedUrl(presignedUrl, file, onProgress) {
  try {
    const response = await fetch(presignedUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: file
    })

    if (!response.ok) {
      throw new Error(`Upload falhou com status ${response.status}`)
    }

    try {
      return await response.json()
    } catch (e) {
      return { message: 'Upload concluído' }
    }
  } catch (error) {
    throw new Error(`Erro ao fazer upload: ${error.message}`)
  }
}

export async function processPdf(fileUri, level = 'a1', theme = 'general', userId = 'system') {
  const res = await fetch(`${API_BASE}/pdf/process`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileUri, level, theme, userId, maxPages: 20 })
  })

  if (!res.ok) {
    throw new Error(`Falha ao processar PDF: ${res.statusText}`)
  }

  return res.json()
}

export async function processRag(fileUri, bookId) {
  const res = await fetch(`${API_BASE}/rag/process`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileUri, bookId })
  })

  if (!res.ok) {
    throw new Error(`Falha ao processar RAG: ${res.statusText}`)
  }

  return res.json()
}

export async function getUserLessons() {
  const res = await fetch(`${API_BASE}/user/lessons`, { headers: await authHeaders() })

  if (!res.ok) {
    throw new Error(`Falha ao buscar lições: ${res.statusText}`)
  }

  return res.json()
}

export async function getLesson(lessonId) {
  const res = await fetch(`${API_BASE}/pdf/lessons/${encodeURIComponent(lessonId)}`, {
    headers: await authHeaders(),
  })

  if (!res.ok) {
    throw new Error(`Falha ao carregar a lição: ${res.statusText}`)
  }

  return res.json()
}

export async function resetLesson(userId, lessonId) {
  const res = await fetch(
    `${API_BASE}/user/${encodeURIComponent(userId)}/lessons/${encodeURIComponent(lessonId)}/reset`,
    { method: 'POST', headers: await authHeaders() }
  )

  if (!res.ok) {
    throw new Error(`Falha ao refazer lição: ${res.statusText}`)
  }

  return res.json()
}

export async function getBooks() {
  const res = await fetch(`${API_BASE}/books`, { headers: await authHeaders() })

  if (!res.ok) {
    throw new Error(`Falha ao buscar livros: ${res.statusText}`)
  }

  return res.json()
}

export async function switchUserBook(userId, bookId) {
  const res = await fetch(`${API_BASE}/user/${encodeURIComponent(userId)}/book`, {
    method: 'POST',
    headers: await authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ bookId }),
  })

  if (!res.ok) {
    throw new Error(`Falha ao trocar de livro: ${res.statusText}`)
  }

  return res.json()
}

export async function transcribeAudio(wavBlob, context = '') {
  const query = context ? `?context=${encodeURIComponent(context.slice(0, 600))}` : ''
  const res = await fetch(`${API_BASE}/transcribe${query}`, {
    method: 'POST',
    headers: await authHeaders({ 'Content-Type': 'audio/wav' }),
    body: wavBlob,
  })

  if (!res.ok) {
    throw new Error(`Falha na transcrição: ${res.statusText}`)
  }

  const data = await res.json()
  return (data.text || '').trim()
}

export async function sendChat(payload) {
  const res = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: await authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload)
  })

  if (!res.ok) {
    throw new Error('Erro na requisição de chat')
  }

  return res.json()
}

export async function getUser(userId) {
  const res = await fetch(`${API_BASE}/user/${encodeURIComponent(userId)}`, {
    headers: await authHeaders(),
  })

  if (res.status === 404) {
    return null
  }
  if (!res.ok) {
    throw new Error('Erro na requisição de user')
  }

  const text = await res.text()
  return text ? JSON.parse(text) : null
}

export async function saveOnboarding(userId, payload) {
  const res = await fetch(`${API_BASE}/user/${encodeURIComponent(userId)}/onboarding`, {
    method: 'PUT',
    headers: await authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  })

  if (res.status === 400) throw new Error('Confira o número com DDD e os motivos marcados.')
  if (res.status === 409) throw new Error('Este número já está cadastrado em outra conta.')
  if (res.status === 422) throw new Error('Não encontramos WhatsApp neste número. Confira o DDD e o número.')
  if (!res.ok) throw new Error('Não foi possível salvar. Tente de novo.')

  return res.json()
}

export async function markTutorialSeen(userId) {
  const res = await fetch(`${API_BASE}/user/${encodeURIComponent(userId)}/tutorial`, {
    method: 'POST',
    headers: await authHeaders(),
  })

  if (!res.ok) throw new Error('Não foi possível salvar o tutorial.')
}

export async function enablePremium(userId) {
  const res = await fetch(`${API_BASE}/user/${encodeURIComponent(userId)}/premium`, {
    method: 'POST',
    headers: await authHeaders(),
  })

  if (!res.ok) {
    throw new Error('Não foi possível registrar a assinatura.')
  }

  return res.json()
}

export async function cancelSubscription(userId, { reason, comment }) {
  const res = await fetch(`${API_BASE}/user/${encodeURIComponent(userId)}/premium/cancel`, {
    method: 'POST',
    headers: await authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ reason, comment }),
  })

  if (!res.ok) {
    throw new Error('Não foi possível cancelar a assinatura. Tente de novo.')
  }

  return res.json()
}

function premiumRequiredError() {
  const error = new Error('Este recurso é para assinantes.')
  error.code = 'premium_required'
  return error
}

export async function getWhatsConfig() {
  const res = await fetch(`${API_BASE}/whatsapp/config`, { headers: await authHeaders() })

  if (res.status === 403) throw premiumRequiredError()
  if (!res.ok) {
    throw new Error('Não foi possível carregar a configuração do WhatsApp.')
  }

  return res.json()
}

export async function sendWhatsTest() {
  const res = await fetch(`${API_BASE}/whatsapp/config/test`, {
    method: 'POST',
    headers: await authHeaders(),
  })

  if (res.status === 400) throw new Error('Salve o seu número antes de testar.')
  if (res.status === 403) throw premiumRequiredError()
  if (res.status === 429) throw new Error('Espere um minuto antes de testar de novo.')
  if (!res.ok) throw new Error('Não foi possível enviar o teste.')

  return res.json()
}

export async function saveWhatsConfig(config) {
  const res = await fetch(`${API_BASE}/whatsapp/config`, {
    method: 'PUT',
    headers: await authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(config),
  })

  if (res.status === 400) {
    throw new Error('Confira o número, os dias e o horário.')
  }
  if (res.status === 403) throw premiumRequiredError()
  if (res.status === 409) {
    throw new Error('Este número já está cadastrado em outra conta.')
  }
  if (!res.ok) {
    throw new Error('Não foi possível salvar a configuração.')
  }

  return res.json()
}

export async function getVerbs() {
  const res = await fetch(`${API_BASE}/verbs`, { headers: await authHeaders() })

  if (res.status === 403) {
    const error = new Error('A lista de verbos faz parte do plano premium.')
    error.code = 'premium_required'
    throw error
  }
  if (!res.ok) {
    throw new Error('Não foi possível carregar os verbos.')
  }

  return res.json()
}

export async function getVerb(infinitive) {
  const res = await fetch(`${API_BASE}/verbs/${encodeURIComponent(infinitive)}`)

  if (res.status === 404) {
    return null
  }
  if (!res.ok) {
    throw new Error('Não foi possível carregar o verbo.')
  }

  return res.json()
}

export default { API_BASE, generatePresignedUrl, uploadToPresignedUrl, processPdf, processRag, getUserLessons, getLesson, resetLesson, sendChat, getBooks, switchUserBook, transcribeAudio, getVerbs, getVerb, getWhatsConfig, saveWhatsConfig, sendWhatsTest, saveOnboarding, markTutorialSeen, enablePremium, cancelSubscription }
