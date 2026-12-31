/* Yıldırım Elektronik — sayfa davranışları */
(() => {
  const d = document;
  window.YE_READY = true; /* head içindeki güvenlik zamanlayıcısı bunu bekler */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Kaydırma: üst bar çizgisi, ilerleme göstergesi, hero arka planında hafif derinlik */
  const header = d.querySelector('[data-header]');
  const progress = d.querySelector('.scroll-progress');
  const hero = d.querySelector('.hero, .page-hero');
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = window.scrollY;
    header?.classList.toggle('is-scrolled', y > 8);
    if (progress) {
      /* Aynı birimde ölç: büyük ekranlarda sayfa ölçeklendiği için innerHeight ile karışmasın */
      const page = d.scrollingElement || d.documentElement;
      const max = page.scrollHeight - page.clientHeight;
      progress.style.setProperty('--p', max > 0 ? Math.min(1, page.scrollTop / max).toFixed(4) : 0);
    }
    if (hero && !reduceMotion && y < hero.offsetHeight) hero.style.setProperty('--sy', (y * 0.18).toFixed(1));
  };
  onScroll();
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', onScroll);

  /* Mobil menü */
  const nav = d.getElementById('site-nav');
  const toggle = d.querySelector('.nav-toggle');
  const setNav = (open) => {
    if (!nav || !toggle) return;
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
    d.body.classList.toggle('nav-open', open);
  };
  toggle?.addEventListener('click', () => setNav(!nav.classList.contains('is-open')));
  nav?.addEventListener('click', (e) => { if (e.target.closest('a')) setNav(false); });
  window.matchMedia('(min-width: 1101px)').addEventListener('change', (e) => { if (e.matches) setNav(false); });

  /* Hizmetler açılır menüsü */
  const menus = [...d.querySelectorAll('.has-menu')];
  const closeMenus = (except) => menus.forEach((m) => {
    if (m === except) return;
    m.classList.remove('is-open');
    m.querySelector('.nav-menu-btn')?.setAttribute('aria-expanded', 'false');
  });
  menus.forEach((m) => {
    const btn = m.querySelector('.nav-menu-btn');
    btn?.addEventListener('click', () => {
      const open = !m.classList.contains('is-open');
      closeMenus(m);
      m.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });
  d.addEventListener('click', (e) => {
    if (window.innerWidth > 1100) menus.forEach((m) => { if (!m.contains(e.target)) closeMenus(); });
  });
  d.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeMenus(); setNav(false); }
  });

  /* Yıl */
  d.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* Kaydırınca beliren öğeler: aynı anda görünenler sırayla gelir (--i).
     Geçiş bitince sınıflar kaldırılır; öğe kendi hover geçişlerine döner. */
  const reveals = d.querySelectorAll('.reveal');
  const settle = (el) => { el.classList.remove('reveal', 'is-in'); el.style.removeProperty('--i'); };
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      let i = 0;
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target;
        el.style.setProperty('--i', Math.min(i, 7));
        i += 1;
        el.classList.add('is-in');
        io.unobserve(el);
        setTimeout(() => settle(el), 1800 + i * 80);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach(settle);
  }

  /* Menüde bulunulan bölümü işaretle */
  const spyLinks = [...d.querySelectorAll('[data-spy]')].filter((a) => d.getElementById(a.dataset.spy));
  if (spyLinks.length && 'IntersectionObserver' in window) {
    const mark = (id) => spyLinks.forEach((a) => {
      if (a.dataset.spy === id) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    });
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) mark(en.target.id); });
    }, { rootMargin: '-40% 0px -55% 0px' });
    d.querySelectorAll('main > section[id]').forEach((s) => spy.observe(s));
  }

  /* Sekmeler */
  d.querySelectorAll('[data-tabs]').forEach((root) => {
    const tabs = [...root.querySelectorAll('[role="tab"]')];
    const panels = [...root.querySelectorAll('[role="tabpanel"]')];
    const select = (i, focus) => {
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      panels.forEach((p, k) => { p.hidden = k !== i; });
      if (focus) tabs[i].focus();
      tabs[i].scrollIntoView({ block: 'nearest', inline: 'nearest' });
      setTimeout(syncNav, 350);
    };

    /* Sığmayan sekmeler: ok düğmeleri, fare tekeri ve kaydırma çubuğu */
    const strip = root.querySelector('.tab-list');
    const navs = [...root.querySelectorAll('.tab-nav')];
    const syncNav = () => {
      const max = strip.scrollWidth - strip.clientWidth;
      navs.forEach((n) => { n.hidden = max < 4 || (n.dataset.dir === '-1' ? strip.scrollLeft < 4 : strip.scrollLeft > max - 4); });
    };
    navs.forEach((n) => n.addEventListener('click', () => {
      strip.scrollBy({ left: Number(n.dataset.dir) * Math.max(140, strip.clientWidth * 0.7), behavior: reduceMotion ? 'auto' : 'smooth' });
    }));
    strip.addEventListener('scroll', syncNav, { passive: true });
    strip.addEventListener('wheel', (e) => {
      if (strip.scrollWidth <= strip.clientWidth || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      strip.scrollLeft += e.deltaY;
    }, { passive: false });
    window.addEventListener('resize', syncNav);
    syncNav();
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(i));
      t.addEventListener('keydown', (e) => {
        const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        select((i + dir + tabs.length) % tabs.length, true);
      });
    });
  });

  /* Önce / sonra karşılaştırması */
  d.querySelectorAll('[data-ba]').forEach((ba) => {
    const range = ba.querySelector('.ba-range');
    let touched = false;
    let pos = 50;
    const set = (v) => { pos = Number(v); ba.style.setProperty('--pos', pos.toFixed(1) + '%'); };
    const stop = () => { touched = true; };
    range.addEventListener('pointerdown', stop);
    range.addEventListener('keydown', stop);
    range.addEventListener('input', () => { stop(); set(range.value); });
    if (reduceMotion || !('IntersectionObserver' in window)) return;

    /* Ziyaretçi dokunana kadar tutamaç ağır ağır gidip gelir: önce arıza, sonra onarılmış hali görünür */
    const BEFORE = 88;
    const AFTER = 52;
    let visible = false;
    let running = false;
    const glide = (to, done) => {
      const from = pos;
      const t0 = performance.now();
      const step = (t) => {
        if (touched) return;
        const k = Math.min(1, (t - t0) / 1400);
        const eased = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        set(from + (to - from) * eased);
        range.value = Math.round(pos);
        if (k < 1) requestAnimationFrame(step); else done();
      };
      requestAnimationFrame(step);
    };
    const cycle = () => {
      if (touched || !visible) { running = false; return; }
      glide(pos > 70 ? AFTER : BEFORE, () => setTimeout(cycle, 2600));
    };
    set(BEFORE);
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible && !running && !touched) { running = true; setTimeout(cycle, 700); }
    }, { threshold: 0.5 }).observe(ba);
  });

  /* Ana sayfa test ekranı */
  const term = d.querySelector('[data-terminal]');
  if (term) {
    const SCENARIOS = [
      {
        title: 'bench-test · motor beyni (ECU)',
        cmd: 'bench --ecu EDC17 --mod tam-test',
        lines: [
          ['··', '', 'Besleme 12.0V / 0.38A', 'OK', 'ok'],
          ['··', '', 'CAN-H 2.62V · CAN-L 2.38V', 'OK', 'ok'],
          ['··', '', 'UDS oturumu (ISO 14229)', 'OK', 'ok'],
          ['!!', 'err', 'Arıza kodu kaydı', '1 KAYIT', 'err'],
          ['··', '', 'Giriş / çıkış taraması', 'ARIZA BULUNDU', 'err'],
          ['>>', 'act', 'Komponent seviyesinde onarım', '···', 'act'],
          ['✓ ', 'ok', 'Tüm giriş / çıkışlar', 'OK', 'ok'],
        ],
        result: 'ONARILDI — orijinal yazılım korundu',
      },
      {
        title: 'bench-test · forklift kontrolörü',
        cmd: 'bench --kontrolor traksiyon-48V',
        lines: [
          ['··', '', 'Lojik besleme 48.2V', 'OK', 'ok'],
          ['··', '', 'CANopen düğüm 0x01', 'OK', 'ok'],
          ['!!', 'err', 'Kontrolör hata kaydı', '1 KAYIT', 'err'],
          ['··', '', 'Güç ve kontrol kartı taraması', 'ARIZA BULUNDU', 'err'],
          ['>>', 'act', 'Komponent seviyesinde onarım', '···', 'act'],
          ['··', '', 'Sürüş / pompa çıkışları', 'OK', 'ok'],
          ['✓ ', 'ok', 'Yük testi', 'OK', 'ok'],
        ],
        result: 'ONARILDI — parametreler korundu',
      },
      {
        title: 'bms-analiz · LiFePO4 16S 48V',
        cmd: 'bms --paket lifepo4-16s-100ah',
        lines: [
          ['··', '', 'Paket gerilimi 52.2V', 'OK', 'ok'],
          ['!!', 'err', 'Hücre gerilimleri', 'DENGESİZ', 'warn'],
          ['··', '', 'BMS kartı taraması', 'ARIZA BULUNDU', 'err'],
          ['>>', 'act', 'Onarım ve dengeleme', '···', 'act'],
          ['··', '', 'CAN / RS-485 haberleşme', 'OK', 'ok'],
          ['··', '', 'Hücre farkı 8 mV', 'OK', 'ok'],
          ['✓ ', 'ok', 'Kapasite testi 98.6 Ah', 'OK', 'ok'],
        ],
        result: 'PAKET DENGELENDİ — kapasite doğrulandı',
      },
    ];

    const body = term.querySelector('.terminal-body');
    const title = term.querySelector('.terminal-title');
    const tabs = [...term.querySelectorAll('[data-scn]')];
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    let run = 0;
    let current = 0;

    const el = (tag, cls, text) => {
      const n = d.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    };
    const lineEl = ([tag, tagCls, label, status, stCls]) => {
      const row = el('div', 't-line');
      row.append(el('span', 't-tag' + (tagCls ? ' ' + tagCls : ''), `[${tag}]`), el('span', 't-label', label), el('span', 't-lead'), el('span', 't-status t-' + stCls, status));
      return row;
    };
    const resultEl = (text) => {
      const r = el('div', 't-result');
      r.append(el('b', null, 'Sonuç: '), d.createTextNode(text));
      return r;
    };
    const setTabs = (i) => tabs.forEach((t, k) => t.setAttribute('aria-pressed', String(k === i)));

    const renderStatic = (i) => {
      const s = SCENARIOS[i];
      title.textContent = s.title;
      body.replaceChildren();
      const cmd = el('div', 't-cmd');
      cmd.append(el('span', 'p', '$ '), d.createTextNode(s.cmd));
      body.append(cmd, ...s.lines.map(lineEl), resultEl(s.result));
      setTabs(i);
    };

    const play = async (i) => {
      const my = ++run;
      current = i;
      const s = SCENARIOS[i];
      title.textContent = s.title;
      setTabs(i);
      body.replaceChildren();
      const cmd = el('div', 't-cmd');
      const typed = d.createTextNode('');
      const caret = el('span', 'caret');
      cmd.append(el('span', 'p', '$ '), typed, caret);
      body.append(cmd);
      for (const ch of s.cmd) {
        if (my !== run) return;
        typed.textContent += ch;
        await sleep(32);
      }
      caret.remove();
      for (const ln of s.lines) {
        await sleep(ln[0] === '>>' ? 900 : 420);
        if (my !== run) return;
        body.append(lineEl(ln));
      }
      await sleep(500);
      if (my !== run) return;
      body.append(resultEl(s.result));
      await sleep(4200);
      if (my !== run) return;
      play((i + 1) % SCENARIOS.length);
    };

    tabs.forEach((t, k) => t.addEventListener('click', () => {
      if (reduceMotion) { renderStatic(k); } else { play(k); }
    }));

    if (reduceMotion) {
      renderStatic(0);
    } else {
      /* Ekran görünür olduğunda başlat */
      let started = false;
      const start = () => { if (!started) { started = true; play(0); } };
      if ('IntersectionObserver' in window) {
        const tio = new IntersectionObserver((en) => { if (en[0].isIntersecting) { start(); tio.disconnect(); } });
        tio.observe(term);
      } else {
        start();
      }
    }
  }

  /* İletişim formu → WhatsApp veya e-posta mesajı */
  const form = d.querySelector('[data-contact-form]');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const via = e.submitter?.value || 'wa';
      const f = new FormData(form);
      const val = (k) => String(f.get(k) || '').trim();
      const rows = [
        'Merhaba, web sitesi üzerinden arıza bildirimi:',
        '',
        `Ad Soyad: ${val('ad')}`,
        val('tel') ? `Telefon: ${val('tel')}` : null,
        `Hizmet: ${val('hizmet')}`,
        val('model') ? `Cihaz / Marka / Model: ${val('model')}` : null,
        `Arıza: ${val('ariza')}`,
      ].filter((x) => x !== null);
      const text = rows.join('\n');
      if (via === 'mail') {
        const subject = `Arıza bildirimi — ${val('hizmet')}`;
        window.location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      } else {
        window.open(`https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
      }
    });
  }

  /* ---------- Cihaz paneli araçları ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs) => {
    const n = d.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    return n;
  };

  /* ---------- Arıza seçici ---------- */
  d.querySelectorAll('[data-wizard]').forEach((root) => {
    const DATA = JSON.parse(root.querySelector('script[type="application/json"]').textContent);
    const steps = [...root.querySelectorAll('.wz-steps span')];
    const body = root.querySelector('.wz-body');
    const wa = root.dataset.wa;
    const waIcon = root.querySelector('template.wz-wa')?.innerHTML || '';
    let svc = null;

    const setStep = (n) => steps.forEach((s, i) => {
      s.classList.toggle('is-on', i === n);
      s.classList.toggle('is-done', i < n);
    });
    const button = (cls, html, onClick) => {
      const b = d.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.innerHTML = html;
      b.addEventListener('click', onClick);
      return b;
    };
    const question = (text) => {
      const q = d.createElement('p');
      q.className = 'wz-q';
      q.textContent = text;
      return q;
    };

    const stepDevice = () => {
      setStep(0);
      const opts = d.createElement('div');
      opts.className = 'wz-opts';
      DATA.forEach((s) => {
        const b = button('wz-opt', s.icon, () => { svc = s; stepSymptom(); });
        b.append(d.createTextNode(s.title));
        opts.append(b);
      });
      body.replaceChildren(question('Arıza hangi üründe?'), opts);
    };

    const stepSymptom = () => {
      setStep(1);
      const opts = d.createElement('div');
      opts.className = 'wz-opts list';
      svc.options.forEach((o) => opts.append(button('wz-opt', '', () => stepResult(o))));
      [...opts.children].forEach((b, i) => { b.textContent = svc.options[i]; });
      const other = button('wz-opt other', '', () => stepResult('Listede yok / emin değilim'));
      other.textContent = 'Listede yok / emin değilim';
      opts.append(other);
      const back = button('wz-back', '← Ürünü değiştir', stepDevice);
      body.replaceChildren(question(svc.question), opts, back);
    };

    const stepResult = (symptom) => {
      setStep(2);
      const text = `Merhaba, web sitenizdeki arıza seçiciden yazıyorum.\nÜrün: ${svc.title}\nBelirti: ${symptom}\n`;
      const wrap = d.createElement('div');
      wrap.innerHTML = `
        <div class="wz-svc">${svc.icon}<div><small>ÖNERİLEN HİZMET</small><strong></strong></div></div>
        <dl class="wz-sum"><div><dt>Ürün</dt><dd></dd></div><div><dt>Belirti</dt><dd></dd></div></dl>
        <p class="wz-note">Bu bilgilerle WhatsApp'tan yazın; mümkünse ünitenin etiket fotoğrafını da ekleyin, ön değerlendirmeyi hemen yapalım.</p>
        <div class="wz-actions">
          <a class="btn btn-wa btn-sm" target="_blank" rel="noopener">${waIcon}WhatsApp'tan gönder</a>
          <a class="btn btn-ghost btn-sm">Hizmet sayfası</a>
        </div>`;
      wrap.querySelector('strong').textContent = svc.title;
      const dds = wrap.querySelectorAll('dd');
      dds[0].textContent = svc.title;
      dds[1].textContent = symptom;
      wrap.querySelector('.btn-wa').href = `https://wa.me/${wa}?text=${encodeURIComponent(text)}`;
      wrap.querySelector('.btn-ghost').href = `${svc.slug}.html`;
      body.replaceChildren(wrap, button('wz-back', '↺ Baştan başla', stepDevice));
    };

    stepDevice();
  });

  /* ---------- OBD-II pin haritası ---------- */
  d.querySelectorAll('[data-obd]').forEach((root) => {
    const PINS = {
      1: 'Üretici tanımlı', 2: 'SAE J1850 Bus +', 3: 'Üretici tanımlı', 4: 'Şasi topraklama',
      5: 'Sinyal topraklama', 6: 'CAN-H (ISO 15765-4)', 7: 'K-Line (ISO 9141-2 / 14230)', 8: 'Üretici tanımlı',
      9: 'Üretici tanımlı', 10: 'SAE J1850 Bus −', 11: 'Üretici tanımlı', 12: 'Üretici tanımlı',
      13: 'Üretici tanımlı', 14: 'CAN-L (ISO 15765-4)', 15: 'L-Line (ISO 9141-2 / 14230)', 16: 'Akü + (12 V / 24 V)',
    };
    const GROUPS = [['CAN', [6, 14]], ['K-Line / L-Line', [7, 15]], ['SAE J1850', [2, 10]], ['Güç ve şase', [16, 4, 5]], ['Üretici tanımlı', [1, 3, 8, 9, 11, 12, 13]]];
    const svg = root.querySelector('.obd-svg');
    const info = root.querySelector('.obd-info');
    const groupBar = root.querySelector('.obd-groups');
    const pins = {};

    for (let n = 1; n <= 16; n++) {
      const i = (n - 1) % 8;
      const x = 68 + i * 32;
      const y = n <= 8 ? 56 : 102;
      const g = svgEl('g', { class: 'obd-pin', tabindex: '0', role: 'button', 'aria-label': `Pin ${n}: ${PINS[n]}` });
      g.append(svgEl('rect', { x: x - 11, y, width: 22, height: 32, rx: 4 }));
      const t = svgEl('text', { x, y: y + 20 });
      t.textContent = n;
      g.append(t);
      const pick = () => show([n], null);
      g.addEventListener('click', pick);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      svg.append(g);
      pins[n] = g;
    }

    const show = (list, groupIdx) => {
      Object.entries(pins).forEach(([n, g]) => g.classList.toggle('is-on', list.includes(Number(n))));
      info.replaceChildren(...list.map((n) => {
        const li = d.createElement('li');
        li.innerHTML = '<b></b><span></span>';
        li.querySelector('b').textContent = String(n).padStart(2, '0');
        li.querySelector('span').textContent = PINS[n];
        return li;
      }));
      groupBar.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === groupIdx)));
    };

    GROUPS.forEach(([name, list], i) => {
      const b = d.createElement('button');
      b.type = 'button';
      b.textContent = name;
      b.addEventListener('click', () => show(list, i));
      groupBar.append(b);
    });
    show(GROUPS[0][1], 0);
  });

  /* ---------- Osiloskop: CAN-H / CAN-L sinyali ---------- */
  d.querySelectorAll('[data-scope]').forEach((root) => {
    const W = 600;
    const N = 40;
    const bits = Array.from({ length: N }, (_, i) => (i < 4 || i > N - 5 ? 0 : Math.random() < 0.5 ? 1 : 0));
    const bw = W / N;
    // 240 px yükseklik, 8 bölme → 30 px = 1 V. Çekinik (recessive) 2.5 V = y 120.
    const trace = (dominantY) => {
      let prev = 120;
      let p = 'M0 120';
      for (let c = 0; c < 2; c++) {
        bits.forEach((b, i) => {
          const x = c * W + i * bw;
          const y = b ? dominantY : 120;
          if (y !== prev) { p += ` L${x} ${prev} L${x + 2} ${y}`; prev = y; }
        });
      }
      return p + ` L${2 * W} ${prev}`;
    };
    root.querySelector('.ch1').setAttribute('d', trace(90));   // CAN-H baskın: 3.5 V
    root.querySelector('.ch2').setAttribute('d', trace(150));  // CAN-L baskın: 1.5 V
    if (reduceMotion) root.querySelector('.scope-wave').style.animation = 'none';
  });

  /* ---------- BMS hücre paneli ---------- */
  d.querySelectorAll('[data-cells]').forEach((root) => {
    const N = 16;
    const LOW = 10;
    const grid = root.querySelector('.cells-grid');
    const state = root.querySelector('.cells-state');
    const out = (k) => root.querySelector(`[data-${k}]`);
    let v = [];
    let hold = 0;

    const cells = Array.from({ length: N }, (_, i) => {
      const el = d.createElement('div');
      el.className = 'cell';
      el.innerHTML = '<div class="cell-bar"><i></i></div><span class="cell-v"></span><small></small>';
      el.querySelector('small').textContent = 'H' + String(i + 1).padStart(2, '0');
      grid.append(el);
      return { el, bar: el.querySelector('i'), lab: el.querySelector('.cell-v') };
    });

    const reset = () => {
      v = Array.from({ length: N }, () => 3.295 + Math.random() * 0.015);
      v[LOW] = 3.02;
      hold = 0;
    };
    const render = () => {
      const mn = Math.min(...v);
      const mx = Math.max(...v);
      const diff = Math.round((mx - mn) * 1000);
      const balancing = diff > 12;
      cells.forEach((c, i) => {
        c.bar.style.height = Math.max(6, Math.min(100, ((v[i] - 2.8) / (3.45 - 2.8)) * 100)) + '%';
        c.lab.textContent = v[i].toFixed(2);
        c.el.classList.toggle('is-low', balancing && i === LOW);
        c.el.classList.toggle('is-bal', balancing && i === LOW);
      });
      out('pack').textContent = v.reduce((a, b) => a + b, 0).toFixed(1) + ' V';
      out('min').textContent = mn.toFixed(3) + ' V';
      out('max').textContent = mx.toFixed(3) + ' V';
      out('diff').textContent = diff + ' mV';
      state.textContent = balancing ? 'Balans aktif · H11' : 'Paket dengede';
      state.classList.toggle('is-ok', !balancing);
      return balancing;
    };

    reset();
    render();
    if (reduceMotion) return;
    setInterval(() => {
      if (d.hidden) return;
      v[LOW] += (3.302 - v[LOW]) * 0.12;
      v = v.map((x, i) => (i === LOW ? x : Math.min(3.312, Math.max(3.292, x + (Math.random() - 0.5) * 0.002))));
      if (!render() && ++hold > 8) reset();
    }, 450);
  });
})();
