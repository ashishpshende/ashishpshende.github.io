(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;

  function css(name) {
    return getComputedStyle(root).getPropertyValue(name).trim();
  }

  // ---------- Loader ----------
  function finishLoading() {
    var loader = document.getElementById('loader');
    if (loader) loader.classList.add('done');
    document.body.classList.add('ready');
    startTyping();
    startCode();
  }
  var loaded = false;
  function onceLoaded() { if (!loaded) { loaded = true; setTimeout(finishLoading, reduceMotion ? 0 : 500); } }
  window.addEventListener('load', onceLoaded);
  setTimeout(onceLoaded, 2500);

  // ---------- Theme ----------
  var themeToggle = document.getElementById('themeToggle');
  themeToggle.addEventListener('click', function () {
    var current = root.getAttribute('data-theme') ||
      (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    var next = current === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    topology.refreshColors();
  });

  // ---------- Mobile menu ----------
  var menuBtn = document.getElementById('menuBtn');
  var navLinks = document.getElementById('navLinks');
  menuBtn.addEventListener('click', function () {
    var open = navLinks.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  navLinks.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') {
      navLinks.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    }
  });

  // ---------- Typed roles ----------
  var roles = ['Software Architect', 'Solution Designer', 'Cloud-Native Strategist', 'Full-Stack Engineer', 'Team Mentor'];
  function startTyping() {
    var el = document.getElementById('typed');
    if (reduceMotion) { el.textContent = roles[0]; return; }
    var r = 0, i = 0, deleting = false;
    (function tick() {
      var word = roles[r];
      el.textContent = word.slice(0, i);
      var delay = deleting ? 40 : 85;
      if (!deleting && i === word.length) { deleting = true; delay = 1800; }
      else if (deleting && i === 0) { deleting = false; r = (r + 1) % roles.length; delay = 300; }
      i += deleting ? -1 : 1;
      setTimeout(tick, delay);
    })();
  }

  // ---------- Code card typing ----------
  var codeLines = [
    '<span class="k">architect</span>: Ashish Shende',
    '<span class="k">experience</span>: <span class="s">13+ years</span>',
    '<span class="k">principles</span>:',
    '  - design for change',
    '  - observable by default',
    '<span class="k">stack</span>: [.NET, Java, Node, Go]',
    '<span class="k">cloud</span>: [Azure, AWS]',
    '<span class="k">status</span>: <span class="s">building ▸</span>',
    '<span class="c"># available for hard problems</span>'
  ];
  function startCode() {
    var pre = document.getElementById('codeType');
    if (reduceMotion) { pre.innerHTML = codeLines.join('\n'); return; }
    var line = 0;
    (function next() {
      if (line >= codeLines.length) return;
      pre.innerHTML = codeLines.slice(0, line + 1).join('\n');
      line++;
      setTimeout(next, 260);
    })();
  }

  // ---------- Topology canvas: services connected by traffic ----------
  var topology = (function () {
    var canvas = document.getElementById('topology');
    var ctx = canvas.getContext('2d');
    var nodes = [], packets = [], w = 0, h = 0, dpr = 1;
    var mouse = { x: -9999, y: -9999 };
    var colors = {};
    var running = true;

    function refreshColors() {
      colors.a = css('--accent');
      colors.b = css('--accent-2');
      colors.c = css('--accent-3');
      colors.line = css('--border');
      colors.muted = css('--muted');
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.round(Math.min(70, Math.max(24, (w * h) / 22000)));
      nodes = [];
      for (var n = 0; n < count; n++) {
        nodes.push({
          x: Math.random() * w, y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
          r: Math.random() < 0.15 ? 3.2 : 1.6,
          hub: Math.random() < 0.15,
          hue: Math.random()
        });
      }
      packets = [];
    }

    var LINK = 150;

    function step() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);

      for (var i = 0; i < nodes.length; i++) {
        var p = nodes[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        var dxm = p.x - mouse.x, dym = p.y - mouse.y, dm = Math.sqrt(dxm * dxm + dym * dym);
        if (dm < 120) { p.x += dxm / dm * 0.8; p.y += dym / dm * 0.8; }
      }

      ctx.lineWidth = 1;
      for (var a = 0; a < nodes.length; a++) {
        for (var b = a + 1; b < nodes.length; b++) {
          var n1 = nodes[a], n2 = nodes[b];
          var dx = n1.x - n2.x, dy = n1.y - n2.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < LINK) {
            ctx.globalAlpha = (1 - d / LINK) * 0.55;
            ctx.strokeStyle = colors.line;
            ctx.beginPath(); ctx.moveTo(n1.x, n1.y); ctx.lineTo(n2.x, n2.y); ctx.stroke();
            if (packets.length < 26 && Math.random() < 0.0009) {
              packets.push({ from: n1, to: n2, t: 0, speed: 0.008 + Math.random() * 0.012, color: Math.random() < 0.5 ? colors.a : colors.b });
            }
          }
        }
      }

      for (var k = packets.length - 1; k >= 0; k--) {
        var pk = packets[k];
        pk.t += pk.speed;
        var ddx = pk.from.x - pk.to.x, ddy = pk.from.y - pk.to.y;
        if (pk.t >= 1 || Math.sqrt(ddx * ddx + ddy * ddy) > LINK * 1.2) { packets.splice(k, 1); continue; }
        var px = pk.from.x + (pk.to.x - pk.from.x) * pk.t;
        var py = pk.from.y + (pk.to.y - pk.from.y) * pk.t;
        ctx.globalAlpha = 1;
        ctx.fillStyle = pk.color;
        ctx.shadowColor = pk.color; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }

      for (var m = 0; m < nodes.length; m++) {
        var q = nodes[m];
        ctx.globalAlpha = q.hub ? 0.9 : 0.55;
        ctx.fillStyle = q.hub ? (q.hue < 0.5 ? colors.a : colors.c) : colors.muted;
        if (q.hub) {
          ctx.fillRect(q.x - 3.5, q.y - 3.5, 7, 7);
          ctx.globalAlpha = 0.25;
          ctx.strokeStyle = ctx.fillStyle;
          ctx.strokeRect(q.x - 8, q.y - 8, 16, 16);
        } else {
          ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(step);
    }

    refreshColors();
    resize();
    var resizeTimer;
    window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(resize, 150); });
    canvas.parentElement.addEventListener('pointermove', function (e) {
      var rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left; mouse.y = e.clientY - rect.top;
    });
    canvas.parentElement.addEventListener('pointerleave', function () { mouse.x = mouse.y = -9999; });

    // Pause when the hero is off-screen.
    new IntersectionObserver(function (entries) {
      if (reduceMotion) return;
      var visible = entries[0].isIntersecting;
      if (visible && !running) { running = true; requestAnimationFrame(step); }
      else if (!visible) running = false;
    }).observe(canvas);

    if (reduceMotion) { running = false; step.call(null); }
    else requestAnimationFrame(step);

    return { refreshColors: refreshColors };
  })();

  // ---------- Reveal on scroll ----------
  var revealIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      var siblings = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.classList.contains('reveal'); });
      el.style.transitionDelay = (Math.max(0, siblings.indexOf(el)) % 6) * 80 + 'ms';
      el.classList.add('in');
      revealIO.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach(function (el) { revealIO.observe(el); });

  // ---------- Counters ----------
  var countIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target, end = +el.dataset.count, suffix = el.dataset.suffix || '';
      var start = performance.now(), dur = reduceMotion ? 1 : 1600;
      (function frame(now) {
        var t = Math.min(1, (now - start) / dur);
        var eased = 1 - Math.pow(1 - t, 4);
        el.textContent = Math.round(end * eased) + (t === 1 ? suffix : '');
        if (t < 1) requestAnimationFrame(frame);
      })(start);
      countIO.unobserve(el);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach(function (el) { countIO.observe(el); });

  // ---------- Scroll: nav state, progress, timeline fill, active link ----------
  var nav = document.getElementById('nav');
  var progress = document.querySelector('.scroll-progress');
  var timeline = document.getElementById('timeline');
  var tFill = document.querySelector('.t-fill');
  var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
  var links = Array.prototype.slice.call(navLinks.querySelectorAll('a'));
  var ticking = false;

  function onScroll() {
    var y = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    nav.classList.toggle('scrolled', y > 30);
    progress.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';

    var r = timeline.getBoundingClientRect();
    var fill = (window.innerHeight * 0.6 - r.top) / r.height;
    tFill.style.transform = 'scaleY(' + Math.max(0, Math.min(1, fill)) + ')';

    var current = '';
    sections.forEach(function (s) { if (s.getBoundingClientRect().top < window.innerHeight * 0.4) current = s.id; });
    links.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + current); });
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  // ---------- Cursor glow, tilt, magnetic buttons ----------
  if (finePointer && !reduceMotion) {
    var glow = document.querySelector('.cursor-glow');
    var gx = 0, gy = 0, tx = 0, ty = 0;
    window.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      document.body.classList.add('has-pointer');
    });
    (function follow() {
      gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12;
      glow.style.transform = 'translate3d(' + (gx - 260) + 'px,' + (gy - 260) + 'px,0)';
      requestAnimationFrame(follow);
    })();

    document.querySelectorAll('.tilt').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var rect = el.getBoundingClientRect();
        var px = (e.clientX - rect.left) / rect.width, py = (e.clientY - rect.top) / rect.height;
        el.style.setProperty('--mx', px * 100 + '%');
        el.style.setProperty('--my', py * 100 + '%');
        el.style.transform = 'perspective(900px) rotateX(' + (0.5 - py) * 8 + 'deg) rotateY(' + (px - 0.5) * 10 + 'deg) translateY(-4px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });

    document.querySelectorAll('.magnetic').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var rect = el.getBoundingClientRect();
        var x = e.clientX - rect.left - rect.width / 2, y = e.clientY - rect.top - rect.height / 2;
        el.style.transform = 'translate(' + x * 0.25 + 'px,' + y * 0.35 + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  // ---------- Stack layers ----------
  var stackInfo = [
    { k: 'L4 · Experience', t: 'Interfaces people actually enjoy', d: 'SPAs in Angular and React, native iOS and Android apps, and hybrid apps in React Native and Ionic -  designed with performance and UX as first-class requirements.' },
    { k: 'L3 · Services', t: 'Boundaries that age well', d: 'Microservice and service-oriented backends in .NET, Java, Node, Python and Go -  explicit contracts, real-time messaging with MQTT, and APIs built for change.' },
    { k: 'L2 · Data', t: 'Models that tell the truth', d: 'Relational design and tuning across SQL Server, Oracle, MySQL and SQLite -  schemas, query performance and data integrity that hold up under load.' },
    { k: 'L1 · Platform', t: 'Ship safely, run quietly', d: 'Azure and AWS, CI/CD pipelines, serverless where it fits, and release management for complex multi-version deployments -  with observability built in.' }
  ];
  var detail = document.getElementById('stackDetail');
  var layers = document.querySelectorAll('.layer');
  function showLayer(i) {
    layers.forEach(function (l, j) { l.classList.toggle('active', i === j); });
    var info = stackInfo[i];
    detail.classList.remove('swap'); void detail.offsetWidth; detail.classList.add('swap');
    detail.innerHTML = '<p class="mono detail-kicker">' + info.k + '</p><h3>' + info.t + '</h3><p>' + info.d + '</p>';
  }
  layers.forEach(function (l, i) {
    l.addEventListener('mouseenter', function () { showLayer(i); });
    l.addEventListener('focus', function () { showLayer(i); });
    l.addEventListener('click', function () { showLayer(i); });
  });

  // ---------- Project filters ----------
  var filters = document.querySelectorAll('.filter');
  var indicator = document.querySelector('.filter-indicator');
  var projects = document.querySelectorAll('.project');
  function moveIndicator(btn) {
    indicator.style.width = btn.offsetWidth + 'px';
    indicator.style.transform = 'translateX(' + (btn.offsetLeft - 5) + 'px)';
  }
  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filters.forEach(function (b) { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
      btn.classList.add('active'); btn.setAttribute('aria-selected', 'true');
      moveIndicator(btn);
      var f = btn.dataset.filter;
      projects.forEach(function (p) {
        var show = f === 'all' || p.dataset.cat.split(' ').indexOf(f) !== -1;
        if (show) {
          p.classList.remove('hide');
          p.animate([{ opacity: 0, transform: 'scale(0.94) translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: reduceMotion ? 1 : 500, easing: 'cubic-bezier(0.22,1,0.36,1)' });
        } else {
          p.classList.add('hide');
        }
      });
    });
  });
  function initIndicator() { moveIndicator(document.querySelector('.filter.active')); }
  window.addEventListener('resize', initIndicator);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(initIndicator);
  initIndicator();

  // ---------- Copy email ----------
  var toast = document.getElementById('toast');
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(showToast.t);
    showToast.t = setTimeout(function () { toast.classList.remove('show'); }, 2200);
  }
  document.getElementById('copyEmail').addEventListener('click', function () {
    var email = this.dataset.email;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(email).then(function () { showToast('Email copied ✓'); }, function () { showToast(email); });
    } else {
      showToast(email);
    }
  });

  document.getElementById('year').textContent = new Date().getFullYear();
})();
