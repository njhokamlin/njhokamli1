(function () {
  var courseList = document.querySelector('[data-course-list]');
  var addButton = document.querySelector('[data-add-course]');
  var result = document.querySelector('[data-grade-result]');
  var message = document.querySelector('[data-grade-message]');
  var nextCourseNumber = 0;

  if (!courseList || !addButton || !result || !message) return;

  function addCourse(name) {
    nextCourseNumber += 1;
    var row = document.createElement('article');
    row.className = 'grade-course';
    row.setAttribute('data-course-row', '');

    var heading = document.createElement('div');
    heading.className = 'grade-course__heading';

    var number = document.createElement('span');
    number.className = 'grade-course__number';
    number.textContent = 'مادة ' + nextCourseNumber;

    var courseName = name || 'مادة ' + nextCourseNumber;
    var nameId = 'grade-course-name-' + nextCourseNumber;
    var gradeId = 'grade-course-mark-' + nextCourseNumber;
    var weightId = 'grade-course-weight-' + nextCourseNumber;

    var removeButton = document.createElement('button');
    removeButton.className = 'grade-course__remove';
    removeButton.type = 'button';
    removeButton.setAttribute('data-remove-course', '');
    removeButton.setAttribute('aria-label', 'حذف ' + courseName);
    removeButton.textContent = 'حذف المادة';

    var fields = document.createElement('div');
    fields.className = 'grade-course__fields';

    var nameLabel = document.createElement('label');
    nameLabel.htmlFor = nameId;
    nameLabel.textContent = 'اسم المادة';
    var nameInput = document.createElement('input');
    nameInput.id = nameId;
    nameInput.type = 'text';
    nameInput.value = courseName;
    nameInput.setAttribute('data-course-name', '');

    var gradeLabel = document.createElement('label');
    gradeLabel.htmlFor = gradeId;
    gradeLabel.textContent = 'النقطة من 20';
    var gradeInput = document.createElement('input');
    gradeInput.id = gradeId;
    gradeInput.type = 'number';
    gradeInput.min = '0';
    gradeInput.max = '20';
    gradeInput.step = '0.01';
    gradeInput.inputMode = 'decimal';
    gradeInput.placeholder = 'مثال: 14.5';
    gradeInput.setAttribute('data-grade', '');

    var weightLabel = document.createElement('label');
    weightLabel.htmlFor = weightId;
    weightLabel.textContent = 'المعامل';
    var weightInput = document.createElement('input');
    weightInput.id = weightId;
    weightInput.type = 'number';
    weightInput.min = '0.01';
    weightInput.step = '0.01';
    weightInput.value = '1';
    weightInput.inputMode = 'decimal';
    weightInput.setAttribute('data-weight', '');

    fields.append(
      createField(nameLabel, nameInput),
      createField(gradeLabel, gradeInput),
      createField(weightLabel, weightInput)
    );
    heading.append(number, removeButton);
    row.append(heading, fields);
    courseList.appendChild(row);
    updateAverage();
  }

  function createField(label, input) {
    var field = document.createElement('div');
    field.className = 'grade-course__field';
    field.append(label, input);
    return field;
  }

  function updateAverage() {
    var rows = courseList.querySelectorAll('[data-course-row]');
    var weightedTotal = 0;
    var totalWeight = 0;
    var includedCourses = 0;
    var hasInvalidValue = false;

    rows.forEach(function (row) {
      var gradeInput = row.querySelector('[data-grade]');
      var weightInput = row.querySelector('[data-weight]');
      var nameInput = row.querySelector('[data-course-name]');
      var removeButton = row.querySelector('[data-remove-course]');
      var courseName = nameInput.value.trim() || 'المادة';
      removeButton.setAttribute('aria-label', 'حذف ' + courseName);

      if (gradeInput.value === '') {
        gradeInput.removeAttribute('aria-invalid');
        weightInput.removeAttribute('aria-invalid');
        return;
      }

      var grade = Number(gradeInput.value);
      var weight = Number(weightInput.value);
      var validGrade = Number.isFinite(grade) && grade >= 0 && grade <= 20;
      var validWeight = Number.isFinite(weight) && weight > 0;

      gradeInput.toggleAttribute('aria-invalid', !validGrade);
      weightInput.toggleAttribute('aria-invalid', !validWeight);
      if (!validGrade || !validWeight) {
        hasInvalidValue = true;
        return;
      }

      weightedTotal += grade * weight;
      totalWeight += weight;
      includedCourses += 1;
    });

    if (hasInvalidValue) {
      result.textContent = '— / 20';
      message.textContent = 'تحقق من إدخال نقطة بين 0 و20 ومعامل أكبر من صفر.';
      return;
    }

    if (!includedCourses || !totalWeight) {
      result.textContent = '— / 20';
      message.textContent = 'أدخل نقطة واحدة على الأقل. النقاط الفارغة لا تدخل في الحساب.';
      return;
    }

    result.textContent = (weightedTotal / totalWeight).toFixed(2) + ' / 20';
    message.textContent = 'عدد المواد المحسوبة: ' + includedCourses + ' · مجموع المعاملات: ' + totalWeight.toFixed(2);
  }

  addButton.addEventListener('click', function () {
    addCourse();
  });

  courseList.addEventListener('input', updateAverage);
  courseList.addEventListener('click', function (event) {
    var removeButton = event.target.closest('[data-remove-course]');
    if (!removeButton) return;
    removeButton.closest('[data-course-row]').remove();
    updateAverage();
  });

  for (var index = 1; index <= 7; index += 1) {
    addCourse('مادة ' + index);
  }
}());
