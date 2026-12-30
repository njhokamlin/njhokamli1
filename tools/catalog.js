(function () {
  var tools = [
    {
      title: 'حاسبة المعدل',
      category: 'تنظيم الدراسة',
      description: 'احسب معدلك الموزون، وعدّل معاملات المواد أو أضف موادًا واحذفها.',
      icon: '∑',
      href: 'grade-calculator.html'
    },
    {
      title: 'منشئ قائمة المراجع',
      category: 'البحث الأكاديمي',
      description: 'ألصق DOI لاسترجاع بيانات المصدر وإنشاء المرجع بنمط APA أو MLA أو شيكاغو.',
      icon: '📚',
      href: 'bibliography.html'
    },
    {
      title: 'المحاكيات العلمية',
      category: 'فيزياء وكيمياء',
      description: 'استكشف المحاكيات المتاحة وجرّب المفاهيم العلمية بشكل تفاعلي.',
      icon: '⚛',
      href: '../pages/simulators/simulators.html'
    },
    {
      title: 'اختبار مستوى اللغة الإنجليزية',
      category: 'اختبارات',
      description: 'أجب عن الأسئلة لتتعرف على مستواك الحالي في اللغة الإنجليزية.',
      icon: 'A–Z',
      href: '../pages/quizzes/quiz.html?id=english-level'
    }
  ];

  var list = document.querySelector('[data-tools-list]');
  var search = document.querySelector('[data-tools-search]');
  var count = document.querySelector('[data-tools-count]');

  if (!list || !search || !count) return;

  function createToolCard(tool) {
    var card = document.createElement('article');
    card.className = 'tool-card';

    var icon = document.createElement('span');
    icon.className = 'tool-card__icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = tool.icon;

    var category = document.createElement('span');
    category.className = 'badge badge--accent';
    category.textContent = tool.category;

    var heading = document.createElement('h3');
    heading.textContent = tool.title;

    var description = document.createElement('p');
    description.textContent = tool.description;

    var link = document.createElement('a');
    link.className = 'tool-card__link';
    link.href = tool.href;
    link.textContent = 'افتح الأداة';

    var arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '←';
    link.appendChild(arrow);

    card.append(icon, category, heading, description, link);
    return card;
  }

  function renderTools(query) {
    var normalizedQuery = query.trim().toLocaleLowerCase('ar');
    var filteredTools = tools.filter(function (tool) {
      return [tool.title, tool.category, tool.description]
        .join(' ')
        .toLocaleLowerCase('ar')
        .includes(normalizedQuery);
    });

    list.replaceChildren();
    count.textContent = filteredTools.length + ' أدوات';

    if (!filteredTools.length) {
      var empty = document.createElement('p');
      empty.className = 'tools-empty';
      empty.textContent = 'لا توجد أداة تطابق بحثك.';
      list.appendChild(empty);
      return;
    }

    filteredTools.forEach(function (tool) {
      list.appendChild(createToolCard(tool));
    });
  }

  search.addEventListener('input', function () {
    renderTools(search.value);
  });
  renderTools('');
}());
