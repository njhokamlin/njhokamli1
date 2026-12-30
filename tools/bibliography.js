(function () {
  var form = document.querySelector('[data-reference-form]');
  var list = document.querySelector('[data-reference-list]');
  var count = document.querySelector('[data-reference-count]');
  var styleSelect = document.querySelector('[data-citation-style]');
  var result = document.querySelector('[data-bibliography-result]');
  var copyButton = document.querySelector('[data-copy-bibliography]');
  var status = document.querySelector('[data-bibliography-status]');
  var doiForm = document.querySelector('[data-doi-form]');
  var doiButton = document.querySelector('[data-doi-button]');
  var doiStatus = document.querySelector('[data-doi-status]');
  var typeSelect = document.querySelector('#reference-type');
  var publicationLabel = document.querySelector('[data-publication-label]');
  var periodicalFields = document.querySelectorAll('[data-periodical-field]');
  var references = [];
  var nextId = 0;

  if (!form || !list || !count || !styleSelect || !result || !copyButton || !status
    || !doiForm || !doiButton || !doiStatus) return;

  var publicationLabels = {
    book: 'دار النشر',
    article: 'اسم المجلة',
    website: 'اسم الموقع'
  };

  function updateSourceFields() {
    var type = typeSelect.value;
    publicationLabel.textContent = publicationLabels[type];
    periodicalFields.forEach(function (field) {
      field.hidden = type !== 'article';
    });
  }

  function getAuthors(reference) {
    return reference.authors
      ? reference.authors.split(/[;\n]+/).map(function (author) {
        return author.trim();
      }).filter(Boolean)
      : ['مجهول'];
  }

  function formatAuthors(reference, style) {
    if (reference.doiAuthors && reference.doiAuthors.length) {
      var doiAuthors = reference.doiAuthors;
      if (style === 'apa') {
        var apaNames = doiAuthors.map(function (author) {
          return author.apa;
        });
        if (apaNames.length > 20) {
          return apaNames.slice(0, 19).join(', ') + ', . . . ' + apaNames[apaNames.length - 1];
        }
        if (apaNames.length === 1) return apaNames[0];
        return apaNames.slice(0, -1).join(', ') + ', & ' + apaNames[apaNames.length - 1];
      }
      if (style === 'mla') {
        if (doiAuthors.length > 2) return doiAuthors[0].reversed + ', et al.';
        if (doiAuthors.length === 2) return doiAuthors[0].reversed + ', and ' + doiAuthors[1].full;
        return doiAuthors[0].reversed;
      }
      if (doiAuthors.length > 10) {
        return doiAuthors.slice(0, 7).map(function (author, index) {
          return index === 0 ? author.reversed : author.full;
        }).join(', ') + ', et al.';
      }
      if (doiAuthors.length === 1) return doiAuthors[0].reversed;
      return doiAuthors.slice(0, -1).map(function (author, index) {
        return index === 0 ? author.reversed : author.full;
      }).join(', ') + ', and ' + doiAuthors[doiAuthors.length - 1].full;
    }

    var authors = getAuthors(reference);
    if (authors.length === 1) return authors[0];
    if (style === 'apa') {
      return authors.slice(0, -1).join(', ') + ', & ' + authors[authors.length - 1];
    }
    if (authors.length > 2) return authors[0] + ' et al.';
    return authors.join(' and ');
  }

  function finishAuthorName(authors) {
    return /[.!?]$/.test(authors) ? authors : authors + '.';
  }

  function formatReference(reference, style) {
    var authors = formatAuthors(reference, style);
    var authorName = finishAuthorName(authors);
    var year = reference.year || 'n.d.';
    var title = reference.title;
    var source = reference.publication;
    var url = reference.url ? ' ' + reference.url : '';
    var yearWithPeriod = reference.year ? year + '.' : year;

    if (style === 'apa') {
      var apaSource = source;
      if (reference.type === 'article') {
        if (reference.volume) apaSource += ', ' + reference.volume;
        if (reference.issue) apaSource += '(' + reference.issue + ')';
        if (reference.pages) apaSource += ', ' + reference.pages;
      }
      return authorName + ' (' + year + '). ' + title + '. ' + apaSource + '.' + url;
    }

    if (style === 'mla') {
      if (reference.type === 'article') {
        var mlaDetails = source;
        if (reference.volume) mlaDetails += ', vol. ' + reference.volume;
        if (reference.issue) mlaDetails += ', no. ' + reference.issue;
        if (reference.pages) mlaDetails += ', pp. ' + reference.pages;
        return authorName + ' "' + title + '." ' + mlaDetails + ', ' + yearWithPeriod + url;
      }
      return authorName + ' ' + (reference.type === 'website' ? '"' + title + '." ' : title + '. ')
        + source + ', ' + yearWithPeriod + url;
    }

    if (reference.type === 'article') {
      var chicagoDetails = source;
      if (reference.volume) chicagoDetails += ' ' + reference.volume;
      if (reference.issue) chicagoDetails += ', no. ' + reference.issue;
      if (reference.pages) chicagoDetails += ': ' + reference.pages;
      return authorName + ' ' + yearWithPeriod + ' "' + title + '." ' + chicagoDetails + '.' + url;
    }
    return authorName + ' ' + yearWithPeriod + ' ' + (reference.type === 'website' ? '"' + title + '." ' : title + '. ')
      + source + '.' + url;
  }

  function sortReferences() {
    return references.slice().sort(function (first, second) {
      var firstKey = (first.authors || first.title).toLocaleLowerCase();
      var secondKey = (second.authors || second.title).toLocaleLowerCase();
      return firstKey.localeCompare(secondKey, 'ar', { sensitivity: 'base' });
    });
  }

  function addReference(reference) {
    nextId += 1;
    reference.id = nextId;
    references.push(reference);
    render();
  }

  function extractYear(message) {
    var dates = [
      message.published,
      message['published-print'],
      message['published-online'],
      message.issued,
      message.created
    ];

    for (var index = 0; index < dates.length; index += 1) {
      var parts = dates[index] && dates[index]['date-parts'];
      var year = parts && parts[0] && parts[0][0];
      if (year && Number.isFinite(Number(year))) return String(year);
    }
    return '';
  }

  function metadataValue(value) {
    return Array.isArray(value) ? value[0] || '' : value || '';
  }

  function createReferenceFromDoi(message, doi) {
    var title = metadataValue(message.title);
    if (!title) throw new Error('لا يتضمن سجل DOI عنوانًا يمكن توثيقه.');

    var container = metadataValue(message['container-title']);
    var bookTypes = ['book', 'book-chapter', 'chapter', 'entry-dictionary', 'entry-encyclopedia', 'monograph', 'reference-book'];
    var webTypes = ['dataset', 'web-content', 'webpage', 'post-weblog'];
    var articleTypes = ['article-journal', 'article-magazine', 'article-newspaper', 'journal-article', 'paper-conference', 'proceedings-article', 'reference-entry'];
    var type = bookTypes.includes(message.type)
      ? 'book'
      : webTypes.includes(message.type)
        ? 'website'
        : (container || articleTypes.includes(message.type))
          ? 'article'
          : 'book';
    var publication = container || metadataValue(message.publisher)
      || metadataValue(message.institution) || metadataValue(message.archive);
    if (!publication) {
      throw new Error('بيانات الناشر غير متوفرة لهذا DOI. أضف المرجع يدويًا.');
    }

    var doiAuthors = (message.author || []).map(function (author) {
      var family = author.family || author.literal || author.name || '';
      var given = author.family ? author.given || '' : '';
      var full = given ? given + ' ' + family : family;
      var initials = given.split(/\s+/).filter(Boolean).map(function (name) {
        return name.split('-').map(function (part) {
          return part ? part.charAt(0).toLocaleUpperCase() + '.' : '';
        }).join('-');
      }).join(' ');

      return {
        apa: family + (initials ? ', ' + initials : ''),
        full: full,
        reversed: given ? family + ', ' + given : family
      };
    }).filter(function (author) {
      return author.full;
    });
    var authors = doiAuthors.map(function (author) {
      return author.reversed;
    }).join('; ');

    return {
      type: type,
      authors: authors,
      doiAuthors: doiAuthors,
      title: title,
      year: extractYear(message),
      publication: publication,
      volume: message.volume || '',
      issue: message.issue || '',
      pages: message.page || message['article-number'] || '',
      url: 'https://doi.org/' + doi
    };
  }

  doiForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    var doiInput = doiForm.elements.doi;
    var doi = doiInput.value.trim()
      .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '')
      .replace(/^doi:\s*/i, '')
      .trim();

    if (!/^10\.\d{4,9}\/\S+$/i.test(doi)) {
      doiStatus.textContent = 'أدخل DOI بصيغة 10.xxxx/xxxxx أو الصق رابط doi.org.';
      doiInput.focus();
      return;
    }

    doiButton.disabled = true;
    doiButton.textContent = 'جارٍ استرجاع المرجع…';
    doiStatus.textContent = 'جارٍ جلب بيانات المصدر عبر DOI…';

    try {
      var doiPath = doi.split('/').map(function (part) {
        return encodeURIComponent(part);
      }).join('/');
      var response = await fetch('https://doi.org/' + doiPath, {
        headers: { Accept: 'application/vnd.citationstyles.csl+json' }
      });
      if (response.status === 404) {
        doiStatus.textContent = 'لم نعثر على هذا DOI في Crossref. تحقق منه أو أدخل المرجع يدويًا.';
        return;
      }
      if (!response.ok) {
        doiStatus.textContent = 'تعذر جلب بيانات المرجع (HTTP ' + response.status + '). جرّب لاحقًا أو أدخله يدويًا.';
        return;
      }

      var payload = await response.json();
      var reference = createReferenceFromDoi(payload.message || payload, doi);
      addReference(reference);
      doiInput.value = '';
      doiStatus.textContent = 'تم استرجاع المرجع وإضافته إلى قائمتك.';
    } catch (error) {
      doiStatus.textContent = error instanceof Error && error.name === 'Error'
        ? error.message
        : 'تعذر استرجاع بيانات DOI. تحقق من اتصال الإنترنت وحاول مجددًا.';
    } finally {
      doiButton.disabled = false;
      doiButton.textContent = 'استرجع المرجع';
    }
  });

  function render() {
    var sortedReferences = sortReferences();
    var style = styleSelect.value;
    list.replaceChildren();
    count.textContent = references.length + (references.length === 1 ? ' مرجع' : ' مراجع');
    copyButton.disabled = references.length === 0;
    result.value = sortedReferences.map(function (reference) {
      return formatReference(reference, style);
    }).join('\n\n');

    sortedReferences.forEach(function (reference) {
      var item = document.createElement('article');
      item.className = 'bibliography-item';

      var content = document.createElement('p');
      content.textContent = formatReference(reference, style);

      var removeButton = document.createElement('button');
      removeButton.className = 'bibliography-item__remove';
      removeButton.type = 'button';
      removeButton.setAttribute('data-remove-reference', reference.id);
      removeButton.setAttribute('aria-label', 'حذف مرجع: ' + reference.title);
      removeButton.textContent = 'حذف';

      item.append(content, removeButton);
      list.appendChild(item);
    });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!form.reportValidity()) return;

    var fields = new FormData(form);
    var year = fields.get('year');
    addReference({
      type: fields.get('type'),
      authors: fields.get('authors').trim(),
      title: fields.get('title').trim(),
      year: year ? String(year) : '',
      publication: fields.get('publication').trim(),
      volume: fields.get('volume').trim(),
      issue: fields.get('issue').trim(),
      pages: fields.get('pages').trim(),
      url: fields.get('url').trim()
    });

    form.reset();
    updateSourceFields();
    status.textContent = 'أُضيف المرجع إلى قائمتك.';
  });

  list.addEventListener('click', function (event) {
    var removeButton = event.target.closest('[data-remove-reference]');
    if (!removeButton) return;
    references = references.filter(function (reference) {
      return String(reference.id) !== removeButton.getAttribute('data-remove-reference');
    });
    status.textContent = 'حُذف المرجع من قائمتك.';
    render();
  });

  typeSelect.addEventListener('change', updateSourceFields);
  styleSelect.addEventListener('change', render);
  copyButton.addEventListener('click', function () {
    if (!result.value) return;
    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      result.focus();
      result.select();
      status.textContent = 'تعذر النسخ تلقائيًا. حُددت القائمة؛ انسخها يدويًا.';
      return;
    }
    navigator.clipboard.writeText(result.value).then(function () {
      status.textContent = 'نُسخت قائمة المراجع.';
    }).catch(function () {
      result.focus();
      result.select();
      status.textContent = 'تعذر النسخ تلقائيًا. حُددت القائمة؛ انسخها يدويًا.';
    });
  });

  updateSourceFields();
  render();
}());
