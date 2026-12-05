import { LLMService } from '../../infra/llm';
import { Datastore } from '../../infra/mongodb';
import logger from '../../logger';
import { buildErrorSystemPrompt, ErrorAgentSchema, ErrorAgentType } from '../../prompts/error-agent';
import { selectNextTheme } from '../../services/theme-selector';
import { isSameSoundError, isWritingOnlyError, normalizeForSpeech } from '../../utils/spoken-errors';
import { GraphState } from '../build-graph';

// 1º node do grafo: resolve o tema (se faltar) e extrai os erros da última
// mensagem. Separado do plain-node para cada agente ter um job único.
const requestedRepeat = (messages: GraphState['messages']) => {
  const lastDon = [...(messages ?? [])].reverse().find((message: any) => message.role !== 'user') as any;
  const match = String(lastDon?.content ?? '').match(/fale:\s*'([^']+)'/);
  return match ? normalizeForSpeech(match[1]) : '';
};

export function errorNode(llm: LLMService, db: Datastore) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    logger.info({ state }, 'input ErrorNode');

    let current = state.current;

    // Sem tema selecionado: escolhe programaticamente (mesma lógica da tool).
    // Roda aqui pq é o 1º node — o plain-node já recebe o tema resolvido.
    if (!current.themeId && !current.verbPractice) {
      const picked = await selectNextTheme(db, current);
      if (picked?.themeId) {
        current = { ...current, ...picked };
        logger.info({ picked }, 'ErrorNode: theme choosed programatically (select_theme_for_lesson)');
      }
    }

    const repeatTarget = requestedRepeat(state.messages);
    if (repeatTarget && repeatTarget === normalizeForSpeech(state.input ?? '')) {
      logger.info({ repeatTarget }, 'ErrorNode: aluno repetiu a frase pedida, sem erros');
      return { ...state, current, errors: [] };
    }

    try {
      const history = state.messages ?? [];
      const sysPrompt = buildErrorSystemPrompt(current);
      const response = await llm.generatedStructure<ErrorAgentType>(
        sysPrompt,
        state.input!,
        ErrorAgentSchema,
        history,
      );

      logger.info({ llmResponse: response.data, state }, 'output ErrorNode');

      // Descarta erros que são só de escrita (o LLM ainda escapa isso às vezes).
      // Em áudio, descarta também o que SOA igual (o/ho, rezidenza/residenza):
      // é grafia da transcrição, não erro do aluno.
      const rawErrors = response.data?.errors ?? [];
      const isNotStudentError = (error: { original?: string; correction?: string }) =>
        isWritingOnlyError(error) || (current.inputMode === 'audio' && isSameSoundError(error));
      const errors = rawErrors.filter((error) => !isNotStudentError(error));
      if (errors.length !== rawErrors.length) {
        logger.info(
          { removed: rawErrors.filter(isNotStudentError), inputMode: current.inputMode },
          'ErrorNode: erros só de escrita/som igual descartados',
        );
      }

      return { ...state, current, errors };
    } catch (error) {
      logger.error(error);
      return { current };
    }
  };
}
