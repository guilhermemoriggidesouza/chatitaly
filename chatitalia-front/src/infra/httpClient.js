// Em dev (`npm run dev`) cai no localhost; no build de produção o Vite injeta
// VITE_API_BASE a partir do .env.production (ou da env do serviço de hosting).
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080'

// Token de sessão do Clerk para as rotas protegidas do backend.
// `window.Clerk` é populado pelo ClerkProvider (@clerk/react).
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

// Ingestão do livro no banco vetorial (RAG) — chamar depois de salvar/processar o livro.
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

  if (res.status === 403) throw premiumRequiredError()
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

// Troca o livro do usuário. APAGA todo o progresso atual e recria as lições
// a partir do livro escolhido.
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

// Envia o áudio (WAV) e recebe o texto transcrito.
// `context` = última fala do Don: ajuda a entender o que foi dito.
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

export async function getPushPublicKey() {
  const res = await fetch(`${API_BASE}/push/public-key`)
  if (!res.ok) throw new Error('Notificações indisponíveis.')
  const data = await res.json()
  return data.publicKey
}

export async function savePushSubscription(subscription) {
  const res = await fetch(`${API_BASE}/push/subscribe`, {
    method: 'POST',
    headers: await authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ subscription }),
  })
  if (!res.ok) throw new Error('Não foi possível ativar as notificações.')
}

export async function markTutorialSeen(userId) {
  const res = await fetch(`${API_BASE}/user/${encodeURIComponent(userId)}/tutorial`, {
    method: 'POST',
    headers: await authHeaders(),
  })

  if (!res.ok) throw new Error('Não foi possível salvar o tutorial.')
}

export async function sendChat(payload) {
  const res = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: await authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload)
  })

  if (res.status === 403) throw premiumRequiredError()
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

  // A rota pode responder 200 com corpo vazio quando o usuário ainda não
  // existe no Mongo — não estoura o JSON.parse nesse caso.
  const text = await res.text()
  return text ? JSON.parse(text) : null
}

// Ativa o premium do usuário (página de retorno da assinatura). A API também
// avisa o admin no WhatsApp.
export async function enablePremium(userId) {
  const res = await fetch(`${API_BASE}/user/${encodeURIComponent(userId)}/premium`, {
    method: 'POST',
    headers: await authHeaders(),
  })

  if (!res.ok) {
    throw new Error('Não foi possível ativar a assinatura.')
  }

  return res.json()
}

// Pedido de cancelamento da assinatura, com o motivo. A API avisa o admin.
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

// Erro padrão das rotas premium: a página troca pelo aviso de assinatura.
function premiumRequiredError() {
  const error = new Error('Este recurso é para assinantes.')
  error.code = 'premium_required'
  return error
}

// Configuração do WhatsApp do assinante (celular + envios de verbos/lições).
// `whatsConfig` vem null enquanto ele não configurou nada.
export async function getWhatsConfig() {
  const res = await fetch(`${API_BASE}/whatsapp/config`, { headers: await authHeaders() })

  if (res.status === 403) throw premiumRequiredError()
  if (!res.ok) {
    throw new Error('Não foi possível carregar a configuração do WhatsApp.')
  }

  return res.json()
}

// Teste de envio: a API manda uma mensagem pro celular salvo na configuração.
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

export async function getRoutineConfig() {
  const res = await fetch(`${API_BASE}/routine/config`, { headers: await authHeaders() })

  if (res.status === 403) throw premiumRequiredError()
  if (!res.ok) throw new Error('Não foi possível carregar a configuração da rotina.')

  return res.json()
}

export async function saveRoutineConfig(config) {
  const res = await fetch(`${API_BASE}/routine/config`, {
    method: 'PUT',
    headers: await authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(config),
  })

  if (res.status === 400) throw new Error('Confira as etapas, o número, os dias e o horário.')
  if (res.status === 403) throw premiumRequiredError()
  if (res.status === 409) throw new Error('Este número já está cadastrado em outra conta.')
  if (!res.ok) throw new Error('Não foi possível salvar a configuração.')

  return res.json()
}

export async function getRoutineStatus() {
  const res = await fetch(`${API_BASE}/routine/status`, { headers: await authHeaders() })

  if (res.status === 403) throw premiumRequiredError()
  if (!res.ok) throw new Error('Não foi possível carregar a sua rotina.')

  return res.json()
}

export async function startRoutine() {
  const res = await fetch(`${API_BASE}/routine/today`, { method: 'POST', headers: await authHeaders() })

  if (res.status === 403) throw premiumRequiredError()
  if (res.status === 422) throw new Error('Não há etapas para fazer hoje. Confira a configuração da rotina.')
  if (!res.ok) throw new Error('Não foi possível iniciar a rotina.')

  return res.json()
}

export async function advanceRoutine(index) {
  const res = await fetch(`${API_BASE}/routine/today/advance`, {
    method: 'POST',
    headers: await authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ index }),
  })

  if (res.status === 403) throw premiumRequiredError()
  if (!res.ok) throw new Error('Não foi possível avançar a rotina.')

  return res.json()
}

export async function completeRoutine() {
  const res = await fetch(`${API_BASE}/routine/today/complete`, { method: 'POST', headers: await authHeaders() })

  if (res.status === 403) throw premiumRequiredError()
  if (!res.ok) throw new Error('Não foi possível concluir a rotina.')

  return res.json()
}

// Teste de 1 dia do Don no WhatsApp (público, sem conta). Ao cadastrar, o
// Don já chama a pessoa; `whatsappUrl` abre a conversa com ele.
export async function startWhatsTrial({ phone, name, level, consent }) {
  const res = await fetch(`${API_BASE}/trial`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, name, level, consent }),
  })

  if (res.status === 400) throw new Error('Confira o seu nome e o número com DDD.')
  if (res.status === 409) throw new Error('Este número já usou o dia grátis. Assine para continuar com o Don.')
  if (res.status === 422) throw new Error('Não encontramos WhatsApp neste número. Confira o DDD e o número.')
  if (!res.ok) throw new Error('Não foi possível liberar o teste agora. Tente de novo em alguns minutos.')

  return res.json()
}

// Verbos regulares cadastrados (a conjugação é montada no front).
export async function getVerbs() {
  const res = await fetch(`${API_BASE}/verbs`, { headers: await authHeaders() })

  // A lista de verbos é do plano premium.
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

// Um verbo pelo infinitivo. Rota pública (a página do cartão não exige
// login). Devolve null se o verbo não está cadastrado.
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

export default { API_BASE, generatePresignedUrl, uploadToPresignedUrl, processPdf, processRag, getUserLessons, getLesson, resetLesson, sendChat, getBooks, switchUserBook, transcribeAudio, getVerbs, getVerb, getWhatsConfig, saveWhatsConfig, sendWhatsTest, startWhatsTrial, enablePremium, cancelSubscription }
