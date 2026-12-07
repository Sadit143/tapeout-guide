(function () {
  const nav = document.querySelector(".nav");
  const toggle = document.querySelector(".nav-toggle");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.querySelectorAll(".nav-links a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  const copyBtn = document.getElementById("copy-contract");
  const addr = document.getElementById("bem-address");
  if (copyBtn && addr) {
    copyBtn.addEventListener("click", async function () {
      const value = addr.textContent.trim();
      try {
        await navigator.clipboard.writeText(value);
        copyBtn.dataset.copied = "true";
        copyBtn.textContent = "Copied";
      } catch (err) {
        const range = document.createRange();
        range.selectNodeContents(addr);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        copyBtn.textContent = "Select and copy";
      }
      setTimeout(function () {
        copyBtn.dataset.copied = "false";
        copyBtn.textContent = "Copy";
      }, 2000);
    });
  }
})();
