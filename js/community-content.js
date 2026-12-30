(function () {
  var sections = [
    {
      id: 'articles',
      label: 'مقالات',
      eyebrow: '01 / أفكار',
      title: 'مقالات وأفكار',
      accent: 'تستحق القراءة',
      description: 'مساحة للأفكار، والتجارب، وكل ما يساعدك على التعلّم والنمو.',
      empty: 'لا توجد مقالات منشورة بعد. أضف أول فكرة لتظهر هنا تلقائيًا.'
    },
    {
      id: 'news',
      label: 'أخبار',
      eyebrow: '02 / مستجدات',
      title: 'أخبار الجامعة',
      accent: 'أولًا بأول',
      description: 'مستجدات الجامعة وما يهم الطلبة، في مكان واحد.',
      empty: 'لا توجد أخبار منشورة بعد. أضف المستجدات التي تهم الطلبة.'
    },
    {
      id: 'chances',
      label: 'فرص',
      eyebrow: '03 / فرص',
      title: 'فرص للطلبة',
      accent: 'افتح آفاقك',
      description: 'فرص ومنح ومسابقات وموارد قد تساعدك في خطوتك القادمة.',
      empty: 'لا توجد فرص منشورة بعد. أضف فرصة ليستفيد منها الطلبة.'
    }
  ];

  var entries = {
    articles: [
      {
        id: 'skills-vs-degree',
        label: 'مقال',
        title: 'شهادة ولا مهارة؟',
        summary: 'في كثير من بيوتنا، النقاش محسوم من البداية: اقرأ، خذ الباكالوريا، ادخل الجامعة، ثم يأتي العمل. لكن الواقع لا يسير دائمًا بهذا الترتيب.',
        articleUrl: 'skills-vs-degree.html',
        sections: [
          {
            text: 'تتخرج وتبدأ في إرسال السيرة الذاتية، فتجد إعلانات تطلب "خبرة سنتين" لمنصب مبتدئ. من أين تأتي بالخبرة وأنت لم تحصل بعد على فرصتك الأولى؟ وقد تكتشف أن بعض ما درسته بعيد عما يُطلب منك في العمل.'
          },
          {
            text: 'في الجهة الأخرى، التعلم الذاتي ليس سهلًا كما يبدو في الفيديوهات. تحتاج إلى حاسوب وإنترنت ووقت وانضباط، وقد تقضي أشهرًا دون أن تعرف هل أنت على الطريق الصحيح. وحتى حين تتقن المهارة، قد يُستبعد طلبك لأن الدبلوم شرط في الإعلان.'
          },
          {
            text: 'إذن ما الحل؟ ليست هناك وصفة تناسب الجميع. إن كنت تريد الطب أو الهندسة أو المحاماة، فالجامعة طريقك. وإن كنت تميل إلى البرمجة أو التصميم، فقد تجد طرقًا أخرى، لكنها تتطلب منك أن تُثبت ما تعرفه.'
          },
          {
            text: 'وفي الحالتين، لا تنتظر التخرج لتبدأ. اشتغل على مشروع صغير، ابحث عن تدريب، ساعد مقاولة قريبة منك، واحتفظ بما تنجزه لتعرضه. الشهادة تقول إنك درست، وأعمالك تبيّن ماذا تستطيع أن تفعل.'
          },
          {
            text: 'وأنت، ما الذي نفعك أكثر حين بحثت عن فرصة: شهادتك أم مهارتك؟ احكِ لنا تجربتك.'
          }
        ]
      },
      {
        id: 'only-get-bac',
        label: 'محاكاة ساخرة',
        title: '"غير جيب الباك وتهنّى": أشهر إشاعة في تاريخ الأسرة المغربية',
        summary: 'قبل كل امتحان إشهادي، ينعقد في البيت مجلس حكماء لم ينتخبه أحد. الأم تحمل صينية الشاي، والأب يحمل نظرة الخيبة الاحتياطية، والخالة التي لا تعرف حتى شعبتك تعلن بثقة: "غير جيب الباك وتهنّى".',
        articleUrl: 'only-get-bac.html',
        sections: [
          {
            text: 'فتصدقها. تحفظ الفلسفة وأنت لا تعرف لماذا وُجدت، وتراجع الرياضيات حتى ترى المجهول "س" في المنام، ولا يخبرك بقيمته. تتخلى عن النوم والأصدقاء ولون وجهك الطبيعي، لأن "الراحة" تنتظرك خلف باب قاعة الامتحان.'
          },
          {
            text: 'ثم تنجح. تُطلق الزغاريد، ويوزع الحليب والتمر، وتستمتع بالراحة الموعودة كاملة غير منقوصة: سبع عشرة دقيقة.'
          },
          {
            text: 'في الدقيقة الثامنة عشرة يسألك العم: "وشحال جبتي فالمعدل؟". تجيب بفخر، فيتنهد كأنك نعيت إليه نفسك: "مزيان... ولكن ولد فلان جاب كثر". ولد فلان هذا لا يمرض ولا ينام، ويُرجح أن وزارة التعليم تصنعه في مختبر سري.'
          },
          {
            text: 'بعدها تبدأ الرحلة الحقيقية: مواقع التسجيل التي تنهار في آخر يوم، وعتبات ترتفع كأسعار الأضاحي، ومباريات يتقدم لها آلاف المرشحين من أجل مقاعد تكفي حافلتين. وتكتشف أن الباك لم يكن خط الوصول، بل تذكرة للوقوف في طابور أطول.'
          },
          {
            text: 'لا تقلق، فالأسرة لا تتركك وحيدًا. لديها وعد جديد: "غير خود الإجازة وتهنّى". ثم الماستر وتهنّى، ثم الوظيفة وتهنّى، ثم الزواج وتهنّى. حتى تدرك أن "تهنّى" ليست حالة إنسانية، بل مدينة أسطورية لم يعد منها أحد بصورة واحدة.'
          },
          {
            text: 'وبعد سنوات، ستجلس أنت في صدر المجلس، بظهر متعب وملف مليء بالنسخ "المصادق عليها"، وتنظر إلى طفل بريء مقبل على الامتحان. ستتذكر كل شيء، وتفتح فمك لتحذره، فيخرج منه رغمًا عنك: "قرا آ ولدي... غير جيب الباك وتهنّى".'
          }
        ]
      },
      {
        id: 'one-night-study',
        label: 'محاكاة ساخرة',
        title: '"غير ليلة وحدة ونراجع كلشي": مرثية في فصل دراسي كامل',
        summary: 'الساعة التاسعة مساءً. أمامك ثلاثمائة صفحة لم ترها من قبل، وبعضها ما زال ملتصقًا ببعض من شدة العذرية. تنظر إليها بثقة قائد عسكري لا جيش له: "ساهلة، غير ليلة وحدة ونراجع كلشي".',
        articleUrl: 'one-night-study.html',
        sections: [
          {
            text: 'وكلمة "نراجع" هنا تفاؤل مفرط، فالمراجعة تقتضي أنك قرأت شيئًا في المرة الأولى.'
          },
          {
            text: 'تبدأ بالتحضيرات: براد أتاي، وخبز وزيت، وثلاثة أقلام فوسفورية. ثم تأخذ استراحة مستحقة من تعب التحضير. دقائق في الهاتف فقط. حين ترفع رأسك تجد أنها الواحدة صباحًا، وأنك صرت خبيرًا في تزاوج البطريق.'
          },
          {
            text: 'تدخل الأم نصف نائمة: "مازال فايق؟ الله يرضي عليك". تدعو لك بالنجاح، وأنت تخفي الهاتف تحت دفتر نظيف نظافة ضمير لم يُستعمل.'
          },
          {
            text: 'في الثانية تلجأ إلى مجموعة القسم: "شي واحد عندو الملخص؟". يصلك ملف من خمس وثمانين صفحة. ملخص يحتاج إلى ملخص. ثم تكتب المجتهدة التي حفظت كل شيء: "والله ما حافظة والو"، فتطمئن. وهذا خطأ تاريخي وخطأ استراتيجي يوازي تصديق إعلانات "تخفيض 90% قبل نفاذ الكمية".'
          },
          {
            text: 'عند الرابعة تبدأ المفاوضات. الفصل الثالث "ما غاديش يجي"، والرابع "جا العام اللي فات"، والخامس طويل، والطويل بطبعه قليل الأدب. يبقى لك العنوان والمقدمة.'
          },
          {
            text: 'يؤذن الفجر، ويصيح ديك الجيران، ويصحو الحي كله مرتاحًا إلا أنت. تقرر أن "تغمض عينيك غير خمسة دقايق"، فتستيقظ على صوت أمك: "نوض، التمنية هادي!".'
          },
          {
            text: 'تجري إلى الامتحان بجوربين مختلفين ودماغ في وضع الطيران. تقلب الورقة، فتجد السؤال الأول من الفصل الثالث. نعم، الذي "ما غاديش يجي". جاء، وجلس، ووضع رجلًا على رجل.'
          },
          {
            text: 'تخرج من القاعة شاحبًا، وتقسم أمام الجميع أنك ستبدأ المراجعة من أول يوم في الدورة القادمة. تقولها بصدق يُبكي الحجر.'
          },
          {
            text: 'وبعد أربعة أشهر، في التاسعة مساءً، أمام ثلاثمائة صفحة ملتصقة... "ساهلة".'
          }
        ]
      }
    ],
    news: [],
    chances: [
      {
        id: 'youcode',
        label: 'تكوين مجاني',
        title: 'يوكود YouCode: فرصتك لدخول عالم البرمجة مجانًا',
        summary: 'مدرسة رقمية مجانية في المغرب، مفتوحة دون اشتراط دبلوم، وتقدّم تكوينًا عمليًا في البرمجة.',
        articleUrl: 'youcode.html',
        image: 'https://www.youcode.ma/images/logos/youcode.png',
        imageAlt: 'شعار YouCode',
        sections: [
          {
            title: 'ما هي YouCode؟',
            text: 'انطلقت بشراكة بين مجموعة OCP ومؤسسة Simplon، واستقبلت أول دفعة من 112 متعلمًا باليوسفية في أكتوبر 2018، ثم توسعت إلى آسفي والناظور.'
          },
          {
            title: 'لماذا هي فرصة؟',
            bullets: [
              'تعلّم بالممارسة: يقوم التكوين على التطبيق العملي طوال سنتين.',
              'باب مفتوح لمسارات مختلفة: التحقت بها مثلًا باحثة دكتوراه في علم المستحاثات تعلمت البرمجة داخل المدرسة.',
              'سوق واعد: يستهدف المغرب تكوين 45 ألف موهبة رقمية سنويًا بحلول 2030.'
            ]
          },
          {
            title: 'جديد 2026',
            text: 'في يونيو 2026 وُقّعت اتفاقية لإحداث YouCode الرشيدية، بتكوين مدته سنتان وحوالي 50 متعلمًا في كل دفعة.'
          },
          {
            title: 'كيف تستعد؟',
            text: 'تابع الموقع الرسمي YouCode لمعرفة مواعيد التسجيل وشروطه، وللعلم فقد حددت دفعة الناظور سنة 2023 السن بين 18 و35 عامًا. وإلى أن يُفتح التسجيل، جرّب أساسيات HTML وCSS وJavaScript.'
          },
          {
            text: 'لا تنتظر أن تصبح جاهزًا تمامًا، فالفضول والمثابرة هما نقطة البداية.'
          }
        ],
        officialLink: 'https://www.youcode.ma/',
        officialLinkLabel: 'تعرّف على YouCode'
      }
    ]
  };
  window.communityEntries = entries;
  window.COMMUNITY_API_URL = window.COMMUNITY_API_URL || '';
  var apiBaseUrl = window.COMMUNITY_API_URL.replace(/\/+$/, '');

  var sectionId = document.body.getAttribute('data-community-section');
  var section = sections.find(function (item) { return item.id === sectionId; });
  var title = document.querySelector('[data-community-title]');
  var eyebrow = document.querySelector('[data-community-eyebrow]');
  var description = document.querySelector('[data-community-description]');
  var categoryNav = document.querySelector('[data-community-categories]');
  var content = document.querySelector('[data-community-items]');

  if (section && title && eyebrow && description && categoryNav && content) {
    document.title = section.label + ' | ننجحوا كاملين';
    eyebrow.textContent = section.eyebrow;
    title.replaceChildren(
      document.createTextNode(section.title + ' '),
      (function () {
        var accent = document.createElement('span');
        accent.className = 'text-accent';
        accent.textContent = section.accent;
        return accent;
      }())
    );
    description.textContent = section.description;

    sections.forEach(function (item) {
      var link = document.createElement('a');
      link.className = 'community-category';
      link.href = '../' + item.id + '/index.html';
      link.textContent = item.label;
      if (item.id === section.id) link.setAttribute('aria-current', 'page');
      categoryNav.appendChild(link);
    });
  }

  function isValidContent(value) {
    return value && ['articles', 'news', 'chances'].every(function (id) {
      return Array.isArray(value[id]) && value[id].every(function (item) {
        return item && typeof item.id === 'string' &&
          typeof item.title === 'string' && typeof item.summary === 'string';
      });
    });
  }

  function combineEntries(localItems, publishedItems) {
    var combined = localItems.slice();
    publishedItems.forEach(function (item) {
      var existingIndex = combined.findIndex(function (existing) {
        return existing.id === item.id;
      });
      if (existingIndex === -1) {
        combined.push(item);
      } else {
        combined[existingIndex] = item;
      }
    });
    return combined;
  }

  function loadContent() {
    if (window.siteFirebaseReady) {
      return window.siteFirebaseReady.then(function (siteFirebase) {
        if (!siteFirebase) return null;
        return Promise.all(['articles', 'news', 'chances'].map(function (id) {
          return siteFirebase.loadPublished(id);
        })).then(function (collections) {
          return ['articles', 'news', 'chances'].reduce(function (result, id, index) {
            result[id] = combineEntries(entries[id], collections[index]);
            return result;
          }, {});
        });
      }).then(function (data) {
        if (data) return data;
        if (!apiBaseUrl) return entries;
        return loadApiContent();
      }).catch(function (error) {
        console.warn('Unable to load community content from Firebase; using saved local content.', error);
        return entries;
      });
    }

    if (!apiBaseUrl) return Promise.resolve(entries);

    return loadApiContent();
  }

  function loadApiContent() {
    return window.fetch(apiBaseUrl + '/api/content', {
      headers: { Accept: 'application/json' }
    }).then(function (response) {
      if (!response.ok) throw new Error('Content API returned HTTP ' + response.status);
      return response.json();
    }).then(function (data) {
      if (!isValidContent(data)) throw new Error('Content API returned an invalid content document');
      return data;
    }).catch(function (error) {
      console.warn('Unable to load community content from the API; using the saved local content.', error);
      return entries;
    });
  }

  function createCard(item) {
    var card = document.createElement('article');
    card.className = 'community-card';

    var meta = document.createElement('div');
    meta.className = 'community-card__meta';
    var label = document.createElement('span');
    label.className = 'badge badge--accent';
    label.textContent = item.label || section.label;
    meta.appendChild(label);

    if (item.date) {
      var date = document.createElement('time');
      date.className = 'community-card__date';
      date.dateTime = item.date;
      date.textContent = item.dateLabel || item.date;
      meta.appendChild(date);
    }

    var heading = document.createElement('h2');
    heading.textContent = item.title;
    var summary = document.createElement('p');
    summary.textContent = item.summary;

    card.append(meta, heading, summary);

    var destination = item.articleUrl || item.link;
    if (!destination && Array.isArray(item.sections) && item.sections.length) {
      destination = '../community-article.html?section=' +
        encodeURIComponent(section.id) + '&id=' + encodeURIComponent(item.id);
    }
    if (destination) {
      var link = document.createElement('a');
      link.className = 'community-card__link';
      link.href = destination;
      link.textContent = item.linkLabel || (item.articleUrl ? 'اقرأ المقال' : 'اقرأ المزيد');
      if (/^https?:\/\//i.test(destination)) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
      var arrow = document.createElement('span');
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '↗';
      link.appendChild(arrow);
      card.appendChild(link);
    }

    return card;
  }

  function renderItems(items) {
    if (!section || !content) return;
    content.replaceChildren();

    if (items.length) {
      var grid = document.createElement('div');
      grid.className = 'community-grid';
      items.forEach(function (item) { grid.appendChild(createCard(item)); });
      content.appendChild(grid);
      return;
    }

    var emptyState = document.createElement('div');
    emptyState.className = 'community-empty';
    var emptyTitle = document.createElement('h2');
    emptyTitle.textContent = 'قريبًا هنا';
    var emptyCopy = document.createElement('p');
    emptyCopy.textContent = section.empty;
    var editingNote = document.createElement('p');
    editingNote.className = 'community-empty__note';
    editingNote.textContent = 'أضف عنصرًا في ملف محتوى الخادم وسيظهر تلقائيًا.';
    emptyState.append(emptyTitle, emptyCopy, editingNote);
    content.appendChild(emptyState);
  }

  window.communityContentReady = loadContent().then(function (data) {
    window.communityEntries = data;
    if (section) renderItems(data[section.id]);
    window.dispatchEvent(new Event('community-content-updated'));
    return data;
  });
}());
