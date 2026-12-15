// Chế độ "Đọc trơn": chữ từ khóa hiển thị như chữ thường; bấm vào thì hiện khung tóm tắt
// (giải thích + xuất hiện ở chương nào) thay vì chuyển trang.
(function () {
  if (window.__docTron) return
  window.__docTron = true

  var KEY = "doc-tron"
  var ENTITY = /\/(thuat-ngu|nhan-vat|dia-danh)\/(?!index$)[^/]+$/
  var cache = new Map()

  function isOn() {
    return localStorage.getItem(KEY) === "1"
  }

  function apply() {
    document.documentElement.classList.toggle("doc-tron", isOn())
    var btn = document.querySelector(".doc-tron-btn")
    if (btn) {
      btn.setAttribute("aria-pressed", isOn() ? "true" : "false")
      btn.title = isOn() ? "Đang ở chế độ đọc trơn (bấm để tắt)" : "Chế độ đọc trơn"
    }
  }

  var ICON =
    '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">' +
    '<text x="0" y="18" font-size="19" font-weight="700" font-family="Georgia,serif" fill="currentColor">A</text>' +
    '<text x="13" y="18" font-size="14" font-weight="700" font-family="Georgia,serif" fill="currentColor">a</text>' +
    '<path d="M1 22.5h22" stroke="currentColor" stroke-width="1.8" stroke-dasharray="2.5 2"/></svg>'

  function addButtons() {
    document.querySelectorAll(".readermode").forEach(function (rm) {
      var holder = rm.parentElement
      if (!holder || holder.parentElement.querySelector(".doc-tron-btn")) return
      var wrap = holder.cloneNode(false)
      var btn = document.createElement("button")
      btn.className = "doc-tron-btn"
      btn.type = "button"
      btn.setAttribute("aria-label", "Chế độ đọc trơn")
      btn.innerHTML = ICON
      btn.addEventListener("click", function () {
        localStorage.setItem(KEY, isOn() ? "0" : "1")
        apply()
      })
      wrap.appendChild(btn)
      holder.after(wrap)
    })
    apply()
  }

  // ---------- Pop-up ----------
  var overlay
  function ensureOverlay() {
    if (overlay && document.body.contains(overlay)) return overlay
    overlay = document.createElement("div")
    overlay.className = "dt-overlay"
    overlay.innerHTML =
      '<div class="dt-sheet" role="dialog" aria-modal="true">' +
      '<div class="dt-head"><h3 class="dt-title"></h3>' +
      '<button type="button" class="dt-close" aria-label="Đóng">✕</button></div>' +
      '<div class="dt-body"></div>' +
      '<a class="dt-full internal">Mở trang đầy đủ →</a></div>'
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay || e.target.closest(".dt-close")) close()
    })
    document.body.appendChild(overlay)
    return overlay
  }

  function close() {
    if (overlay) overlay.classList.remove("open")
    document.documentElement.classList.remove("dt-lock")
  }

  function absolutize(root, base) {
    root.querySelectorAll("a[href]").forEach(function (a) {
      var h = a.getAttribute("href")
      if (h && !/^(https?:|mailto:|#)/.test(h)) a.setAttribute("href", new URL(h, base).href)
    })
    root.querySelectorAll("img[src]").forEach(function (img) {
      img.setAttribute("src", new URL(img.getAttribute("src"), base).href)
    })
  }

  function load(url) {
    if (cache.has(url)) return Promise.resolve(cache.get(url))
    return fetch(url)
      .then(function (r) {
        return r.text()
      })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html")
        var title = (doc.querySelector(".article-title") || doc.querySelector("title") || {}).textContent || ""
        var art = doc.querySelector("article")
        var body = document.createElement("div")
        if (art) {
          body.innerHTML = art.innerHTML
          body.querySelectorAll(".fold-callout-icon, .collapsible-toggle, .heading-fold").forEach(function (x) {
            x.remove()
          })
          absolutize(body, url)
        }
        var data = { title: title.trim(), html: body.innerHTML }
        cache.set(url, data)
        return data
      })
  }

  function open(url) {
    var ov = ensureOverlay()
    ov.querySelector(".dt-title").textContent = "Đang tải…"
    ov.querySelector(".dt-body").innerHTML = ""
    var full = ov.querySelector(".dt-full")
    full.setAttribute("href", url)
    ov.classList.add("open")
    document.documentElement.classList.add("dt-lock")
    load(url)
      .then(function (d) {
        ov.querySelector(".dt-title").textContent = d.title
        ov.querySelector(".dt-body").innerHTML = d.html
        ov.querySelector(".dt-sheet").scrollTop = 0
      })
      .catch(function () {
        ov.querySelector(".dt-title").textContent = "Không tải được"
      })
  }

  document.addEventListener(
    "click",
    function (e) {
      if (!isOn() || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return
      var a = e.target.closest && e.target.closest("a.internal[href]")
      if (!a || a.classList.contains("dt-full")) {
        if (a && overlay && overlay.contains(a)) close()
        return
      }
      var url = new URL(a.getAttribute("href"), a.baseURI)
      if (!ENTITY.test(url.pathname.replace(/\.html$/, "").replace(/\/$/, ""))) {
        if (overlay && overlay.contains(a)) close() // link chương trong pop-up: đóng rồi chuyển trang bình thường
        return
      }
      e.preventDefault()
      e.stopPropagation()
      url.hash = ""
      open(url.href)
    },
    true,
  )

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") close()
  })

  document.addEventListener("nav", function () {
    close()
    addButtons()
  })

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addButtons)
  else addButtons()
})()
