(function (global) {
  function normalizePhone(value) {
    const digits = String(value || "").replace(/\D/g, "");
    if (digits.startsWith("8") && digits.length === 11) return "7" + digits.slice(1);
    if (digits.startsWith("7") && digits.length === 11) return digits;
    if (digits.length === 10) return "7" + digits;
    return digits;
  }

  function formatPhoneMask(value) {
    let d = String(value || "").replace(/\D/g, "");
    if (d.startsWith("8")) d = "7" + d.slice(1);
    if (!d.startsWith("7")) d = "7" + d;
    d = d.slice(0, 11);
    const parts = [
      "+7",
      d.slice(1, 4) ? ` (${d.slice(1, 4)}` : "",
      d.slice(4, 7) ? `) ${d.slice(4, 7)}` : "",
      d.slice(7, 9) ? `-${d.slice(7, 9)}` : "",
      d.slice(9, 11) ? `-${d.slice(9, 11)}` : "",
    ];
    return parts.join("");
  }

  function isValidKzPhone(value) {
    const n = normalizePhone(value);
    return /^7\d{10}$/.test(n);
  }

  function showToast(message) {
    let el = document.getElementById("mamyr-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "mamyr-toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      el.hidden = true;
    }, 4500);
  }

  /**
   * Payload shape prepared for future Bitrix24 lead mapping.
   */
  function buildLeadPayload(form) {
    const fd = new FormData(form);
    return {
      source: "mamyr-website-mockup",
      type: fd.get("type") || "consultation",
      name: (fd.get("name") || "").toString().trim() || null,
      phone: normalizePhone(fd.get("phone")),
      phoneDisplay: (fd.get("phone") || "").toString().trim(),
      cityId: MamyrStore.getCityId() || null,
      comment: (fd.get("comment") || "").toString().trim() || null,
      productId: fd.get("productId") || null,
      productName: fd.get("productName") || null,
      article: fd.get("article") || null,
      quantity: fd.get("quantity") || null,
      consent: fd.get("consent") === "on" || fd.get("consent") === "true",
      lang: MamyrStore.getLang(),
      pageUrl: location.href,
      createdAt: new Date().toISOString(),
      utm: {
        source: new URLSearchParams(location.search).get("utm_source"),
        medium: new URLSearchParams(location.search).get("utm_medium"),
        campaign: new URLSearchParams(location.search).get("utm_campaign"),
      },
      demo: true,
    };
  }

  function bindPhoneMask(input) {
    if (!input) return;
    input.addEventListener("input", () => {
      const start = input.selectionStart;
      input.value = formatPhoneMask(input.value);
      try {
        input.setSelectionRange(input.value.length, input.value.length);
      } catch (_) {
        /* ignore */
      }
      void start;
    });
    if (!input.value) input.value = "+7";
  }

  function validate(form) {
    let ok = true;
    const phone = form.querySelector('[name="phone"]');
    const consent = form.querySelector('[name="consent"]');
    const phoneError = form.querySelector('[data-error-for="phone"]');
    const consentError = form.querySelector('[data-error-for="consent"]');

    if (phone) {
      phone.classList.remove("is-invalid");
      if (!isValidKzPhone(phone.value)) {
        ok = false;
        phone.classList.add("is-invalid");
        if (phoneError) phoneError.textContent = MamyrI18n.t("form.phoneError", "Введите корректный номер Казахстана");
      } else if (phoneError) phoneError.textContent = "";
    }

    if (consent) {
      if (!consent.checked) {
        ok = false;
        if (consentError) consentError.textContent = MamyrI18n.t("form.required", "Обязательное поле");
      } else if (consentError) consentError.textContent = "";
    }

    return ok;
  }

  function bindForm(form) {
    if (!form || form.dataset.bound) return;
    form.dataset.bound = "1";
    const phone = form.querySelector('[name="phone"]');
    bindPhoneMask(phone);

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!validate(form)) return;
      const submit = form.querySelector('[type="submit"]');
      if (submit) {
        submit.classList.add("is-loading");
        submit.disabled = true;
        submit.dataset.label = submit.textContent;
        submit.textContent = MamyrI18n.t("form.sending", "Отправка…");
      }

      const payload = buildLeadPayload(form);
      // Demo only — no network / no PII persistence
      console.info("[Mamyr demo lead]", payload);
      await new Promise((r) => setTimeout(r, 600));

      MamyrModal.close("modal-request");
      showToast(
        MamyrI18n.t(
          "form.successDemo",
          "Демонстрационная заявка сформирована. В рабочей версии она будет передана менеджеру МАМЫР"
        )
      );
      form.reset();
      if (phone) phone.value = "+7";

      if (submit) {
        submit.classList.remove("is-loading");
        submit.disabled = false;
        submit.textContent = submit.dataset.label || MamyrI18n.t("form.submit", "Отправить");
      }
    });
  }

  function openRequest(options = {}) {
    const form = document.getElementById("request-form");
    if (!form) return;
    form.querySelector('[name="type"]').value = options.productId ? "product_request" : "consultation";
    form.querySelector('[name="productId"]').value = options.productId || "";
    form.querySelector('[name="productName"]').value = options.productName || "";
    form.querySelector('[name="article"]').value = options.article || "";
    const qtyWrap = form.querySelector("[data-qty-wrap]");
    const productBlock = form.querySelector("[data-product-summary]");
    if (options.productId) {
      if (productBlock) {
        productBlock.hidden = false;
        productBlock.querySelector("[data-summary-name]").textContent = options.productName || "";
        productBlock.querySelector("[data-summary-article]").textContent = options.article
          ? `${MamyrI18n.t("product.article", "Артикул")}: ${options.article}`
          : "";
      }
      if (qtyWrap) {
        qtyWrap.hidden = false;
        const qtyInput = qtyWrap.querySelector('[name="quantity"]');
        if (qtyInput && options.quantity) qtyInput.value = options.quantity;
      }
    } else {
      if (productBlock) productBlock.hidden = true;
      if (qtyWrap) qtyWrap.hidden = true;
    }
    const cityEl = form.querySelector("[data-form-city]");
    if (cityEl) {
      const city = MamyrCity.getCurrentCity();
      cityEl.textContent = city
        ? MamyrI18n.localized(city, "name")
        : MamyrI18n.t("city.notSelected", "Выберите город");
    }
    bindForm(form);
    MamyrModal.open("modal-request");
  }

  function init() {
    document.querySelectorAll("form[data-mamyr-form]").forEach(bindForm);
    document.querySelectorAll("[data-open-request]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openRequest({
          productId: btn.getAttribute("data-product-id"),
          productName: btn.getAttribute("data-product-name"),
          article: btn.getAttribute("data-article"),
        });
      });
    });
  }

  global.MamyrForms = {
    init,
    openRequest,
    bindForm,
    isValidKzPhone,
    formatPhoneMask,
    buildLeadPayload,
    showToast,
  };
})(window);
