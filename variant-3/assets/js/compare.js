(function (global) {
  const KEY = "mamyr_v3_compare";
  const MAX = 3;
  let products = [];

  function read() {
    try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (_) { return []; }
  }

  function write(ids) {
    localStorage.setItem(KEY, JSON.stringify(ids));
    document.dispatchEvent(new CustomEvent("mamyr:comparechange", { detail: { ids } }));
  }

  function selectedProducts() {
    const ids = read();
    return ids.map((id) => products.find((p) => p.id === id || p.slug === id)).filter(Boolean);
  }

  function toast(text) {
    const old = document.querySelector(".compare-toast");
    if (old) old.remove();
    const el = document.createElement("div");
    el.className = "toast compare-toast";
    el.textContent = text;
    document.body.append(el);
    setTimeout(() => el.remove(), 2600);
  }

  function toggle(id) {
    const product = products.find((p) => p.id === id || p.slug === id);
    if (!product) return;
    let ids = read();
    if (ids.includes(product.id)) {
      write(ids.filter((x) => x !== product.id));
      return;
    }
    const selected = selectedProducts();
    if (selected.length && selected[0].categoryId !== product.categoryId) {
      toast("Сравнивать можно товары одной категории");
      return;
    }
    if (ids.length >= MAX) {
      toast("Можно сравнить не более 3 товаров");
      return;
    }
    write([...ids, product.id]);
  }

  function value(product, key) {
    if (key === "price") {
      const offer = MamyrData.getRegionalOffer(product, MamyrStore.getCityId());
      return offer?.price != null ? `${MamyrData.formatPrice(offer.price, MamyrStore.getLang())} ₸` : "По запросу";
    }
    if (key === "stock") {
      const offer = MamyrData.getRegionalOffer(product, MamyrStore.getCityId());
      return offer ? MamyrI18n.t(`stock.${offer.stockStatus}`, offer.stockStatus) : "Уточнить";
    }
    if (key === "brand") return product.brandId || "—";
    if (key === "unit") return MamyrI18n.localized(product, "unitLabel") || product.unit || "—";
    return product.attributes?.[key] ?? "—";
  }

  function openPanel() {
    const list = selectedProducts();
    if (!list.length) return;
    const attrKeys = [...new Set(list.flatMap((p) => Object.keys(p.attributes || {})))];
    const rows = [
      ["brand", "Производитель"],
      ...attrKeys.map((key) => [key, MamyrFilters.attrLabel(key)]),
      ["unit", "Единица"],
      ["price", "Цена"],
      ["stock", "Наличие"],
    ];
    const root = document.querySelector("[data-compare-modal]");
    root.querySelector("[data-compare-table]").innerHTML = `
      <table class="compare-table">
        <thead><tr><th>Характеристика</th>${list.map((p) => `<th>${MamyrI18n.localized(p, "name")}<button type="button" class="compare-remove" data-compare-remove="${p.id}">Убрать</button></th>`).join("")}</tr></thead>
        <tbody>${rows.map(([key, label]) => `<tr><th>${label}</th>${list.map((p) => `<td>${value(p, key)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table>`;
    root.hidden = false;
    root.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
  }

  function closePanel() {
    const root = document.querySelector("[data-compare-modal]");
    if (!root) return;
    root.hidden = true;
    root.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-locked");
  }

  function render() {
    const ids = read();
    const syncButton = (btn) => {
      const active = ids.includes(btn.dataset.compareId);
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.textContent = active ? "В сравнении" : "Сравнить";
    };
    document.querySelectorAll("[data-compare-id]").forEach(syncButton);
    document.querySelectorAll("[data-compare-count]").forEach((el) => {
      el.textContent = ids.length ? String(ids.length) : "";
      el.hidden = !ids.length;
    });
    const bar = document.querySelector("[data-compare-bar]");
    if (bar) {
      bar.hidden = !ids.length;
      bar.querySelector("[data-compare-bar-count]").textContent = `${ids.length} из ${MAX}`;
    }
    const nav = document.querySelector("[data-nav='compare']");
    if (nav) nav.hidden = !ids.length;
    if (!ids.length) closePanel();
  }

  async function init() {
    products = await MamyrData.load("products");
    document.body.insertAdjacentHTML("beforeend", `
      <div class="compare-bar" data-compare-bar hidden><span>Выбрано: <strong data-compare-bar-count></strong></span><button class="btn btn--primary btn--sm" type="button" data-compare-open>Сравнить товары</button></div>
      <div class="modal-root compare-modal" data-compare-modal hidden aria-hidden="true">
        <div class="modal-backdrop" data-compare-close></div>
        <section class="modal compare-modal__panel" role="dialog" aria-modal="true" aria-labelledby="compare-title">
          <div class="modal__head"><h2 class="modal__title" id="compare-title">Сравнение товаров</h2><button class="modal__close" type="button" data-compare-close aria-label="Закрыть">×</button></div>
          <div class="compare-scroll" data-compare-table></div>
        </section>
      </div>`);
    document.addEventListener("click", (e) => {
      const toggleBtn = e.target.closest("[data-compare-id]");
      if (toggleBtn) { e.preventDefault(); toggle(toggleBtn.dataset.compareId); }
      if (e.target.closest("[data-compare-open]")) openPanel();
      if (e.target.closest("[data-compare-close]")) closePanel();
      const remove = e.target.closest("[data-compare-remove]");
      if (remove) { toggle(remove.dataset.compareRemove); openPanel(); }
    });
    document.addEventListener("mamyr:comparechange", render);
    document.addEventListener("mamyr:citychange", () => {
      if (!document.querySelector("[data-compare-modal]")?.hidden) openPanel();
    });
    new MutationObserver((mutations) => {
      const ids = read();
      mutations.forEach((mutation) => mutation.addedNodes.forEach((node) => {
        if (!(node instanceof Element)) return;
        const buttons = node.matches("[data-compare-id]") ? [node] : [...node.querySelectorAll("[data-compare-id]")];
        buttons.forEach((btn) => {
          const active = ids.includes(btn.dataset.compareId);
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-pressed", active ? "true" : "false");
          btn.textContent = active ? "В сравнении" : "Сравнить";
        });
      }));
    }).observe(document.body, { childList: true, subtree: true });
    render();
  }

  global.MamyrCompare = { init, toggle, read };
})(window);
