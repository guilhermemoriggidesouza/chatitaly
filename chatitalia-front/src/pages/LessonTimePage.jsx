import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useRoutineStore } from "../stores/routineStore";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  getBooks,
  getLesson,
  getUserLessons,
  resetLesson,
  switchUserBook,
  markTutorialSeen,
} from "../infra/httpClient";
import { useMessageStore } from "../stores/messageStore";
import { startThemeConversation } from "../services/conversation";
import { useUserStore } from "../stores/userStore";
import LessonTutorial from "../components/LessonTutorial";
import LessonSummaryModal from "../components/LessonSummaryModal";
import PremiumDialog from "../components/PremiumDialog";
import LoadingSpinner from "../components/LoadingSpinner";

const toMarkdownBold = (text) =>
  (text || "").replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1**$2**");

function LessonTimePage() {
  const [lessons, setLessons] = useState([]);
  const [selectedLessonId, setSelectedLessonId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isStartingLesson, setIsStartingLesson] = useState(false);
  const [startingThemeId, setStartingThemeId] = useState(null);
  const [openThemeId, setOpenThemeId] = useState(null);
  const [showSummary, setShowSummary] = useState(false);
  const [isResettingLesson, setIsResettingLesson] = useState(false);
  const [loadingContentId, setLoadingContentId] = useState(null);
  const [books, setBooks] = useState([]);
  const [lessonsBookId, setLessonsBookId] = useState(null);
  const [switchingBookId, setSwitchingBookId] = useState(null);
  const user = useUserStore((state) => state.user);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const routineThemeId = useRoutineStore((state) => {
    const screen = state.playerOpen
      ? state.today?.screens?.[state.viewIndex ?? state.today?.index]
      : null;
    return screen?.type === "lesson" ? screen.themeId : "";
  });
  const readingInRoutine = Boolean(routineThemeId);
  const [error, setError] = useState(null);
  const contentRef = useRef(null);
  const [tutorialRequested, setTutorialRequested] = useState(false);
  const [premiumDialog, setPremiumDialog] = useState(null);
  const setTutorialSeen = useUserStore((state) => state.setTutorialSeen);

  // Busca o markdown de uma lição sob demanda (a lista não traz `lessonContent`).
  const loadLessonContent = async (lessonId, sourceList) => {
    if (!lessonId) return;

    const list = sourceList || lessons;
    const existing = list.find((lesson) => lesson.lessonId === lessonId);
    if (!existing || existing.lessonContent) return;

    try {
      setLoadingContentId(lessonId);
      const fullLesson = await getLesson(lessonId);
      setLessons((previous) =>
        previous.map((lesson) =>
          lesson.lessonId === lessonId ? { ...lesson, ...fullLesson } : lesson,
        ),
      );
    } catch (contentError) {
      if (contentError.code === "premium_required")
        return setPremiumDialog("locked");
      setError(
        contentError.message ||
          "Não foi possível carregar o conteúdo do capítulo.",
      );
    } finally {
      setLoadingContentId((current) => (current === lessonId ? null : current));
    }
  };

  // Enquanto uma lição está iniciando / sendo refeita / trocando de livro,
  // a navegação pela lista de lições fica bloqueada.
  const busy =
    isStartingLesson || isResettingLesson || Boolean(switchingBookId);

  const selectLesson = (lessonId) => {
    if (busy) return;
    if (lessons.find((lesson) => lesson.lessonId === lessonId)?.locked) {
      setPremiumDialog("locked");
      return;
    }

    setSelectedLessonId(lessonId);
    setOpenThemeId(null);
    setShowSummary(false);
    loadLessonContent(lessonId);

    // Volta o conteúdo para o topo e, no layout empilhado (mobile/tablet),
    // rola a página até a lição escolhida.
    const content = contentRef.current;
    if (!content) return;
    content.scrollTop = 0;
    if (window.matchMedia("(max-width: 980px)").matches) {
      content.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const selectedLesson = useMemo(
    () =>
      lessons.find((lesson) => lesson.lessonId === selectedLessonId) || null,
    [lessons, selectedLessonId],
  );

  const switchBook = async (book) => {
    // Já é o livro atual, ou não há usuário, ou já está trocando: ignora.
    if (!user?.userId || switchingBookId || book.bookId === lessonsBookId)
      return;

    // O progresso de cada nível fica salvo: dá pra trocar e voltar sem perder nada.
    try {
      setSwitchingBookId(book.bookId);
      setError(null);
      await switchUserBook(user.userId, book.bookId);
      setSelectedLessonId(null);
      await loadLessons();
    } catch (switchError) {
      setError(switchError.message || "Não foi possível trocar de livro.");
    } finally {
      setSwitchingBookId(null);
    }
  };

  const nextThemeId = selectedLesson
    ? (selectedLesson.themesRemaining?.[0] || selectedLesson.themes?.[0])
        ?.themeId || null
    : null;
  const expandedThemeId = openThemeId === null ? nextThemeId : openThemeId;
  const doneThemeIds = new Set(
    (selectedLesson?.themesDone || []).map((theme) => theme.themeId),
  );

  const talkAboutTheme = async (theme) => {
    if (!selectedLesson || !theme) return;

    try {
      setIsStartingLesson(true);
      setStartingThemeId(theme.themeId);
      await startThemeConversation({
        user,
        lessonId: selectedLessonId,
        lessonTitle: selectedLesson.title,
        themeId: theme.themeId,
        theme: theme.theme,
      });
      navigate("/your-time");
    } catch (chatError) {
      if (chatError.code === "premium_required") {
        useMessageStore.getState().clearMessages();
        setPremiumDialog("locked");
        return;
      }
      setError(
        chatError.message ||
          "Não foi possível iniciar a conversa sobre a lição.",
      );
    } finally {
      setIsStartingLesson(false);
      setStartingThemeId(null);
    }
  };

  const loadLessons = async () => {
    if (!user?.userId) return;

    setLoading(true);
    setError(null);
    try {
      const response = await getUserLessons();
      const nextLessons = response.lessons || [];
      setLessonsBookId(response.bookId || null);

      // `?lessonId=...` (ex.: vindo de uma lição recém concluída) tem prioridade na seleção.
      const paramLessonId = searchParams.get("lessonId");
      const openLessons = nextLessons.filter((lesson) => !lesson.locked);
      const paramMatches =
        paramLessonId &&
        openLessons.some((lesson) => lesson.lessonId === paramLessonId);

      const nextSelectedId = paramMatches
        ? paramLessonId
        : openLessons.some((lesson) => lesson.lessonId === selectedLessonId)
          ? selectedLessonId
          : openLessons[0]?.lessonId || null;

      setLessons(nextLessons);
      setSelectedLessonId(nextSelectedId);

      if (nextSelectedId) loadLessonContent(nextSelectedId, nextLessons);

      const completedLesson =
        paramMatches &&
        openLessons.find((lesson) => lesson.lessonId === paramLessonId);
      if (completedLesson?.done && nextLessons.some((lesson) => lesson.locked))
        setPremiumDialog("completed");

      // Consome o query param depois de aplicar, para não travar a navegação seguinte.
      if (paramLessonId) {
        setSearchParams(
          (current) => {
            current.delete("lessonId");
            return current;
          },
          { replace: true },
        );
      }
    } catch (loadError) {
      setLessons([]);
      setSelectedLessonId(null);
      setError(loadError.message || "Não foi possível carregar os capítulos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Carrega assim que o usuário estiver disponível (traz o progresso: considerações finais).
    if (user?.userId) loadLessons();
  }, [user?.userId]);

  const paramThemeId = searchParams.get("themeId");
  useEffect(() => {
    if (!paramThemeId || loading || !lessons.length) return undefined;
    const timer = setTimeout(() => {
      const lesson = lessons.find(
        (item) =>
          !item.locked &&
          (item.themes || []).some((theme) => theme.themeId === paramThemeId),
      );
      if (lesson) {
        setSelectedLessonId(lesson.lessonId);
        setOpenThemeId(paramThemeId);
        setShowSummary(false);
        setTimeout(() => {
          document
            .querySelector(`[aria-controls="lesson-topic-${paramThemeId}"]`)
            ?.closest("li")
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 200);
      }
      setSearchParams(
        (current) => {
          current.delete("themeId");
          current.delete("lessonId");
          return current;
        },
        { replace: true },
      );
    }, 0);
    return () => clearTimeout(timer);
  }, [paramThemeId, loading, lessons, setSearchParams]);

  useEffect(() => {
    // Livros disponíveis para os botões de nível (sempre até 3).
    if (!user?.userId) return;
    getBooks()
      .then((data) => setBooks(data.books || []))
      .catch(() => setBooks([]));
  }, [user?.userId]);

  const tutorialOpen =
    lessons.length > 0 &&
    books.length > 0 &&
    Boolean(selectedLesson) &&
    (tutorialRequested || !user.tutorialSeen);

  const closeTutorial = () => {
    setTutorialRequested(false);
    if (user.tutorialSeen) return;
    setTutorialSeen();
    markTutorialSeen(user.userId).catch(() => {});
  };

  const redoLesson = async () => {
    if (!selectedLesson || !user?.userId) return;

    try {
      setIsResettingLesson(true);
      setError(null);
      await resetLesson(user.userId, selectedLesson.lessonId);
      await loadLessons();
    } catch (resetError) {
      setError(resetError.message || "Não foi possível refazer o capítulo.");
    } finally {
      setIsResettingLesson(false);
    }
  };

  return (
    <main className={`lesson-library ${readingInRoutine ? "is-routine" : ""}`}>
      {tutorialOpen && <LessonTutorial onClose={closeTutorial} />}
      {premiumDialog && (
        <PremiumDialog
          title={
            premiumDialog === "completed"
              ? "Parabéns! Você concluiu o primeiro capítulo."
              : "Esse capítulo é do Premium"
          }
          onClose={() => setPremiumDialog(null)}
        >
          {premiumDialog === "completed"
            ? "Continue no Premium: todos os capítulos de todos os níveis, conversa livre com o Don e prática no WhatsApp."
            : "O primeiro capítulo de cada nível é grátis. Com o Premium, você libera todos os outros. O seu progresso continua salvo."}
        </PremiumDialog>
      )}
      {!readingInRoutine && (
        <aside className="lesson-sidebar" aria-label="Lista de capítulos">
          <div className="lesson-sidebar-header">
            <span className="lesson-badge">Biblioteca</span>
            <h1>Seus capítulos</h1>
            <p>
              {loading
                ? "Carregando seus capítulos..."
                : "Escolha um capítulo para estudar."}
            </p>
            <button
              type="button"
              className="lesson-help-button"
              onClick={() => setTutorialRequested(true)}
            >
              Como funciona
            </button>

            {books.length > 0 && (
              <div
                className="lesson-level-filter"
                role="group"
                aria-label="Trocar de livro por nível"
              >
                <span className="lesson-level-filter-label">Níveis</span>
                <div className="lesson-level-buttons">
                  {books.map((book) => {
                    const isCurrent = book.bookId === lessonsBookId;
                    const isSwitching = switchingBookId === book.bookId;
                    return (
                      <button
                        type="button"
                        key={book.bookId}
                        className={`lesson-level-button ${isCurrent ? "is-active" : ""}`}
                        onClick={() => switchBook(book)}
                        disabled={isCurrent || busy}
                        aria-pressed={isCurrent}
                      >
                        {isSwitching ? "Trocando..." : book.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="lesson-list" aria-live="polite">
            {lessons.map((lesson, index) => (
              <button
                type="button"
                key={lesson.lessonId}
                className={`lesson-list-item ${lesson.lessonId === selectedLessonId ? "is-selected" : ""} ${lesson.finalConsiderations ? "is-done" : ""} ${lesson.locked ? "is-locked" : ""}`}
                onClick={() => selectLesson(lesson.lessonId)}
                disabled={busy}
              >
                <span className="lesson-number">
                  {lesson.finalConsiderations
                    ? "✓"
                    : String(index + 1).padStart(2, "0")}
                </span>
                <span className="lesson-list-copy">
                  <strong>{lesson.title}</strong>
                  <small>
                    {lesson.finalConsiderations
                      ? "CONCLUÍDO"
                      : lesson.level?.toUpperCase() || "CAPÍTULO"}
                  </small>
                </span>
                {lesson.locked && (
                  <svg
                    className="lesson-lock"
                    viewBox="0 0 24 24"
                    role="img"
                    aria-label="Premium"
                  >
                    <path d="M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5z" />
                  </svg>
                )}
              </button>
            ))}
            {loading && !lessons.length && (
              <p className="lesson-loading">
                <LoadingSpinner size={18} color="currentColor" />
                Carregando seus capítulos...
              </p>
            )}
            {!loading && !lessons.length && !error && (
              <p className="lesson-empty">Nenhum capítulo encontrado.</p>
            )}
          </div>
        </aside>
      )}

      <section className="lesson-content" aria-live="polite" ref={contentRef}>
        {error && <p className="lesson-error">{error}</p>}
        {loading && !selectedLesson && (
          <div className="lesson-content-loading">
            <LoadingSpinner size={36} stroke={3} color="currentColor" />
            <p>Carregando seus capítulos...</p>
          </div>
        )}
        {!loading && !selectedLesson && !error && (
          <div className="lesson-content-empty">
            <span className="lesson-content-kicker">Hora do capítulo</span>
            <h2>Selecione um capítulo para começar.</h2>
            <p>Escolha um capítulo na lateral.</p>
          </div>
        )}
        {selectedLesson && (
          <article className="markdown-lesson">
            {selectedLesson.finalConsiderations && !readingInRoutine && (
              <div className="lesson-action-bar">
                <button
                  type="button"
                  className="lesson-chat-button lesson-redo-button"
                  onClick={redoLesson}
                  disabled={isResettingLesson}
                >
                  {isResettingLesson ? "Limpando..." : "Refazer capítulo"}
                </button>
              </div>
            )}
            <span className="lesson-content-kicker">
              {selectedLesson.level?.toUpperCase() || "CAPÍTULO"}
            </span>
            <h2 className="lesson-topics-title">{selectedLesson.title}</h2>

            {selectedLesson.finalConsiderations && (
              <section className="lesson-final-considerations">
                <span className="lesson-content-kicker">
                  Considerações finais
                </span>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {selectedLesson.finalConsiderations}
                </ReactMarkdown>
              </section>
            )}

            {selectedLesson.themes?.length > 0 ? (
              <>
                <p className="lesson-topics-progress">
                  {selectedLesson.themesDoneCount}/{selectedLesson.themesTotal}{" "}
                  lições conversadas
                </p>
                <ol className="lesson-topics">
                  {selectedLesson.themes.map((theme, index) => {
                    if (readingInRoutine && theme.themeId !== routineThemeId)
                      return null;
                    const isOpen = theme.themeId === expandedThemeId;
                    const isDone = doneThemeIds.has(theme.themeId);
                    const panelId = `lesson-topic-${theme.themeId}`;
                    return (
                      <li
                        key={theme.themeId}
                        className={`lesson-topic ${isOpen ? "is-open" : ""} ${isDone ? "is-done" : ""}`}
                      >
                        <button
                          type="button"
                          className="lesson-topic-head"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() =>
                            setOpenThemeId(isOpen ? "" : theme.themeId)
                          }
                        >
                          <span
                            className="lesson-topic-index"
                            aria-hidden="true"
                          >
                            {isDone ? "✓" : String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="lesson-topic-name" lang="it">
                            {theme.theme}
                          </span>
                          {isDone && (
                            <span className="lesson-topic-done">
                              Conversada
                            </span>
                          )}
                          <svg
                            className="lesson-topic-chevron"
                            viewBox="0 0 24 24"
                            width="20"
                            height="20"
                            aria-hidden="true"
                          >
                            <path
                              d="M6 9l6 6 6-6"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                        {isOpen && (
                          <div className="lesson-topic-body" id={panelId}>
                            {theme.description ? (
                              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {toMarkdownBold(theme.description)}
                              </ReactMarkdown>
                            ) : (
                              <p className="lesson-pending">
                                Descrição em preparação.
                              </p>
                            )}
                            {!readingInRoutine && (
                              <button
                                type="button"
                                className="lesson-chat-button lesson-topic-chat"
                                onClick={() => talkAboutTheme(theme)}
                                disabled={busy}
                              >
                                {startingThemeId === theme.themeId
                                  ? "Iniciando..."
                                  : "Conversar sobre a lição"}
                              </button>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </>
            ) : (
              <p className="lesson-pending">
                Este capítulo ainda está sendo preparado.
              </p>
            )}

            <button
              type="button"
              className="lesson-summary-button"
              onClick={() => {
                setShowSummary(true);
                loadLessonContent(selectedLesson.lessonId);
              }}
            >
              Resumo do capítulo
            </button>
          </article>
        )}
        <LessonSummaryModal
          open={showSummary}
          title={selectedLesson?.title || ""}
          content={selectedLesson?.lessonContent || ""}
          loading={loadingContentId === selectedLesson?.lessonId}
          onClose={() => setShowSummary(false)}
        />
      </section>
    </main>
  );
}

export default LessonTimePage;
