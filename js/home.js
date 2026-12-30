(function () {
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var revealItems = document.querySelectorAll('[data-reveal]');
  var navLinks = document.querySelectorAll('[data-nav-link]');
  var sections = document.querySelectorAll('main section[id]');
  var communityEntries = window.communityEntries || {};

  function updateCommunityStatus() {
    communityEntries = window.communityEntries || {};
    document.querySelectorAll('[data-community-status]').forEach(function (badge) {
      var entries = communityEntries[badge.getAttribute('data-community-status')];
      var isAvailable = Array.isArray(entries) && entries.length > 0;
      badge.textContent = isAvailable ? 'متاح الآن' : 'قريبًا';
      badge.classList.toggle('badge--accent', isAvailable);
    });
  }

  updateCommunityStatus();
  window.addEventListener('community-content-updated', updateCommunityStatus);

  if (!reducedMotion && 'IntersectionObserver' in window) {
    revealItems.forEach(function (item) { item.classList.add('is-ready'); });
    var revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: .12 });
    revealItems.forEach(function (item) { revealObserver.observe(item); });
  }

  if ('IntersectionObserver' in window) {
    var activeObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          navLinks.forEach(function (link) {
            link.toggleAttribute('aria-current', link.getAttribute('href') === '#' + entry.target.id);
          });
        }
      });
    }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });
    sections.forEach(function (section) { activeObserver.observe(section); });
  }

  if (!reducedMotion) {
    document.querySelectorAll('a[href^="#"]').forEach(function (link) {
      link.addEventListener('click', function (event) {
        var target = document.querySelector(link.getAttribute('href'));
        if (target) {
          event.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          history.replaceState(null, '', link.getAttribute('href'));
        }
      });
    });
  }
}());
