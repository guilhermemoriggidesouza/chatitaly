import { LLMService } from '../../infra/llm';
import { Datastore } from '../../infra/mongodb';
import logger from '../../logger';
import { buildErrorSystemPrompt, ErrorAgentSchema, ErrorAgentType } from '../../prompts/error-agent';
import { selectNextTheme } from '../../services/theme-selector';
import { isSameSoundError, isWritingOnlyError } from '../../utils/spoken-errors';
import { GraphState } from '../build-graph';

export function errorNode(llm: LLMService, db: Datastore) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    logger.info({ state }, 'input ErrorNode');

    let current = state.current;

    if (!current.themeId) {
      const picked = await selectNextTheme(db, current);
      if (picked?.themeId) {
        current = { ...current, ...picked };
        logger.info({ picked }, 'ErrorNode: theme choosed programatically (select_theme_for_lesson)');
      }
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
