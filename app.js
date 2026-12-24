/* 星轨计划·北京 官网交互 */
(function () {
  'use strict'

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  /* ---------- 顶部滚动进度与导航态 ---------- */
  const header = document.getElementById('siteHeader')
  const progress = document.querySelector('.scroll-progress')
  let ticking = false

  function onScroll() {
    if (ticking) return
    ticking = true
    window.requestAnimationFrame(function () {
      const y = window.scrollY || window.pageYOffset
      header.classList.toggle('is-scrolled', y > 24)
      const max = document.documentElement.scrollHeight - window.innerHeight
      const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0
      progress.style.transform = 'scaleX(' + ratio + ')'
      ticking = false
    })
  }
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()

  /* ---------- 移动端导航 ---------- */
  const navToggle = document.getElementById('navToggle')
  const siteNav = document.getElementById('siteNav')

  function closeNav() {
    siteNav.classList.remove('is-open')
    navToggle.setAttribute('aria-expanded', 'false')
    navToggle.setAttribute('aria-label', '展开导航')
  }

  navToggle.addEventListener('click', function () {
    const open = !siteNav.classList.contains('is-open')
    siteNav.classList.toggle('is-open', open)
    navToggle.setAttribute('aria-expanded', String(open))
    navToggle.setAttribute('aria-label', open ? '收起导航' : '展开导航')
  })
  siteNav.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', closeNav)
  })
  document.addEventListener('click', function (e) {
    if (!siteNav.classList.contains('is-open')) return
    if (siteNav.contains(e.target) || navToggle.contains(e.target)) return
    closeNav()
  })
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeNav()
  })

  /* ---------- 滚动显现 ---------- */
  const revealEls = document.querySelectorAll('.reveal')
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('is-visible') })
  } else {
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')
          io.unobserve(entry.target)
        }
      })
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 })
    revealEls.forEach(function (el) { io.observe(el) })
    // 首屏元素立即显现，避免等待
    window.requestAnimationFrame(function () {
      document.querySelectorAll('.hero .reveal').forEach(function (el) { el.classList.add('is-visible') })
    })
  }

  /* ---------- 截图灯箱 ---------- */
  const lightbox = document.getElementById('lightbox')
  const lightboxImg = document.getElementById('lightboxImg')
  const lightboxCaption = document.getElementById('lightboxCaption')
  const lightboxClose = document.getElementById('lightboxClose')
  const lightboxPrev = document.getElementById('lightboxPrev')
  const lightboxNext = document.getElementById('lightboxNext')
  const figures = Array.prototype.slice.call(document.querySelectorAll('.shot'))
  let current = 0
  let lastTrigger = null

  function showShot(index) {
    current = (index + figures.length) % figures.length
    const fig = figures[current]
    const img = fig.querySelector('img')
    lightboxImg.src = img.getAttribute('src')
    lightboxImg.alt = img.getAttribute('alt') || ''
    lightboxCaption.textContent = fig.getAttribute('data-caption') || img.getAttribute('alt') || ''
  }

  function openLightbox(index, trigger) {
    lastTrigger = trigger || null
    showShot(index)
    lightbox.hidden = false
    document.body.style.overflow = 'hidden'
    lightboxClose.focus()
  }

  function closeLightbox() {
    lightbox.hidden = true
    document.body.style.overflow = ''
    if (lastTrigger) lastTrigger.focus()
  }

  figures.forEach(function (fig, index) {
    const btn = fig.querySelector('.shot-btn')
    if (!btn) return
    btn.addEventListener('click', function () { openLightbox(index, btn) })
  })
  lightboxClose.addEventListener('click', closeLightbox)
  lightboxPrev.addEventListener('click', function () { showShot(current - 1) })
  lightboxNext.addEventListener('click', function () { showShot(current + 1) })
  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox) closeLightbox()
  })
  document.addEventListener('keydown', function (e) {
    if (lightbox.hidden) return
    if (e.key === 'Escape') closeLightbox()
    else if (e.key === 'ArrowLeft') showShot(current - 1)
    else if (e.key === 'ArrowRight') showShot(current + 1)
  })

  /* ---------- 复制 SHA-256 ---------- */
  const copySha = document.getElementById('copySha')
  const shaText = document.getElementById('shaText')
  if (copySha && shaText) {
    copySha.addEventListener('click', function () {
      const text = shaText.textContent.trim()
      const done = function () {
        const old = copySha.textContent
        copySha.textContent = '已复制'
        window.setTimeout(function () { copySha.textContent = old }, 1600)
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(fallbackCopy)
      } else {
        fallbackCopy()
      }
      function fallbackCopy() {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.setAttribute('readonly', '')
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        try { document.execCommand('copy') } catch (err) {}
        document.body.removeChild(ta)
        done()
      }
    })
  }
})()
