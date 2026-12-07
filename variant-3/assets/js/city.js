(function (global) {
  let cities = [];

  function cityName(city) {
    return MamyrI18n.localized(city, "name");
  }

  function updateTriggers() {
    const id = MamyrStore.getCityId();
    const city = cities.find((c) => c.id === id);
    const label = city ? cityName(city) : MamyrI18n.t("city.notSelected", "Выберите город");
    document.querySelectorAll("[data-city-label]").forEach((el) => {
      el.textContent = label;
    });
    document.querySelectorAll("[data-city-selected]").forEach((el) => {
      el.textContent = city ? cityName(city) : MamyrI18n.t("city.notSelected", "Выберите город");
    });
  }

  function renderList(filter = "") {
    const list = document.getElementById("city-list");
    if (!list) return;
    const q = filter.trim().toLowerCase();
    const selected = MamyrStore.getCityId();
    const filtered = cities.filter((c) => {
      const n = `${c.nameRu} ${c.nameKz}`.toLowerCase();
      return !q || n.includes(q);
    });
    list.innerHTML = filtered
      .map(
        (c) => `<button type="button" data-city-id="${c.id}" aria-pressed="${c.id === selected}">
          <span>${cityName(c)}</span>
          ${c.id === selected ? '<svg class="icon icon--sm" aria-hidden="true"><use href="#i-check"></use></svg>' : ""}
        </button>`
      )
      .join("");
  }

  async function init() {
    cities = await MamyrData.load("cities");
    updateTriggers();

    document.querySelectorAll("[data-open-city]").forEach((btn) => {
      btn.addEventListener("click", () => {
        MamyrModal.open("modal-city");
        renderList();
        const input = document.getElementById("city-search");
        if (input) {
          input.value = "";
          input.focus();
        }
      });
    });

    const search = document.getElementById("city-search");
    if (search) {
      search.addEventListener("input", () => renderList(search.value));
    }

    const list = document.getElementById("city-list");
    if (list) {
      list.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-city-id]");
        if (!btn) return;
        MamyrStore.setCityId(btn.getAttribute("data-city-id"));
        updateTriggers();
        renderList(search ? search.value : "");
        MamyrModal.close("modal-city");
      });
    }

    document.addEventListener("mamyr:langchange", updateTriggers);
    document.addEventListener("mamyr:i18nready", updateTriggers);
  }

  function getCurrentCity() {
    const id = MamyrStore.getCityId();
    return cities.find((c) => c.id === id) || null;
  }

  global.MamyrCity = { init, updateTriggers, getCurrentCity, get cities() { return cities; } };
})(window);
