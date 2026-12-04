import logger from '../../logger';
import { Datastore } from '../../infra/mongodb';
import { advanceTheme } from '../../services/advance-theme';
import { selectNextTheme } from '../../services/theme-selector';
import { completeConversationTheme } from '../../services/conversation-themes';
import { GraphState } from '../build-graph';

export function advanceNode(db: Datastore) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    logger.info({ state }, 'input advanceNode');

    try {
      if (state.current.themeKind === 'conversation') {
        await completeConversationTheme(
          db,
          state.current.userId,
          state.current.themeId,
          state.finalConsiderations ?? '',
        );
        return {
          ...state,
          plannerLogic: 'conversation_theme_completed',
          executed: true,
          current: { ...state.current },
          completed: { themeId: state.current.themeId, theme: state.current.theme },
        };
      }
      const advanceResult = await advanceTheme(
        db,
        state.current,
        state.finalConsiderations ?? '',
      );

      if (advanceResult.plannerLogic == "lesson_completed") {
        const result: Partial<GraphState> = {
          ...state,
          plannerLogic: advanceResult.plannerLogic,
          executed: true,
          current: { ...state.current },
          completed: advanceResult.completed,
        };
        return result;
      }
      const nextTheme = await selectNextTheme(db, state.current);

      const result: Partial<GraphState> = {
        ...state,
        plannerLogic: advanceResult.plannerLogic,
        executed: true,
        current: { ...state.current, ...(nextTheme ?? {}) },
        completed: advanceResult.completed,
      };

      logger.info(result, 'advanceNode result');
      return result;
    } catch (error) {
      logger.error(error, 'advanceNode failed, falling back to final_response');
      return { ...state, plannerLogic: 'continue', executed: true };
    }
  };
}
