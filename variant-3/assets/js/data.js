/**
 * Lightweight JSON data loader with in-memory cache.
 * Loads only requested datasets (not entire catalog on every page).
 */
(function (global) {
  const cache = new Map();
  const base = (() => {
    const scripts = document.querySelectorAll("script[src*='data.js']");
    if (!scripts.length) return "data/";
    const src = scripts[scripts.length - 1].getAttribute("src") || "";
    // assets/js/data.js -> ../../data/
    if (src.includes("../")) return src.replace(/assets\/js\/data\.js.*/, "data/");
    return "data/";
  })();

  async function load(name) {
    if (cache.has(name)) return cache.get(name);
    const promise = fetch(`${base}${name}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to load ${name}.json`);
        return r.json();
      })
      .catch((err) => {
        cache.delete(name);
        throw err;
      });
    cache.set(name, promise);
    return promise;
  }

  async function loadMany(names) {
    const entries = await Promise.all(names.map(async (n) => [n, await load(n)]));
    return Object.fromEntries(entries);
  }

  function byId(list, id) {
    return (list || []).find((x) => x.id === id || x.slug === id);
  }

  function getRegionalOffer(product, cityId) {
    if (!product || !product.regionalOffers) return null;
    if (!cityId) return null;
    return product.regionalOffers.find((o) => o.cityId === cityId) || null;
  }

  function formatPrice(amount, lang) {
    if (amount == null || Number.isNaN(Number(amount))) return null;
    const locale = lang === "kz" ? "kk-KZ" : "ru-KZ";
    return new Intl.NumberFormat(locale, {
      style: "decimal",
      maximumFractionDigits: 0,
    }).format(Number(amount));
  }

  global.MamyrData = {
    load,
    loadMany,
    byId,
    getRegionalOffer,
    formatPrice,
    base,
  };
})(window);
