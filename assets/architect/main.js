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
  var roles = ['Software Architect', 'AI Solutions Architect', 'Solution Designer', 'Cloud-Native Strategist', 'Full-Stack Engineer', 'Team Mentor'];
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
    '<span class="k">ai</span>: [LLMs, RAG, agents]',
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
    { k: 'L5 · Intelligence', t: 'AI that earns its place', d: 'Designing AI solutions and AI-supported systems: LLM gateways, retrieval-augmented generation over enterprise data, agentic workflows and document intelligence, with guardrails, evaluation and cost control designed in from the start.' },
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

  // ---------- Architecture case studies ----------
  (function () {
    var all = window.CASE_STUDIES || [];
    var cases = all;
    var filterEl = document.getElementById('caseFilter');
    var tabsEl = document.getElementById('caseTabs');
    var panel = document.getElementById('casePanel');
    var countEl = document.getElementById('caseCount');
    if (!all.length || !tabsEl) return;
    var STATUS = { delivered: 'Delivered', proposed: 'Proposed', poc: 'Proof of concept' };

    var SVG_W = 640, SVG_H = 380, NW = 132, NH = 48;
    var current = -1;

    function esc(s) {
      return String(s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }
    function pad(n) { return (n < 10 ? '0' : '') + n; }

    function diagramSvg(d) {
      var byId = {};
      d.nodes.forEach(function (n) { byId[n.id] = n; });
      var edges = '', packets = '', nodes = '';
      d.edges.forEach(function (e, k) {
        var a = byId[e[0]], b = byId[e[1]];
        if (!a || !b) return;
        var attrs = 'x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" data-a="' + a.id + '" data-b="' + b.id + '"';
        edges += '<line class="edge" pathLength="1" ' + attrs + ' style="--d:' + (300 + k * 70) + 'ms"/>';
        edges += '<line class="flow" ' + attrs + '/>';
        if (!reduceMotion) {
          var dur = (1.8 + (k % 4) * 0.45).toFixed(2);
          // Hidden until its motion begins, otherwise it sits at the SVG origin.
          var begin = (1 + k * 0.23).toFixed(2) + 's';
          packets += '<circle class="packet" r="3" visibility="hidden">' +
            '<set attributeName="visibility" to="visible" begin="' + begin + '"/>' +
            '<animateMotion dur="' + dur + 's" begin="' + begin + '" repeatCount="indefinite" path="M' + a.x + ' ' + a.y + ' L' + b.x + ' ' + b.y + '"/></circle>';
        }
      });
      d.nodes.forEach(function (n, k) {
        nodes += '<g class="node n-' + esc(n.kind) + '" data-id="' + esc(n.id) + '" tabindex="0" style="--d:' + (k * 60) + 'ms">' +
          '<rect x="' + (n.x - NW / 2) + '" y="' + (n.y - NH / 2) + '" width="' + NW + '" height="' + NH + '" rx="11"/>' +
          '<text class="n-label" x="' + n.x + '" y="' + (n.y - (n.sub ? 3 : -5)) + '">' + esc(n.label) + '</text>' +
          (n.sub ? '<text class="n-sub" x="' + n.x + '" y="' + (n.y + 13) + '">' + esc(n.sub) + '</text>' : '') +
          '</g>';
      });
      return '<svg class="arch-svg" viewBox="0 0 ' + SVG_W + ' ' + SVG_H + '" role="img" aria-label="Solution architecture diagram">' +
        '<g class="edges">' + edges + '</g><g class="packets">' + packets + '</g><g class="nodes">' + nodes + '</g></svg>';
    }

    // Inner tabs: which detail and which visual are showing. Kept across cases.
    var detailTab = 'problem';
    var viewTab = 'bp0';   // blueprint first when a case has one
    var wide = false;      // diagram expanded to the full panel width

    function segHtml(kind, items, active) {
      return '<div class="seg" role="tablist" data-seg="' + kind + '">' + items.map(function (it) {
        var on = it.k === active;
        return '<button type="button" role="tab" data-k="' + it.k + '" aria-selected="' + on + '" class="' + (on ? 'on' : '') + '">' +
          (it.n ? '<span class="mono">' + it.n + '</span>' : '') + esc(it.label) + '</button>';
      }).join('') + '</div>';
    }

    function render(i) {
      var c = cases[i];
      var step = 0;
      function s() { return ' style="--i:' + (step++) + '"'; }
      var bps = c.blueprints || [];
      var views = [{ k: 'live', label: 'Live diagram' }].concat(bps.map(function (b, k) {
        return { k: 'bp' + k, label: bps.length > 1 ? 'Blueprint ' + (k + 1) : 'Blueprint' };
      }));
      var view = views.some(function (v) { return v.k === viewTab; }) ? viewTab : (bps.length && viewTab !== 'live' ? 'bp0' : 'live');

      panel.innerHTML =
        '<header class="case-head">' +
          '<div class="ch-main anim"' + s() + '>' +
            '<h3>' + (c.status ? '<span class="status status-' + esc(c.status) + '">' + esc(STATUS[c.status] || c.status) + '</span>' : '') + esc(c.title) + '</h3>' +
            '<p class="mono case-meta" title="' + esc(c.tagline) + '">' + esc(c.meta) + '</p>' +
          '</div>' +
          '<div class="t-tags anim"' + s() + '>' + c.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' +
        '</header>' +
        '<div class="case-body' + (wide ? ' wide' : '') + '">' +
          '<div class="case-detail anim"' + s() + '>' + detailHtml(detailSets(c).merged) + '</div>' +
          '<figure class="case-visual anim' + (view === 'live' ? '' : ' is-bp') + '"' + s() + '>' +
            '<div class="v-bar">' + segHtml('view', views, view) +
              '<span class="v-hint mono h-live"><span class="live-dot"></span>hover a node to trace its links</span>' +
              '<span class="v-hint mono h-bp">drawn in draw.io · click to zoom</span>' +
              '<button type="button" class="v-expand" aria-pressed="' + wide + '" title="' + (wide ? 'Show details' : 'Expand diagram') + '">' +
                '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="' + (wide ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5') + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
                '<span>' + (wide ? 'Details' : 'Expand') + '</span></button></div>' +
            '<div class="v-stage">' +
              '<div class="v-pane v-live' + (view === 'live' ? ' on' : '') + '" data-k="live">' +
                '<div class="diagram-scroll">' + diagramSvg(c.diagram) + '</div>' +
                '<ul class="legend mono">' +
                  '<li class="l-client">client</li><li class="l-gateway">gateway / infra</li><li class="l-service">service</li><li class="l-data">data</li><li class="l-external">external / legacy</li>' +
                '</ul>' +
              '</div>' +
              bps.map(function (x, k) {
                return '<div class="v-pane' + (view === 'bp' + k ? ' on' : '') + '" data-k="bp' + k + '">' +
                  '<button type="button" class="bp" data-k="' + k + '">' +
                    '<img src="' + esc(x.src) + '" alt="' + esc(c.title + ': ' + x.caption) + '" loading="lazy" decoding="async">' +
                    '<span class="bp-zoom mono" aria-hidden="true">⤢ zoom</span>' +
                  '</button>' +
                  '<p class="bp-cap">' + esc(x.caption) + '</p>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</figure>' +
        '</div>';

      panel.classList.remove('enter'); void panel.offsetWidth; panel.classList.add('enter');
      fitDetails();
      wireDiagram();
    }

    // Text tabs: two merged tabs when they fit, four smaller ones when they don't.
    function detailSets(c) {
      var P = '<p class="d-lead">' + esc(c.problem) + '</p>';
      var C = '<ul class="constraints">' + c.constraints.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
      var S = '<p class="d-lead">' + esc(c.solution) + '</p>';
      var D = '<ul class="decisions">' + c.decisions.map(function (d) { return '<li><b>' + esc(d[0]) + '</b><span>' + esc(d[1]) + '</span></li>'; }).join('') + '</ul>';
      var T = c.tradeoff ? '<p class="tradeoff"><span class="mono">trade-off</span>' + esc(c.tradeoff) + '</p>' : '';
      return {
        merged: [
          { k: 'problem', n: '01', label: 'Problem & constraints', html: P + '<p class="d-label mono">constraints</p>' + C },
          { k: 'solution', n: '02', label: 'Solution & decisions', html: S + '<p class="d-label mono">key decisions</p>' + D + T }
        ],
        split: [
          { k: 'problem', n: '01', label: 'Problem', html: P },
          { k: 'constraints', n: '02', label: 'Constraints', html: C },
          { k: 'solution', n: '03', label: 'Solution', html: S + T },
          { k: 'decisions', n: '04', label: 'Decisions', html: D }
        ]
      };
    }

    function detailHtml(items) {
      var has = function (k) { return items.some(function (it) { return it.k === k; }); };
      var active = has(detailTab) ? detailTab :
        detailTab === 'constraints' ? 'problem' : detailTab === 'decisions' ? 'solution' : items[0].k;
      return segHtml('detail', items, active) +
        '<div class="d-panes">' + items.map(function (d) {
          return '<div class="d-pane' + (d.k === active ? ' on' : '') + '" role="tabpanel" data-k="' + d.k + '">' + d.html + '</div>';
        }).join('') + '</div>';
    }

    function detailsOverflow() {
      var bad = false;
      panel.querySelectorAll('.d-pane').forEach(function (p) {
        p.style.display = 'block';
        if (p.scrollHeight > p.clientHeight + 2) bad = true;
        p.style.display = '';
      });
      return bad;
    }

    function fitDetails() {
      var c = cases[current];
      var box = panel.querySelector('.case-detail');
      var body = panel.querySelector('.case-body');
      if (!c || !box) return;
      var sets = detailSets(c);
      body.classList.remove('roomy');
      box.innerHTML = detailHtml(sets.merged);
      // Stacked (mobile) layout grows to fit, and a hidden column cannot be measured.
      if (window.innerWidth <= 860 || body.classList.contains('wide') || !detailsOverflow()) return;
      box.innerHTML = detailHtml(sets.split);
      if (!detailsOverflow()) return;
      body.classList.add('roomy');
      if (detailsOverflow()) box.innerHTML = detailHtml(sets.merged);   // still tight: keep the simpler tabs
    }

    var fitTimer;
    window.addEventListener('resize', function () {
      clearTimeout(fitTimer);
      fitTimer = setTimeout(fitDetails, 200);
    });

    // Switching the inner detail and view tabs, and expanding the diagram.
    panel.addEventListener('click', function (e) {
      var ex = e.target.closest('.v-expand');
      if (ex) {
        wide = !wide;
        panel.querySelector('.case-body').classList.toggle('wide', wide);
        ex.setAttribute('aria-pressed', String(wide));
        ex.title = wide ? 'Show details' : 'Expand diagram';
        ex.querySelector('span').textContent = wide ? 'Details' : 'Expand';
        ex.querySelector('path').setAttribute('d', wide ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5');
        if (!wide) fitDetails();
        return;
      }
      var btn = e.target.closest('.seg button');
      if (!btn) return;
      var seg = btn.parentNode;
      var k = btn.dataset.k;
      if (seg.dataset.seg === 'detail') detailTab = k;
      else { viewTab = k; seg.closest('.case-visual').classList.toggle('is-bp', k !== 'live'); }
      seg.querySelectorAll('button').forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', String(on));
      });
      var panes = panel.querySelectorAll(seg.dataset.seg === 'detail' ? '.d-pane' : '.v-pane');
      panes.forEach(function (p) { p.classList.toggle('on', p.dataset.k === k); });
    });

    var lightbox = document.getElementById('bpLightbox');
    var lbImg = lightbox && lightbox.querySelector('img');
    var lbCap = lightbox && lightbox.querySelector('.lb-cap');
    var lbStage = lightbox && lightbox.querySelector('.lb-stage');
    var lbFit = lightbox && lightbox.querySelector('[data-lb="fit"]');
    function setFit(fit) {
      lightbox.classList.toggle('actual', !fit);
      lbFit.textContent = fit ? 'Actual size' : 'Fit to screen';
    }
    if (lightbox) {
      panel.addEventListener('click', function (e) {
        var btn = e.target.closest('.bp');
        if (!btn) return;
        var x = cases[current].blueprints[+btn.dataset.k];
        lbImg.src = x.src;
        lbImg.alt = btn.querySelector('img').alt;
        lbCap.textContent = cases[current].title + ' · ' + x.caption;
        lightbox.querySelector('[data-lb="open"]').href = x.src;
        setFit(true);
        lightbox.showModal();
      });
      lbFit.addEventListener('click', function () { setFit(lightbox.classList.contains('actual')); });
      // Clicking the image toggles zoom at the clicked point.
      lbImg.addEventListener('click', function (e) {
        var fit = !lightbox.classList.contains('actual');
        var rx = e.offsetX / lbImg.clientWidth, ry = e.offsetY / lbImg.clientHeight;
        setFit(!fit);
        if (fit) {
          lbStage.scrollLeft = rx * lbImg.clientWidth - lbStage.clientWidth / 2;
          lbStage.scrollTop = ry * lbImg.clientHeight - lbStage.clientHeight / 2;
        }
      });
      lightbox.querySelector('[data-lb="close"]').addEventListener('click', function () { lightbox.close(); });
      lightbox.addEventListener('click', function (e) { if (e.target === lightbox) lightbox.close(); });
    }

    // Hovering a node highlights the components it talks to.
    function wireDiagram() {
      var svg = panel.querySelector('.arch-svg');
      var lines = svg.querySelectorAll('.edge, .flow');
      var groups = svg.querySelectorAll('.node');
      function focusNode(id) {
        var linked = {};
        linked[id] = true;
        lines.forEach(function (l) {
          var on = l.dataset.a === id || l.dataset.b === id;
          l.classList.toggle('hl', on);
          if (on) { linked[l.dataset.a] = true; linked[l.dataset.b] = true; }
        });
        groups.forEach(function (g) { g.classList.toggle('hl', !!linked[g.dataset.id]); });
        svg.classList.add('focusing');
      }
      function clear() {
        svg.classList.remove('focusing');
        svg.querySelectorAll('.hl').forEach(function (el) { el.classList.remove('hl'); });
      }
      groups.forEach(function (g) {
        g.addEventListener('mouseenter', function () { focusNode(g.dataset.id); });
        g.addEventListener('focus', function () { focusNode(g.dataset.id); });
        g.addEventListener('mouseleave', clear);
        g.addEventListener('blur', clear);
      });
    }

    var pickBtn = document.getElementById('casePickerBtn');
    var AREA = { ai: 'AI & GenAI', modernisation: 'Modernisation', integration: 'Integration & data', platforms: 'Platforms & apps' };

    function select(i) {
      i = (i + cases.length) % cases.length;
      if (i === current) return;
      current = i;
      tabsEl.querySelectorAll('.cp-item').forEach(function (t) {
        var on = +t.dataset.i === i;
        t.classList.toggle('active', on);
        if (on) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
      });
      countEl.textContent = pad(i + 1) + ' / ' + pad(cases.length);
      render(i);
    }

    // The case picker: a popover of every case in the current filter, grouped by area.
    function buildTabs() {
      var groups = {};
      var order = [];
      cases.forEach(function (c, i) {
        if (!groups[c.category]) { groups[c.category] = []; order.push(c.category); }
        groups[c.category].push('<button type="button" role="menuitem" class="cp-item" data-i="' + i + '">' +
          '<span class="cp-n mono">' + pad(i + 1) + '</span>' +
          '<span class="cp-t">' + esc(c.title) + '</span>' +
          '<span class="cp-s cp-' + esc(c.status) + '" title="' + esc(STATUS[c.status] || c.status) + '"></span>' +
          (c.blueprints && c.blueprints.length ? '<span class="cp-bp mono" title="Has a draw.io blueprint">bp</span>' : '') +
        '</button>');
      });
      tabsEl.innerHTML = order.map(function (g) {
        return '<div class="cp-group"><p class="cp-h mono">' + esc(AREA[g] || g) + ' <span>' + groups[g].length + '</span></p>' + groups[g].join('') + '</div>';
      }).join('');
      current = -1;
      select(0);
    }

    function openPicker(open) {
      tabsEl.hidden = !open;
      pickBtn.setAttribute('aria-expanded', String(open));
      if (open) {
        var a = tabsEl.querySelector('.cp-item.active') || tabsEl.querySelector('.cp-item');
        if (a) { a.focus({ preventScroll: true }); a.scrollIntoView({ block: 'nearest' }); }
      }
    }
    pickBtn.addEventListener('click', function () { openPicker(tabsEl.hidden); });
    tabsEl.addEventListener('click', function (e) {
      var it = e.target.closest('.cp-item');
      if (!it) return;
      select(+it.dataset.i);
      openPicker(false);
      pickBtn.focus({ preventScroll: true });
    });
    tabsEl.addEventListener('keydown', function (e) {
      var items = Array.prototype.slice.call(tabsEl.querySelectorAll('.cp-item'));
      var k = items.indexOf(document.activeElement);
      if (e.key === 'Escape') { openPicker(false); pickBtn.focus(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); items[(k + 1) % items.length].focus(); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); items[(k - 1 + items.length) % items.length].focus(); }
    });
    document.addEventListener('click', function (e) {
      if (!tabsEl.hidden && !e.target.closest('.case-picker')) openPicker(false);
    });

    // Filter by area; each chip shows how many cases it holds.
    if (filterEl) {
      filterEl.querySelectorAll('button').forEach(function (b) {
        var f = b.dataset.category;
        b.querySelector('span').textContent = f === 'all' ? all.length : all.filter(function (c) { return c.category === f; }).length;
      });
      filterEl.addEventListener('click', function (e) {
        var btn = e.target.closest('button');
        if (!btn || btn.classList.contains('active')) return;
        filterEl.querySelectorAll('button').forEach(function (b) {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        var f = btn.dataset.category;
        cases = f === 'all' ? all : all.filter(function (c) { return c.category === f; });
        buildTabs();
      });
    }
    document.getElementById('casePrev').addEventListener('click', function () { select(current - 1); });
    document.getElementById('caseNext').addEventListener('click', function () { select(current + 1); });

    buildTabs();
  })();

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
