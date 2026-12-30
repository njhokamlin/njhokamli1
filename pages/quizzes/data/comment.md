/*
 * ============================================================================
 * ENGLISH LEVEL TEST — SCORING, DIFFICULTY & WEIGHTING LOGIC
 * ============================================================================
 *
 * 1. DIFFICULTY SCALE (1.0 – 6.0):
 *    - Calibrates granular item complexity within each CEFR band:
 *      • A1: 1.0 – 1.4
 *      • A2: 1.7 – 2.2
 *      • B1: 2.4 – 3.0
 *      • B2: 3.2 – 3.9
 *      • C1: 4.3 – 4.9
 *      • C2: 5.4 – 6.0 (available only in the 30-question full mode)
 *
 * 2. QUESTION WEIGHTING (weight):
 *    - Higher-level items carry higher point weights to prevent basic items
 *      from inflating the overall score.
 *    - Weighted Accuracy Formula:
 *      weightedAccuracy = (earnedWeight / totalAnsweredWeight) * 100
 *
 * 3. ADAPTIVE LENGTH HANDLING (20 vs. 30 QUESTIONS):
 *    - Questions 1–20 form a balanced standalone assessment (A1 to C1).
 *      In 20-question mode, the maximum achievable level is capped at C1
 *      because C2 items appear exclusively in questions 28–30.
 *    - Questions 21–30 act as a high-precision calibration layer to separate
 *      B2, C1, and C2 proficiency.
 *
 * 4. LEVEL CAP GUARDRAIL (RECOMMENDED IMPLEMENTATION):
 *    - To prevent false-positive placement (e.g., answering all A1–B1 items
 *      correctly by guessing a few higher items without real mastery),
 *      enforce a mastery threshold per CEFR band:
 *      -> A candidate should only be awarded level L if they answered at
 *         least 50% of the questions in level L (and below) correctly.
 *
 * 5. REFERENCE EVALUATION FUNCTION (JS/TS):
 *
 *    function calculateCEFRLevel(questions, userAnswers) {
 *      const answered = questions.filter(q => userAnswers[q.id] !== undefined);
 *      const totalWeight = answered.reduce((sum, q) => sum + q.weight, 0);
 *      const earnedWeight = answered.reduce(
 *        (sum, q) => sum + (userAnswers[q.id] === q.correctAnswer ? q.weight : 0),
 *        0
 *      );
 *
 *      const accuracy = totalWeight > 0 ? (earnedWeight / totalWeight) * 100 : 0;
 *      const isFullTest = answered.length >= 30;
 *
 *      // Determine base level from weighted accuracy thresholds
 *      let baseLevel = "A1";
 *      if (isFullTest) {
 *        if (accuracy >= 92) baseLevel = "C2";
 *        else if (accuracy >= 79) baseLevel = "C1";
 *        else if (accuracy >= 64) baseLevel = "B2";
 *        else if (accuracy >= 46) baseLevel = "B1";
 *        else if (accuracy >= 28) baseLevel = "A2";
 *      } else {
 *        if (accuracy >= 84) baseLevel = "C1";
 *        else if (accuracy >= 67) baseLevel = "B2";
 *        else if (accuracy >= 49) baseLevel = "B1";
 *        else if (accuracy >= 30) baseLevel = "A2";
 *      }
 *
 *      // Apply per-band 50% mastery cap to prevent score inflation
 *      const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];
 *      let cappedIndex = levels.indexOf(baseLevel);
 *
 *      while (cappedIndex > 0) {
 *        const targetLevel = levels[cappedIndex];
 *        const levelItems = answered.filter(q => q.level === targetLevel);
 *        const correctCount = levelItems.filter(
 *          q => userAnswers[q.id] === q.correctAnswer
 *        ).length;
 *
 *        if (levelItems.length > 0 && correctCount / levelItems.length >= 0.5) {
 *          break;
 *        }
 *        cappedIndex--;
 *      }
 *
 *      return {
 *        level: levels[cappedIndex],
 *        weightedAccuracy: Number(accuracy.toFixed(2)),
 *        answeredCount: answered.length
 *      };
 *    }
 * ============================================================================
 */
