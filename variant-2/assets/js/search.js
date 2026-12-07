(function (global) {
  let products = [];
  let categories = [];
  let brands = [];

  function normalize(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/ё/g, "е")
      .trim();
  }

  const synonyms = {
    минвата: "каменная вата",
    "мин. вата": "каменная вата",
    пенопласт: "xps",
    экструзия: "xps",
    мембрана: "изоспан",
    стекловата: "стекловолокно",
  };

  function expandQuery(q) {
    const n = normalize(q);
    return synonyms[n] ? `${n} ${synonyms[n]}` : n;
  }

  function scoreProduct(p, q) {
    const hay = normalize(
      [
        p.nameRu,
        p.nameKz,
        p.article,
        p.descriptionRu,
        p.descriptionKz,
        ...(Object.values(p.attributes || {}) || []),
      ].join(" ")
    );
    if (!q) return 0;
    if (hay.includes(q)) return 10;
    const tokens = q.split(/\s+/).filter(Boolean);
    let s = 0;
    tokens.forEach((t) => {
      if (hay.includes(t)) s += 3;
    });
    return s;
  }

  function searchAll(query, limit = 8) {
    const q = expandQuery(query);
    if (!q) return { products: [], categories: [], brands: [] };

    const scoredProducts = products
      .map((p) => ({ item: p, score: scoreProduct(p, q) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((x) => x.item);

    const cats = categories
      .filter((c) => normalize(`${c.nameRu} ${c.nameKz}`).includes(q) || q.split(/\s+/).some((t) => normalize(`${c.nameRu} ${c.nameKz}`).includes(t)))
      .slice(0, 4);

    const brs = brands
      .filter((b) => normalize(`${b.name} ${b.nameRu || ""}`).includes(q))
      .slice(0, 4);

    return { products: scoredProducts, categories: cats, brands: brs };
  }

  function renderSuggest(container, query) {
    const res = searchAll(query, 5);
    if (!query.trim()) {
      container.classList.remove("is-open");
      container.innerHTML = "";
      return;
    }
    const lang = MamyrStore.getLang();
    const parts = [];
    if (res.products.length) {
      parts.push(`<div class="search-suggest__group"><div class="search-suggest__label">${MamyrI18n.t("search.products", "Товары")}</div>
        ${res.products
          .map(
            (p) =>
              `<a href="product.html?id=${encodeURIComponent(p.slug)}">${MamyrI18n.localized(p, "name")}</a>`
          )
          .join("")}</div>`);
    }
    if (res.categories.length) {
      parts.push(`<div class="search-suggest__group"><div class="search-suggest__label">${MamyrI18n.t("search.categories", "Категории")}</div>
        ${res.categories
          .map(
            (c) =>
              `<a href="category.html?id=${encodeURIComponent(c.slug)}">${MamyrI18n.localized(c, "name")}</a>`
          )
          .join("")}</div>`);
    }
    if (res.brands.length) {
      parts.push(`<div class="search-suggest__group"><div class="search-suggest__label">${MamyrI18n.t("search.brands", "Производители")}</div>
        ${res.brands
          .map((b) => `<a href="brand.html?id=${encodeURIComponent(b.slug)}">${b.name}</a>`)
          .join("")}</div>`);
    }
    if (!parts.length) {
      parts.push(
        `<div class="search-suggest__group"><p class="text-secondary">${MamyrI18n.t(
          "search.noResults",
          "По вашему запросу ничего не найдено"
        )}</p></div>`
      );
    }
    parts.push(
      `<a class="search-suggest__all" href="search.html?q=${encodeURIComponent(query)}">${MamyrI18n.t(
        "actions.showAllResults",
        "Показать все результаты"
      )}</a>`
    );
    container.innerHTML = parts.join("");
    container.classList.add("is-open");
    void lang;
  }

  function bindInput(input, suggest) {
    if (!input || !suggest) return;
    let timer;
    input.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => renderSuggest(suggest, input.value), 160);
    });
    input.addEventListener("focus", () => {
      if (input.value.trim()) renderSuggest(suggest, input.value);
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        suggest.classList.remove("is-open");
      }
      if (e.key === "Enter") {
        e.preventDefault();
        location.href = `search.html?q=${encodeURIComponent(input.value.trim())}`;
      }
    });
    document.addEventListener("click", (e) => {
      if (!suggest.contains(e.target) && e.target !== input) {
        suggest.classList.remove("is-open");
      }
    });
  }

  async function init() {
    const data = await MamyrData.loadMany(["products", "categories", "brands"]);
    products = data.products;
    categories = data.categories;
    brands = data.brands;

    document.querySelectorAll("[data-search-root]").forEach((root) => {
      const input = root.querySelector("[data-search-input]");
      const suggest = root.querySelector("[data-search-suggest]");
      const form = root.closest("form") || root.querySelector("form");
      bindInput(input, suggest);
      if (form) {
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          location.href = `search.html?q=${encodeURIComponent((input && input.value.trim()) || "")}`;
        });
      }
    });
  }

  function searchProducts(query) {
    const q = expandQuery(query);
    if (!q) return [];
    return products
      .map((p) => ({ item: p, score: scoreProduct(p, q) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.item);
  }

  global.MamyrSearch = { init, searchAll, searchProducts };
})(window);
