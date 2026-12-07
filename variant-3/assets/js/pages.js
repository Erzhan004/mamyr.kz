(function (global) {
  function qs(name) {
    return new URLSearchParams(location.search).get(name);
  }

  function documentAction(doc) {
    if (!doc.fileUrl || doc.fileUrl === "#") {
      return `<span class="text-caption">${MamyrStore.getLang() === "kz" ? "Файл тіркелмеген" : "Файл не приложен"}</span>`;
    }
    return `<a class="btn btn--secondary btn--sm" href="${doc.fileUrl}">${MamyrI18n.t("actions.download", "Скачать")}</a>`;
  }

  const MAP_CITY_ORDER = [
    "almaty",
    "astana",
    "shymkent",
    "aktau",
    "aktobe",
    "atyrau",
    "karaganda",
    "kostanay",
    "uralsk",
    "ust-kamenogorsk",
  ];

  async function loadKazakhstanMap(host) {
    const src = host.dataset.mapSrc || "assets/images/map/kazakhstan.svg";
    const res = await fetch(src);
    if (!res.ok) throw new Error(`Map SVG failed: ${res.status}`);
    const text = (await res.text()).replace(/<\?xml[\s\S]*?\?>/i, "").trim();
    host.innerHTML = text;
    return host.querySelector("#kz-map, svg");
  }

  function initBranchMap(svg, branches, citiesData) {
    const cityList = document.getElementById("map-city-list");
    if (!svg) return;

    const card = document.getElementById("map-card");
    const cardCity = document.getElementById("map-card-city");
    const cardAddr = document.getElementById("map-card-address");
    const cardPhone = document.getElementById("map-card-phone");
    const cardEmail = document.getElementById("map-card-email");
    const cardCall = document.getElementById("map-card-call");
    const cardMore = document.getElementById("map-card-more");

    const mCard = document.getElementById("map-card-mobile");
    const mCardCity = document.getElementById("map-card-mobile-city");
    const mCardAddr = document.getElementById("map-card-mobile-address");
    const mCardPhone = document.getElementById("map-card-mobile-phone");
    const mCardEmail = document.getElementById("map-card-mobile-email");
    const mCardCall = document.getElementById("map-card-mobile-call");
    const mCardMore = document.getElementById("map-card-mobile-more");

    const citiesById = {};
    (citiesData || []).forEach((c) => {
      citiesById[c.id] = c;
    });
    const branchById = {};
    (branches || []).forEach((b) => {
      branchById[b.cityId || b.id] = b;
    });

    let activeId = null;
    const markerEls = {};

    function cityName(cityId) {
      return MamyrI18n.localized(citiesById[cityId] || { nameRu: cityId, nameKz: cityId }, "name");
    }

    function syncMarkerLabels() {
      Object.entries(markerEls).forEach(([id, el]) => {
        const name = cityName(id);
        el.setAttribute("aria-label", name);
        const label = el.querySelector(".kz-marker__label");
        if (label) label.textContent = name;
      });
    }

    function fillCard(cityId) {
      const branch = branchById[cityId];
      if (!branch) return;
      const name = cityName(cityId);
      const address = MamyrI18n.localized(branch, "address") || "";
      const phone = branch.phone || "";
      const tel = phone.replace(/\D/g, "");
      const email = branch.email || "";
      const moreHref = `contacts.html?city=${cityId}`;

      function apply(cCity, cAddr, cPhone, cEmail, cCall, cMore, cRoot) {
        if (!cRoot) return;
        if (cCity) cCity.textContent = name;
        if (cAddr) cAddr.textContent = address;
        if (cPhone) {
          cPhone.textContent = phone;
          cPhone.href = `tel:+${tel}`;
        }
        if (cEmail) {
          cEmail.textContent = email;
          cEmail.href = `mailto:${email}`;
        }
        if (cCall) cCall.href = `tel:+${tel}`;
        if (cMore) cMore.href = moreHref;
        cRoot.hidden = false;
      }

      apply(cardCity, cardAddr, cardPhone, cardEmail, cardCall, cardMore, card);
      apply(mCardCity, mCardAddr, mCardPhone, mCardEmail, mCardCall, mCardMore, mCard);
    }

    function activateCity(cityId) {
      if (!branchById[cityId]) return;
      if (activeId && markerEls[activeId]) markerEls[activeId].classList.remove("is-active");
      if (cityList) {
        cityList.querySelectorAll(".map-city-list__btn").forEach((b) => {
          b.classList.toggle("is-active", b.dataset.cityId === cityId);
        });
        const select = cityList.querySelector("[data-map-city-select]");
        if (select) select.value = cityId;
      }
      activeId = cityId;
      if (markerEls[cityId]) markerEls[cityId].classList.add("is-active");
      fillCard(cityId);
      if (window.innerWidth < 1024 && mCard && !mCard.hidden) {
        mCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }

    // Markers are baked into the prebuilt geographic SVG
    svg.querySelectorAll(".kz-marker[data-city-id]").forEach((g) => {
      const cityId = g.getAttribute("data-city-id");
      if (!branchById[cityId]) {
        g.setAttribute("hidden", "");
        return;
      }
      markerEls[cityId] = g;
      const onActivate = () => activateCity(cityId);
      g.addEventListener("click", onActivate);
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onActivate();
        }
      });
    });

    syncMarkerLabels();

    if (cityList) {
      const options = MAP_CITY_ORDER.filter((id) => branchById[id]);
      cityList.innerHTML = `<label class="map-city-select">Город<select class="select" data-map-city-select>${options
        .map((id) => `<option value="${id}">${cityName(id)}</option>`).join("")}</select></label>
        <div class="map-city-buttons">${options
          .map((id) => `<button type="button" class="map-city-list__btn" data-city-id="${id}">${cityName(id)}</button>`)
          .join("")}</div>`;
      cityList.addEventListener("click", (e) => {
        const btn = e.target.closest(".map-city-list__btn");
        if (btn) activateCity(btn.dataset.cityId);
      });
      cityList.querySelector("[data-map-city-select]")?.addEventListener("change", (e) => activateCity(e.target.value));
    }

    document.addEventListener("mamyr:langchange", () => {
      syncMarkerLabels();
      if (cityList) {
        cityList.querySelectorAll(".map-city-list__btn").forEach((b) => {
          b.textContent = cityName(b.dataset.cityId);
        });
      }
      if (activeId) fillCard(activeId);
    });

    activateCity(branchById.astana ? "astana" : MAP_CITY_ORDER.find((id) => branchById[id]));
  }

  async function home() {
    const data = await MamyrData.loadMany(["categories", "applications", "brands", "cities", "branches", "products"]);
    const branchCityCount = new Set(data.branches.map((branch) => branch.cityId || branch.id)).size;
    document.querySelectorAll("[data-map-city-count]").forEach((el) => { el.textContent = String(branchCityCount); });
    const topCategories = data.categories
      .filter((c) => !c.parentId)
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const sidebar = document.querySelector("[data-home-sidebar]");
    if (sidebar) {
      sidebar.innerHTML = topCategories
        .map((c) => `<a href="category.html?id=${encodeURIComponent(c.slug)}">${MamyrI18n.localized(c, "name")}<span>→</span></a>`)
        .join("");
    }
    const cats = document.querySelector("[data-home-categories]");
    if (cats) {
      cats.innerHTML = topCategories.map(MamyrUI.categoryCard).join("");
    }
    const apps = document.querySelector("[data-home-applications]");
    if (apps) apps.innerHTML = data.applications.map(MamyrUI.applicationCard).join("");
    const brands = document.querySelector("[data-home-brands]");
    if (brands) brands.innerHTML = data.brands.slice(0, 8).map(MamyrUI.brandCard).join("");
    const brandsMap = Object.fromEntries(data.brands.map((b) => [b.id, b]));
    const samples = document.querySelector("[data-home-products]");
    if (samples) {
      samples.innerHTML = data.products.slice(0, 4).map((p) => MamyrUI.productCard(p, brandsMap[p.brandId])).join("");
      MamyrForms.init();
    }

    const appSelect = document.querySelector("[data-finder-app]");
    const catSelect = document.querySelector("[data-finder-category]");
    const thicknessSelect = document.querySelector("[data-finder-thickness]");
    if (appSelect) appSelect.innerHTML += data.applications.map((a) => `<option value="${a.id}">${MamyrI18n.localized(a, "name")}</option>`).join("");
    if (catSelect) catSelect.innerHTML += topCategories.map((c) => `<option value="${c.slug}">${MamyrI18n.localized(c, "name")}</option>`).join("");
    const refreshThickness = () => {
      const categoryId = catSelect?.value || "";
      const values = [...new Set(data.products.filter((p) => !categoryId || p.categoryId === categoryId)
        .map((p) => p.attributes?.thickness).filter((v) => v != null))].sort((a, b) => a - b);
      if (thicknessSelect) {
        thicknessSelect.innerHTML = `<option value="">Любая толщина</option>${values.map((v) => `<option value="${v}">${v} мм</option>`).join("")}`;
        thicknessSelect.disabled = !values.length;
      }
    };
    catSelect?.addEventListener("change", refreshThickness);
    refreshThickness();
    document.querySelector("[data-quick-finder]")?.addEventListener("submit", (e) => {
      e.preventDefault();
      let categoryId = catSelect?.value || "";
      if (!categoryId && appSelect?.value) {
        categoryId = data.applications.find((a) => a.id === appSelect.value)?.categoryIds?.[0] || "";
      }
      if (!categoryId) categoryId = topCategories[0]?.slug || "";
      const params = new URLSearchParams({ id: categoryId });
      if (appSelect?.value) params.append("app", appSelect.value);
      if (thicknessSelect?.value) params.append("thickness", thicknessSelect.value);
      location.href = `category.html?${params}`;
    });

    const mapHost = document.getElementById("kz-map-host");
    if (mapHost) {
      try {
        const svg = await loadKazakhstanMap(mapHost);
        initBranchMap(svg, data.branches || [], data.cities);
      } catch (err) {
        console.error(err);
        mapHost.innerHTML = '<p class="map-section__svg-fallback">Не удалось загрузить карту. <a href="contacts.html">Контакты филиалов</a></p>';
      }
    }
  }

  async function catalog() {
    const data = await MamyrData.loadMany(["categories", "applications"]);
    const host = document.querySelector("[data-catalog-grid]");
    if (host) {
      host.innerHTML = data.categories
        .filter((c) => !c.parentId)
        .slice()
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(MamyrUI.categoryCard)
        .join("");
    }
    const apps = document.querySelector("[data-catalog-apps]");
    if (apps) apps.innerHTML = data.applications.map(MamyrUI.applicationCard).join("");
  }

  async function categoryPage() {
    const id = qs("id");
    const data = await MamyrData.loadMany(["categories", "products", "brands", "applications"]);
    const category = MamyrData.byId(data.categories, id);
    if (!category) {
      location.href = "404.html";
      return;
    }
    const title = MamyrI18n.localized(category, "name");
    document.title = `${title} — МАМЫР`;
    const h1 = document.querySelector("[data-category-title]");
    if (h1) h1.textContent = title;
    const crumb = document.querySelector("[data-crumb-current]");
    if (crumb) crumb.textContent = title;

    let allProducts = data.products.filter((p) => p.categoryId === category.id);
    if (!allProducts.length && category.parentId) {
      allProducts = data.products.filter((p) => p.categoryId === category.parentId);
    }
    let state = MamyrFilters.parseState(MamyrFilters.getParams());
    let view = localStorage.getItem("mamyr_v3_category_view") || "grid";

    const brandsMap = Object.fromEntries(data.brands.map((b) => [b.id, b]));

    function render() {
      let list = MamyrFilters.filterProducts(allProducts, state, brandsMap);
      list = MamyrFilters.sortProducts(list, state.sort);
      const countEl = document.querySelector("[data-results-count]");
      if (countEl) {
        countEl.textContent = `${list.length} ${MamyrI18n.t("common.found", "найдено")}`;
      }
      const grid = document.querySelector("[data-product-grid]");
      if (grid) {
        grid.classList.toggle("product-results--list", view === "list");
        grid.classList.toggle("grid", view !== "list");
        grid.classList.toggle("grid-3", view !== "list");
        grid.innerHTML = list.length
          ? list.map((p) => view === "list" ? productListRow(p, brandsMap[p.brandId]) : MamyrUI.productCard(p, brandsMap[p.brandId])).join("")
          : `<div class="empty-state"><h3>${MamyrI18n.t(
              "filters.empty",
              "Нет товаров по выбранным фильтрам"
            )}</h3><p>${MamyrI18n.t(
              "filters.emptyHint",
              "Сбросьте фильтры или измените параметры"
            )}</p><button type="button" class="btn btn--secondary" data-reset-filters>${MamyrI18n.t(
              "actions.resetFilters",
              "Сбросить всё"
            )}</button></div>`;
        grid.querySelectorAll("[data-reset-filters]").forEach((b) =>
          b.addEventListener("click", () => {
            state = MamyrFilters.parseState(new URLSearchParams());
            sync();
          })
        );
        MamyrForms.init();
      }
      document.querySelectorAll("[data-view]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.view === view);
        btn.setAttribute("aria-pressed", btn.dataset.view === view ? "true" : "false");
      });
      const badge = document.querySelector("[data-filter-count]");
      const n = MamyrFilters.activeCount(state);
      if (badge) {
        badge.textContent = n ? String(n) : "";
        badge.hidden = !n;
      }
      MamyrFilters.renderActiveChips(document.querySelector("[data-active-filters]"), state, data.brands, (key, value) => {
        if (key === "ALL") state = { brand: [], application: [], thickness: [], density: [], stock: "", priceMin: "", priceMax: "", sort: state.sort };
        else if (Array.isArray(state[key])) state[key] = state[key].filter((v) => v !== value);
        else state[key] = "";
        sync();
      });
    }

    function sync(push = true) {
      MamyrFilters.writeUrl(state, { id: category.slug });
      if (!push) history.replaceState(null, "", location.href);
      MamyrFilters.renderFilters(document.querySelector("[data-filters-desktop]"), {
        products: allProducts,
        brands: data.brands,
        applications: data.applications,
        filterKeys: category.filterKeys,
        state,
        onChange: (s) => {
          state = { ...state, ...s };
          sync();
        },
      });
      MamyrFilters.renderFilters(document.querySelector("[data-filters-mobile]"), {
        products: allProducts,
        brands: data.brands,
        applications: data.applications,
        filterKeys: category.filterKeys,
        state,
        onChange: (s) => {
          state = { ...state, ...s };
          // keep sheet open
          MamyrFilters.writeUrl(state, { id: category.slug });
          render();
        },
      });
      const sort = document.querySelector("[data-sort]");
      if (sort) sort.value = state.sort;
      render();
    }

    const sort = document.querySelector("[data-sort]");
    if (sort) {
      sort.addEventListener("change", () => {
        state.sort = sort.value;
        sync();
      });
    }
    document.querySelectorAll("[data-view]").forEach((btn) => btn.addEventListener("click", () => {
      view = btn.dataset.view;
      localStorage.setItem("mamyr_v3_category_view", view);
      render();
    }));

    document.querySelectorAll("[data-open-filters]").forEach((btn) => {
      btn.addEventListener("click", () => document.getElementById("filters-sheet")?.classList.add("is-open"));
    });
    document.querySelectorAll("[data-close-filters]").forEach((btn) => {
      btn.addEventListener("click", () => document.getElementById("filters-sheet")?.classList.remove("is-open"));
    });
    document.querySelector("[data-apply-filters]")?.addEventListener("click", () => {
      document.getElementById("filters-sheet")?.classList.remove("is-open");
      sync();
    });

    window.addEventListener("popstate", () => {
      state = MamyrFilters.parseState(MamyrFilters.getParams());
      sync(false);
    });
    document.addEventListener("mamyr:citychange", () => render());

    sync(false);

    function productListRow(product, brand) {
      const offer = MamyrData.getRegionalOffer(product, MamyrStore.getCityId());
      const img = product.images?.[0] || "assets/images/products/placeholder.svg";
      const attrs = MamyrUI.attrLines(product, 5).map((line) => `<span>${line}</span>`).join("");
      const name = MamyrI18n.localized(product, "name");
      return `<article class="product-row">
        <a class="product-row__media" href="product.html?id=${encodeURIComponent(product.slug)}"><img src="${img}" alt="" loading="lazy"></a>
        <div class="product-row__main"><span class="card-product__brand">${brand?.name || ""}</span><h3><a href="product.html?id=${encodeURIComponent(product.slug)}">${name}</a></h3><div class="product-row__attrs">${attrs}</div></div>
        <div class="product-row__offer">${MamyrUI.priceBlock(product, offer)}${MamyrUI.stockBadge(offer)}</div>
        <div class="product-row__actions"><button class="btn btn--primary btn--sm" type="button" data-open-request data-product-id="${product.id}" data-product-name="${name}" data-article="${product.article || ""}">Оставить заявку</button><button type="button" class="compare-toggle" data-compare-id="${product.id}">Сравнить</button></div>
      </article>`;
    }
  }

  async function productPage() {
    const id = qs("id");
    const data = await MamyrData.loadMany(["products", "brands", "categories", "documents"]);
    const product = MamyrData.byId(data.products, id);
    if (!product) {
      location.href = "404.html";
      return;
    }
    const brand = MamyrData.byId(data.brands, product.brandId);
    const category = MamyrData.byId(data.categories, product.categoryId);
    const name = MamyrI18n.localized(product, "name");
    document.title = `${name} — МАМЫР`;

    const setText = (sel, val) => {
      const el = document.querySelector(sel);
      if (el) el.textContent = val || "";
    };
    setText("[data-product-title]", name);
    setText("[data-product-brand]", brand ? brand.name : "");
    setText("[data-product-article]", product.article ? `${MamyrI18n.t("product.article", "Артикул")}: ${product.article}` : "");
    setText("[data-crumb-category]", category ? MamyrI18n.localized(category, "name") : "");
    const crumbCat = document.querySelector("[data-crumb-category-link]");
    if (crumbCat && category) crumbCat.href = `category.html?id=${category.slug}`;
    setText("[data-crumb-current]", name);
    setText("[data-product-description]", MamyrI18n.localized(product, "description"));
    document.querySelectorAll("[data-compare-product]").forEach((btn) => {
      btn.dataset.compareId = product.id;
    });
    document.dispatchEvent(new CustomEvent("mamyr:comparechange", { detail: { ids: window.MamyrCompare?.read?.() || [] } }));

    const imgs = product.images?.length ? product.images : ["assets/images/products/placeholder.svg"];
    const main = document.querySelector("[data-gallery-main]");
    const thumbs = document.querySelector("[data-gallery-thumbs]");
    function showImg(src) {
      if (main) main.innerHTML = `<img src="${src}" alt="${name}" width="800" height="800">`;
    }
    showImg(imgs[0]);
    if (thumbs) {
      thumbs.innerHTML = imgs
        .map(
          (src, i) =>
            `<button type="button" aria-current="${i === 0}" data-src="${src}"><img src="${src}" alt="" width="96" height="96"></button>`
        )
        .join("");
      thumbs.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-src]");
        if (!btn) return;
        thumbs.querySelectorAll("button").forEach((b) => b.setAttribute("aria-current", "false"));
        btn.setAttribute("aria-current", "true");
        showImg(btn.dataset.src);
      });
    }
    main?.addEventListener("click", () => {
      const img = main.querySelector("img");
      if (img) window.open(img.src, "_blank");
    });

    const keyAttrs = document.querySelector("[data-product-key-attrs]");
    if (keyAttrs) {
      keyAttrs.innerHTML = MamyrUI.attrLines(product, 4)
        .map((l) => `<div>${l}</div>`)
        .join("");
    }

    const specs = document.querySelector("[data-product-specs]");
    if (specs) {
      const attrs = product.attributes || {};
      specs.innerHTML = Object.keys(attrs)
        .map(
          (k) =>
            `<tr><th scope="row">${MamyrFilters.attrLabel(k)}</th><td>${attrs[k]}</td></tr>`
        )
        .join("");
    }

    const qtyInput = document.querySelector("[data-qty] input");
    document.querySelector("[data-qty-minus]")?.addEventListener("click", () => {
      if (!qtyInput) return;
      qtyInput.value = Math.max(1, Number(qtyInput.value || 1) - 1);
    });
    document.querySelector("[data-qty-plus]")?.addEventListener("click", () => {
      if (!qtyInput) return;
      qtyInput.value = Math.max(1, Number(qtyInput.value || 1) + 1);
    });

    function refreshOffer() {
      const offer = MamyrData.getRegionalOffer(product, MamyrStore.getCityId());
      const priceHost = document.querySelector("[data-product-price]");
      if (priceHost) priceHost.innerHTML = MamyrUI.priceBlock(product, offer);
      const stockHost = document.querySelector("[data-product-stock]");
      if (stockHost) stockHost.innerHTML = MamyrUI.stockBadge(offer);
      const cityHost = document.querySelector("[data-product-city]");
      if (cityHost) {
        const city = MamyrCity.getCurrentCity();
        cityHost.textContent = city
          ? MamyrI18n.localized(city, "name")
          : MamyrI18n.t("city.notSelected", "Выберите город");
      }
      const stickyPrice = document.querySelector("[data-sticky-price]");
      if (stickyPrice) {
        if (offer?.price != null && MamyrStore.getCityId()) {
          stickyPrice.textContent = `${MamyrData.formatPrice(offer.price, MamyrStore.getLang())} ₸`;
        } else stickyPrice.textContent = MamyrI18n.t("product.priceUnavailable", "Цена по запросу");
      }
    }
    refreshOffer();
    document.addEventListener("mamyr:citychange", refreshOffer);

    document.querySelectorAll("[data-request-product]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qty = document.querySelector("[data-qty] input")?.value;
        MamyrForms.openRequest({
          productId: product.id,
          productName: name,
          article: product.article,
          quantity: qty,
        });
      });
    });

    const docsHost = document.querySelector("[data-product-docs]");
    if (docsHost) {
      const docs = data.documents.filter(
        (d) => d.brandId === product.brandId || (product.documents || []).includes(d.id)
      );
      docsHost.innerHTML = docs.length
        ? docs
            .map(
              (d) => `<div class="doc-row">
            <div class="doc-row__icon">PDF</div>
            <div>
              <div>${MamyrI18n.localized(d, "name")}</div>
              <div class="doc-row__meta">${MamyrI18n.localized(d, "type")} · ${d.fileSize || ""} · ${
                d.demo ? MamyrI18n.t("common.demoNotice", "Демо") : ""
              }</div>
            </div>
            ${documentAction(d)}
          </div>`
            )
            .join("")
        : `<p class="text-secondary">${MamyrI18n.t("product.noDocuments", "Документы уточняйте у менеджера")}</p>`;
    }
  }

  async function searchPage() {
    const q = qs("q") || "";
    const input = document.querySelector("[data-search-page-input]");
    if (input) input.value = q;
    await MamyrSearch.init();
    const data = await MamyrData.loadMany(["products", "brands", "categories"]);
    const brandsMap = Object.fromEntries(data.brands.map((b) => [b.id, b]));
    const results = q.trim() ? MamyrSearch.searchProducts(q) : [];
    const count = document.querySelector("[data-search-count]");
    if (count) count.textContent = q.trim() ? `${results.length} ${MamyrI18n.t("common.found", "найдено")}` : "";
    const queryEl = document.querySelector("[data-search-query]");
    if (queryEl) queryEl.textContent = q ? `«${q}»` : "";
    const grid = document.querySelector("[data-search-grid]");
    const empty = document.querySelector("[data-search-empty]");
    if (!q.trim()) {
      if (grid) grid.innerHTML = "";
      if (empty) {
        empty.hidden = false;
        empty.querySelector("h2").textContent = MamyrI18n.t("search.emptyQuery", "Введите запрос");
      }
      return;
    }
    if (!results.length) {
      if (grid) grid.innerHTML = "";
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;
    if (grid) {
      grid.innerHTML = results.map((p) => MamyrUI.productCard(p, brandsMap[p.brandId])).join("");
      MamyrForms.init();
    }
    const cats = document.querySelector("[data-search-categories]");
    if (cats) {
      const related = MamyrSearch.searchAll(q, 20).categories;
      cats.innerHTML = related.map((c) => `<a class="chip" href="category.html?id=${c.slug}">${MamyrI18n.localized(c, "name")}</a>`).join("");
    }
  }

  async function applicationsPage() {
    const apps = await MamyrData.load("applications");
    const host = document.querySelector("[data-applications-grid]");
    if (host) host.innerHTML = apps.map(MamyrUI.applicationCard).join("");
  }

  async function applicationPage() {
    const id = qs("id");
    const data = await MamyrData.loadMany(["applications", "products", "brands", "categories"]);
    const app = MamyrData.byId(data.applications, id);
    if (!app) {
      location.href = "404.html";
      return;
    }
    const title = MamyrI18n.localized(app, "name");
    document.title = `${title} — МАМЫР`;
    document.querySelector("[data-app-title]") && (document.querySelector("[data-app-title]").textContent = title);
    document.querySelector("[data-app-desc]") &&
      (document.querySelector("[data-app-desc]").textContent = MamyrI18n.localized(app, "description"));
    document.querySelector("[data-crumb-current]") &&
      (document.querySelector("[data-crumb-current]").textContent = title);
    const media = document.querySelector("[data-app-media]");
    if (media) {
      const src = app.image || "assets/images/applications/placeholder.svg";
      media.innerHTML = `<img src="${src}" alt="${title}" width="1280" height="640" loading="eager">`;
    }

    const cats = data.categories.filter((c) => (app.categoryIds || []).includes(c.id));
    const catsHost = document.querySelector("[data-app-categories]");
    if (catsHost) catsHost.innerHTML = cats.map(MamyrUI.categoryCard).join("");

    const brandsMap = Object.fromEntries(data.brands.map((b) => [b.id, b]));
    let products = data.products.filter(
      (p) => (p.applications || []).includes(app.id) || (app.productIds || []).includes(p.id)
    );
    if (!products.length) {
      products = data.products.filter((p) => (app.categoryIds || []).includes(p.categoryId)).slice(0, 8);
    }
    const grid = document.querySelector("[data-app-products]");
    if (grid) {
      grid.innerHTML = products.map((p) => MamyrUI.productCard(p, brandsMap[p.brandId])).join("");
      MamyrForms.init();
    }
  }

  async function brandsPage() {
    const brands = await MamyrData.load("brands");
    const host = document.querySelector("[data-brands-grid]");
    const input = document.querySelector("[data-brands-search]");
    function render(q = "") {
      const n = q.trim().toLowerCase();
      const list = brands.filter((b) => !n || `${b.name} ${b.nameRu || ""}`.toLowerCase().includes(n));
      host.innerHTML = list.map(MamyrUI.brandCard).join("");
    }
    if (host) render();
    if (input) input.addEventListener("input", () => render(input.value));
  }

  async function brandPage() {
    const id = qs("id");
    const data = await MamyrData.loadMany(["brands", "products", "categories"]);
    const brand = MamyrData.byId(data.brands, id);
    if (!brand) {
      location.href = "404.html";
      return;
    }
    document.title = `${brand.name} — МАМЫР`;
    document.querySelector("[data-brand-title]") && (document.querySelector("[data-brand-title]").textContent = brand.name);
    document.querySelector("[data-brand-desc]") &&
      (document.querySelector("[data-brand-desc]").textContent = MamyrI18n.localized(brand, "short") || brand.shortRu || "");
    document.querySelector("[data-crumb-current]") &&
      (document.querySelector("[data-crumb-current]").textContent = brand.name);
    const products = data.products.filter((p) => p.brandId === brand.id);
    const cats = data.categories.filter((c) => products.some((p) => p.categoryId === c.id));
    const catsHost = document.querySelector("[data-brand-categories]");
    if (catsHost) catsHost.innerHTML = cats.map(MamyrUI.categoryCard).join("");
    const grid = document.querySelector("[data-brand-products]");
    if (grid) {
      grid.innerHTML = products.map((p) => MamyrUI.productCard(p, brand)).join("");
      MamyrForms.init();
    }
  }

  async function contactsPage() {
    const data = await MamyrData.loadMany(["branches", "cities"]);
    const branchCityCount = new Set(data.branches.map((branch) => branch.cityId || branch.id)).size;
    document.querySelectorAll("[data-contacts-city-count]").forEach((el) => { el.textContent = String(branchCityCount); });
    const host = document.querySelector("[data-city-accordion]");
    if (!host) return;

    const cityOrder = [
      "almaty",
      "astana",
      "shymkent",
      "aktau",
      "aktobe",
      "atyrau",
      "karaganda",
      "kostanay",
      "uralsk",
      "ust-kamenogorsk",
    ];
    const cities = data.cities.slice().sort((a, b) => {
      const ia = cityOrder.indexOf(a.id);
      const ib = cityOrder.indexOf(b.id);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });

    const branchesByCity = {};
    data.branches.forEach((branch) => {
      const key = branch.cityId || branch.id;
      if (!branchesByCity[key]) branchesByCity[key] = [];
      branchesByCity[key].push(branch);
    });

    function field(label, html) {
      if (!html) return "";
      return `<div class="city-accordion__field">
        <span class="city-accordion__label">${label}</span>
        <div class="city-accordion__value">${html}</div>
      </div>`;
    }

    function branchBlock(branch, showName) {
      const address = MamyrI18n.localized(branch, "address");
      const hours = MamyrI18n.localized(branch, "hours");
      const phone = branch.phone || "";
      const tel = phone.replace(/\D/g, "");
      const email = branch.email || "";
      const mapQuery = branch.mapQuery || address;
      const name = MamyrI18n.localized(branch, "name");

      const addressCol = field(
        MamyrI18n.t("contacts.address", "Адрес"),
        address ? `<span>${address}</span>` : ""
      );
      const contactCol = [
        field(
          MamyrI18n.t("contacts.phone", "Телефон"),
          phone ? `<a href="tel:+${tel}">${phone}</a>` : ""
        ),
        field(
          MamyrI18n.t("contacts.email", "Email"),
          email ? `<a href="mailto:${email}">${email}</a>` : ""
        ),
      ]
        .filter(Boolean)
        .join("");
      const hoursCol = field(
        MamyrI18n.t("contacts.hours", "График работы"),
        hours ? `<span>${hours}</span>` : ""
      );
      const cols = [
        addressCol,
        contactCol ? `<div class="city-accordion__stack">${contactCol}</div>` : "",
        hoursCol,
      ]
        .filter(Boolean)
        .join("");

      const actions = `
        <div class="city-accordion__actions">
          ${
            phone
              ? `<a class="city-accordion__call" href="tel:+${tel}"><svg class="icon" aria-hidden="true"><use href="#i-phone"></use></svg>${MamyrI18n.t(
                  "actions.call",
                  "Позвонить"
                )}</a>`
              : ""
          }
          ${
            mapQuery
              ? `<a class="city-accordion__route" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  mapQuery
                )}" target="_blank" rel="noopener"><svg class="icon" aria-hidden="true"><use href="#i-pin"></use></svg>${MamyrI18n.t(
                  "actions.route",
                  "Построить маршрут"
                )}</a>`
              : ""
          }
        </div>`;

      return `<div class="city-accordion__branch">
        ${showName && name ? `<div class="city-accordion__branch-name">${name}</div>` : ""}
        <div class="city-accordion__grid">${cols}</div>
        ${actions}
      </div>`;
    }

    const accordionMarkup = cities
      .map((city) => {
        const cityName = MamyrI18n.localized(city, "name");
        const branches = branchesByCity[city.id] || [];
        const panelId = `city-panel-${city.slug}`;
        const showNames = branches.length > 1;
        return `<div class="city-accordion__item" data-city-id="${city.id}" data-city-slug="${city.slug}" role="listitem">
          <button type="button" class="city-accordion__trigger" aria-expanded="false" aria-controls="${panelId}">
            <span class="city-accordion__city">
              <svg class="icon" aria-hidden="true"><use href="#i-pin"></use></svg>
              <span>${cityName}</span>
            </span>
            <span class="city-accordion__chevron" aria-hidden="true">
              <svg class="icon"><use href="#i-chevron-down"></use></svg>
            </span>
          </button>
          <div class="city-accordion__panel" id="${panelId}" role="region" aria-label="${cityName}" hidden>
            ${
              branches.length
                ? branches.map((b) => branchBlock(b, showNames)).join("")
                : `<p class="city-accordion__value">${MamyrI18n.t(
                    "contacts.noBranch",
                    "Контактные данные уточняйте в контактном центре"
                  )}</p>`
            }
          </div>
        </div>`;
      })
      .join("");
    host.innerHTML = `<div class="contacts-split">
      <nav class="contacts-city-list" aria-label="Города">${cities.map((city) => `<button type="button" data-contact-city="${city.id}">${MamyrI18n.localized(city, "name")}<span>→</span></button>`).join("")}</nav>
      <div class="contacts-city-detail" data-contact-detail></div>
    </div><div class="city-accordion__mobile">${accordionMarkup}</div>`;

    const detail = host.querySelector("[data-contact-detail]");
    function showDesktopCity(cityId) {
      const city = cities.find((item) => item.id === cityId);
      if (!city || !detail) return;
      const branches = branchesByCity[city.id] || [];
      detail.innerHTML = `<h3>${MamyrI18n.localized(city, "name")}</h3>${branches.length
        ? branches.map((branch) => branchBlock(branch, branches.length > 1)).join("")
        : `<p>${MamyrI18n.t("contacts.noBranch", "Контактные данные уточняйте в контактном центре")}</p>`}`;
      host.querySelectorAll("[data-contact-city]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.contactCity === cityId);
      });
    }
    host.querySelector(".contacts-city-list")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-contact-city]");
      if (btn) showDesktopCity(btn.dataset.contactCity);
    });

    function setOpen(item, open) {
      const btn = item.querySelector(".city-accordion__trigger");
      const panel = item.querySelector(".city-accordion__panel");
      item.classList.toggle("is-open", open);
      if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (panel) panel.hidden = !open;
    }

    function closeAll(except) {
      host.querySelectorAll(".city-accordion__item").forEach((item) => {
        if (item !== except) setOpen(item, false);
      });
    }

    host.addEventListener("click", (e) => {
      const btn = e.target.closest(".city-accordion__trigger");
      if (!btn || !host.contains(btn)) return;
      const item = btn.closest(".city-accordion__item");
      if (!item) return;
      const willOpen = !item.classList.contains("is-open");
      closeAll(item);
      setOpen(item, willOpen);
    });

    const preferred = qs("city") || MamyrStore.getCityId() || cities[0]?.id || "";
    showDesktopCity(preferred);
    if (preferred) {
      const match = host.querySelector(
        `.city-accordion__item[data-city-id="${preferred}"], .city-accordion__item[data-city-slug="${preferred}"]`
      );
      if (match) {
        setOpen(match, true);
        match.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    }
  }

  async function branchPage() {
    const id = qs("id");
    const data = await MamyrData.loadMany(["branches", "cities"]);
    const branch = MamyrData.byId(data.branches, id);
    if (!branch) {
      location.href = "404.html";
      return;
    }
    const city = MamyrData.byId(data.cities, branch.cityId);
    const name = MamyrI18n.localized(branch, "name");
    document.title = `${name} — МАМЫР`;
    document.querySelector("[data-branch-title]") && (document.querySelector("[data-branch-title]").textContent = name);
    document.querySelector("[data-branch-city]") &&
      (document.querySelector("[data-branch-city]").textContent = city ? MamyrI18n.localized(city, "name") : "");
    document.querySelector("[data-branch-address]") &&
      (document.querySelector("[data-branch-address]").textContent = MamyrI18n.localized(branch, "address"));
    document.querySelector("[data-branch-hours]") &&
      (document.querySelector("[data-branch-hours]").textContent = MamyrI18n.localized(branch, "hours"));
    document.querySelector("[data-crumb-current]") &&
      (document.querySelector("[data-crumb-current]").textContent = name);
    const phone = document.querySelector("[data-branch-phone]");
    if (phone) {
      phone.textContent = branch.phone;
      phone.href = `tel:+${branch.phone.replace(/\D/g, "")}`;
    }
    const email = document.querySelector("[data-branch-email]");
    if (email && branch.email) {
      email.textContent = branch.email;
      email.href = `mailto:${branch.email}`;
    }
    const route = document.querySelector("[data-branch-route]");
    if (route && branch.mapQuery) {
      route.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(branch.mapQuery)}`;
    }
    const map = document.querySelector("[data-branch-map]");
    if (map) {
      map.innerHTML = `<p>${MamyrI18n.t(
        "contacts.mapPlaceholder",
        "Демонстрационная область карты. Интеграция карты — на этапе production."
      )}<br><strong>${MamyrI18n.localized(branch, "address")}</strong></p>`;
    }
  }

  async function certificatesPage() {
    const data = await MamyrData.loadMany(["documents", "brands", "categories"]);
    const host = document.querySelector("[data-docs-list]");
    const brandSel = document.querySelector("[data-docs-brand]");
    const catSel = document.querySelector("[data-docs-category]");
    const search = document.querySelector("[data-docs-search]");
    if (brandSel) {
      brandSel.innerHTML =
        `<option value="">${MamyrI18n.t("common.all", "Все")}</option>` +
        data.brands.map((b) => `<option value="${b.id}">${b.name}</option>`).join("");
    }
    if (catSel) {
      catSel.innerHTML =
        `<option value="">${MamyrI18n.t("common.all", "Все")}</option>` +
        data.categories.map((c) => `<option value="${c.id}">${MamyrI18n.localized(c, "name")}</option>`).join("");
    }
    function render() {
      const q = (search?.value || "").toLowerCase();
      const b = brandSel?.value || "";
      const c = catSel?.value || "";
      const list = data.documents.filter((d) => {
        if (b && d.brandId !== b) return false;
        if (c && d.categoryId !== c) return false;
        if (q && !`${d.nameRu} ${d.nameKz}`.toLowerCase().includes(q)) return false;
        return true;
      });
      const brandMap = Object.fromEntries(data.brands.map((x) => [x.id, x]));
      host.innerHTML = list.length
        ? list
            .map((d) => {
              const brand = brandMap[d.brandId];
              return `<div class="doc-row">
              <div class="doc-row__icon">PDF</div>
              <div>
                <div>${MamyrI18n.localized(d, "name")}</div>
                <div class="doc-row__meta">${brand ? brand.name : ""} · ${MamyrI18n.localized(d, "type")} · ${
                d.fileSize || ""
              } · ${d.demo ? "DEMO" : ""}</div>
              </div>
              ${documentAction(d)}
            </div>`;
            })
            .join("")
        : `<div class="empty-state"><p>${MamyrI18n.t("search.noResults", "Ничего не найдено")}</p></div>`;
    }
    [brandSel, catSel, search].forEach((el) => el && el.addEventListener("input", render));
    render();
  }

  async function aboutPage() {
    const host = document.querySelector("[data-about-brands]");
    if (!host) return;
    const brands = await MamyrData.load("brands");
    const preferred = ["technonicol", "penoplex", "knauf", "ursa", "baswool", "isospan"];
    const byId = Object.fromEntries(brands.map((b) => [b.id, b]));
    const list = preferred.map((id) => byId[id]).filter(Boolean);
    const fallback = brands.slice(0, 6);
    const shown = list.length ? list : fallback;
    host.innerHTML = shown
      .map((brand) => {
        const logo = brand.logo
          ? `<img src="${brand.logo}" alt="" width="160" height="48" loading="lazy">`
          : `<span>${brand.name}</span>`;
        return `<a class="about-brands__item" href="brand.html?id=${encodeURIComponent(
          brand.slug
        )}" aria-label="${brand.name}">${logo}</a>`;
      })
      .join("");
  }

  global.MamyrPages = {
    home,
    catalog,
    categoryPage,
    productPage,
    searchPage,
    applicationsPage,
    applicationPage,
    brandsPage,
    brandPage,
    contactsPage,
    branchPage,
    certificatesPage,
    aboutPage,
  };
})(window);
