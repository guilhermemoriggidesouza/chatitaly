import { LLMService } from '../../infra/llm';
import logger from '../../logger';
import {
  buildConversationalSystemPrompt,
  ConversationalAgentSchema,
  ConversationalAgentType,
  ConversationalRepeatSchema,
  ConversationalRepeatType,
  isRepeatMode,
} from '../../prompts/conversational-agent';
import { joinSentences } from '../../prompts/language-mix';
import { getThemeContent } from '../../services/lesson-content';
import { GraphState } from '../build-graph';

export function conversationalNode(llm: LLMService) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    logger.info({ state }, 'input ConversationalNode');

    
    const themeChanged =
      state.plannerLogic === 'theme_completed' ||
      state.plannerLogic === 'lesson_completed' ||
      Boolean(state.completed?.themeId && state.completed.themeId !== state.current?.themeId);

    const previousTheme = themeChanged ? state.completed?.theme ?? '' : '';
    const history = themeChanged ? [] : state.messages ?? [];

    const themeContent = await getThemeContent(state.current.themeId, state.current.lessonId);

    const sysPrompt = buildConversationalSystemPrompt(
      state.errors ?? [],
      state.finalConsiderations ?? '',
      state.current,
      state.input ?? '',
      themeContent,
      previousTheme,
    );
    if (isRepeatMode(state.current.level, state.errors)) {
      const response = await llm.generatedStructure<ConversationalRepeatType>(
        sysPrompt,
        state.input!,
        ConversationalRepeatSchema,
        history,
      );
      const { response: text = '', spoken = '', repeat = '' } = response.data ?? {};
      const sentence = repeat.trim().replace(/^['"«“]+|['"»”.!?]+$/g, '').trim();
      if (!sentence) return { finalResponse: { response: text, spoken } };
      return {
        finalResponse: {
          response: `${text.trim()}\n\nAgora é a sua vez, fale: '${sentence}'`,
          spoken: joinSentences(spoken || text, `Adesso tocca a te, ripeti: '${sentence}'`),
        },
      };
    }

    const response = await llm.generatedStructure<ConversationalAgentType>(
      sysPrompt,
      state.input!,
      ConversationalAgentSchema,
      history,
    );

    return { finalResponse: { ...response.data! } };
  };
}
