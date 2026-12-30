(function () {
  var root = document.documentElement;
  var themeButton = document.querySelector('[data-theme-toggle]');
  var menuButton = document.querySelector('[data-menu-toggle]');
  var menu = document.querySelector('[data-menu]');
  var splash = document.querySelector('[data-splash]');
  var themeTransitionTimeout;

  function addMoreNavigation() {
    if (!menu || menu.querySelector('[data-more-nav]')) return null;

    var pathname = window.location.pathname;
    var pagePrefix = pathname.indexOf('/pages/') !== -1
      ? '../'
      : pathname.indexOf('/tools/') !== -1
        ? '../pages/'
        : 'pages/';
    var sections = [
      { id: 'articles', label: 'مقالات' },
      { id: 'news', label: 'أخبار' },
      { id: 'chances', label: 'فرص' },
      { id: 'quizzes', label: 'الاختبارات' }
    ];
    var wrapper = document.createElement('div');
    wrapper.className = 'nav-more';
    wrapper.setAttribute('data-more-nav', '');

    var toggle = document.createElement('button');
    toggle.className = 'nav-more__toggle';
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', 'more-menu-links');
    toggle.appendChild(document.createTextNode('المزيد '));
    var indicator = document.createElement('span');
    indicator.setAttribute('aria-hidden', 'true');
    indicator.textContent = '⌄';
    toggle.appendChild(indicator);

    var links = document.createElement('div');
    links.className = 'nav-more__links';
    links.id = 'more-menu-links';
    links.hidden = true;

    sections.forEach(function (section) {
      var link = document.createElement('a');
      link.href = pagePrefix + section.id + '/index.html';
      link.textContent = section.label;
      link.setAttribute('data-nav-link', '');
      if (window.location.pathname.indexOf('/' + section.id + '/') !== -1) {
        link.setAttribute('aria-current', 'page');
      }
      links.appendChild(link);
    });

    wrapper.append(toggle, links);
    menu.appendChild(wrapper);
    return { wrapper: wrapper, toggle: toggle, links: links };
  }

  var moreNavigation = addMoreNavigation();

  if (splash) {
    var splashAlreadySeen = false;
    try {
      splashAlreadySeen = sessionStorage.getItem('home-splash-seen') === 'true';
    } catch (error) {}

    if (splashAlreadySeen) {
      splash.classList.add('is-hidden');
      splash.setAttribute('aria-hidden', 'true');
    } else {
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var splashDuration = reducedMotion ? 700 : 4300;
    document.body.classList.add('splash-open');

    var dismissSplash = function () {
      if (splash.classList.contains('is-leaving') || splash.classList.contains('is-hidden')) return;
      splash.classList.add('is-leaving');
      document.body.classList.remove('splash-open');
      try { sessionStorage.setItem('home-splash-seen', 'true'); } catch (error) {}
      window.setTimeout(function () {
        splash.classList.add('is-hidden');
        splash.setAttribute('aria-hidden', 'true');
      }, 550);
    };

    window.setTimeout(dismissSplash, splashDuration);
    }
  }

  function setTheme(theme, animate) {
    if (themeTransitionTimeout) window.clearTimeout(themeTransitionTimeout);

    var shouldAnimate = animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.classList.toggle('theme-transitioning', shouldAnimate);
    if (shouldAnimate) {
      themeTransitionTimeout = window.setTimeout(function () {
        root.classList.remove('theme-transitioning');
      }, 400);
    }

    root.dataset.theme = theme;
    if (themeButton) {
      themeButton.dataset.theme = theme;
      themeButton.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
    }
    try { localStorage.setItem('theme', theme); } catch (error) {}
  }

  
  if (themeButton) {
    setTheme(root.dataset.theme || 'dark', false);
    themeButton.addEventListener('click', function () {
      setTheme(root.dataset.theme === 'light' ? 'dark' : 'light', true);
    });
  }

  

  if (menuButton && menu) {
    var closeMenu = function () {
      menu.classList.remove('is-open');
      menuButton.setAttribute('aria-expanded', 'false');
    };
    menuButton.addEventListener('click', function () {
      var isOpen = menu.classList.toggle('is-open');
      menuButton.setAttribute('aria-expanded', String(isOpen));
      if (isOpen) menu.querySelector('a').focus();
    });
    menu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeMenu);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menu.classList.contains('is-open')) {
        closeMenu();
        menuButton.focus();
      }
    });
  }

  if (moreNavigation) {
    var mobileNavigation = window.matchMedia('(max-width: 639px)');
    var syncMoreLinks = function () {
      var isOpen = moreNavigation.toggle.getAttribute('aria-expanded') === 'true';
      moreNavigation.links.hidden = !mobileNavigation.matches && !isOpen;
      if (mobileNavigation.matches) {
        moreNavigation.toggle.setAttribute('aria-expanded', 'false');
        moreNavigation.wrapper.classList.remove('is-open');
      }
    };
    var closeMore = function () {
      moreNavigation.toggle.setAttribute('aria-expanded', 'false');
      moreNavigation.links.hidden = !mobileNavigation.matches;
      moreNavigation.wrapper.classList.remove('is-open');
    };

    syncMoreLinks();
    mobileNavigation.addEventListener('change', syncMoreLinks);

    moreNavigation.toggle.addEventListener('click', function () {
      var isOpen = moreNavigation.toggle.getAttribute('aria-expanded') !== 'true';
      moreNavigation.toggle.setAttribute('aria-expanded', String(isOpen));
      moreNavigation.links.hidden = !isOpen;
      moreNavigation.wrapper.classList.toggle('is-open', isOpen);
    });

    document.addEventListener('click', function (event) {
      if (!moreNavigation.wrapper.contains(event.target)) closeMore();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && moreNavigation.toggle.getAttribute('aria-expanded') === 'true') {
        closeMore();
        moreNavigation.toggle.focus();
      }
    });
  }
}());
