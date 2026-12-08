import {
  getGeminiClient,
  getGeminiModelName,
  isGeminiConfigured,
} from '../config/gemini.js';

const GEMINI_TIMEOUT_MS = 12000;

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'was',
  'were',
  'that',
  'this',
  'from',
  'near',
  'around',
  'have',
  'has',
  'had',
  'lost',
  'found',
  'item',
  'into',
  'inside',
  'very',
  'some',
  'there',
]);

function extractJsonPayload(rawText) {
  if (!rawText) {
    return null;
  }

  const trimmed = String(rawText).trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

function clampScore(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return null;
  }
  return Math.min(100, Math.max(0, Math.round(num)));
}

function tokenizeForScoring(text = '') {
  return Array.from(
    new Set(
      String(text)
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((token) => token.length >= 2 && !STOP_WORDS.has(token))
    )
  );
}

async function runGeminiJsonPrompt(prompt) {
  if (!isGeminiConfigured()) {
    return null;
  }

  const client = getGeminiClient();
  const model = getGeminiModelName();

  const response = await Promise.race([
    client.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    }),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Gemini request timed out')), GEMINI_TIMEOUT_MS)
    ),
  ]);

  const rawText =
    response?.text ||
    response?.candidates?.[0]?.content?.parts?.[0]?.text ||
    '';

  return extractJsonPayload(rawText);
}

function buildMatchPrompt(lostItem, foundItem, signals) {
  return [
    'You are "The Lost & Found Detective", an expert at comparing lost and found item reports.',
    'Analyze the two item reports below and assess how likely they refer to the exact same physical item.',
    '',
    'LOST ITEM:',
    `- Title: ${lostItem.title}`,
    `- Category: ${lostItem.category}`,
    `- Description: ${lostItem.description}`,
    `- Location Lost: ${lostItem.location?.label || 'Not specified'}`,
    `- Date Lost: ${lostItem.occurredAt || 'Not specified'}`,
    '',
    'FOUND ITEM:',
    `- Title: ${foundItem.title}`,
    `- Category: ${foundItem.category}`,
    `- Description: ${foundItem.description}`,
    `- Location Found: ${foundItem.location?.label || 'Not specified'}`,
    `- Date Found: ${foundItem.occurredAt || 'Not specified'}`,
    '',
    `Pre-computed heuristic signals (0-100): text=${signals.semantic}, category=${signals.category}, location=${signals.spatial}, timing=${signals.temporal}.`,
    '',
    'Return ONLY valid JSON with this exact shape:',
    '{"similarityScore": <integer 0-100>, "rationale": "<1 to 3 concise sentences explaining why these items may or may not match>"}',
  ].join('\n');
}

/**
 * Uses Google Gemini to score compatibility (0-100) and explain why a lost item
 * and a found item may match. Never throws or exposes credentials on failure.
 */
export async function analyzeMatchPair(lostItem, foundItem, signals) {
  if (!isGeminiConfigured()) {
    return {
      usedGemini: false,
      aiScore: null,
      rationale: null,
    };
  }

  try {
    const parsed = await runGeminiJsonPrompt(buildMatchPrompt(lostItem, foundItem, signals));
    const aiScore = clampScore(parsed?.similarityScore);
    const rationale =
      typeof parsed?.rationale === 'string' && parsed.rationale.trim()
        ? parsed.rationale.trim().slice(0, 600)
        : null;

    if (aiScore === null || !rationale) {
      return {
        usedGemini: false,
        aiScore: null,
        rationale: null,
      };
    }

    return {
      usedGemini: true,
      aiScore,
      rationale,
    };
  } catch (error) {
    console.warn('[AI Service] Gemini match analysis fallback triggered:', error.message);
    return {
      usedGemini: false,
      aiScore: null,
      rationale: null,
    };
  }
}

function buildFallbackQuestions(lostItem) {
  const categoryLabel = lostItem.category || 'item';
  const occurredLabel = lostItem.occurredAt
    ? new Date(lostItem.occurredAt).toDateString()
    : 'the reported date';

  return [
    {
      questionId: 'q1',
      prompt: `What specific brand, model, or exact item name matches this ${categoryLabel}?`,
      expectedAnswer: `${lostItem.title}. ${lostItem.description}`,
    },
    {
      questionId: 'q2',
      prompt:
        'Describe any distinguishing colors, markings, accessories, cases, or contents on or inside the item.',
      expectedAnswer: lostItem.description,
    },
    {
      questionId: 'q3',
      prompt: 'Where exactly (specific room, landmark, or area) was the item located when found?',
      expectedAnswer: lostItem.location?.label || 'Not specified',
    },
    {
      questionId: 'q4',
      prompt: `Approximately what date or timeframe did this occur relative to ${occurredLabel}?`,
      expectedAnswer: `${occurredLabel} (${lostItem.occurredAt || ''})`,
    },
  ];
}

/**
 * Generates 3-5 blind ownership verification questions based on the original Lost item report.
 * Questions never reveal expected answers in their prompt text.
 */
export async function generateVerificationQuestions(lostItem, foundItem) {
  if (isGeminiConfigured()) {
    try {
      const prompt = [
        'You are "The Lost & Found Detective". Generate 3 to 5 specific ownership verification questions based on the LOST ITEM REPORT below.',
        'The Found item reporter (claimant) will answer these questions to verify the found item matches the lost item.',
        'CRITICAL RULES:',
        '- Questions must NOT reveal or hint at the expected answers.',
        '- Base expected answers strictly on facts present in the LOST ITEM REPORT.',
        '- Ask about distinguishing details, accessories/contents, exact appearance, and location/timing.',
        '',
        'ORIGINAL LOST ITEM REPORT:',
        `- Title: ${lostItem.title}`,
        `- Category: ${lostItem.category}`,
        `- Description: ${lostItem.description}`,
        `- Location Lost: ${lostItem.location?.label || 'Not specified'}`,
        `- Date Lost: ${lostItem.occurredAt || 'Not specified'}`,
        '',
        foundItem
          ? `Context (do not leak): Found item category is "${foundItem.category}".`
          : '',
        '',
        'Return ONLY valid JSON:',
        '{"questions": [{"prompt": "<blind question>", "expectedAnswer": "<concise ground-truth answer from lost item report>"}]}',
      ].join('\n');

      const parsed = await runGeminiJsonPrompt(prompt);
      const rawQuestions = Array.isArray(parsed?.questions) ? parsed.questions : [];
      const sanitized = rawQuestions
        .filter(
          (q) =>
            typeof q?.prompt === 'string' &&
            q.prompt.trim().length >= 8 &&
            typeof q?.expectedAnswer === 'string' &&
            q.expectedAnswer.trim().length >= 2
        )
        .slice(0, 5)
        .map((q, index) => ({
          questionId: `q${index + 1}`,
          prompt: q.prompt.trim().slice(0, 300),
          expectedAnswer: q.expectedAnswer.trim().slice(0, 400),
        }));

      if (sanitized.length >= 3) {
        return {
          usedGemini: true,
          questions: sanitized,
        };
      }
    } catch (error) {
      console.warn('[AI Service] Gemini question generation fallback triggered:', error.message);
    }
  }

  return {
    usedGemini: false,
    questions: buildFallbackQuestions(lostItem),
  };
}

function scoreAnswerFallback(expectedAnswer, submittedResponse) {
  const responseClean = String(submittedResponse || '').trim().toLowerCase();
  const expectedClean = String(expectedAnswer || '').trim().toLowerCase();

  if (!responseClean || responseClean.length < 2) {
    return { score: 0, feedback: 'No meaningful answer provided.' };
  }

  if (expectedClean && (responseClean.includes(expectedClean) || expectedClean.includes(responseClean))) {
    return { score: 90, feedback: 'Strong alignment with the reported item details.' };
  }

  const expectedTokens = tokenizeForScoring(expectedAnswer);
  const responseTokens = tokenizeForScoring(submittedResponse);

  if (expectedTokens.length === 0 || responseTokens.length === 0) {
    return { score: 20, feedback: 'Insufficient verifiable detail provided.' };
  }

  const responseSet = new Set(responseTokens);
  const matched = expectedTokens.filter((token) => responseSet.has(token));
  const recall = matched.length / expectedTokens.length;
  const unionSize = new Set([...expectedTokens, ...responseTokens]).size;
  const jaccard = unionSize > 0 ? matched.length / unionSize : 0;

  const score = Math.min(95, Math.round((0.75 * recall + 0.25 * jaccard) * 100));
  const feedback =
    score >= 70
      ? 'Matches key details from the original report.'
      : score >= 40
        ? 'Partially aligns with the report; requires owner review.'
        : 'Does not match expected details from the original report.';

  return { score, feedback };
}

/**
 * Evaluates claimant answers against stored expected answers using Gemini or
 * deterministic semantic token overlap fallback. Never logs answers.
 */
export async function evaluateVerificationAnswers({ questions, answers }) {
  const answerMap = new Map(
    answers.map((entry) => [entry.questionId, String(entry.response || '').trim()])
  );

  if (isGeminiConfigured()) {
    try {
      const qaPairs = questions.map((q) => ({
        questionId: q.questionId,
        prompt: q.prompt,
        expectedAnswer: q.expectedAnswer,
        submittedAnswer: answerMap.get(q.questionId) || '',
      }));

      const prompt = [
        'You are "The Lost & Found Detective" verifying ownership responses.',
        'Compare each submitted answer semantically against the expected ground truth.',
        'Accept valid synonyms or partial phrasing, but penalize vague, generic, or contradictory answers.',
        '',
        JSON.stringify(qaPairs),
        '',
        'Return ONLY valid JSON:',
        '{"confidenceScore": <integer 0-100>, "summaryReasoning": "<concise 1-2 sentence evaluation without revealing expected answers>", "perQuestionResults": [{"questionId": "q1", "score": <integer 0-100>, "feedback": "<short non-leaking feedback>"}]}',
      ].join('\n');

      const parsed = await runGeminiJsonPrompt(prompt);
      const confidenceScore = clampScore(parsed?.confidenceScore);
      const summaryReasoning =
        typeof parsed?.summaryReasoning === 'string' && parsed.summaryReasoning.trim()
          ? parsed.summaryReasoning.trim().slice(0, 500)
          : null;
      const perQuestion = Array.isArray(parsed?.perQuestionResults)
        ? parsed.perQuestionResults
        : [];

      if (confidenceScore !== null && summaryReasoning && perQuestion.length > 0) {
        return {
          usedGemini: true,
          confidenceScore,
          summaryReasoning,
          perQuestionResults: questions.map((q) => {
            const match = perQuestion.find((r) => r.questionId === q.questionId);
            return {
              questionId: q.questionId,
              score: clampScore(match?.score) ?? 0,
              feedback:
                typeof match?.feedback === 'string' && match.feedback.trim()
                  ? match.feedback.trim().slice(0, 250)
                  : 'Evaluated against report criteria.',
            };
          }),
        };
      }
    } catch (error) {
      console.warn('[AI Service] Gemini verification grading fallback triggered:', error.message);
    }
  }

  const perQuestionResults = questions.map((q) => {
    const submitted = answerMap.get(q.questionId) || '';
    const { score, feedback } = scoreAnswerFallback(q.expectedAnswer, submitted);
    return {
      questionId: q.questionId,
      score,
      feedback,
    };
  });

  const totalScore = perQuestionResults.reduce((sum, item) => sum + item.score, 0);
  const confidenceScore =
    perQuestionResults.length > 0 ? Math.round(totalScore / perQuestionResults.length) : 0;

  const summaryReasoning =
    confidenceScore >= 70
      ? 'Submitted details strongly align with the original lost item report. Pending Lost item owner confirmation.'
      : confidenceScore >= 40
        ? 'Submitted details partially align with the original report and require careful owner review.'
        : 'Submitted details do not sufficiently match the expected item details.';

  return {
    usedGemini: false,
    confidenceScore,
    summaryReasoning,
    perQuestionResults,
  };
}
