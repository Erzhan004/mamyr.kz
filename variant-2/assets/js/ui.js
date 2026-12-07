(function (global) {
  function stockBadge(offer) {
    if (!MamyrStore.getCityId()) {
      return `<span class="badge badge--muted">${MamyrI18n.t("city.notSelected", "Выберите город")}</span>`;
    }
    if (!offer) {
      return `<span class="badge badge--muted">${MamyrI18n.t("stock.unknown", "Уточнить наличие")}</span>`;
    }
    const map = {
      in_stock: "success",
      out_of_stock: "error",
      on_request: "warning",
      unknown: "muted",
    };
    const mod = map[offer.stockStatus] || "muted";
    return `<span class="badge badge--${mod}">${MamyrI18n.t("stock." + offer.stockStatus, offer.stockStatus)}</span>`;
  }

  function priceBlock(product, offer) {
    const unit = MamyrI18n.localized(product, "unitLabel") || product.unit || "";
    if (!MamyrStore.getCityId()) {
      return `<div class="card-product__price text-secondary" style="font-size:1rem">${MamyrI18n.t(
        "city.select",
        "Выберите город"
      )} — ${MamyrI18n.t("product.price", "цена")}</div>`;
    }
    if (!offer || offer.price == null) {
      return `<div class="card-product__price text-secondary" style="font-size:1rem">${MamyrI18n.t(
        "product.priceUnavailable",
        "Цена по запросу"
      )}</div>`;
    }
    const formatted = MamyrData.formatPrice(offer.price, MamyrStore.getLang());
    return `<div class="card-product__price">${formatted} ₸ <span class="card-product__unit">/ ${unit}</span></div>
      <div class="text-caption">${MamyrI18n.t("common.demoNotice", "Демонстрационная цена")}</div>`;
  }

  function attrLines(product, max = 3) {
    const attrs = product.attributes || {};
    const order = ["thickness", "density", "length", "width", "thermalConductivity"];
    const lines = [];
    order.forEach((key) => {
      if (attrs[key] == null || attrs[key] === "") return;
      const label = MamyrFilters.attrLabel(key);
      let val = attrs[key];
      if (key === "length" && attrs.width) {
        lines.push(`${MamyrI18n.t("product.size", "Размер")}: ${attrs.length} × ${attrs.width} мм`);
        return;
      }
      if (key === "width" && attrs.length) return;
      lines.push(`${label}: ${val}`);
    });
    return lines.slice(0, max);
  }

  function productCard(product, brand) {
    const offer = MamyrData.getRegionalOffer(product, MamyrStore.getCityId());
    const img = (product.images && product.images[0]) || "assets/images/products/placeholder.svg";
    const attrs = attrLines(product)
      .map((l) => `<div>${l}</div>`)
      .join("");
    const name = MamyrI18n.localized(product, "name");
    return `<article class="card-product">
      <a class="card-product__media" href="product.html?id=${encodeURIComponent(product.slug)}" tabindex="-1" aria-hidden="true">
        <img src="${img}" alt="" width="400" height="400" loading="lazy">
      </a>
      <div class="card-product__body">
        <div class="card-product__brand">${brand ? brand.name : ""}</div>
        <h3 class="card-product__title"><a href="product.html?id=${encodeURIComponent(product.slug)}">${name}</a></h3>
        <div class="card-product__attrs">${attrs}</div>
        <div class="card-product__price-row">
          ${priceBlock(product, offer)}
          ${stockBadge(offer)}
        </div>
        <div class="card-product__actions">
          <button type="button" class="btn btn--primary btn--block"
            data-open-request
            data-product-id="${product.id}"
            data-product-name="${name.replace(/"/g, "&quot;")}"
            data-article="${product.article || ""}">${MamyrI18n.t("actions.request", "Оставить заявку")}</button>
          <a class="btn btn--ghost btn--block" href="product.html?id=${encodeURIComponent(product.slug)}">${MamyrI18n.t(
      "actions.details",
      "Подробнее"
    )}</a>
        </div>
      </div>
    </article>`;
  }

  function categoryCard(cat) {
    const img = cat.image || "assets/images/categories/placeholder.svg";
    return `<a class="card-category" href="category.html?id=${encodeURIComponent(cat.slug)}">
      <div class="card-category__media"><img src="${img}" alt="" width="480" height="360" loading="lazy"></div>
      <div class="card-category__body">
        <div>
          <div class="card-category__title">${MamyrI18n.localized(cat, "name")}</div>
          <span class="card-category__count">${cat.productCount || ""} ${MamyrI18n.t("common.items", "товаров")}</span>
        </div>
        <svg class="icon card-category__arrow" aria-hidden="true"><use href="#i-arrow-right"></use></svg>
      </div>
    </a>`;
  }

  function applicationCard(app) {
    return `<a class="card-app" href="application.html?id=${encodeURIComponent(app.slug)}">
      <div class="card-app__media"><img src="${app.image || "assets/images/applications/placeholder.svg"}" alt="" loading="lazy" width="640" height="360"></div>
      <div class="card-app__body">
        <span class="card-app__title">${MamyrI18n.localized(app, "name")}</span>
        <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg>
      </div>
    </a>`;
  }

  function brandCard(brand) {
    return `<a class="card-brand" href="brand.html?id=${encodeURIComponent(brand.slug)}" aria-label="${brand.name}">
      <span class="card-brand__name">${brand.name}</span>
    </a>`;
  }

  function branchCard(branch, city) {
    const cityName = city ? MamyrI18n.localized(city, "name") : "";
    const phone = branch.phone || "";
    const tel = phone.replace(/\D/g, "");
    return `<article class="card-branch">
      <div class="card-branch__city">${cityName}</div>
      <h3 class="card-branch__name">${MamyrI18n.localized(branch, "name")}</h3>
      <div class="card-branch__meta">
        <div>${MamyrI18n.localized(branch, "address")}</div>
        <div><a href="tel:+${tel}">${phone}</a></div>
        ${branch.email ? `<div><a href="mailto:${branch.email}">${branch.email}</a></div>` : ""}
        <div>${MamyrI18n.localized(branch, "hours")}</div>
      </div>
      <div class="card-branch__actions">
        <a class="btn btn--primary btn--sm" href="tel:+${tel}">${MamyrI18n.t("actions.call", "Позвонить")}</a>
        ${
          branch.mapQuery
            ? `<a class="btn btn--secondary btn--sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                branch.mapQuery
              )}">${MamyrI18n.t("actions.route", "Маршрут")}</a>`
            : ""
        }
        <a class="btn btn--ghost btn--sm" href="branch.html?id=${encodeURIComponent(branch.slug)}">${MamyrI18n.t(
      "actions.details",
      "Подробнее"
    )}</a>
      </div>
    </article>`;
  }

  function setCurrentNav() {
    const page = document.body.dataset.page || "";
    document.querySelectorAll("[data-nav]").forEach((el) => {
      const key = el.getAttribute("data-nav");
      if (key === page) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
  }

  function isDesktopMega() {
    return window.matchMedia("(min-width: 1024px)").matches;
  }

  function bindMegaMenu() {
    const mega = document.getElementById("mega-menu");
    const toggles = Array.from(document.querySelectorAll("[data-mega-toggle]"));
    if (!mega || !toggles.length) return;

    const catsHost = mega.querySelector("[data-mega-cats]");
    const panel = mega.querySelector("[data-mega-panel]");
    const backBtn = mega.querySelector("[data-mega-back]");
    const closeBtns = mega.querySelectorAll("[data-mega-close]");
    const titleEl = mega.querySelector("[data-mega-title]");
    const rootTitle = "Каталог продукции";

    function setExpanded(open) {
      toggles.forEach((btn) => {
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        btn.classList.toggle("is-open", open);
      });
    }

    function resetMobileLevel() {
      mega.classList.remove("is-drill");
      if (backBtn) backBtn.hidden = true;
      if (titleEl) titleEl.textContent = rootTitle;
    }

    function close() {
      mega.classList.remove("is-open");
      mega.hidden = true;
      resetMobileLevel();
      setExpanded(false);
      document.body.classList.remove("is-locked");
    }

    function open() {
      mega.hidden = false;
      mega.classList.add("is-open");
      setExpanded(true);
      document.body.classList.add("is-locked");
      if (!isDesktopMega()) resetMobileLevel();
    }

    function toggle(e) {
      e.preventDefault();
      e.stopPropagation();
      if (mega.classList.contains("is-open")) close();
      else open();
    }

    toggles.forEach((btn) => btn.addEventListener("click", toggle));
    closeBtns.forEach((btn) => btn.addEventListener("click", close));

    if (backBtn) {
      backBtn.addEventListener("click", () => {
        resetMobileLevel();
        const first = mega.querySelector("[data-mega-cat]");
        if (first && isDesktopMega()) activate(first, false);
      });
    }

    document.addEventListener("click", (e) => {
      if (!mega.classList.contains("is-open") || !isDesktopMega()) return;
      const onToggle = toggles.some((btn) => btn.contains(e.target));
      if (mega.contains(e.target) || onToggle) return;
      close();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !mega.classList.contains("is-open")) return;
      if (!isDesktopMega() && mega.classList.contains("is-drill")) {
        resetMobileLevel();
        return;
      }
      close();
      toggles[0]?.focus();
    });

    mega.addEventListener(
      "wheel",
      (e) => {
        if (!mega.classList.contains("is-open") || !isDesktopMega()) return;
        const pane = e.target.closest(".mega__cats, .mega__panel") || catsHost || panel;
        if (!pane) return;
        e.preventDefault();
        e.stopPropagation();
        pane.scrollTop += e.deltaY;
      },
      { passive: false }
    );

    function childrenOf(parentId) {
      return (global.__mamyrCategories || []).filter((c) => c.parentId === parentId);
    }

    function activate(catBtn, drillMobile) {
      if (!catBtn || !panel) return;
      mega.querySelectorAll("[data-mega-cat]").forEach((c) => c.setAttribute("aria-current", "false"));
      catBtn.setAttribute("aria-current", "true");

      const id = catBtn.getAttribute("data-mega-cat");
      const cat = (global.__mamyrCategories || []).find((c) => c.slug === id || c.id === id);
      const name = cat ? MamyrI18n.localized(cat, "name") : catBtn.textContent.trim();
      const kids = childrenOf(cat ? cat.id : id);
      const href = `category.html?id=${encodeURIComponent(id)}`;

      const subLinks = kids.length
        ? `<div class="mega__links">${kids
            .slice()
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map(
              (child) =>
                `<a href="category.html?id=${encodeURIComponent(child.slug)}">${MamyrI18n.localized(
                  child,
                  "name"
                )}</a>`
            )
            .join("")}</div>`
        : "";

      panel.innerHTML = `<div class="mega__panel-head">
          <a class="mega__panel-title" href="${href}">${name}</a>
          <a class="mega__cta" href="${href}">${MamyrI18n.t(
        "actions.allInCategory",
        "Все товары категории"
      )}</a>
        </div>
        ${subLinks}
        <div class="mega__aside">
          <div class="mega__aside-title">${MamyrI18n.t("nav.applications", "Области применения")}</div>
          <div class="mega__links" data-mega-apps></div>
        </div>`;

      const appsHost = panel.querySelector("[data-mega-apps]");
      if (appsHost && global.__mamyrApps) {
        appsHost.innerHTML = global.__mamyrApps
          .slice(0, 6)
          .map((a) => `<a href="application.html?id=${a.slug}">${MamyrI18n.localized(a, "name")}</a>`)
          .join("");
      }

      if (drillMobile && !isDesktopMega()) {
        mega.classList.add("is-drill");
        if (backBtn) backBtn.hidden = false;
        if (titleEl) titleEl.textContent = name;
        panel.querySelector(".mega__panel-title")?.focus?.();
      }
    }

    if (catsHost) {
      catsHost.addEventListener("mouseover", (e) => {
        if (!isDesktopMega()) return;
        const catBtn = e.target.closest("[data-mega-cat]");
        if (catBtn && catsHost.contains(catBtn)) activate(catBtn, false);
      });
      catsHost.addEventListener("focusin", (e) => {
        if (!isDesktopMega()) return;
        const catBtn = e.target.closest("[data-mega-cat]");
        if (catBtn) activate(catBtn, false);
      });
      catsHost.addEventListener("click", (e) => {
        const catBtn = e.target.closest("[data-mega-cat]");
        if (!catBtn) return;
        e.preventDefault();
        activate(catBtn, true);
      });
      catsHost.addEventListener("keydown", (e) => {
        const catBtn = e.target.closest("[data-mega-cat]");
        if (!catBtn) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activate(catBtn, true);
        }
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const items = Array.from(catsHost.querySelectorAll("[data-mega-cat]"));
          const idx = items.indexOf(catBtn);
          const next = e.key === "ArrowDown" ? items[idx + 1] : items[idx - 1];
          if (next) {
            next.focus();
            if (isDesktopMega()) activate(next, false);
          }
        }
      });
    }

    const first = mega.querySelector("[data-mega-cat]");
    if (first) activate(first, false);
  }

  function bindMobileMenu() {
    const menu = document.getElementById("mobile-menu");
    const openBtn = document.querySelector("[data-mobile-open]");
    const closeBtn = document.querySelector("[data-mobile-close]");
    if (!menu || !openBtn) return;
    menu.inert = true;
    openBtn.setAttribute("aria-controls", menu.id);
    openBtn.setAttribute("aria-expanded", "false");
    openBtn.addEventListener("click", () => {
      menu.inert = false;
      menu.setAttribute("aria-hidden", "false");
      openBtn.setAttribute("aria-expanded", "true");
      menu.classList.add("is-open");
      document.body.classList.add("is-locked");
      closeBtn?.focus();
    });
    function close() {
      openBtn.focus();
      menu.inert = true;
      menu.setAttribute("aria-hidden", "true");
      openBtn.setAttribute("aria-expanded", "false");
      menu.classList.remove("is-open");
      document.body.classList.remove("is-locked");
    }
    menu.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });
    if (closeBtn) closeBtn.addEventListener("click", close);
    menu.querySelectorAll("[data-mobile-close-link]").forEach((a) => a.addEventListener("click", close));
    menu.querySelectorAll("[data-mobile-accordion]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sub = btn.nextElementSibling;
        if (sub) sub.classList.toggle("is-open");
      });
    });
  }

  function bindLang() {
    document.querySelectorAll("[data-lang]").forEach((btn) => {
      const lang = btn.getAttribute("data-lang");
      btn.setAttribute("aria-pressed", MamyrStore.getLang() === lang ? "true" : "false");
      btn.addEventListener("click", () => {
        MamyrStore.setLang(lang);
        location.reload();
      });
    });
  }

  function bindHeaderSearch() {
    const toggle = document.querySelector("[data-search-toggle]");
    const desktop = document.querySelector(".header-search");
    const mobile = document.querySelector(".header-search-mobile");
    desktop?.addEventListener("click", () => {
      if (!window.matchMedia("(min-width: 1024px)").matches) return;
      desktop.classList.add("is-open");
      desktop.querySelector("input")?.focus();
    });
    desktop?.addEventListener("focusout", (event) => {
      if (!desktop.contains(event.relatedTarget)) desktop.classList.remove("is-open");
    });
    if (!toggle) return;
    toggle.addEventListener("click", () => {
      const target = window.matchMedia("(min-width: 1024px)").matches ? desktop : mobile;
      if (!target) return;
      const open = target.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) target.querySelector("input")?.focus();
    });
  }

  function topLevelCategories(categories) {
    return categories
      .filter((c) => !c.parentId)
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async function populateHeaderData() {
    const { categories, applications } = await MamyrData.loadMany(["categories", "applications"]);
    global.__mamyrApps = applications;
    global.__mamyrCategories = categories;
    const megaCats = document.querySelector("[data-mega-cats]");
    if (megaCats) {
      megaCats.innerHTML = topLevelCategories(categories)
        .map(
          (c) =>
            `<button type="button" class="mega__cat" data-mega-cat="${c.slug}" aria-current="false">
            <span>${MamyrI18n.localized(c, "name")}</span>
            <svg class="icon icon--sm" aria-hidden="true"><use href="#i-chevron-right"></use></svg>
          </button>`
        )
        .join("");
    }
    bindMegaMenu();
  }

  function initChrome() {
    setCurrentNav();
    bindMobileMenu();
    bindLang();
    bindHeaderSearch();
    populateHeaderData();
    document.querySelectorAll(".modal-root").forEach((root) => MamyrModal.bind(root));
  }

  global.MamyrUI = {
    productCard,
    categoryCard,
    applicationCard,
    brandCard,
    branchCard,
    stockBadge,
    priceBlock,
    attrLines,
    initChrome,
    setCurrentNav,
  };
})(window);
