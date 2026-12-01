import logger from '../../logger';
import { MIN_USER_MESSAGES_TO_ADVANCE } from '../../prompts/plain-agent';
import { GraphState } from '../build-graph';

export function routeNode() {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    const hasTheme = Boolean(state.current.themeId && state.current.lessonId);
    const history = state.messages ?? [];
    const userMessagesOnTheme = history.filter((message) => message.role === 'user').length;

    let entryRoute: 'answer' | 'conversational' | 'plain';
    if (!hasTheme) {
      entryRoute = 'answer';
    } else if (userMessagesOnTheme >= MIN_USER_MESSAGES_TO_ADVANCE) {
      entryRoute = 'plain';
    } else {
      entryRoute = 'conversational';
    }

    logger.info({ hasTheme, userMessagesOnTheme, entryRoute }, 'RouteNode: decisão programática');

    return { entryRoute };
  };
}
