import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Flame,
  GraduationCap,
  Layers,
  Plus,
  RotateCcw,
  Shuffle,
  XCircle,
} from 'lucide-react';
import { loadState, saveState } from '../services/storage';
import { buildStudyDeckFromDocument, BUILTIN_STUDY_DECKS, matchStudyDeck } from '../services/studyService';
import { DocumentItem, FlashcardItem, StudyDeck } from '../types/auramind';

interface StudyStudioViewProps {
  documents: DocumentItem[];
  onAskInChat?: (prompt: string) => void;
  studyLaunch?: { topic?: string; mode?: 'flashcards' | 'quiz'; nonce: number } | null;
  resetSignal?: number;
}

type StudyTab = 'flashcards' | 'quiz';

export function StudyStudioView({ documents, onAskInChat, studyLaunch, resetSignal }: StudyStudioViewProps) {
  const docDecks = useMemo(
    () => documents.map((doc) => buildStudyDeckFromDocument(doc)),
    [documents],
  );
  const allDecks: StudyDeck[] = useMemo(
    () => [...docDecks, ...BUILTIN_STUDY_DECKS],
    [docDecks],
  );

  const [selectedDeckId, setSelectedDeckId] = useState<string>(allDecks[0].id);
  const activeDeck = allDecks.find((d) => d.id === selectedDeckId) ?? allDecks[0];

  const [mode, setMode] = useState<StudyTab>('flashcards');
  const [customCards, setCustomCards] = useState<FlashcardItem[]>(() =>
    loadState('customFlashcards', []),
  );
  const [masteredIds, setMasteredIds] = useState<string[]>(() =>
    loadState('masteredCards', []),
  );
  const [bestScore, setBestScore] = useState<number>(() => loadState('bestQuizScore', 0));

  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [shuffledOrder, setShuffledOrder] = useState<number[] | null>(null);
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const lastLaunchNonceRef = useRef<number | null>(null);

  // Quiz state
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const deckCards = useMemo(() => {
    const base =
      activeDeck.id === BUILTIN_STUDY_DECKS[0].id
        ? [...customCards, ...activeDeck.cards]
        : activeDeck.cards;
    if (!shuffledOrder || shuffledOrder.length !== base.length) return base;
    return shuffledOrder.map((idx) => base[idx]).filter(Boolean);
  }, [activeDeck, customCards, shuffledOrder]);

  const safeCardIndex = deckCards.length > 0 ? Math.min(cardIndex, deckCards.length - 1) : 0;
  const currentCard = deckCards[safeCardIndex] ?? null;
  const masteredInDeck = deckCards.filter((c) => masteredIds.includes(c.id)).length;

  const selectDeck = (deckId: string) => {
    setSelectedDeckId(deckId);
    setCardIndex(0);
    setFlipped(false);
    setShuffledOrder(null);
    setQIndex(0);
    setSelectedOption(null);
    setScore(0);
    setStreak(0);
    setQuizDone(false);
  };

  const toggleMastered = (cardId: string, mastered: boolean) => {
    const next = mastered
      ? Array.from(new Set([...masteredIds, cardId]))
      : masteredIds.filter((id) => id !== cardId);
    setMasteredIds(next);
    saveState('masteredCards', next);
    setFlipped(false);
    setCardIndex((i) => (i + 1) % Math.max(deckCards.length, 1));
  };

  const handleShuffle = () => {
    const indices = deckCards.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    setShuffledOrder(indices);
    setCardIndex(0);
    setFlipped(false);
  };

  const addCustomCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;
    const nextCard: FlashcardItem = {
      id: `custom-${crypto.randomUUID().slice(0, 8)}`,
      front: newFront.trim(),
      back: newBack.trim(),
      tag: 'Personal',
    };
    const next = [nextCard, ...customCards];
    setCustomCards(next);
    saveState('customFlashcards', next);
    setSelectedDeckId(BUILTIN_STUDY_DECKS[0].id);
    setShuffledOrder(null);
    setCardIndex(0);
    setFlipped(false);
    setNewFront('');
    setNewBack('');
  };

  const currentQuestion = activeDeck.questions[qIndex] ?? activeDeck.questions[0];

  const handleAnswerOption = (optIndex: number) => {
    if (selectedOption !== null || !currentQuestion) return;
    setSelectedOption(optIndex);
    if (optIndex === currentQuestion.correctIndex) {
      const nextScore = score + 1;
      setScore(nextScore);
      setStreak((s) => s + 1);
      if (nextScore > bestScore) {
        setBestScore(nextScore);
        saveState('bestQuizScore', nextScore);
      }
    } else {
      setStreak(0);
    }
  };

  const nextQuizStep = () => {
    if (qIndex + 1 >= activeDeck.questions.length) {
      setQuizDone(true);
    } else {
      setQIndex((i) => i + 1);
      setSelectedOption(null);
    }
  };

  const resetQuiz = () => {
    setQIndex(0);
    setSelectedOption(null);
    setScore(0);
    setStreak(0);
    setQuizDone(false);
  };

  useEffect(() => {
    if (!resetSignal) return;
    setCustomCards([]);
    setMasteredIds([]);
    setBestScore(0);
    setCardIndex(0);
    setFlipped(false);
    setShuffledOrder(null);
    resetQuiz();
  }, [resetSignal]);

  useEffect(() => {
    if (!studyLaunch || lastLaunchNonceRef.current === studyLaunch.nonce) return;
    lastLaunchNonceRef.current = studyLaunch.nonce;
    if (studyLaunch.topic) {
      const matchedDocDeck = docDecks.find((d) =>
        d.title.toLowerCase().includes(studyLaunch.topic!.toLowerCase()),
      );
      const nextDeckId = matchedDocDeck?.id ?? matchStudyDeck(studyLaunch.topic).id;
      selectDeck(nextDeckId);
    } else if (docDecks.length > 0) {
      selectDeck(docDecks[0].id);
    }
    if (studyLaunch.mode) {
      setMode(studyLaunch.mode);
    }
  }, [studyLaunch, docDecks]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <GraduationCap size={20} color="var(--accent-text)" /> Study & Quiz Studio
          </h1>
          <p className="page-subtitle">
            Interactive flashcards, instant document-to-quiz synthesis, and scored practice battles.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <span className="badge badge-success">
            <Award size={12} /> Best Score: {bestScore}
          </span>
          {streak > 1 && (
            <span className="badge badge-accent">
              <Flame size={12} /> {streak}x Streak
            </span>
          )}
        </div>
      </div>

      <div className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <select
            aria-label="Select study deck"
            className="select"
            style={{ flex: 1, minWidth: 180 }}
            value={activeDeck.id}
            onChange={(e) => selectDeck(e.target.value)}
          >
            {allDecks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title} ({d.cards.length} cards · {d.questions.length} Qs)
              </option>
            ))}
          </select>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'flashcards' ? 'btn-primary' : ''}`}
              onClick={() => setMode('flashcards')}
            >
              <Layers size={13} /> Flashcards
            </button>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'quiz' ? 'btn-primary' : ''}`}
              onClick={() => setMode('quiz')}
            >
              <BookOpen size={13} /> Quiz Battle
            </button>
          </div>
        </div>
      </div>

      {mode === 'flashcards' ? (
        <>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8 }}>
              <span className="badge">
                Card {deckCards.length ? safeCardIndex + 1 : 0} / {deckCards.length} ·{' '}
                {masteredInDeck} mastered
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="btn btn-sm" onClick={handleShuffle}>
                  <Shuffle size={13} /> Shuffle
                </button>
                {onAskInChat && currentCard && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() =>
                      onAskInChat(`Explain this study question with an example: ${currentCard.front}`)
                    }
                  >
                    Deep Dive
                  </button>
                )}
              </div>
            </div>

            {currentCard && (
              <button
                type="button"
                className={`study-flashcard ${flipped ? 'flipped' : ''}`}
                onClick={() => setFlipped((f) => !f)}
              >
                <span className="badge badge-accent" style={{ alignSelf: 'flex-start' }}>
                  {flipped ? 'Answer' : `Prompt · ${currentCard.tag}`}
                </span>
                <div className="study-flashcard-text">
                  {flipped ? currentCard.back : currentCard.front}
                </div>
                <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                  Click card to flip {flipped ? 'back to prompt' : 'for answer'}
                </span>
              </button>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, gap: 8, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setFlipped(false);
                    setCardIndex((i) => (i - 1 + deckCards.length) % Math.max(deckCards.length, 1));
                  }}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setFlipped(false);
                    setCardIndex((i) => (i + 1) % Math.max(deckCards.length, 1));
                  }}
                >
                  Next
                </button>
              </div>
              {currentCard && (
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => toggleMastered(currentCard.id, false)}
                  >
                    Review Again
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => toggleMastered(currentCard.id, true)}
                  >
                    <CheckCircle2 size={13} /> Got It
                  </button>
                </div>
              )}
            </div>
          </div>

          <form className="card" onSubmit={addCustomCard}>
            <h4 style={{ margin: '0 0 10px' }}>Add Personal Flashcard</h4>
            <div className="field">
              <label htmlFor="fc-front">Question / Front</label>
              <input
                id="fc-front"
                className="input"
                value={newFront}
                onChange={(e) => setNewFront(e.target.value)}
                placeholder="e.g. What is memoization in DP?"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="fc-back">Answer / Back</label>
              <input
                id="fc-back"
                className="input"
                value={newBack}
                onChange={(e) => setNewBack(e.target.value)}
                placeholder="e.g. Caching subproblem results top-down to avoid recomputation."
                required
              />
            </div>
            <button type="submit" className="btn btn-sm btn-primary">
              <Plus size={13} /> Add Flashcard
            </button>
          </form>
        </>
      ) : (
        <div className="card">
          {quizDone ? (
            <div style={{ textAlign: 'center', padding: '16px 8px', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
              <Award size={36} color="var(--accent)" />
              <h3 style={{ margin: 0 }}>
                Quiz Complete: {score} / {activeDeck.questions.length}
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
                {score === activeDeck.questions.length
                  ? 'Perfect score! You nailed every concept in this deck.'
                  : 'Solid effort — review missed explanations and retake to beat your streak!'}
              </p>
              <button type="button" className="btn btn-primary" onClick={resetQuiz}>
                <RotateCcw size={14} /> Retake Quiz
              </button>
            </div>
          ) : currentQuestion ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="badge">
                  Question {qIndex + 1} / {activeDeck.questions.length}
                </span>
                <span className="badge badge-accent">Score: {score}</span>
              </div>

              <div style={{ fontWeight: 700, fontSize: 15 }}>{currentQuestion.question}</div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {currentQuestion.options.map((opt, idx) => {
                  const answered = selectedOption !== null;
                  const isCorrect = idx === currentQuestion.correctIndex;
                  const isPicked = idx === selectedOption;
                  let cls = 'quiz-option';
                  if (answered && isCorrect) cls += ' correct';
                  else if (answered && isPicked && !isCorrect) cls += ' wrong';

                  return (
                    <button
                      key={idx}
                      type="button"
                      className={cls}
                      disabled={answered}
                      onClick={() => handleAnswerOption(idx)}
                    >
                      <span style={{ fontWeight: 700, minWidth: 20 }}>
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      <span style={{ flex: 1, textAlign: 'left' }}>{opt}</span>
                      {answered && isCorrect && <CheckCircle2 size={16} color="var(--success)" />}
                      {answered && isPicked && !isCorrect && <XCircle size={16} color="var(--danger)" />}
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div className="status-banner success" style={{ marginBottom: 0, flexDirection: 'column', alignItems: 'flex-start' }}>
                  <div>{currentQuestion.explanation}</div>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    style={{ marginTop: 6 }}
                    onClick={nextQuizStep}
                  >
                    {qIndex + 1 >= activeDeck.questions.length ? 'Finish Quiz' : 'Next Question'}
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
