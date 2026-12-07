(async function () {
  try {
    await MamyrI18n.init();
    await MamyrCity.init();
    MamyrUI.initChrome();
    await MamyrSearch.init();
    MamyrForms.init();
    if (window.MamyrCompare) await MamyrCompare.init();

    const page = document.body.dataset.page;
    const map = {
      home: MamyrPages.home,
      catalog: MamyrPages.catalog,
      category: MamyrPages.categoryPage,
      product: MamyrPages.productPage,
      search: MamyrPages.searchPage,
      applications: MamyrPages.applicationsPage,
      application: MamyrPages.applicationPage,
      brands: MamyrPages.brandsPage,
      brand: MamyrPages.brandPage,
      contacts: MamyrPages.contactsPage,
      branch: MamyrPages.branchPage,
      certificates: MamyrPages.certificatesPage,
      about: MamyrPages.aboutPage,
    };
    if (page && map[page]) await map[page]();
  } catch (err) {
    console.error("Mamyr app init failed", err);
    const main = document.getElementById("main");
    if (main && !main.dataset.errorShown) {
      main.dataset.errorShown = "1";
      const box = document.createElement("div");
      box.className = "container section";
      box.innerHTML = `<div class="empty-state"><h2>Ошибка загрузки данных</h2><p>Проверьте, что сайт открыт через локальный HTTP-сервер (не file://).</p></div>`;
      main.prepend(box);
    }
  }
})();
