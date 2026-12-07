/**
 * Global client state for city / language.
 * Prepared for future Laravel session/cookie sync.
 */
(function (global) {
  const CITY_KEY = "mamyr_v2_city_id";
  const LANG_KEY = "mamyr_v2_lang";

  const listeners = new Set();

  function notify(type, detail) {
    listeners.forEach((fn) => {
      try {
        fn(type, detail);
      } catch (e) {
        console.error(e);
      }
    });
  }

  const Store = {
    getCityId() {
      return localStorage.getItem(CITY_KEY);
    },
    setCityId(id) {
      if (id) localStorage.setItem(CITY_KEY, id);
      else localStorage.removeItem(CITY_KEY);
      notify("city", id);
      document.dispatchEvent(new CustomEvent("mamyr:citychange", { detail: { cityId: id } }));
    },
    getLang() {
      return localStorage.getItem(LANG_KEY) || "ru";
    },
    setLang(lang) {
      const next = lang === "kz" ? "kz" : "ru";
      localStorage.setItem(LANG_KEY, next);
      document.documentElement.lang = next === "kz" ? "kk" : "ru";
      notify("lang", next);
      document.dispatchEvent(new CustomEvent("mamyr:langchange", { detail: { lang: next } }));
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };

  global.MamyrStore = Store;
})(window);
