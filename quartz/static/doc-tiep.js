// "Đọc tiếp": nhớ chỗ đang đọc trong các file chương (lưu trong trình duyệt, theo từng truyện).
// - Khi cuộn trong trang "Chương ...", lưu chương đang ở đầu màn hình + độ lệch.
// - Trang chủ và trang giới thiệu truyện hiện ô "Đọc tiếp".
// - Mở lại đúng file chương đó (không có #) thì hiện thông báo nhỏ để nhảy tới chỗ cũ.
(function () {
  if (window.__docTiep) return
  window.__docTiep = true

  var PREFIX = "doc-tiep:" // doc-tiep:<slug truyện> -> JSON
  var LAST = "doc-tiep:__last" // slug truyện đọc gần nhất
  var PENDING = "doc-tiep:pending"
  var CHAPTER = /^([^/]+)\/chuong-[\d-]+$/
  var TOP = 90 // px: mốc "đầu màn hình" (trừ phần header dính)

  function store() {
    try {
      return window.localStorage
    } catch (e) {
      return null
    }
  }
  function get(key) {
    var s = store()
    if (!s) return null
    try {
      return migrate(JSON.parse(s.getItem(key)))
    } catch (e) {
      return null
    }
  }
  // File chương đã đổi tên (gộp lại thành 50 chương/file): sửa vị trí cũ cho đúng file mới.
  var RENAMED = {
    "pham-nhan-tu-tien/chuong-858-879": function () { return "pham-nhan-tu-tien/chuong-851-900" },
    "pham-nhan-tu-tien/chuong-880-900": function () { return "pham-nhan-tu-tien/chuong-851-900" },
    "pham-nhan-tu-tien/chuong-858-900": function () { return "pham-nhan-tu-tien/chuong-851-900" },
    "pham-nhan-tu-tien/chuong-901-940": function () { return "pham-nhan-tu-tien/chuong-901-950" },
    "pham-nhan-tu-tien/chuong-941-1000": function (n) {
      return n <= 950 ? "pham-nhan-tu-tien/chuong-901-950" : "pham-nhan-tu-tien/chuong-951-1000"
    },
  }
  function migrate(p) {
    if (p && p.slug && RENAMED[p.slug]) {
      var n = parseInt((/\d+/.exec(p.heading || "") || ["0"])[0], 10)
      p.slug = RENAMED[p.slug](n)
      p.title = (p.title || "").replace(/\s*—\s*Chương.*$/, "")
    }
    return p
  }
  function set(key, val) {
    var s = store()
    if (!s) return
    try {
      s.setItem(key, typeof val === "string" ? val : JSON.stringify(val))
    } catch (e) {}
  }
  function slug() {
    return document.body.dataset.slug || ""
  }
  function base() {
    return (document.body.dataset.basepath || "").replace(/\/$/, "")
  }
  function headings() {
    return Array.prototype.slice.call(
      document.querySelectorAll(
        'article h2[id][data-heading^="Chương"], article h2[id][data-heading^="Ngoại truyện"]',
      ),
    )
  }
  function pageTitle() {
    var t = document.querySelector(".article-title")
    return (t ? t.textContent : document.title).trim()
  }
  function linkFor(p) {
    return base() + "/" + p.slug + "#" + encodeURIComponent(p.id)
  }

  // ---------- Lưu vị trí ----------
  var timer = null
  function save() {
    var m = CHAPTER.exec(slug())
    if (!m) return
    var hs = headings()
    if (!hs.length) return
    var cur = null
    for (var i = 0; i < hs.length; i++) {
      if (hs[i].getBoundingClientRect().top <= TOP) cur = hs[i]
      else break
    }
    if (!cur) return // còn ở phần tóm tắt nhanh đầu trang: không ghi đè
    var offset = Math.max(0, Math.round(TOP - cur.getBoundingClientRect().top))
    var story = m[1]
    set(PREFIX + story, {
      slug: slug(),
      id: cur.id,
      heading: cur.dataset.heading,
      title: pageTitle(),
      offset: offset,
      time: Date.now(),
    })
    set(LAST, JSON.stringify(story))
  }
  window.addEventListener(
    "scroll",
    function () {
      if (timer) return
      timer = setTimeout(function () {
        timer = null
        save()
      }, 400)
    },
    { passive: true },
  )
  window.addEventListener("pagehide", save)
  document.addEventListener("prenav", save)
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") save()
  })

  // ---------- Nhảy tới chỗ cũ ----------
  function jump(p) {
    var el = document.getElementById(p.id)
    if (!el) return
    var y = el.getBoundingClientRect().top + window.scrollY - TOP + (p.offset || 0)
    window.scrollTo({ top: Math.max(0, y), behavior: "instant" })
  }
  function goTo(p) {
    if (slug() === p.slug) {
      jump(p)
      return
    }
    try {
      sessionStorage.setItem(PENDING, JSON.stringify(p))
    } catch (e) {}
    var url = linkFor(p)
    if (window.spaNavigate) window.spaNavigate(new URL(url, location.href))
    else location.href = url
  }
  function applyPending() {
    var p = null
    try {
      p = JSON.parse(sessionStorage.getItem(PENDING))
      sessionStorage.removeItem(PENDING)
    } catch (e) {}
    if (p && p.slug === slug()) {
      setTimeout(function () {
        jump(p)
      }, 60)
      return true
    }
    return false
  }

  function when(t) {
    var d = Math.round((Date.now() - t) / 60000)
    if (d < 1) return "vừa xong"
    if (d < 60) return d + " phút trước"
    d = Math.round(d / 60)
    if (d < 24) return d + " giờ trước"
    return Math.round(d / 24) + " ngày trước"
  }

  // ---------- Ô "Đọc tiếp" ở trang chủ / trang truyện ----------
  function card(p) {
    var box = document.createElement("div")
    box.className = "doc-tiep-card"
    var a = document.createElement("a")
    a.className = "doc-tiep-go"
    a.href = linkFor(p)
    a.innerHTML =
      '<span class="doc-tiep-label">📖 Đọc tiếp</span>' +
      '<span class="doc-tiep-where"></span><span class="doc-tiep-meta"></span>'
    a.querySelector(".doc-tiep-where").textContent = p.heading
    a.querySelector(".doc-tiep-meta").textContent = p.title + " · " + when(p.time)
    a.addEventListener("click", function (e) {
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return
      e.preventDefault()
      goTo(p)
    })
    box.appendChild(a)
    return box
  }
  function showCard() {
    document.querySelectorAll(".doc-tiep-card").forEach(function (x) {
      x.remove()
    })
    var s = slug()
    var story = null
    if (s === "index") story = get(LAST)
    else {
      var m = /^([^/]+)\/index$/.exec(s)
      if (m) story = m[1]
    }
    if (!story) return
    var p = get(PREFIX + story)
    if (!p || !p.slug) return
    var art = document.querySelector("article")
    if (art) art.insertBefore(card(p), art.firstChild)
  }

  // ---------- Thông báo khi mở lại file chương ----------
  function toast(p) {
    document.querySelectorAll(".doc-tiep-toast").forEach(function (x) {
      x.remove()
    })
    var t = document.createElement("div")
    t.className = "doc-tiep-toast"
    t.innerHTML =
      '<span class="doc-tiep-msg">Bạn đang đọc dở <b></b></span>' +
      '<button type="button" class="doc-tiep-yes">Đọc tiếp</button>' +
      '<button type="button" class="doc-tiep-no" aria-label="Đóng">✕</button>'
    t.querySelector("b").textContent = p.heading
    t.querySelector(".doc-tiep-yes").addEventListener("click", function () {
      t.remove()
      jump(p)
    })
    t.querySelector(".doc-tiep-no").addEventListener("click", function () {
      t.remove()
    })
    document.body.appendChild(t)
    setTimeout(function () {
      t.remove()
    }, 12000)
  }
  function offerResume() {
    var m = CHAPTER.exec(slug())
    if (!m || location.hash) return
    var p = get(PREFIX + m[1])
    if (!p || p.slug !== slug()) return
    var hs = headings()
    if (hs.length && hs[0].id === p.id && (p.offset || 0) < 200) return // mới ở đầu chương đầu
    toast(p)
  }

  function init() {
    document.querySelectorAll(".doc-tiep-toast").forEach(function (x) {
      x.remove()
    })
    showCard()
    if (!applyPending()) offerResume()
  }

  document.addEventListener("nav", init)
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init)
  else init()
})()
