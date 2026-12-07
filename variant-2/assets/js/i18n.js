(function (global) {
  let dict = {};
  let ready = false;

  async function init() {
    const lang = MamyrStore.getLang();
    const file = lang === "kz" ? "translations-kz" : "translations-ru";
    dict = await MamyrData.load(file);
    ready = true;
    document.documentElement.lang = lang === "kz" ? "kk" : "ru";
    applyDom();
    return dict;
  }

  function t(path, fallback = "") {
    if (!path) return fallback;
    const parts = path.split(".");
    let cur = dict;
    for (const p of parts) {
      if (cur && Object.prototype.hasOwnProperty.call(cur, p)) cur = cur[p];
      else return fallback || path;
    }
    return typeof cur === "string" ? cur : fallback || path;
  }

  function applyDom(root = document) {
    root.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = t(key);
      if (val) el.textContent = val;
    });
    root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      const val = t(key);
      if (val) el.setAttribute("placeholder", val);
    });
    root.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria");
      const val = t(key);
      if (val) el.setAttribute("aria-label", val);
    });
    root.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const key = el.getAttribute("data-i18n-html");
      const val = t(key);
      if (val) el.innerHTML = val;
    });
  }

  function localized(obj, fieldBase) {
    const lang = MamyrStore.getLang();
    if (!obj) return "";
    if (lang === "kz") return obj[`${fieldBase}Kz`] || obj[`${fieldBase}Ru`] || obj[fieldBase] || "";
    return obj[`${fieldBase}Ru`] || obj[fieldBase] || "";
  }

  document.addEventListener("mamyr:langchange", async () => {
    await init();
    document.dispatchEvent(new CustomEvent("mamyr:i18nready"));
  });

  global.MamyrI18n = { init, t, applyDom, localized, get dict() { return dict; }, get ready() { return ready; } };
})(window);
