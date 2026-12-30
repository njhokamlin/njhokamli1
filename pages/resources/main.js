function createSemesterResources(semesterName) {
  return [
    {
      title: `ملخصات ودروس PDF - ${semesterName}`,
      description: "ملفات قابلة للتحميل لمراجعة الدروس والمفاهيم الأساسية.",
      link: "#",
      label: "ملف PDF"
    },
    {
      title: `فيديوهات الشرح - ${semesterName}`,
      description: "دروس مرئية تساعدك على فهم موضوعات الفصل.",
      link: "https://ar.khanacademy.org/",
      label: "فيديو",
      target: "_blank"
    },
    {
      title: `مواقع تعليمية - ${semesterName}`,
      description: "مواقع ومختبرات مجانية مفيدة للدراسة والتطبيق.",
      link: "https://www.wolframalpha.com/",
      label: "الموقع",
      target: "_blank"
    },
    {
      title: `كتب ومراجع - ${semesterName}`,
      description: "كتب ومراجع أكاديمية ومصادر مفتوحة للدراسة.",
      link: "https://openstax.org/",
      label: "OpenStax",
      target: "_blank"
    },
    {
      title: `تمارين ونماذج امتحانات - ${semesterName}`,
      description: "تمارين مصححة ونماذج تساعدك على الاستعداد للاختبارات.",
      link: "#",
      label: "قريبًا"
    },
    {
      title: `قنوات ومجتمعات - ${semesterName}`,
      description: "قنوات ومجموعات موثوقة للتواصل وطرح الأسئلة ومشاركة المعرفة.",
      link: "#",
      label: "قريبًا"
    }
  ];
}

const semesterOneVideoResources = [
  {
    title: "Atomic",
    description: "قوائم تشغيل يوتيوب خاصة بالمادة.",
    icon: "▶",
    group: "دروس يوتيوب حسب المادة",
    links: [
      {
        label: "قائمة التشغيل 1",
        link: "https://www.youtube.com/playlist?list=PLvYKeChoC24A6jhqboAovvktPsqLNlXx1",
        target: "_blank"
      },
      {
        label: "قائمة التشغيل 2",
        link: "https://www.youtube.com/playlist?list=PLnjaGA_b3hAEEnSo4JG9212DshsUNCsdc",
        target: "_blank"
      }
    ]
  },
  {
    title: "Analysis",
    description: "قائمة تشغيل يوتيوب خاصة بالمادة.",
    icon: "▶",
    group: "دروس يوتيوب حسب المادة",
    links: [{
      label: "قائمة التشغيل",
      link: "https://www.youtube.com/playlist?list=PLh8CSljgwDFR166V-x0tMKUX_m_OKdTrG",
      target: "_blank"
    }]
  },
  {
    title: "Algebra",
    description: "قائمة تشغيل يوتيوب خاصة بالمادة.",
    icon: "▶",
    group: "دروس يوتيوب حسب المادة",
    links: [{
      label: "قائمة التشغيل",
      link: "https://www.youtube.com/playlist?list=PLh8CSljgwDFTEsLrTYE4J0S8WPKPAd1w5",
      target: "_blank"
    }]
  },
  {
    title: "Thermodynamics",
    description: "قائمة تشغيل يوتيوب خاصة بالمادة.",
    icon: "▶",
    group: "دروس يوتيوب حسب المادة",
    links: [{
      label: "قائمة التشغيل",
      link: "https://www.youtube.com/playlist?list=PL04lqUPnMF_OAMF7wyJ5HlAt0Yqb2X2tP",
      target: "_blank"
    }]
  },
  {
    title: "Mecanic du Point",
    description: "قائمة تشغيل يوتيوب خاصة بالمادة.",
    icon: "▶",
    group: "دروس يوتيوب حسب المادة",
    links: [{
      label: "قائمة التشغيل",
      link: "https://www.youtube.com/playlist?list=PL04lqUPnMF_NtdUGsQvCcQuoe0_rv3cVs",
      target: "_blank"
    }]
  },
  {
    title: "MTU",
    description: "فيديو وقائمة تشغيل يوتيوب خاصة بالمادة.",
    icon: "▶",
    group: "دروس يوتيوب حسب المادة",
    links: [
      {
        label: "مشاهدة الفيديو",
        link: "https://www.youtube.com/watch?v=WykdjcdOkgg",
        target: "_blank"
      },
      {
        label: "قائمة التشغيل",
        link: "https://www.youtube.com/playlist?list=PL6xXfB3d8PIAQGNLm9c6qmm9-7pb3E1Kc",
        target: "_blank"
      }
    ]
  },
  {
    title: "Thermochemistry",
    description: "قائمة تشغيل يوتيوب خاصة بالمادة.",
    icon: "▶",
    group: "دروس يوتيوب حسب المادة",
    links: [{
      label: "قائمة التشغيل",
      link: "https://www.youtube.com/playlist?list=PL9niwmraVUM56g9hOJayxDrg58ztT5VTr",
      target: "_blank"
    }]
  }
];

const resourceSections = [
  {
    id: "semester-1",
    number: "S1",
    title: "الفصل الدراسي الأول",
    description: "موارد الفصل الأول.",
    items: [
      ...semesterOneVideoResources,
      ...createSemesterResources("الفصل الأول")
        .filter((item) => item.label !== "فيديو")
        .map((item) => ({ ...item, group: "موارد عامة" }))
    ]
  },
  {
    id: "semester-2",
    number: "S2",
    title: "الفصل الدراسي الثاني",
    description: "موارد الفصل الثاني.",
    items: createSemesterResources("الفصل الثاني")
  },
  {
    id: "semester-3",
    number: "S3",
    title: "الفصل الدراسي الثالث",
    description: "موارد الفصل الثالث.",
    items: createSemesterResources("الفصل الثالث")
  },
  {
    id: "semester-4",
    number: "S4",
    title: "الفصل الدراسي الرابع",
    description: "موارد الفصل الرابع.",
    items: createSemesterResources("الفصل الرابع")
  },
  {
    id: "semester-5",
    number: "S5",
    title: "الفصل الدراسي الخامس",
    description: "موارد الفصل الخامس.",
    items: createSemesterResources("الفصل الخامس")
  },
  {
    id: "semester-6",
    number: "S6",
    title: "الفصل الدراسي السادس",
    description: "موارد الفصل السادس.",
    items: createSemesterResources("الفصل السادس")
  }
];

function createResourceCard(item) {
  const card = document.createElement("article");
  card.className = "resource-card";

  const icon = document.createElement("div");
  icon.className = "resource-card__icon";
  icon.textContent = item.icon || (item.label === "ملف PDF" ? "PDF" : "↗");

  const title = document.createElement("h3");
  title.textContent = item.title;

  const description = document.createElement("p");
  description.textContent = item.description;

  const createLink = (resource) => {
    const link = document.createElement("a");
    link.className = "resource-card__link";
    link.href = resource.link || "#";
    link.textContent = resource.label || "فتح المورد";
    if (resource.target) {
      link.target = resource.target;
      link.rel = "noopener noreferrer";
    }

    const arrow = document.createElement("span");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    link.appendChild(arrow);
    return link;
  };

  card.append(icon, title, description);
  if (item.links) {
    const links = document.createElement("div");
    links.className = "resource-card__links";
    item.links.forEach((resource) => links.appendChild(createLink(resource)));
    card.appendChild(links);
  } else {
    card.appendChild(createLink(item));
  }

  return card;
}

function renderResourceSections(sections) {
  const container = document.querySelector("#resource-sections");
  const jumpLinks = document.querySelector("#resource-jump-links");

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
    eyebrow.textContent = `${section.number} / موارد`;

    const title = document.createElement("h2");
    title.textContent = section.title;

    const count = document.createElement("span");
    count.className = "resource-section__count";
    count.textContent = `${section.items.length} مورد`;

    headingCopy.append(eyebrow, title);
    heading.append(headingCopy, count);

    const itemGroups = new Map();
    section.items.forEach((item) => {
      const groupTitle = item.group || "";
      if (!itemGroups.has(groupTitle)) itemGroups.set(groupTitle, []);
      itemGroups.get(groupTitle).push(item);
    });

    const content = document.createElement("div");
    itemGroups.forEach((items, groupTitle) => {
      const subsection = document.createElement("section");
      subsection.className = "resource-subsection";

      if (groupTitle) {
        const subsectionHeading = document.createElement("div");
        subsectionHeading.className = "resource-subsection__heading";

        const subsectionTitle = document.createElement("h3");
        subsectionTitle.textContent = groupTitle;

        const subsectionCount = document.createElement("span");
        subsectionCount.className = "resource-subsection__count";
        subsectionCount.textContent = `${items.length} مواد`;

        subsectionHeading.append(subsectionTitle, subsectionCount);
        subsection.appendChild(subsectionHeading);
      }

      const grid = document.createElement("div");
      grid.className = "resource-grid";
      items.forEach((item) => grid.appendChild(createResourceCard(item)));
      subsection.appendChild(grid);
      content.appendChild(subsection);
    });

    sectionElement.append(heading, content);
    sectionElement.addEventListener("toggle", () => {
      if (!sectionElement.open) return;

      container.querySelectorAll(".resource-section").forEach((otherSection) => {
        if (otherSection !== sectionElement) {
          otherSection.open = false;
        }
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

function filterResources(query) {
  const normalizedQuery = query.trim().toLocaleLowerCase("ar");

  if (!normalizedQuery) {
    renderResourceSections(resourceSections);
    return;
  }

  const filteredSections = resourceSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) =>
        [
          section.title,
          section.description,
          item.title,
          item.description,
          item.label,
          item.group,
          ...(item.links || []).map((link) => link.label)
        ]
          .filter(Boolean)
          .join(" ")
          .toLocaleLowerCase("ar")
          .includes(normalizedQuery)
      )
    }))
    .filter((section) => section.items.length);

  const container = document.querySelector("#resource-sections");
  const jumpLinks = document.querySelector("#resource-jump-links");

  if (!container || !jumpLinks) return;

  jumpLinks.replaceChildren();

  if (!filteredSections.length) {
    container.innerHTML = '<div class="resources-empty"><p>لا يوجد مورد مطابق لبحثك.</p></div>';
    return;
  }

  renderResourceSections(filteredSections);
}

window.resourceSections = resourceSections;
window.renderResourceSections = renderResourceSections;
window.filterResources = filterResources;

const searchInput = document.querySelector("#resource-search-input");
if (searchInput) {
  searchInput.addEventListener("input", (event) => {
    filterResources(event.target.value);
  });
}

renderResourceSections(resourceSections);

if (window.siteFirebaseReady) {
  window.siteFirebaseReady.then((siteFirebase) => {
    if (!siteFirebase) return;
    return siteFirebase.loadPublished("resources").then((items) => {
      items.forEach((item) => {
        const section = resourceSections.find((candidate) => candidate.id === item.semester);
        if (!section || !item.title || !item.description || !item.link) return;
        section.items.push({
          title: item.title,
          description: item.description,
          link: item.link,
          label: item.label || "فتح المورد",
          icon: item.icon || "↗",
          group: item.group || "موارد من الإدارة",
          target: /^https?:\/\//i.test(item.link) ? "_blank" : undefined
        });
      });
      renderResourceSections(resourceSections);
      if (searchInput && searchInput.value) filterResources(searchInput.value);
    }).catch((error) => {
      console.warn("Unable to load resources from Firebase; using saved local resources.", error);
    });
  });
}
