/* 星轨计划·北京 官网交互 v2
   多页面共享：主题 / 命令面板 / 动画 / 筛选 / 工具 / PWA */
(function () {
  'use strict'

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
  function $(s, c) { return (c || document).querySelector(s) }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)) }
  function store(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k)
      if (v === null) localStorage.removeItem(k)
      else localStorage.setItem(k, v)
    } catch (e) { return null }
  }

  /* ---------- Toast ---------- */
  var toastWrap = document.createElement('div')
  toastWrap.className = 'toast-wrap'
  toastWrap.setAttribute('aria-live', 'polite')
  document.body.appendChild(toastWrap)
  function toast(msg) {
    var t = document.createElement('div')
    t.className = 'toast'
    t.textContent = msg
    toastWrap.appendChild(t)
    setTimeout(function () {
      t.classList.add('is-out')
      setTimeout(function () { t.remove() }, 320)
    }, 2400)
  }

  function copyText(text, okMsg) {
    function done() { toast(okMsg || '已复制到剪贴板') }
    function fallback() {
      var ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'; ta.style.opacity = '0'
      document.body.appendChild(ta); ta.select()
      try { document.execCommand('copy') } catch (e) {}
      ta.remove(); done()
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback)
    } else fallback()
  }

  /* ---------- 主题 ---------- */
  var themeToggle = $('#themeToggle')
  function applyTheme(dark, save) {
    if (dark) document.documentElement.dataset.theme = 'dark'
    else delete document.documentElement.dataset.theme
    if (save) store('stb-theme', dark ? 'dark' : 'light')
    var meta = $('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', dark ? '#0b1220' : '#f4f1e8')
  }
  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var dark = document.documentElement.dataset.theme !== 'dark'
      applyTheme(dark, true)
      toast(dark ? '已切换深色模式' : '已切换浅色模式')
    })
  }
  applyTheme(document.documentElement.dataset.theme === 'dark', false)

  /* ---------- 顶部进度 / 导航态 / 回到顶部 ---------- */
  var header = $('#siteHeader')
  var progress = $('.scroll-progress')
  var backtop = document.createElement('button')
  backtop.className = 'backtop'
  backtop.type = 'button'
  backtop.setAttribute('aria-label', '回到顶部')
  backtop.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m0 0-6 6m6-6 6 6"/></svg>'
  backtop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
  })
  document.body.appendChild(backtop)

  var ticking = false
  function onScroll() {
    if (ticking) return
    ticking = true
    requestAnimationFrame(function () {
      var y = window.scrollY || 0
      if (header) header.classList.toggle('is-scrolled', y > 24)
      var max = document.documentElement.scrollHeight - window.innerHeight
      if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')'
      backtop.classList.toggle('is-show', y > 640)
      ticking = false
    })
  }
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()

  /* ---------- 移动端导航 ---------- */
  var navToggle = $('#navToggle'), siteNav = $('#siteNav')
  function closeNav() {
    if (!siteNav) return
    siteNav.classList.remove('is-open')
    navToggle.setAttribute('aria-expanded', 'false')
    navToggle.setAttribute('aria-label', '展开导航')
  }
  if (navToggle && siteNav) {
    navToggle.addEventListener('click', function () {
      var open = !siteNav.classList.contains('is-open')
      siteNav.classList.toggle('is-open', open)
      navToggle.setAttribute('aria-expanded', String(open))
      navToggle.setAttribute('aria-label', open ? '收起导航' : '展开导航')
    })
    $$('a', siteNav).forEach(function (a) { a.addEventListener('click', closeNav) })
    document.addEventListener('click', function (e) {
      if (!siteNav.classList.contains('is-open')) return
      if (siteNav.contains(e.target) || navToggle.contains(e.target)) return
      closeNav()
    })
  }

  /* ---------- 页面过渡（无 View Transitions 时的兜底） ---------- */
  var veil = $('.page-veil')
  if (!reduceMotion && veil && !document.startViewTransition) {
    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href]') : null
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      var href = a.getAttribute('href')
      if (!href || href.charAt(0) === '#' || a.target === '_blank') return
      var url
      try { url = new URL(a.href) } catch (err) { return }
      if (url.origin !== location.origin || url.pathname === location.pathname) return
      e.preventDefault()
      veil.classList.add('is-on')
      setTimeout(function () { location.href = a.href }, 240)
    })
    window.addEventListener('pageshow', function () { veil.classList.remove('is-on') })
  }

  /* ---------- 滚动显现 ---------- */
  var revealEls = $$('.reveal')
  // 给部分元素自动分配显现变体，制造层次
  $$('.detail-row').forEach(function (el, i) { el.dataset.reveal = i % 2 ? 'right' : 'left' })
  $$('.explore-card, .tool-card').forEach(function (el) { if (!el.dataset.reveal) el.dataset.reveal = 'zoom' })
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('is-visible') })
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')
          io.unobserve(entry.target)
        }
      })
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 })
    revealEls.forEach(function (el) { io.observe(el) })
    requestAnimationFrame(function () {
      $$('.hero .reveal, .page-hero .reveal').forEach(function (el) { el.classList.add('is-visible') })
    })
  }

  /* ---------- 数字滚动 ---------- */
  function countUp(el) {
    var target = parseInt(el.getAttribute('data-count'), 10)
    if (isNaN(target)) return
    var suffix = el.querySelector('small, sup')
    var suffixHTML = suffix ? suffix.outerHTML : ''
    if (reduceMotion) { el.innerHTML = target + suffixHTML; return }
    var start = null, dur = 1300
    function step(ts) {
      if (!start) start = ts
      var p = Math.min(1, (ts - start) / dur)
      var eased = 1 - Math.pow(1 - p, 3)
      el.innerHTML = Math.round(target * eased) + suffixHTML
      if (p < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }
  var counters = $$('[data-count]')
  if ('IntersectionObserver' in window && !reduceMotion) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { countUp(e.target); cio.unobserve(e.target) }
      })
    }, { threshold: 0.4 })
    counters.forEach(function (el) { cio.observe(el) })
  } else counters.forEach(countUp)

  /* ---------- 聚光 / 倾斜 / 磁吸 ---------- */
  if (finePointer && !reduceMotion) {
    $$('.spotlight').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect()
        el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%')
        el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%')
      })
    })
    $$('.tilt').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect()
        var rx = ((e.clientY - r.top) / r.height - 0.5) * -5
        var ry = ((e.clientX - r.left) / r.width - 0.5) * 6
        el.style.transform = 'perspective(900px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) translateY(-3px)'
      })
      el.addEventListener('pointerleave', function () { el.style.transform = '' })
    })
    $$('.magnetic').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect()
        var x = (e.clientX - r.left - r.width / 2) * 0.14
        var y = (e.clientY - r.top - r.height / 2) * 0.22
        el.style.transform = 'translate(' + x + 'px,' + y + 'px)'
      })
      el.addEventListener('pointerleave', function () { el.style.transform = '' })
    })
    // Hero 手机视差
    var stage = $('.hero-stage')
    if (stage) {
      var heroSec = $('.hero')
      heroSec.addEventListener('pointermove', function (e) {
        var r = heroSec.getBoundingClientRect()
        var dx = (e.clientX - r.left) / r.width - 0.5
        var dy = (e.clientY - r.top) / r.height - 0.5
        stage.style.transform = 'translate(' + dx * 16 + 'px,' + dy * 12 + 'px)'
      })
      heroSec.addEventListener('pointerleave', function () { stage.style.transform = '' })
      stage.style.transition = 'transform .5s cubic-bezier(.2,.7,.2,1)'
    }
  }

  /* ---------- 北京时间 ---------- */
  var clock = $('#bjClock')
  if (clock) {
    var fmt = new Intl.DateTimeFormat('zh-CN', {
      timeZone: 'Asia/Shanghai', hour12: false,
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    })
    function tickClock() { clock.textContent = '北京时间 ' + fmt.format(new Date()) }
    tickClock(); setInterval(tickClock, 1000)
  }

  /* ---------- 复制 SHA ---------- */
  var copySha = $('#copySha'), shaText = $('#shaText')
  if (copySha && shaText) {
    copySha.addEventListener('click', function () {
      copyText(shaText.textContent.trim(), 'SHA-256 已复制')
      var old = copySha.textContent
      copySha.textContent = '已复制'
      setTimeout(function () { copySha.textContent = old }, 1600)
    })
  }

  /* ---------- 分享 ---------- */
  var shareBtn = $('#shareBtn')
  if (shareBtn) {
    shareBtn.addEventListener('click', function () {
      var data = { title: document.title, text: '星轨计划·北京 — 把整座北京地铁装进口袋', url: location.href }
      if (navigator.share) navigator.share(data).catch(function () {})
      else copyText(location.href, '本站链接已复制')
    })
  }

  /* ---------- 线路数据 ---------- */
  var LINES = [
    ['1号线', '#c23a30', '地铁', '1'], ['2号线', '#1e5aa8', '地铁', '2'],
    ['3号线', '#c3a600', '地铁', '3'], ['4号线', '#008e9c', '地铁', '4'],
    ['5号线', '#a6217f', '地铁', '5'], ['6号线', '#b58500', '地铁', '6'],
    ['7号线', '#f6a800', '地铁', '7'], ['8号线', '#009b77', '地铁', '8'],
    ['9号线', '#8fc31f', '地铁', '9'], ['10号线', '#009bc0', '地铁', '10'],
    ['11号线', '#ed7961', '地铁', '11'], ['12号线', '#a15c2d', '地铁', '12'],
    ['13号线', '#f2c200', '地铁', '13'], ['14号线', '#ca9a6b', '地铁', '14'],
    ['15号线', '#653279', '地铁', '15'], ['16号线', '#6ba539', '地铁', '16'],
    ['17号线', '#00a9a5', '地铁', '17'], ['19号线', '#d6a461', '地铁', '19'],
    ['22号线', '#b7472a', '地铁', '22'], ['八通线', '#c23a30', '地铁', '八'],
    ['昌平线', '#d986ba', '地铁', '昌'], ['房山线', '#e77100', '地铁', '房'],
    ['亦庄线', '#e4007f', '地铁', '亦'], ['燕房线', '#e77100', '地铁', '燕'],
    ['S1线', '#e4572e', '地铁', 'S1'],
    ['大兴机场线', '#005eb8', '机场线', '机'], ['首都机场线', '#a192b2', '机场线', '首'],
    ['S2线', '#7a6a53', '市郊铁路', 'S2'], ['怀密线', '#5b7c99', '市郊铁路', '怀'],
    ['通密线', '#5b7c99', '市郊铁路', '通'], ['城市副中心线', '#5b7c99', '市郊铁路', '副'],
    ['西郊线', '#d2232a', '有轨电车', '西'], ['亦庄T1线', '#e4007f', '有轨电车', 'T1']
  ].map(function (a) { return { name: a[0], color: a[1], cat: a[2], badge: a[3] } })

  function getFavs() {
    try { return JSON.parse(store('stb-fav-lines') || '[]') } catch (e) { return [] }
  }
  function setFavs(f) { store('stb-fav-lines', JSON.stringify(f)) }
  function toggleFav(name) {
    var f = getFavs(), i = f.indexOf(name)
    if (i >= 0) { f.splice(i, 1); toast('已取消收藏 ' + name) }
    else { f.push(name); toast('已收藏 ' + name) }
    setFavs(f)
    return f
  }

  /* ---------- 线路探索页 ---------- */
  var linesGrid = $('#linesGrid')
  if (linesGrid) {
    var lineSearch = $('#lineSearch'), lineCount = $('#lineCount')
    var linesEmpty = $('#linesEmpty'), activeCat = 'all'
    LINES.forEach(function (line) {
      var card = document.createElement('button')
      card.type = 'button'
      card.className = 'line-card spotlight'
      card.style.setProperty('--c', line.color)
      card.dataset.name = line.name
      card.dataset.cat = line.cat
      card.innerHTML =
        '<span class="line-card-top"><span class="line-badge">' + line.badge + '</span>' +
        '<span class="fav-btn" role="button" tabindex="0" aria-label="收藏' + line.name + '">☆</span></span>' +
        '<h3>' + line.name + '</h3><p>' + line.cat + ' · 站点 / 换乘 / 参数在 App 内查看</p>' +
        '<span class="line-card-foot"><span>' + line.cat + '</span><span>' + line.color.toUpperCase() + '</span></span>'
      card.addEventListener('click', function (e) {
        if (e.target.closest('.fav-btn')) return
        openLineDialog(line)
      })
      var fav = card.querySelector('.fav-btn')
      function onFav(e) {
        e.stopPropagation(); e.preventDefault()
        toggleFav(line.name); syncFavs(); applyLineFilter()
      }
      fav.addEventListener('click', onFav)
      fav.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') onFav(e)
      })
      linesGrid.appendChild(card)
    })
    function syncFavs() {
      var f = getFavs()
      $$('.line-card', linesGrid).forEach(function (card) {
        var on = f.indexOf(card.dataset.name) >= 0
        var btn = card.querySelector('.fav-btn')
        btn.textContent = on ? '★' : '☆'
        btn.classList.toggle('is-fav', on)
      })
    }
    function applyLineFilter() {
      var q = (lineSearch.value || '').trim().toLowerCase()
      var favs = getFavs(), shown = 0
      $$('.line-card', linesGrid).forEach(function (card) {
        var okCat = activeCat === 'all' || card.dataset.cat === activeCat ||
          (activeCat === 'fav' && favs.indexOf(card.dataset.name) >= 0)
        var okQ = !q || card.dataset.name.toLowerCase().indexOf(q) >= 0 ||
          card.dataset.cat.indexOf(q) >= 0
        var show = okCat && okQ
        card.classList.toggle('is-hidden', !show)
        if (show) shown++
      })
      lineCount.textContent = '共 ' + shown + ' 条线路' + (activeCat === 'fav' ? '（收藏）' : '')
      linesEmpty.hidden = shown > 0
    }
    $$('[data-line-cat]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        $$('[data-line-cat]').forEach(function (c) { c.classList.remove('is-active') })
        chip.classList.add('is-active')
        activeCat = chip.dataset.lineCat
        applyLineFilter()
      })
    })
    lineSearch.addEventListener('input', applyLineFilter)
    $('#linesReset').addEventListener('click', function () {
      lineSearch.value = ''; activeCat = 'all'
      $$('[data-line-cat]').forEach(function (c) {
        c.classList.toggle('is-active', c.dataset.lineCat === 'all')
      })
      applyLineFilter(); lineSearch.focus()
    })
    syncFavs(); applyLineFilter()
    var wantLine = new URLSearchParams(location.search).get('line')
    if (wantLine) {
      var found = LINES.filter(function (l) { return l.name === wantLine })[0]
      if (found) setTimeout(function () { openLineDialog(found) }, 350)
    }
  }

  function openLineDialog(line) {
    var favs = getFavs(), isFav = favs.indexOf(line.name) >= 0
    var backdrop = document.createElement('div')
    backdrop.className = 'dialog-backdrop'
    backdrop.innerHTML =
      '<div class="line-dialog" role="dialog" aria-modal="true" aria-label="' + line.name + '详情" style="--c:' + line.color + '">' +
      '<button class="dialog-close" type="button" aria-label="关闭">✕</button>' +
      '<span class="line-badge" style="--c:' + line.color + ';background:' + line.color + '">' + line.badge + '</span>' +
      '<h2>' + line.name + '</h2><span class="dialog-cat">' + line.cat + ' · BEIJING</span>' +
      '<p>在星轨计划·北京 App 内可查看' + line.name + '的完整站点顺序、换乘关系、线路参数、车辆档案与发展历程，并可在本地线路图中定位整条线。</p>' +
      '<div class="dialog-swatch"><i style="background:' + line.color + '"></i><span>线路色 ' + line.color.toUpperCase() + '</span></div>' +
      '<div class="dialog-actions">' +
      '<button class="btn btn-primary" type="button" data-act="fav">' + (isFav ? '★ 已收藏' : '☆ 收藏线路') + '</button>' +
      '<button class="btn btn-ghost" type="button" data-act="copy">复制线路色</button>' +
      '<a class="btn btn-ghost" href="download.html">在 App 中查看</a>' +
      '</div></div>'
    document.body.appendChild(backdrop)
    document.body.style.overflow = 'hidden'
    function close() { backdrop.remove(); document.body.style.overflow = '' }
    backdrop.addEventListener('click', function (e) { if (e.target === backdrop) close() })
    backdrop.querySelector('.dialog-close').addEventListener('click', close)
    backdrop.querySelector('[data-act="copy"]').addEventListener('click', function () {
      copyText(line.color.toUpperCase(), line.name + '线路色已复制')
    })
    backdrop.querySelector('[data-act="fav"]').addEventListener('click', function () {
      toggleFav(line.name)
      this.textContent = getFavs().indexOf(line.name) >= 0 ? '★ 已收藏' : '☆ 收藏线路'
      if (linesGrid) {
        var ev = new Event('input')
        var s = $('#lineSearch'); if (s) s.dispatchEvent(ev)
        $$('.line-card').forEach(function (card) {
          var on = getFavs().indexOf(card.dataset.name) >= 0
          var btn = card.querySelector('.fav-btn')
          if (btn) { btn.textContent = on ? '★' : '☆'; btn.classList.toggle('is-fav', on) }
        })
      }
    })
    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc) }
    })
    backdrop.querySelector('.dialog-close').focus()
  }

  /* ---------- 截图筛选 + 灯箱 ---------- */
  var figures = $$('.shot')
  var shotCount = $('#shotCount')
  function visibleFigures() { return figures.filter(function (f) { return !f.classList.contains('is-hidden') }) }
  $$('[data-filter]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      $$('[data-filter]').forEach(function (c) { c.classList.remove('is-active') })
      chip.classList.add('is-active')
      var cat = chip.dataset.filter, shown = 0
      figures.forEach(function (fig) {
        var show = cat === 'all' || fig.dataset.cat === cat
        fig.classList.toggle('is-hidden', !show)
        if (show) { shown++; fig.classList.add('is-visible') }
      })
      if (shotCount) shotCount.textContent = shown + ' / ' + figures.length + ' 张'
    })
  })
  if (shotCount) shotCount.textContent = figures.length + ' / ' + figures.length + ' 张'

  var lightbox = $('#lightbox')
  if (lightbox && figures.length) {
    var lbImg = $('#lightboxImg'), lbCap = $('#lightboxCaption'), lbCount = $('#lightboxCount')
    var current = 0, lastTrigger = null, touchX = null
    function showShot(index) {
      var vis = visibleFigures()
      if (!vis.length) return
      current = ((index % vis.length) + vis.length) % vis.length
      var fig = vis[current], img = fig.querySelector('img')
      lbImg.src = img.getAttribute('src')
      lbImg.alt = img.getAttribute('alt') || ''
      lbCap.textContent = fig.getAttribute('data-caption') || img.getAttribute('alt') || ''
      if (lbCount) lbCount.textContent = (current + 1) + ' / ' + vis.length
      var figEl = lightbox.querySelector('.lightbox-figure')
      figEl.style.animation = 'none'; void figEl.offsetWidth; figEl.style.animation = ''
    }
    function openLightbox(fig, trigger) {
      lastTrigger = trigger
      showShot(visibleFigures().indexOf(fig))
      lightbox.hidden = false
      document.body.style.overflow = 'hidden'
      $('#lightboxClose').focus()
    }
    function closeLightbox() {
      lightbox.hidden = true
      document.body.style.overflow = ''
      if (lastTrigger) lastTrigger.focus()
    }
    figures.forEach(function (fig) {
      var btn = fig.querySelector('.shot-btn')
      if (btn) btn.addEventListener('click', function () { openLightbox(fig, btn) })
    })
    $('#lightboxClose').addEventListener('click', closeLightbox)
    $('#lightboxPrev').addEventListener('click', function () { showShot(current - 1) })
    $('#lightboxNext').addEventListener('click', function () { showShot(current + 1) })
    lightbox.addEventListener('click', function (e) { if (e.target === lightbox) closeLightbox() })
    lightbox.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX }, { passive: true })
    lightbox.addEventListener('touchend', function (e) {
      if (touchX === null) return
      var dx = e.changedTouches[0].clientX - touchX
      if (Math.abs(dx) > 48) showShot(current + (dx < 0 ? 1 : -1))
      touchX = null
    }, { passive: true })
    document.addEventListener('keydown', function (e) {
      if (lightbox.hidden) return
      if (e.key === 'Escape') closeLightbox()
      else if (e.key === 'ArrowLeft') showShot(current - 1)
      else if (e.key === 'ArrowRight') showShot(current + 1)
    })
  }

  /* ---------- 更新日志筛选 ---------- */
  var changeList = $('#changeList')
  if (changeList) {
    var changeSearch = $('#changeSearch'), changeCount = $('#changeCount')
    var changeEmpty = $('#changeEmpty'), activeTag = 'all'
    var changeItems = $$('.change-item', changeList)
    function applyChangeFilter() {
      var q = (changeSearch.value || '').trim().toLowerCase(), shown = 0
      changeItems.forEach(function (item) {
        var okTag = activeTag === 'all' || item.dataset.tag === activeTag
        var okQ = !q || item.textContent.toLowerCase().indexOf(q) >= 0
        var show = okTag && okQ
        item.classList.toggle('is-hidden', !show)
        if (show) { shown++; item.classList.add('is-visible') }
      })
      changeCount.textContent = '共 ' + shown + ' / ' + changeItems.length + ' 条更新'
      changeEmpty.hidden = shown > 0
    }
    $$('[data-change-tag]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        $$('[data-change-tag]').forEach(function (c) { c.classList.remove('is-active') })
        chip.classList.add('is-active')
        activeTag = chip.dataset.changeTag
        applyChangeFilter()
      })
    })
    changeSearch.addEventListener('input', applyChangeFilter)
    $('#changeReset').addEventListener('click', function () {
      changeSearch.value = ''; activeTag = 'all'
      $$('[data-change-tag]').forEach(function (c) {
        c.classList.toggle('is-active', c.dataset.changeTag === 'all')
      })
      applyChangeFilter(); changeSearch.focus()
    })
    applyChangeFilter()
  }

  /* ---------- FAQ 手风琴 ---------- */
  $$('.faq-item').forEach(function (item) {
    var q = item.querySelector('.faq-q')
    q.addEventListener('click', function () {
      var open = item.classList.contains('is-open')
      $$('.faq-item.is-open').forEach(function (o) {
        o.classList.remove('is-open')
        o.querySelector('.faq-q').setAttribute('aria-expanded', 'false')
      })
      if (!open) {
        item.classList.add('is-open')
        q.setAttribute('aria-expanded', 'true')
      }
    })
  })

  /* ---------- 主题实验室 ---------- */
  var skinPhone = $('#skinPhone')
  if (skinPhone) {
    var skinNames = {
      zhanpai: '站牌志 · 浅色', xinggui: '星轨 · 深色', daoxiang: '导向牌 · 深色',
      zhongzhou: '中轴 · 浅色', jintai: '金台 · 浅色', qingqiong: '青穹 · 深色'
    }
    $$('.skin-option').forEach(function (opt) {
      opt.addEventListener('click', function () {
        $$('.skin-option').forEach(function (o) {
          o.classList.remove('is-active'); o.setAttribute('aria-selected', 'false')
        })
        opt.classList.add('is-active'); opt.setAttribute('aria-selected', 'true')
        skinPhone.dataset.skin = opt.dataset.skin
        $('#skinName').textContent = skinNames[opt.dataset.skin] || ''
        if (!reduceMotion) {
          skinPhone.animate(
            [{ transform: 'scale(.97) rotate(-1deg)' }, { transform: 'scale(1) rotate(0)' }],
            { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1.2)' })
        }
      })
    })
  }
  // 首页皮肤圆点也可点，跳到实验室
  $$('.skin-dots span').forEach(function (dot) {
    dot.title = '去主题实验室试穿'
    dot.addEventListener('click', function () { location.href = 'features.html#skins' })
  })

  /* ---------- 出行工具 ---------- */
  function bindRange(id, fn) {
    var el = $(id)
    if (!el) return null
    function paint() {
      var p = (el.value - el.min) / (el.max - el.min) * 100
      el.style.setProperty('--fill', p + '%')
    }
    el.addEventListener('input', function () { paint(); fn(parseFloat(el.value)) })
    paint(); fn(parseFloat(el.value))
    return el
  }
  function pop(el) {
    if (!el || reduceMotion) return
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop')
  }
  // 票价：6km内3，6-12 4，12-22 5，22-32 6，32+ 每20km +1
  function fareFor(km) {
    if (km <= 6) return 3
    if (km <= 12) return 4
    if (km <= 22) return 5
    if (km <= 32) return 6
    return 6 + Math.ceil((km - 32) / 20)
  }
  bindRange('#fareKm', function (km) {
    $('#fareKmOut').textContent = km.toFixed(1) + ' km'
    var r = $('#fareResult')
    r.textContent = '¥' + fareFor(km); pop(r)
    $('#fareNote').textContent = km <= 32
      ? '计价阶梯：6 公里内 3 元 · 6–12 公里 4 元 · 12–22 公里 5 元 · 22–32 公里 6 元。'
      : '32 公里以上每增加 20 公里加收 1 元。机场线等特殊计价除外，以官方为准。'
  })
  var journeyState = { stops: 14, transfers: 1 }
  function journeyCalc() {
    var mins = Math.round(journeyState.stops * 2.2 + journeyState.transfers * 5 + 3)
    var r = $('#journeyResult')
    r.textContent = mins >= 60
      ? '约 ' + Math.floor(mins / 60) + ' 小时 ' + (mins % 60) + ' 分钟'
      : '约 ' + mins + ' 分钟'
    pop(r)
  }
  bindRange('#journeyStops', function (v) {
    journeyState.stops = v
    $('#journeyStopsOut').textContent = v + ' 站'
    journeyCalc()
  })
  bindRange('#journeyTransfers', function (v) {
    journeyState.transfers = v
    $('#journeyTransfersOut').textContent = v + ' 次'
    journeyCalc()
  })

  // 末班车倒计时
  var lastTrainTime = $('#lastTrainTime')
  if (lastTrainTime) {
    var saved = store('stb-last-train')
    if (saved) lastTrainTime.value = saved
    var ltResult = $('#lastTrainResult'), ltBar = $('#lastTrainBar')
    var ltLabel = $('#lastTrainLabel'), ltNote = $('#lastTrainNote'), warned = false
    function ltTick() {
      var parts = (lastTrainTime.value || '23:14').split(':')
      var now = new Date()
      var target = new Date(now)
      target.setHours(parseInt(parts[0], 10), parseInt(parts[1], 10), 0, 0)
      var diff = target - now
      if (diff < 0) {
        ltLabel.textContent = '今日末班车已过'
        ltResult.textContent = '已过 ' + fmtDur(-diff)
        ltBar.style.width = '0%'
        ltNote.textContent = '别慌：看看夜班公交或打车，明天首班车见。App 内可查各线首末班。'
        return
      }
      ltLabel.textContent = '距离末班车（' + lastTrainTime.value + '）'
      ltResult.textContent = fmtDur(diff)
      ltBar.style.width = Math.min(100, diff / (6 * 3600e3) * 100) + '%'
      if (diff < 30 * 60e3 && !warned) {
        warned = true
        toast('末班车不足 30 分钟，抓紧出发')
      }
      if (diff >= 30 * 60e3) warned = false
      ltNote.textContent = diff < 30 * 60e3
        ? '时间不多了，提前到站台候车。'
        : '时间保存在本机，下次打开自动恢复。App 内可按线路与站点精确查询。'
    }
    function fmtDur(ms) {
      var s = Math.floor(ms / 1000)
      var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60
      function pad(n) { return (n < 10 ? '0' : '') + n }
      return pad(h) + ':' + pad(m) + ':' + pad(sec)
    }
    lastTrainTime.addEventListener('change', function () {
      store('stb-last-train', lastTrainTime.value)
      warned = false; ltTick()
      toast('末班车时间已保存为 ' + lastTrainTime.value)
    })
    ltTick(); setInterval(ltTick, 1000)
  }

  // 随机漫游
  var roamBtn = $('#roamBtn')
  if (roamBtn) {
    var roamStage = $('#roamStage'), roamBadge = $('#roamBadge')
    var roamName = $('#roamName'), roamCat = $('#roamCat'), roamFav = $('#roamFav')
    var roamCurrent = null, rolling = false
    function showRoam(line) {
      roamBadge.textContent = line.badge
      roamBadge.style.setProperty('--c', line.color)
      roamBadge.style.background = line.color
      roamName.textContent = line.name
      roamCat.textContent = line.cat + ' · 沿着它读一读北京'
    }
    roamBtn.addEventListener('click', function () {
      if (rolling) return
      rolling = true
      roamStage.classList.add('is-rolling')
      var ticks = 0
      var iv = setInterval(function () {
        showRoam(LINES[Math.floor(Math.random() * LINES.length)])
        if (++ticks >= (reduceMotion ? 1 : 14)) {
          clearInterval(iv)
          roamCurrent = LINES[Math.floor(Math.random() * LINES.length)]
          showRoam(roamCurrent)
          roamStage.classList.remove('is-rolling')
          roamFav.hidden = false
          roamFav.textContent = getFavs().indexOf(roamCurrent.name) >= 0
            ? '★ 已收藏 ' + roamCurrent.name : '收藏 ' + roamCurrent.name
          rolling = false
        }
      }, reduceMotion ? 10 : 70)
    })
    roamFav.addEventListener('click', function () {
      if (!roamCurrent) return
      toggleFav(roamCurrent.name)
      roamFav.textContent = getFavs().indexOf(roamCurrent.name) >= 0
        ? '★ 已收藏 ' + roamCurrent.name : '收藏 ' + roamCurrent.name
    })
  }

  /* ---------- 下载页版本检查 ---------- */
  var releaseStatus = $('#releaseStatus')
  function checkRelease() {
    if (!releaseStatus) return
    releaseStatus.textContent = '正在向 GitHub 查询最新发布…'
    fetch('https://api.github.com/repos/next-beijing-prism/app-updater/releases/latest', {
      headers: { Accept: 'application/vnd.github+json' }
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status)
      return r.json()
    }).then(function (rel) {
      var tag = (rel.tag_name || '').replace(/^v/, '')
      var date = rel.published_at ? rel.published_at.slice(0, 10) : ''
      if (tag === '2.0.0.0') {
        releaseStatus.innerHTML = 'GitHub 最新发布为 <strong>' + rel.tag_name + '</strong>' +
          (date ? '（' + date + '）' : '') + '，与本页下载版本一致，可以放心下载。'
      } else {
        releaseStatus.innerHTML = 'GitHub 最新发布为 <strong>' + (rel.tag_name || '未知') + '</strong>' +
          (date ? '（' + date + '）' : '') + '，本页为 2.0.0.0。' +
          ' <a href="' + rel.html_url + '" target="_blank" rel="noopener">前往发布页查看 →</a>'
      }
    }).catch(function () {
      releaseStatus.textContent = '暂时无法连接 GitHub 查询（可能离线或接口限流）。本页下载版本为 2.0.0.0，也可前往 GitHub 发布页确认。'
    })
  }
  if (releaseStatus) {
    checkRelease()
    var retry = $('#releaseRetry')
    if (retry) retry.addEventListener('click', checkRelease)
  }

  /* ---------- 命令面板 Ctrl+K ---------- */
  var PAGES = [
    ['首页', 'index.html', '把整座北京地铁装进口袋', '⌂'],
    ['功能详解', 'features.html', '线路百科 / 线路图 / 运行图 / 主题实验室', '✦'],
    ['实机截图', 'gallery.html', '七张真实界面截图', '▦'],
    ['线路探索', 'lines.html', '搜索、筛选、收藏线路', '◎'],
    ['出行工具', 'tools.html', '票价估算 / 估时 / 末班车倒计时', '⚙'],
    ['下载正式版', 'download.html', 'Android 2.0.0.0 与安装指南', '↓'],
    ['更新日志', 'changelog.html', '新增 / 优化 / 修复筛选搜索', '≡'],
    ['关于与 FAQ', 'about.html', '数据来源与常见问题', '?']
  ]
  var paletteEl = null, paletteSel = 0, paletteItems = []
  function openPalette() {
    if (paletteEl) return
    paletteEl = document.createElement('div')
    paletteEl.className = 'palette-backdrop'
    paletteEl.innerHTML =
      '<div class="palette" role="dialog" aria-modal="true" aria-label="全站搜索">' +
      '<div class="palette-input-row"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>' +
      '<input type="text" placeholder="搜索页面、线路或功能…" aria-label="搜索页面、线路或功能"><kbd>ESC</kbd></div>' +
      '<div class="palette-list" role="listbox"></div></div>'
    document.body.appendChild(paletteEl)
    document.body.style.overflow = 'hidden'
    var input = paletteEl.querySelector('input')
    var list = paletteEl.querySelector('.palette-list')
    function render(q) {
      q = (q || '').trim().toLowerCase()
      paletteItems = []
      var html = ''
      var pageHits = PAGES.filter(function (p) {
        return !q || (p[0] + p[2]).toLowerCase().indexOf(q) >= 0
      })
      if (pageHits.length) {
        html += '<div class="palette-group">页面</div>'
        pageHits.forEach(function (p) {
          paletteItems.push({ href: p[1] })
          html += '<button class="palette-item" type="button" data-i="' + (paletteItems.length - 1) + '">' +
            '<span class="p-ico">' + p[3] + '</span><span><strong>' + p[0] + '</strong><small>' + p[2] + '</small></span><span class="p-go">↵</span></button>'
        })
      }
      var lineHits = LINES.filter(function (l) {
        return q && (l.name + l.cat).toLowerCase().indexOf(q) >= 0
      }).slice(0, 6)
      if (lineHits.length) {
        html += '<div class="palette-group">线路</div>'
        lineHits.forEach(function (l) {
          paletteItems.push({ line: l })
          html += '<button class="palette-item" type="button" data-i="' + (paletteItems.length - 1) + '">' +
            '<span class="p-ico" style="background:' + l.color + ';color:#fff;font-family:var(--mono);font-weight:700;font-size:12px">' + l.badge + '</span>' +
            '<span><strong>' + l.name + '</strong><small>' + l.cat + ' · 查看详情</small></span><span class="p-go">↵</span></button>'
        })
      }
      var actions = [
        ['切换深色 / 浅色', '主题', '◐', function () { if (themeToggle) themeToggle.click() }],
        ['复制下载链接', 'Android 2.0.0.0 正式版 APK', '⧉', function () {
          copyText('https://github.com/next-beijing-prism/app-updater/releases/download/v2.0.0.0/StarTrack-Beijing_2.0.0.0_1504.apk', '下载链接已复制')
        }],
        ['分享本站', '复制或系统分享', '↗', function () { if (shareBtn) shareBtn.click() }]
      ].filter(function (a) { return !q || (a[0] + a[1]).toLowerCase().indexOf(q) >= 0 })
      if (actions.length) {
        html += '<div class="palette-group">快捷操作</div>'
        actions.forEach(function (a) {
          paletteItems.push({ action: a[3] })
          html += '<button class="palette-item" type="button" data-i="' + (paletteItems.length - 1) + '">' +
            '<span class="p-ico">' + a[2] + '</span><span><strong>' + a[0] + '</strong><small>' + a[1] + '</small></span><span class="p-go">↵</span></button>'
        })
      }
      if (!paletteItems.length) html = '<div class="palette-empty">没有找到「' + q + '」，换个词试试。</div>'
      list.innerHTML = html
      paletteSel = 0
      paintSel()
      $$('.palette-item', list).forEach(function (item) {
        item.addEventListener('click', function () { choose(parseInt(item.dataset.i, 10)) })
        item.addEventListener('pointermove', function () {
          paletteSel = parseInt(item.dataset.i, 10); paintSel()
        })
      })
    }
    function paintSel() {
      $$('.palette-item', list).forEach(function (item, i) {
        item.classList.toggle('is-sel', i === paletteSel)
        if (i === paletteSel) item.scrollIntoView({ block: 'nearest' })
      })
    }
    function choose(i) {
      var it = paletteItems[i]
      if (!it) return
      closePalette()
      if (it.href) location.href = it.href
      else if (it.line) {
        if ($('#linesGrid')) openLineDialog(it.line)
        else location.href = 'lines.html?line=' + encodeURIComponent(it.line.name)
      } else if (it.action) it.action()
    }
    function closePalette() {
      if (paletteEl) paletteEl.remove()
      paletteEl = null
      document.body.style.overflow = ''
    }
    paletteEl._close = closePalette
    paletteEl.addEventListener('click', function (e) { if (e.target === paletteEl) closePalette() })
    input.addEventListener('input', function () { render(input.value) })
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); paletteSel = Math.min(paletteItems.length - 1, paletteSel + 1); paintSel() }
      else if (e.key === 'ArrowUp') { e.preventDefault(); paletteSel = Math.max(0, paletteSel - 1); paintSel() }
      else if (e.key === 'Enter') { e.preventDefault(); choose(paletteSel) }
      else if (e.key === 'Escape') closePalette()
    })
    render('')
    input.focus()
  }
  var paletteBtn = $('#paletteBtn')
  if (paletteBtn) paletteBtn.addEventListener('click', openPalette)
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase()
    var typing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      if (paletteEl) paletteEl._close()
      else openPalette()
    } else if (e.key === 'Escape') {
      closeNav()
      if (paletteEl) paletteEl._close()
    } else if (e.key === '/' && !typing) {
      var search = $('#lineSearch') || $('#changeSearch')
      if (search) { e.preventDefault(); search.focus() }
    }
  })

  /* ---------- PWA ---------- */
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {})
    })
  }
  var installBtn = $('#installBtn'), deferredInstall = null
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault()
    deferredInstall = e
    if (installBtn) installBtn.hidden = false
  })
  if (installBtn) {
    installBtn.addEventListener('click', function () {
      if (!deferredInstall) return
      deferredInstall.prompt()
      deferredInstall.userChoice.then(function (choice) {
        if (choice.outcome === 'accepted') toast('官网已安装到主屏幕')
        deferredInstall = null
        installBtn.hidden = true
      })
    })
  }
})()
