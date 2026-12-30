const quizFiles = {
  "english-level": "data/english-level.json"
};

const levelDescriptions = {
  A1: "مستخدم مبتدئ يستطيع فهم وتقديم المعلومات البسيطة.",
  A2: "مستخدم ابتدائي يستطيع التعامل مع مواقف يومية مألوفة.",
  B1: "مستخدم مستقل يستطيع فهم واستخدام اللغة في معظم المواقف.",
  B2: "مستخدم مستقل متقدم قادر على مناقشة موضوعات معقدة نسبيًا.",
  C1: "مستخدم متقدم قادر على استخدام اللغة بمرونة ودقة.",
  C2: "مستخدم قريب من مستوى المتحدث المتمكن."
};

let quiz = null;
let testLength = 20;
let remainingQuestions = [];
let userAnswers = new Map();
let estimatedDifficulty = 2.5;
let questionHistory = [];
let currentHistoryIndex = -1;

function showQuizMessage(message) {
  const status = document.querySelector("[data-quiz-status]");
  if (!status) return;

  status.innerHTML = "";
  const messageElement = document.createElement("p");
  messageElement.textContent = message;
  status.appendChild(messageElement);
}

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
  }
  return result;
}

function calculateCEFRLevel() {
  const answered = quiz.questions.filter((question) => userAnswers.has(question.id));
  const totalWeight = answered.reduce((sum, question) => sum + question.weight, 0);
  const earnedWeight = answered.reduce((sum, question) =>
    sum + (userAnswers.get(question.id) === question.correctAnswer ? question.weight : 0), 0);
  const accuracy = totalWeight ? (earnedWeight / totalWeight) * 100 : 0;
  const rules = quiz.scoring.rules[`${answered.length >= 30 ? 30 : 20}_questions`];
  const range = rules.find((item) => accuracy >= item.minAccuracy && accuracy <= item.maxAccuracy);
  let baseLevel = range ? range.level : "A1";

  const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];
  let cappedIndex = levels.indexOf(baseLevel);

  while (cappedIndex > 0) {
    const targetLevel = levels[cappedIndex];
    const levelItems = answered.filter((question) => question.level === targetLevel);
    const correctCount = levelItems.filter((question) =>
      userAnswers.get(question.id) === question.correctAnswer).length;

    if (levelItems.length > 0 && correctCount / levelItems.length >= 0.5) break;
    cappedIndex--;
  }

  return {
    level: levels[cappedIndex],
    accuracy: Number(accuracy.toFixed(2)),
    answeredCount: answered.length
  };
}

function selectNextQuestion() {
  const candidates = remainingQuestions.filter((question) =>
    testLength === 30 || question.level !== "C2");

  if (!candidates.length) return null;

  const closest = [...candidates].sort((first, second) =>
    Math.abs(first.difficulty - estimatedDifficulty) -
    Math.abs(second.difficulty - estimatedDifficulty))[0];

  remainingQuestions = remainingQuestions.filter((question) => question.id !== closest.id);
  return closest;
}

function renderQuestion() {
  if (userAnswers.size >= testLength) {
    renderResult();
    return;
  }

  const question = selectNextQuestion();
  if (!question) {
    renderResult();
    return;
  }

  questionHistory.push(question);
  currentHistoryIndex = questionHistory.length - 1;
  renderHistoryQuestion();
}

function renderHistoryQuestion() {
  const question = questionHistory[currentHistoryIndex];
  if (!question) return;

  const questionElement = document.querySelector("[data-quiz-question]");
  const progressElement = document.querySelector("[data-quiz-progress]");
  const progressBar = document.querySelector("[data-quiz-progress-bar]");
  const counter = document.querySelector("[data-quiz-counter]");
  const text = document.querySelector("[data-question-text]");
  const optionsContainer = document.querySelector("[data-question-options]");

  progressElement.hidden = false;
  questionElement.hidden = false;
  const answeredCount = Math.min(userAnswers.size, testLength);
  counter.textContent = `السؤال ${Math.min(currentHistoryIndex + 1, testLength)} من ${testLength}`;
  progressBar.style.width = `${(answeredCount / testLength) * 100}%`;
  text.textContent = question.question;
  optionsContainer.replaceChildren();

  shuffle(question.options).forEach((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "quiz-option";
    button.textContent = option;
    button.addEventListener("click", () => answerQuestion(question, option), { once: true });
    if (userAnswers.get(question.id) === option) button.classList.add("quiz-option--selected");
    optionsContainer.appendChild(button);
  });

  const previousButton = document.querySelector("[data-previous]");
  previousButton.disabled = currentHistoryIndex === 0;
}

function answerQuestion(question, selectedAnswer) {
  document.querySelectorAll(".quiz-option").forEach((button) => {
    button.disabled = true;
  });

  userAnswers.set(question.id, selectedAnswer);

  if (selectedAnswer === question.correctAnswer) {
    estimatedDifficulty = Math.min(6, estimatedDifficulty + 0.35);
  } else {
    estimatedDifficulty = Math.max(1, estimatedDifficulty - 0.25);
  }

  if (currentHistoryIndex < questionHistory.length - 1) {
    currentHistoryIndex++;
    renderHistoryQuestion();
  } else {
    renderQuestion();
  }
}

function skipQuestion() {
  const question = questionHistory[currentHistoryIndex];
  if (!question) return;
  userAnswers.set(question.id, null);

  if (currentHistoryIndex < questionHistory.length - 1) {
    currentHistoryIndex++;
    renderHistoryQuestion();
  } else {
    renderQuestion();
  }
}

function previousQuestion() {
  if (currentHistoryIndex <= 0) return;
  currentHistoryIndex--;
  renderHistoryQuestion();
}

function renderResult() {
  const questionElement = document.querySelector("[data-quiz-question]");
  const progressElement = document.querySelector("[data-quiz-progress]");
  const resultElement = document.querySelector("[data-quiz-result]");
  const result = calculateCEFRLevel();

  questionElement.hidden = true;
  progressElement.hidden = true;
  resultElement.hidden = false;
  document.querySelector("[data-result-level]").textContent = result.level;
  document.querySelector("[data-result-description]").textContent = levelDescriptions[result.level];
  document.querySelector("[data-result-accuracy]").textContent = `${result.accuracy}%`;
  document.querySelector("[data-result-count]").textContent = `${result.answeredCount} / ${testLength}`;

  // Clear the answer key as soon as the test is complete.
  quiz = null;
  userAnswers.clear();
}

async function loadQuiz() {
  const quizId = new URLSearchParams(window.location.search).get("id");
  const quizFile = quizFiles[quizId];
  if (!quizFile) {
    showQuizMessage("لم يتم العثور على هذا الاختبار.");
    return;
  }

  try {
    const response = await fetch(quizFile);
    if (!response.ok) throw new Error(`Quiz data request failed: ${response.status}`);

    quiz = await response.json();
    const title = document.querySelector("[data-quiz-title]");
    const description = document.querySelector("[data-quiz-description]");
    if (title) title.textContent = quiz.title;
    if (description) description.textContent = quiz.description;

    if (!Array.isArray(quiz.questions) || !quiz.questions.length) {
      showQuizMessage("لا توجد أسئلة متاحة حاليًا.");
    }
  } catch (error) {
    console.error("Unable to load quiz data.", error);
    showQuizMessage("تعذر تحميل بيانات الاختبار.");
  }
}

document.querySelectorAll("[data-test-length]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!quiz) return;

    testLength = Number(button.dataset.testLength);
    remainingQuestions = shuffle(
      quiz.questions.filter((question) =>
        testLength === 30 || question.level !== "C2")
    );
    userAnswers = new Map();
    estimatedDifficulty = testLength === 30 ? 2.6 : 2.4;
    questionHistory = [];
    currentHistoryIndex = -1;

    document.querySelector("[data-quiz-intro]").hidden = true;
    renderQuestion();
  });
});

document.querySelector("[data-restart]").addEventListener("click", () => {
  window.location.reload();
});

document.querySelector("[data-skip]").addEventListener("click", skipQuestion);
document.querySelector("[data-previous]").addEventListener("click", previousQuestion);

loadQuiz();
