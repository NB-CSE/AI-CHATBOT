import { DocumentItem, FlashcardItem, QuizQuestion, StudyDeck } from '../types/auramind';

export const BUILTIN_STUDY_DECKS: StudyDeck[] = [
  {
    id: 'deck-dsa',
    title: 'DSA & Algorithms',
    topic: 'dsa',
    cards: [
      {
        id: 'dsa-c1',
        front: 'What is the time complexity of Binary Search on a sorted array?',
        back: 'O(log n) — each comparison cuts the remaining search space in half.',
        tag: 'Searching',
      },
      {
        id: 'dsa-c2',
        front: 'When is a Hash Map preferred over an Array?',
        back: 'When you need O(1) average lookup/insert by arbitrary keys (e.g., frequency counts, caching, Two-Sum).',
        tag: 'Hashing',
      },
      {
        id: 'dsa-c3',
        front: 'BFS vs DFS — which uses a Queue and which uses a Stack/Recursion?',
        back: 'BFS uses a Queue (level-by-level, shortest unweighted path); DFS uses a Stack / call stack (depth exploration, topological sort).',
        tag: 'Graphs',
      },
      {
        id: 'dsa-c4',
        front: 'What characterizes a Sliding Window problem?',
        back: 'Finding optimal contiguous subarrays/substrings where pointers expand and shrink monotonically in O(n) time.',
        tag: 'Arrays',
      },
    ],
    questions: [
      {
        id: 'dsa-q1',
        question: 'Which data structure gives O(1) average time for both insert and key lookup?',
        options: ['Binary Search Tree', 'Hash Table', 'Linked List', 'Min Heap'],
        correctIndex: 1,
        explanation: 'A Hash Table computes a hash bucket index in O(1) average time for insert and lookup.',
      },
      {
        id: 'dsa-q2',
        question: 'Which traversal of a Binary Search Tree yields keys in sorted ascending order?',
        options: ['Pre-order', 'Post-order', 'In-order', 'Level-order'],
        correctIndex: 2,
        explanation: 'In-order traversal visits Left -> Node -> Right, producing sorted values in a valid BST.',
      },
      {
        id: 'dsa-q3',
        question: 'What is the worst-case time complexity of Merge Sort?',
        options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'],
        correctIndex: 1,
        explanation: 'Merge Sort always divides the array in half and merges linearly, guaranteeing O(n log n).',
      },
      {
        id: 'dsa-q4',
        question: 'Which algorithm finds shortest paths from a single source in an unweighted graph?',
        options: ['Depth-First Search', 'Breadth-First Search', 'Kruskal’s Algorithm', 'Selection Sort'],
        correctIndex: 1,
        explanation: 'BFS visits nodes in layers of distance from the source, finding shortest unweighted paths first.',
      },
    ],
  },
  {
    id: 'deck-react',
    title: 'React & Modern TypeScript',
    topic: 'react',
    cards: [
      {
        id: 'react-c1',
        front: 'Why should you avoid duplicating props or derivable values inside useState?',
        back: 'Deriving values during render (or via useMemo) prevents stale state sync bugs and reduces re-renders.',
        tag: 'State',
      },
      {
        id: 'react-c2',
        front: 'What does returning a cleanup function from useEffect do?',
        back: 'Runs before the effect re-executes or when the component unmounts — ideal for aborting fetch calls, timers, or listeners.',
        tag: 'Hooks',
      },
      {
        id: 'react-c3',
        front: 'Why is using array index as a React list key problematic for reorderable lists?',
        back: 'Reordering shifts indices, causing React to reuse wrong component DOM/state instead of tracking identity by stable ID.',
        tag: 'Reconciliation',
      },
      {
        id: 'react-c4',
        front: 'How do AbortController signals improve async React effects?',
        back: 'Aborting in-flight requests on cleanup prevents race conditions and memory leaks after unmount.',
        tag: 'Async',
      },
    ],
    questions: [
      {
        id: 'react-q1',
        question: 'Which React hook is best for memoizing an expensive derived computation across renders?',
        options: ['useEffect', 'useRef', 'useMemo', 'useLayoutEffect'],
        correctIndex: 2,
        explanation: 'useMemo caches the return value of a pure computation until one of its dependencies changes.',
      },
      {
        id: 'react-q2',
        question: 'Which HTTP error behavior is true about native fetch() in JavaScript?',
        options: [
          'fetch rejects automatically on 404 and 500 statuses',
          'fetch resolves on HTTP 404/500 unless response.ok is checked',
          'fetch returns parsed JSON directly without calling .json()',
          'fetch cancels automatically after 100ms',
        ],
        correctIndex: 1,
        explanation: 'fetch() only rejects on network/abort errors; always check response.ok for HTTP 4xx/5xx.',
      },
      {
        id: 'react-q3',
        question: 'When should React.lazy() + Suspense be used?',
        options: [
          'For storing form field values',
          'To code-split heavy modals or panels so the initial JS bundle stays small',
          'To replace CSS media queries',
          'To bypass TypeScript checks',
        ],
        correctIndex: 1,
        explanation: 'React.lazy defers downloading secondary panels/modals until a user actually opens them.',
      },
    ],
  },
  {
    id: 'deck-ai',
    title: 'AI & Machine Learning',
    topic: 'ai',
    cards: [
      {
        id: 'ai-c1',
        front: 'What is Retrieval-Augmented Generation (RAG)?',
        back: 'Fetching relevant trusted chunks from a Knowledge Base or documents first, then injecting them into the LLM context to ground answers.',
        tag: 'Architecture',
      },
      {
        id: 'ai-c2',
        front: 'What does Temperature control when sampling from an LLM?',
        back: 'Lower values (0.1–0.3) make outputs focused and deterministic; higher values (0.7–1.2) increase creativity and diversity.',
        tag: 'Inference',
      },
      {
        id: 'ai-c3',
        front: 'Why are Attention mechanisms important in Transformers?',
        back: 'Self-attention lets every token weigh relationships with all other tokens in parallel, capturing long-range context.',
        tag: 'Deep Learning',
      },
    ],
    questions: [
      {
        id: 'ai-q1',
        question: 'What problem does RAG primarily reduce in LLM applications?',
        options: [
          'Monitor refresh rate lag',
          'Hallucinations and missing up-to-date private context',
          'CSS layout overflow',
          'Git merge conflicts',
        ],
        correctIndex: 1,
        explanation: 'RAG grounds answers in retrieved documents/KB entries, reducing hallucinations on custom facts.',
      },
      {
        id: 'ai-q2',
        question: 'Which temperature range is ideal for factual coding or structured JSON extraction?',
        options: ['0.0 to 0.3', '1.4 to 2.0', '5.0', 'Negative temperature'],
        correctIndex: 0,
        explanation: 'Low temperatures concentrate probability mass on top likely tokens for consistent factual output.',
      },
    ],
  },
  {
    id: 'deck-sql',
    title: 'SQL & Databases',
    topic: 'sql',
    cards: [
      {
        id: 'sql-c1',
        front: 'Difference between INNER JOIN and LEFT JOIN?',
        back: 'INNER JOIN returns only rows matching in both tables; LEFT JOIN keeps all left rows and fills NULL for non-matching right rows.',
        tag: 'Joins',
      },
      {
        id: 'sql-c2',
        front: 'When should you add a database index?',
        back: 'On high-cardinality columns frequently used in WHERE filters, JOIN keys, and ORDER BY clauses — trading write overhead for faster reads.',
        tag: 'Performance',
      },
    ],
    questions: [
      {
        id: 'sql-q1',
        question: 'Which clause filters grouped aggregate results AFTER GROUP BY?',
        options: ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'],
        correctIndex: 1,
        explanation: 'WHERE filters rows before grouping; HAVING filters groups after aggregate functions run.',
      },
      {
        id: 'sql-q2',
        question: 'Which SQL function safely replaces NULL with a fallback value like 0?',
        options: ['COALESCE()', 'DISTINCT()', 'COUNT()', 'GROUP()'],
        correctIndex: 0,
        explanation: 'COALESCE(expr, fallback) returns the first non-null argument cleanly across SQL engines.',
      },
    ],
  },
];

export function matchStudyDeck(topicQuery: string): StudyDeck {
  const lower = topicQuery.trim().toLowerCase();
  const hit = BUILTIN_STUDY_DECKS.find(
    (d) =>
      lower.includes(d.topic) ||
      d.title.toLowerCase().includes(lower) ||
      d.cards.some((c) => lower.includes(c.tag.toLowerCase())),
  );
  return hit ?? BUILTIN_STUDY_DECKS[0];
}

export function buildStudyDeckFromDocument(doc: DocumentItem): StudyDeck {
  const sentences = doc.textContent
    .split(/\r?\n|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 24 && s.length <= 240);

  const uniqueTerms = Array.from(
    new Set(
      (doc.textContent.match(/\b[A-Za-z][A-Za-z0-9_-]{4,18}\b/g) ?? []).filter(
        (w) => !/^(about|these|those|their|which|where|there|could|would|should|using)$/i.test(w),
      ),
    ),
  );

  const cards: FlashcardItem[] = sentences.slice(0, 6).map((sentence, idx) => {
    const keyword =
      uniqueTerms.find((t) => sentence.toLowerCase().includes(t.toLowerCase())) ??
      `Key Concept ${idx + 1}`;
    return {
      id: `doc-card-${doc.id}-${idx}`,
      front: `What does "${doc.name}" highlight about **${keyword}**?`,
      back: sentence,
      tag: doc.name,
    };
  });

  if (cards.length === 0) {
    cards.push({
      id: `doc-card-${doc.id}-fallback`,
      front: `Core overview of ${doc.name}`,
      back: doc.textContent.slice(0, 220) || 'Document uploaded cleanly.',
      tag: doc.name,
    });
  }

  const questions: QuizQuestion[] = sentences.slice(0, 4).map((sentence, idx) => {
    const answerWord =
      uniqueTerms.find((t) => sentence.includes(t) && t.length >= 5) ??
      uniqueTerms[idx % Math.max(uniqueTerms.length, 1)] ??
      'concept';
    const masked = sentence.replace(answerWord, '______');
    const distractors = uniqueTerms
      .filter((t) => t.toLowerCase() !== answerWord.toLowerCase())
      .slice(idx, idx + 3);

    while (distractors.length < 3) {
      const fillers = ['architecture', 'workflow', 'parameter', 'protocol', 'module'];
      const candidate = fillers[distractors.length % fillers.length];
      if (!distractors.includes(candidate)) distractors.push(candidate);
      else break;
    }

    const options = [answerWord, ...distractors.slice(0, 3)];
    // Deterministic shuffle per question index so correct answer rotates across options
    const shift = idx % options.length;
    const rotated = [...options.slice(shift), ...options.slice(0, shift)];
    const correctIndex = rotated.indexOf(answerWord);

    return {
      id: `doc-quiz-${doc.id}-${idx}`,
      question: masked !== sentence ? `Complete from ${doc.name}: "${masked}"` : `Which key term appears in ${doc.name}?`,
      options: rotated,
      correctIndex,
      explanation: `Source excerpt: "${sentence}"`,
    };
  });

  return {
    id: `deck-doc-${doc.id}`,
    title: `Study: ${doc.name}`,
    topic: doc.name,
    cards,
    questions: questions.length > 0 ? questions : BUILTIN_STUDY_DECKS[0].questions,
  };
}
