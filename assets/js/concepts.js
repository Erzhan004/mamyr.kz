(function () {
  const root = document.body.dataset.concept;
  if (!root) return;

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  async function load() {
    const [categories, applications] = await Promise.all([
      fetch("data/categories.json").then((r) => r.json()),
      fetch("data/applications.json").then((r) => r.json()),
    ]);
    categories.sort((a, b) => a.sortOrder - b.sortOrder);

    if (root === "a") renderA(categories, applications);
    if (root === "b") renderB(categories, applications);
    if (root === "c") renderC(categories, applications);
  }

  function renderA(categories, applications) {
    const index = document.querySelector("[data-concept-index]");
    if (index) {
      index.innerHTML = categories
        .map(
          (c, i) => `<a class="a-index__row" href="category.html?id=${c.slug}">
            <span class="a-index__num">${pad(i + 1)}</span>
            <span class="a-index__name">${c.nameRu}</span>
            <span class="a-index__count">${c.productCount} позиций</span>
            <img class="a-index__thumb" src="${c.image}" alt="" width="96" height="72" loading="lazy">
          </a>`
        )
        .join("");
    }
    const apps = document.querySelector("[data-concept-apps]");
    if (apps) {
      apps.innerHTML = applications
        .map(
          (a) => `<a href="application.html?id=${a.slug}"><strong>${a.nameRu}</strong><span>→</span></a>`
        )
        .join("");
    }
  }

  function renderB(categories, applications) {
    const matrix = document.querySelector("[data-concept-matrix]");
    if (matrix) {
      matrix.innerHTML = categories
        .map(
          (c) => `<a class="b-cell" href="category.html?id=${c.slug}">
            <img src="${c.image}" alt="" width="120" height="90" loading="lazy">
            <div>
              <div class="b-cell__name">${c.nameRu}</div>
              <div class="b-cell__meta">${c.productCount} товаров · открыть</div>
            </div>
          </a>`
        )
        .join("");
    }
    const count = document.querySelector("[data-concept-count]");
    if (count) count.textContent = `${categories.length} категорий`;
    const chips = document.querySelector("[data-concept-chips]");
    if (chips) {
      chips.innerHTML = applications
        .map((a) => `<a href="application.html?id=${a.slug}">${a.nameRu}</a>`)
        .join("");
    }
  }

  function renderC(categories, applications) {
    const chapters = document.querySelector("[data-concept-chapters]");
    if (chapters) {
      chapters.innerHTML = categories
        .slice(0, 6)
        .map(
          (c, i) => `<article class="c-chapter-block${i % 2 ? " c-chapter-block--flip" : ""}">
            <figure class="c-chapter-block__media">
              <img src="${c.image}" alt="${c.nameRu}" width="960" height="600" loading="lazy">
              <figcaption>Каталог МАМЫР · ${c.nameRu}</figcaption>
            </figure>
            <div class="c-chapter-block__text">
              <div class="c-chapter-block__num">Глава ${pad(i + 1)}</div>
              <h3>${c.nameRu}</h3>
              <p>${c.descriptionRu}</p>
              <a href="category.html?id=${c.slug}">Смотреть материалы →</a>
            </div>
          </article>`
        )
        .join("");
    }
    const rail = document.querySelector("[data-concept-rail]");
    if (rail) {
      rail.innerHTML = applications
        .map(
          (a) => `<a href="application.html?id=${a.slug}">
            <img src="${a.image}" alt="" width="96" height="72" loading="lazy">
            <div><strong>${a.nameRu}</strong><span>${a.descriptionRu}</span></div>
            <span>→</span>
          </a>`
        )
        .join("");
    }
  }

  load().catch((err) => console.error("Concept data failed", err));
})();
