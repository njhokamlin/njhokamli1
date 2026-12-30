const quizCategories = [
  "اختبار شامل",
  "رياضيات",
  "فيزياء",
  "كيمياء",
  "علوم المهندس",
  "معلوماتية"
];

function createSemesterQuizzes(semesterName) {
  return quizCategories.map((category) => ({
    title: `${category} - ${semesterName}`,
    description: `تدرب على أسئلة ${category} الخاصة بـ${semesterName} وتحقق من إجاباتك.`,
    link: "#",
    label: "قريبًا",
    questions: "مستقبليًا",
    duration: "قريبًا"
  }));
}

const quizSections = [
  {
    id: "general",
    number: "G",
    title: "General",
    description: "اختبارات عامة لتنمية مهاراتك خارج المواد الدراسية.",
    items: [{
      title: "English Level Test",
      description: "اختبر مستواك في اللغة الإنجليزية وتعرّف على مهاراتك الحالية.",
      link: "quiz.html?id=english-level",
      label: "ابدأ الاختبار",
      questions: "20 أو 30 سؤالًا",
      duration: "تجريبي"
    }]
  },
  { id: "semester-1", number: "S1", title: "الفصل الدراسي الأول", description: "اختبارات الفصل الأول.", items: createSemesterQuizzes("الفصل الأول") },
  { id: "semester-2", number: "S2", title: "الفصل الدراسي الثاني", description: "اختبارات الفصل الثاني.", items: createSemesterQuizzes("الفصل الثاني") },
  { id: "semester-3", number: "S3", title: "الفصل الدراسي الثالث", description: "اختبارات الفصل الثالث.", items: createSemesterQuizzes("الفصل الثالث") },
  { id: "semester-4", number: "S4", title: "الفصل الدراسي الرابع", description: "اختبارات الفصل الرابع.", items: createSemesterQuizzes("الفصل الرابع") },
  { id: "semester-5", number: "S5", title: "الفصل الدراسي الخامس", description: "اختبارات الفصل الخامس.", items: createSemesterQuizzes("الفصل الخامس") },
  { id: "semester-6", number: "S6", title: "الفصل الدراسي السادس", description: "اختبارات الفصل السادس.", items: createSemesterQuizzes("الفصل السادس") }
];

function createQuizCard(item) {
  const card = document.createElement("article");
  card.className = "resource-card";

  const icon = document.createElement("div");
  icon.className = "resource-card__icon";
  icon.textContent = "QUIZ";

  const meta = document.createElement("div");
  meta.className = "quiz-card__meta";

  const questionCount = document.createElement("span");
  questionCount.textContent = item.questions;
  const duration = document.createElement("span");
  duration.textContent = item.duration;
  meta.append(questionCount, duration);

  const title = document.createElement("h3");
  title.textContent = item.title;

  const description = document.createElement("p");
  description.textContent = item.description;

  const link = document.createElement("a");
  link.className = "resource-card__link";
  link.href = item.link || "#";
  link.textContent = item.label || "ابدأ الاختبار";
  if (item.target) {
    link.target = item.target;
    link.rel = "noopener noreferrer";
  }

  const arrow = document.createElement("span");
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";
  link.appendChild(arrow);

  card.append(icon, meta, title, description, link);
  return card;
}

function renderQuizSections(sections) {
  const container = document.querySelector("#quiz-sections");
  const jumpLinks = document.querySelector("#quiz-jump-links");

  if (!container || !jumpLinks) return;

  container.replaceChildren();
  jumpLinks.replaceChildren();

  sections.forEach((section) => {
    const jumpLink = document.createElement("a");
    jumpLink.className = "resource-jump-link";
    jumpLink.href = `#${section.id}`;
    jumpLink.textContent = `${section.number} / ${section.title}`;
    jumpLink.addEventListener("click", () => {
      const target = document.getElementById(section.id);
      if (!target) return;
      container.querySelectorAll(".resource-section").forEach((otherSection) => {
        otherSection.open = otherSection === target;
      });
    });
    jumpLinks.appendChild(jumpLink);

    const sectionElement = document.createElement("details");
    sectionElement.className = "resource-section";
    sectionElement.id = section.id;
    sectionElement.open = false;

    const heading = document.createElement("summary");
    heading.className = "resource-section__heading";

    const headingCopy = document.createElement("div");
    const eyebrow = document.createElement("span");
    eyebrow.className = "eyebrow";
    eyebrow.textContent = `${section.number} / اختبارات`;

    const title = document.createElement("h2");
    title.textContent = section.title;

    const count = document.createElement("span");
    count.className = "resource-section__count";
    count.textContent = `${section.items.length} اختبار`;

    headingCopy.append(eyebrow, title);
    heading.append(headingCopy, count);

    const grid = document.createElement("div");
    grid.className = "resource-grid";
    section.items.forEach((item) => grid.appendChild(createQuizCard(item)));

    sectionElement.append(heading, grid);
    sectionElement.addEventListener("toggle", () => {
      if (!sectionElement.open) return;
      container.querySelectorAll(".resource-section").forEach((otherSection) => {
        if (otherSection !== sectionElement) otherSection.open = false;
      });
    });
    container.appendChild(sectionElement);
  });

  const initialTarget = document.querySelector(window.location.hash);
  if (initialTarget && initialTarget.classList.contains("resource-section")) {
    container.querySelectorAll(".resource-section").forEach((sectionElement) => {
      sectionElement.open = sectionElement === initialTarget;
    });
  }
}

function filterQuizzes(query) {
  const normalizedQuery = query.trim().toLocaleLowerCase("ar");
  if (!normalizedQuery) {
    renderQuizSections(quizSections);
    return;
  }

  const filteredSections = quizSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) =>
        [section.title, section.description, item.title, item.description, item.label]
          .filter(Boolean)
          .join(" ")
          .toLocaleLowerCase("ar")
          .includes(normalizedQuery)
      )
    }))
    .filter((section) => section.items.length);

  const container = document.querySelector("#quiz-sections");
  const jumpLinks = document.querySelector("#quiz-jump-links");
  if (!container || !jumpLinks) return;

  jumpLinks.replaceChildren();
  if (!filteredSections.length) {
    container.innerHTML = '<div class="resources-empty"><p>لا يوجد اختبار مطابق لبحثك.</p></div>';
    return;
  }
  renderQuizSections(filteredSections);
}

window.quizSections = quizSections;
window.renderQuizSections = renderQuizSections;
window.filterQuizzes = filterQuizzes;

renderQuizSections(quizSections);

const searchInput = document.querySelector("#quiz-search-input");
if (searchInput) {
  searchInput.addEventListener("input", (event) => {
    filterQuizzes(event.target.value);
  });
}
