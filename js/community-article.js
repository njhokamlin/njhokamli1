(function () {
  var query = new URLSearchParams(window.location.search);
  var sectionId = document.body.getAttribute('data-community-section') || query.get('section');
  var articleId = document.body.getAttribute('data-community-article') || query.get('id');
  var content = document.querySelector('[data-article-content]');
  var sectionLabels = {
    articles: 'المقالات والأفكار',
    news: 'الأخبار',
    chances: 'الفرص'
  };

  function renderArticle(allEntries) {
    var entries = allEntries && allEntries[sectionId];
    var article = Array.isArray(entries) && entries.find(function (item) {
      return item.id === articleId;
    });
    var sectionLabel = sectionLabels[sectionId];

    if (!article || !content || !sectionLabel) {
      console.error('Unable to render community article:', sectionId, articleId);
      return;
    }

    document.title = article.title + ' | ' + sectionLabel + ' | ننجحوا كاملين';

    var backLink = document.createElement('a');
    backLink.className = 'community-article__back';
    backLink.href = document.body.getAttribute('data-community-section')
      ? './index.html'
      : './' + sectionId + '/index.html';
    backLink.textContent = 'العودة إلى قائمة ' + sectionLabel;

    var articleElement = document.createElement('article');
    articleElement.className = 'community-article__content';

    var label = document.createElement('span');
    label.className = 'badge badge--accent';
    label.textContent = article.label || sectionLabel;

    var heading = document.createElement('h1');
    heading.textContent = article.title;

    var summary = document.createElement('p');
    summary.className = 'community-article__summary';
    summary.textContent = article.summary;
    articleElement.append(label, heading, summary);

    if (article.image) {
      var figure = document.createElement('figure');
      figure.className = 'community-article__figure';
      var image = document.createElement('img');
      image.src = article.image;
      image.alt = article.imageAlt || '';
      image.loading = 'lazy';
      image.decoding = 'async';
      figure.appendChild(image);
      articleElement.appendChild(figure);
    }

    (article.sections || []).forEach(function (section) {
      var sectionElement = document.createElement('section');
      sectionElement.className = 'community-article__section';
      if (section.title) {
        var sectionHeading = document.createElement('h2');
        sectionHeading.textContent = section.title;
        sectionElement.appendChild(sectionHeading);
      }
      if (section.text) {
        var paragraph = document.createElement('p');
        paragraph.textContent = section.text;
        sectionElement.appendChild(paragraph);
      }
      if (section.bullets && section.bullets.length) {
        var list = document.createElement('ul');
        section.bullets.forEach(function (bullet) {
          var listItem = document.createElement('li');
          listItem.textContent = bullet;
          list.appendChild(listItem);
        });
        sectionElement.appendChild(list);
      }
      articleElement.appendChild(sectionElement);
    });

    if (article.officialLink) {
      var officialLink = document.createElement('a');
      officialLink.className = 'button button--primary community-article__official-link';
      officialLink.href = article.officialLink;
      officialLink.target = '_blank';
      officialLink.rel = 'noopener noreferrer';
      officialLink.textContent = article.officialLinkLabel || 'الموقع الرسمي';
      articleElement.appendChild(officialLink);
    }

    content.replaceChildren(backLink, articleElement);
  }

  (window.communityContentReady || Promise.resolve(window.communityEntries))
    .then(renderArticle);
}());
