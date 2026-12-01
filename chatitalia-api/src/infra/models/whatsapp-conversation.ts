export type WhatsMessage = {
    role: 'user' | 'assistant',
    content: string,
    at: string
}

export type WhatsConversation = {
    userId: string,
    dateKey: string,
    messages: WhatsMessage[],
    updatedAt: string
}
