(function (global) {
  let active = null;
  let lastFocus = null;

  function getFocusable(root) {
    return [...root.querySelectorAll(
      'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
    )].filter((el) => !el.hasAttribute("disabled") && el.offsetParent !== null);
  }

  function open(id) {
    const root = document.getElementById(id);
    if (!root) return;
    lastFocus = document.activeElement;
    root.hidden = false;
    root.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
    active = root;
    const focusables = getFocusable(root);
    (focusables[0] || root.querySelector(".modal")).focus();
  }

  function close(id) {
    const root = id ? document.getElementById(id) : active;
    if (!root) return;
    root.hidden = true;
    root.setAttribute("aria-hidden", "true");
    if (!document.querySelector(".modal-root:not([hidden])")) {
      document.body.classList.remove("is-locked");
    }
    if (active === root) active = null;
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  function bind(root) {
    root.addEventListener("click", (e) => {
      if (e.target.matches("[data-modal-close], .modal-backdrop")) {
        close(root.id);
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && active) {
      close(active.id);
    }
    if (e.key === "Tab" && active) {
      const focusables = getFocusable(active);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  document.querySelectorAll(".modal-root").forEach(bind);

  global.MamyrModal = { open, close, bind };
})(window);
