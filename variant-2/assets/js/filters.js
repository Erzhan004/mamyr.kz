(function (global) {
  const ATTR_LABELS = {
    thickness: { ru: "Толщина, мм", kz: "Қалыңдығы, мм" },
    density: { ru: "Плотность, кг/м³", kz: "Тығыздығы, кг/м³" },
    length: { ru: "Длина, мм", kz: "Ұзындығы, мм" },
    width: { ru: "Ширина, мм", kz: "Ені, мм" },
    thermalConductivity: { ru: "Теплопроводность", kz: "Жылу өткізгіштік" },
  };

  function getParams() {
    return new URLSearchParams(location.search);
  }

  function setParams(params, replace = false) {
    const url = `${location.pathname}?${params.toString()}`;
    if (replace) history.replaceState(null, "", url);
    else history.pushState(null, "", url);
  }

  function parseState(params) {
    return {
      brand: params.getAll("brand"),
      application: params.getAll("app"),
      stock: params.get("stock") || "",
      priceMin: params.get("priceMin") || "",
      priceMax: params.get("priceMax") || "",
      thickness: params.getAll("thickness"),
      density: params.getAll("density"),
      sort: params.get("sort") || "default",
    };
  }

  function offerFor(product) {
    return MamyrData.getRegionalOffer(product, MamyrStore.getCityId());
  }

  function filterProducts(products, state, brandsById) {
    const cityId = MamyrStore.getCityId();
    return products.filter((p) => {
      if (state.brand.length && !state.brand.includes(p.brandId)) return false;
      if (state.application.length && !(p.applications || []).some((a) => state.application.includes(a)))
        return false;
      if (state.thickness.length) {
        const t = String((p.attributes && p.attributes.thickness) || "");
        if (!state.thickness.includes(t)) return false;
      }
      if (state.density.length) {
        const d = String((p.attributes && p.attributes.density) || "");
        if (!state.density.includes(d)) return false;
      }
      const offer = offerFor(p);
      if (state.stock) {
        if (!cityId) return false;
        if (!offer || offer.stockStatus !== state.stock) return false;
      }
      if (state.priceMin || state.priceMax) {
        if (!offer || offer.price == null) return false;
        if (state.priceMin && Number(offer.price) < Number(state.priceMin)) return false;
        if (state.priceMax && Number(offer.price) > Number(state.priceMax)) return false;
      }
      void brandsById;
      return true;
    });
  }

  function sortProducts(products, sort) {
    const lang = MamyrStore.getLang();
    const arr = [...products];
    if (sort === "priceAsc" || sort === "priceDesc") {
      arr.sort((a, b) => {
        const pa = offerFor(a)?.price;
        const pb = offerFor(b)?.price;
        const va = pa == null ? Number.POSITIVE_INFINITY : Number(pa);
        const vb = pb == null ? Number.POSITIVE_INFINITY : Number(pb);
        return sort === "priceAsc" ? va - vb : vb - va;
      });
    } else if (sort === "name") {
      arr.sort((a, b) =>
        MamyrI18n.localized(a, "name").localeCompare(MamyrI18n.localized(b, "name"), lang === "kz" ? "kk" : "ru")
      );
    }
    return arr;
  }

  function uniqueAttrValues(products, key) {
    const set = new Set();
    products.forEach((p) => {
      const v = p.attributes && p.attributes[key];
      if (v != null && v !== "") set.add(String(v));
    });
    return [...set].sort((a, b) => Number(a) - Number(b) || a.localeCompare(b));
  }

  function attrLabel(key) {
    const lang = MamyrStore.getLang();
    const row = ATTR_LABELS[key];
    if (!row) return key;
    return lang === "kz" ? row.kz : row.ru;
  }

  function renderFilters(container, { products, brands, applications, filterKeys, state, onChange }) {
    if (!container) return;
    const lang = MamyrStore.getLang();
    const brandOptions = brands
      .filter((b) => products.some((p) => p.brandId === b.id))
      .map(
        (b) => `<label class="checkbox"><input type="checkbox" name="brand" value="${b.id}" ${
          state.brand.includes(b.id) ? "checked" : ""
        }><span>${b.name}</span></label>`
      )
      .join("");

    const appOptions = (applications || [])
      .filter((a) => products.some((p) => (p.applications || []).includes(a.id)))
      .map(
        (a) => `<label class="checkbox"><input type="checkbox" name="app" value="${a.id}" ${
          state.application.includes(a.id) ? "checked" : ""
        }><span>${MamyrI18n.localized(a, "name")}</span></label>`
      )
      .join("");

    const attrBlocks = (filterKeys || [])
      .map((key) => {
        const values = uniqueAttrValues(products, key);
        if (!values.length) return "";
        const selected = state[key] || [];
        return `<div class="filters__group" data-filter-group="${key}">
          <div class="filters__title">${attrLabel(key)}</div>
          <div class="filters__options">
            ${values
              .map(
                (v) => `<label class="checkbox"><input type="checkbox" name="${key}" value="${v}" ${
                  selected.includes(v) ? "checked" : ""
                }><span>${v}</span></label>`
              )
              .join("")}
          </div>
        </div>`;
      })
      .join("");

    container.innerHTML = `
      <div class="filters__group" data-filter-group="brand">
        <div class="filters__title">${MamyrI18n.t("filters.manufacturer", "Производитель")}</div>
        <div class="filters__options">${brandOptions || `<span class="text-caption">—</span>`}</div>
      </div>
      ${
        appOptions
          ? `<div class="filters__group" data-filter-group="application"><div class="filters__title">${MamyrI18n.t(
              "nav.applications",
              "Области применения"
            )}</div><div class="filters__options">${appOptions}</div></div>`
          : ""
      }
      <div class="filters__group" data-filter-group="price">
        <div class="filters__title">${MamyrI18n.t("filters.price", "Цена")}</div>
        <div class="filters__range">
          <input class="input" type="number" name="priceMin" min="0" placeholder="от" value="${state.priceMin}">
          <input class="input" type="number" name="priceMax" min="0" placeholder="до" value="${state.priceMax}">
        </div>
        <p class="field__hint" style="margin-top:8px">${MamyrI18n.t("common.demoNotice", "Демонстрационные цены")}</p>
      </div>
      <div class="filters__group" data-filter-group="stock">
        <div class="filters__title">${MamyrI18n.t("filters.availability", "Наличие")}</div>
        <div class="filters__options">
          ${["in_stock", "on_request", "out_of_stock", "unknown"]
            .map(
              (s) => `<label class="checkbox"><input type="radio" name="stock" value="${s}" ${
                state.stock === s ? "checked" : ""
              }><span>${MamyrI18n.t("stock." + s, s)}</span></label>`
            )
            .join("")}
          <label class="checkbox"><input type="radio" name="stock" value="" ${
            !state.stock ? "checked" : ""
          }><span>${lang === "kz" ? "Барлығы" : "Все"}</span></label>
        </div>
      </div>
      ${attrBlocks}
    `;

    container.querySelectorAll("input").forEach((input) => {
      input.addEventListener("change", () => onChange(readFrom(container)));
    });
  }

  function readFrom(container) {
    const state = {
      brand: [...container.querySelectorAll('input[name="brand"]:checked')].map((i) => i.value),
      application: [...container.querySelectorAll('input[name="app"]:checked')].map((i) => i.value),
      thickness: [...container.querySelectorAll('input[name="thickness"]:checked')].map((i) => i.value),
      density: [...container.querySelectorAll('input[name="density"]:checked')].map((i) => i.value),
      stock: (container.querySelector('input[name="stock"]:checked') || {}).value || "",
      priceMin: (container.querySelector('input[name="priceMin"]') || {}).value || "",
      priceMax: (container.querySelector('input[name="priceMax"]') || {}).value || "",
      sort: getParams().get("sort") || "default",
    };
    // extra numeric attrs
    ["length", "width"].forEach((key) => {
      state[key] = [...container.querySelectorAll(`input[name="${key}"]:checked`)].map((i) => i.value);
    });
    return state;
  }

  function writeUrl(state, baseParams = {}) {
    const params = new URLSearchParams();
    Object.entries(baseParams).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    state.brand.forEach((v) => params.append("brand", v));
    state.application.forEach((v) => params.append("app", v));
    (state.thickness || []).forEach((v) => params.append("thickness", v));
    (state.density || []).forEach((v) => params.append("density", v));
    (state.length || []).forEach((v) => params.append("length", v));
    (state.width || []).forEach((v) => params.append("width", v));
    if (state.stock) params.set("stock", state.stock);
    if (state.priceMin) params.set("priceMin", state.priceMin);
    if (state.priceMax) params.set("priceMax", state.priceMax);
    if (state.sort && state.sort !== "default") params.set("sort", state.sort);
    setParams(params);
  }

  function activeCount(state) {
    return (
      state.brand.length +
      state.application.length +
      (state.thickness || []).length +
      (state.density || []).length +
      (state.stock ? 1 : 0) +
      (state.priceMin ? 1 : 0) +
      (state.priceMax ? 1 : 0)
    );
  }

  function renderActiveChips(container, state, brands, onRemove) {
    if (!container) return;
    const chips = [];
    state.brand.forEach((id) => {
      const b = brands.find((x) => x.id === id);
      chips.push({ key: "brand", value: id, label: b ? b.name : id });
    });
    (state.thickness || []).forEach((v) => chips.push({ key: "thickness", value: v, label: `${attrLabel("thickness")}: ${v}` }));
    (state.density || []).forEach((v) => chips.push({ key: "density", value: v, label: `${attrLabel("density")}: ${v}` }));
    if (state.stock) chips.push({ key: "stock", value: state.stock, label: MamyrI18n.t("stock." + state.stock, state.stock) });
    if (state.priceMin) chips.push({ key: "priceMin", value: state.priceMin, label: `от ${state.priceMin}` });
    if (state.priceMax) chips.push({ key: "priceMax", value: state.priceMax, label: `до ${state.priceMax}` });

    if (!chips.length) {
      container.innerHTML = "";
      container.hidden = true;
      return;
    }
    container.hidden = false;
    container.innerHTML =
      chips
        .map(
          (c) => `<span class="chip">${c.label}<button type="button" class="chip__remove" data-chip-key="${c.key}" data-chip-value="${c.value}" aria-label="remove">×</button></span>`
        )
        .join("") +
      `<button type="button" class="btn btn--ghost btn--sm" data-reset-filters>${MamyrI18n.t(
        "actions.resetFilters",
        "Сбросить всё"
      )}</button>`;

    container.querySelectorAll("[data-chip-key]").forEach((btn) => {
      btn.addEventListener("click", () => onRemove(btn.dataset.chipKey, btn.dataset.chipValue));
    });
    const reset = container.querySelector("[data-reset-filters]");
    if (reset) reset.addEventListener("click", () => onRemove("ALL"));
  }

  global.MamyrFilters = {
    getParams,
    setParams,
    parseState,
    filterProducts,
    sortProducts,
    renderFilters,
    readFrom,
    writeUrl,
    activeCount,
    renderActiveChips,
    attrLabel,
  };
})(window);
