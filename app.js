/* =============================================================================
 * app.js  —  居家风水智能布局勘测助手 · 核心逻辑
 * -----------------------------------------------------------------------------
 * 依赖：data.js（window.FS_DATA 知识库）
 * 说明：纯原生 JS，无构建、无框架，file:// 双击 index.html 即可运行。
 *
 * 【二次开发 / 接入大模型 API 的关键点位】
 *   - recognizeImageByAI()  : 视觉识别 LLM（多模态）接口点位
 *   - generateReportByLLM() : 文本生成 API（润色/扩写报告）接口点位
 *   两处均已给出注释示例，替换为真实 fetch 请求即可。
 * ========================================================================== */

(function () {
  'use strict';

  var D = window.FS_DATA;

  /* ---------------------------------------------------------------------------
   * 0. 全局状态
   * ------------------------------------------------------------------------ */
  var state = {
    year: 2026,               // 当前选中年份
    stars: {},                // 当年飞星盘 { dirKey: starNum }
    images: [],               // 上传的图片 [{id, src, el}]
    marks: [],                // 标记物件 [{id, itemKey, imgId, xPct, yPct, dir}]
    activeItemKey: null,      // 当前调色板选中的物件类型
    activeCategory: 'common', // 当前物件分类（common 为常用快捷分类）
    compassDeg: 0,            // 罗盘角度（大门朝向）
    lastReportMarkdown: ''    // 最近一次报告的 Markdown（供复制/下载）
  };

  /* 简易 DOM 选择器 */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function uid() { return 'x' + Math.random().toString(36).slice(2, 9); }

  /* Toast 提示 */
  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.style.opacity = '0'; }, 2200);
  }

  /* ===========================================================================
   * 1. 飞星排盘算法（年紫白飞星 · 洛书顺飞）
   * ---------------------------------------------------------------------------
   * 中宫星：2026 丙午 = 一白入中，此后每年 -1（循环 1~9）。
   * 顺飞路径（洛书）：中→西北→西→东北→南→北→西南→东→东南，逐宫 +1。
   * ======================================================================== */
  function centerStarOfYear(year) {
    var n = ((1 - (year - 2026)) % 9 + 9) % 9;
    return n === 0 ? 9 : n;
  }

  // 顺飞偏移：dirKey -> 相对中宫的步数
  var FLY_OFFSET = { C: 0, NW: 1, W: 2, NE: 3, S: 4, N: 5, SW: 6, E: 7, SE: 8 };

  function computeFlyingStars(year) {
    var center = centerStarOfYear(year);
    var result = {};
    Object.keys(FLY_OFFSET).forEach(function (dir) {
      // 归一化到 0~8 再 +1，得到 1~9 的星曜编号（中宫即为 center）
      var v = ((center - 1 + FLY_OFFSET[dir]) % 9 + 9) % 9 + 1;
      result[dir] = v;
    });
    return result;
  }

  /* ===========================================================================
   * 2. 模块切换（左菜单 ↔ 主区视图）
   * ======================================================================== */
  function switchModule(name) {
    $all('.menu-item').forEach(function (m) {
      m.classList.toggle('active', m.dataset.module === name);
    });
    $all('.module-view').forEach(function (v) {
      v.classList.toggle('active', v.dataset.view === name);
    });
    // 移动端点击后收起菜单
    if (window.innerWidth < 1024) $('#sideMenu').classList.add('hidden');
  }

  function initMenu() {
    $all('.menu-item').forEach(function (m) {
      m.addEventListener('click', function () { switchModule(m.dataset.module); });
    });
    $('#btnMenu').addEventListener('click', function () {
      $('#sideMenu').classList.toggle('hidden');
    });
    // 「关于」锚点
    $('a[href="#about"]').addEventListener('click', function (e) {
      e.preventDefault();
      switchModule('about');
    });
  }

  /* ===========================================================================
   * 3. 年份下拉 + 飞星盘渲染
   * ======================================================================== */
  function levelColor(level) {
    switch (level) {
      case 'daji': return '#c9a15a';
      case 'ji':   return '#b89a5e';
      case 'xiong': return '#b0603a';
      case 'daxiong': return '#9c4a2e';
      default: return '#8a8069';
    }
  }
  function levelBg(level) {
    switch (level) {
      case 'daji': return 'linear-gradient(135deg,#f3e6c4,#e8d29a)';
      case 'ji':   return 'linear-gradient(135deg,#eee4c9,#e0d0a4)';
      case 'xiong': return 'linear-gradient(135deg,#efd6c9,#e3b39d)';
      case 'daxiong': return 'linear-gradient(135deg,#e8c3b3,#d69c83)';
      default: return 'linear-gradient(135deg,#efe9dc,#e2dac6)';
    }
  }

  function initYearSelect() {
    var sel = $('#yearSelect');
    D.YEARS.forEach(function (y) {
      var o = el('option');
      o.value = y.year;
      o.textContent = y.year + ' ' + y.ganzhi + '（' + y.zodiac + '）';
      sel.appendChild(o);
    });
    sel.value = state.year;
    sel.addEventListener('change', function () {
      state.year = parseInt(sel.value, 10);
      renderYearAll();
    });
  }

  function currentYearMeta() {
    return D.YEARS.filter(function (y) { return y.year === state.year; })[0] || D.YEARS[0];
  }

  function renderLoShu() {
    var grid = $('#loShu');
    grid.innerHTML = '';
    // 按 3x3 grid 索引排序
    var cells = D.DIRECTIONS.slice().sort(function (a, b) { return a.grid - b.grid; });
    cells.forEach(function (dir) {
      var starNum = state.stars[dir.key];
      var star = D.STARS[starNum];
      var c = el('div', 'lo-cell rounded-xl p-3 text-center border border-clay/20');
      c.style.background = levelBg(star.level);
      c.innerHTML =
        '<div class="text-[11px] text-ink-soft">' + dir.name + '</div>' +
        '<div class="text-2xl font-bold my-1" style="color:' + levelColor(star.level) + '">' + starNum + '</div>' +
        '<div class="text-[12px] font-semibold text-ink">' + star.name + '</div>' +
        '<div class="text-[10px] text-ink-soft mt-0.5">' + star.luck + '·' + star.element + '</div>';
      c.title = star.fullName + '：' + star.title;
      grid.appendChild(c);
    });
  }

  function renderStarSummary() {
    var box = $('#starSummary');
    box.innerHTML = '';
    D.DIRECTIONS.forEach(function (dir) {
      if (dir.key === 'C') return; // 中宫单列在盘上
      var star = D.STARS[state.stars[dir.key]];
      var isGood = star.level === 'daji' || star.level === 'ji';
      var card = el('div', 'rounded-lg p-3 border ' + (isGood ? 'border-gold/40 bg-gold/5' : 'border-clay/20 bg-cream/50'));
      card.innerHTML =
        '<div class="flex items-center justify-between">' +
          '<span class="font-semibold text-ink">' + dir.name + '</span>' +
          '<span class="text-xs px-2 py-0.5 rounded-full" style="background:' + levelColor(star.level) + '20;color:' + levelColor(star.level) + '">' + star.luck + '</span>' +
        '</div>' +
        '<div class="text-xs text-clay-deep mt-1">' + star.fullName + ' · ' + star.title + '</div>' +
        '<div class="text-[11px] text-ink-soft mt-1 leading-snug">' + (isGood ? star.good : star.cure) + '</div>';
      box.appendChild(card);
    });
  }

  function renderYearAll() {
    state.stars = computeFlyingStars(state.year);
    var meta = currentYearMeta();
    $('#navYear').textContent = state.year + ' ' + meta.ganzhi;
    $('#yearNote').textContent = '【' + state.year + ' ' + meta.ganzhi + '】' + meta.note;
    renderLoShu();
    renderStarSummary();
    renderRotate();
  }

  /* ===========================================================================
   * 4. 图片上传 + 拖拽 + 标记
   * ======================================================================== */
  function initUpload() {
    var dz = $('#dropZone');
    var input = $('#fileInput');

    dz.addEventListener('click', function () { input.click(); });
    input.addEventListener('change', function (e) { handleFiles(e.target.files); });

    ['dragenter', 'dragover'].forEach(function (ev) {
      dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('dragover'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('dragover'); });
    });
    dz.addEventListener('drop', function (e) {
      if (e.dataTransfer && e.dataTransfer.files) handleFiles(e.dataTransfer.files);
    });
  }

  function handleFiles(fileList) {
    var files = Array.prototype.slice.call(fileList).filter(function (f) { return /^image\//.test(f.type); });
    if (!files.length) { toast('请选择图片文件'); return; }
    files.forEach(function (f) {
      var reader = new FileReader();
      reader.onload = function (ev) { addImage(ev.target.result, f.name); };
      reader.readAsDataURL(f);
    });
  }

  function addImage(src, name) {
    var id = uid();
    var img = { id: id, src: src, name: name || '照片', spaceKey: '' };
    state.images.push(img);

    var wrap = el('div', 'relative rounded-xl overflow-hidden border border-clay/25 bg-white');
    wrap.dataset.imgId = id;

    var head = el('div', 'flex items-center justify-between px-3 py-2 bg-cream/60 text-xs');
    head.innerHTML = '<span class="text-ink-soft truncate max-w-[42%]">🖼️ ' + (name || '照片') + '</span>';
    var spaceSelect = el('select', 'space-select bg-white border border-clay/30 rounded-lg px-2 py-1 text-xs text-ink');
    var emptySpace = el('option'); emptySpace.value = ''; emptySpace.textContent = '选择所属空间 *';
    spaceSelect.appendChild(emptySpace);
    D.SPACES.forEach(function (space) {
      var option = el('option'); option.value = space.key; option.textContent = space.name;
      spaceSelect.appendChild(option);
    });
    spaceSelect.addEventListener('click', function (e) { e.stopPropagation(); });
    spaceSelect.addEventListener('change', function (e) {
      e.stopPropagation();
      img.spaceKey = spaceSelect.value;
      renderMarkList();
      renderDirAssign();
    });
    var del = el('button', 'text-clay-deep hover:text-red-600', '删除');
    del.addEventListener('click', function () { removeImage(id); });
    head.appendChild(spaceSelect);
    head.appendChild(del);

    var canvas = el('div', 'relative select-none');
    canvas.style.cssText = 'cursor:crosshair;';
    var image = el('img');
    image.src = src;
    image.className = 'w-full block';
    image.draggable = false;
    canvas.appendChild(image);

    // 点击画布添加标记
    canvas.addEventListener('click', function (e) {
      if (!state.activeItemKey) { toast('请先在下方选择要标记的物件类型'); return; }
      var rect = canvas.getBoundingClientRect();
      var xPct = ((e.clientX - rect.left) / rect.width) * 100;
      var yPct = ((e.clientY - rect.top) / rect.height) * 100;
      addMark(id, state.activeItemKey, xPct, yPct);
    });

    wrap.appendChild(head);
    wrap.appendChild(canvas);
    $('#imageList').appendChild(wrap);
    img.canvas = canvas;
  }

  function removeImage(id) {
    state.images = state.images.filter(function (i) { return i.id !== id; });
    state.marks = state.marks.filter(function (m) { return m.imgId !== id; });
    var node = $('[data-img-id="' + id + '"]');
    if (node) node.remove();
    renderMarks();
    renderMarkList();
    renderDirAssign();
  }

  /* ---------- 物件调色板 ---------- */
  function categoryItems(categoryKey) {
    if (categoryKey === 'common') {
      return D.COMMON_ITEM_KEYS.map(function (key) { return D.ITEM_MAP[key]; });
    }
    return D.ITEMS.filter(function (it) { return it.category === categoryKey; });
  }

  function renderCategoryTabs() {
    var box = $('#itemCategoryTabs');
    box.innerHTML = '';
    var categories = [{ key: 'common', name: '常用' }].concat(D.ITEM_CATEGORIES);
    categories.forEach(function (category) {
      var count = categoryItems(category.key).length;
      var button = el('button', 'category-tab shrink-0 text-xs border rounded-full px-3 py-1.5 transition');
      button.textContent = category.name + ' ' + count;
      button.dataset.category = category.key;
      var active = category.key === state.activeCategory;
      button.classList.add(active ? 'bg-teal' : 'bg-white');
      button.classList.add(active ? 'text-cream' : 'text-ink');
      button.classList.add(active ? 'border-teal' : 'border-clay/30');
      button.addEventListener('click', function () {
        state.activeCategory = category.key;
        renderCategoryTabs();
        renderItemPalette();
      });
      box.appendChild(button);
    });
  }

  function renderItemPalette() {
    var box = $('#itemPalette');
    box.innerHTML = '';
    categoryItems(state.activeCategory).forEach(function (it) {
      var b = el('button',
        'item-chip text-sm border border-clay/30 rounded-full px-3 py-1.5 bg-white hover:bg-cream-deep transition flex items-center gap-1');
      b.innerHTML = it.icon + ' ' + it.name;
      b.dataset.itemKey = it.key;
      b.addEventListener('click', function () {
        state.activeItemKey = (state.activeItemKey === it.key) ? null : it.key;
        $all('.item-chip').forEach(function (c) {
          var on = c.dataset.itemKey === state.activeItemKey;
          c.classList.toggle('bg-teal', on);
          c.classList.toggle('text-cream', on);
          c.classList.toggle('bg-white', !on);
        });
        toast(state.activeItemKey ? ('已选择：' + it.name + '，点击图片打点') : '已取消选择');
      });
      box.appendChild(b);
    });
  }

  function initPalette() {
    renderCategoryTabs();
    renderItemPalette();
  }

  function imageForMark(mark) {
    return state.images.filter(function (img) { return img.id === mark.imgId; })[0] || null;
  }

  function spaceNameForImage(imgId) {
    var img = state.images.filter(function (candidate) { return candidate.id === imgId; })[0];
    return img && img.spaceKey ? D.SPACE_NAME[img.spaceKey] : '空间未指定';
  }

  /* ---------- 标记增删 & 渲染 ---------- */
  function addMark(imgId, itemKey, xPct, yPct) {
    var mark = { id: uid(), imgId: imgId, itemKey: itemKey, xPct: xPct, yPct: yPct, dir: '' };
    state.marks.push(mark);
    renderMarks();
    renderMarkList();
    renderDirAssign();
  }

  function removeMark(id) {
    state.marks = state.marks.filter(function (m) { return m.id !== id; });
    renderMarks();
    renderMarkList();
    renderDirAssign();
  }

  function renderMarks() {
    // 清除旧标记 DOM
    $all('.marker').forEach(function (m) { m.remove(); });
    state.marks.forEach(function (mark) {
      var img = state.images.filter(function (i) { return i.id === mark.imgId; })[0];
      if (!img || !img.canvas) return;
      var item = D.ITEM_MAP[mark.itemKey];
      var dot = el('div', 'marker');
      dot.style.left = mark.xPct + '%';
      dot.style.top = mark.yPct + '%';
      dot.innerHTML =
        '<div class="flex flex-col items-center">' +
          '<div class="w-8 h-8 rounded-full bg-teal text-cream flex items-center justify-center text-sm shadow-soft border-2 border-cream">' + item.icon + '</div>' +
          '<span class="mt-0.5 text-[10px] bg-ink/80 text-cream px-1.5 py-0.5 rounded-full whitespace-nowrap">' + item.name + '</span>' +
        '</div>';
      // 拖动
      enableDrag(dot, mark, img.canvas);
      // 右键/双击删除
      dot.addEventListener('dblclick', function (e) { e.stopPropagation(); removeMark(mark.id); });
      img.canvas.appendChild(dot);
    });
  }

  function enableDrag(dot, mark, canvas) {
    var dragging = false;
    dot.addEventListener('mousedown', function (e) { e.stopPropagation(); dragging = true; });
    document.addEventListener('mousemove', function (e) {
      if (!dragging) return;
      var rect = canvas.getBoundingClientRect();
      mark.xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      mark.yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
      dot.style.left = mark.xPct + '%';
      dot.style.top = mark.yPct + '%';
    });
    document.addEventListener('mouseup', function () { dragging = false; });
  }

  function renderMarkList() {
    $('#markCount').textContent = state.marks.length;
    var box = $('#markList');
    box.innerHTML = '';
    if (!state.marks.length) {
      box.innerHTML = '<p class="text-xs text-ink-soft">暂无标记，选择物件后点击图片添加，或使用 AI 智能识别。</p>';
      return;
    }
    state.marks.forEach(function (mark) {
      var item = D.ITEM_MAP[mark.itemKey];
      var missing = !mark.dir;
      var row = el('div', 'flex items-center justify-between gap-2 rounded-lg px-3 py-2 ' +
        (missing ? 'bg-clay/10 border border-clay/40' : 'bg-cream/50'));

      var left = el('span', 'text-sm', item.icon + ' <b>' + item.name + '</b>' +
        ' <span class="text-[11px] text-ink-soft">· ' + spaceNameForImage(mark.imgId) + '</span>' +
        (missing ? ' <span class="text-[11px] text-clay-deep">· 请指定方位</span>' : ''));

      // 行内方位选择（必填）——「物件 + 方位」成对录入，未定方位不允许
      var sel = el('select', 'bg-white border rounded-lg px-2 py-1 text-xs ' +
        (missing ? 'border-clay text-clay-deep' : 'border-clay/30'));
      var opt0 = el('option'); opt0.value = ''; opt0.textContent = '选择方位 *';
      sel.appendChild(opt0);
      D.DIRECTIONS.forEach(function (dir) {
        var o = el('option'); o.value = dir.key; o.textContent = dir.name;
        if (mark.dir === dir.key) o.selected = true;
        sel.appendChild(o);
      });
      sel.addEventListener('change', function () {
        mark.dir = sel.value;
        renderMarkList();
        renderDirAssign();
      });

      var del = el('button', 'text-xs text-clay-deep hover:text-red-600', '删除');
      del.addEventListener('click', function () { removeMark(mark.id); });

      var right = el('div', 'flex items-center gap-2');
      right.appendChild(sel);
      right.appendChild(del);
      row.appendChild(left);
      row.appendChild(right);
      box.appendChild(row);
    });
  }

  /* ===========================================================================
   * 5. AI 视觉识别 —— 真实多模态（Vision）识别
   * ---------------------------------------------------------------------------
   * 通过右上角「模型设置」配置兼容 OpenAI 接口的多模态服务（Base URL / Key / Model），
   * 即可对上传照片发起真实识别请求，返回物件类型与归一化坐标并自动落点。
   * 配置保存在浏览器 localStorage（键：fs_ai_cfg），不上传服务器。
   * ======================================================================== */
  var AI_CFG_KEY = 'fs_ai_cfg';

  // 规范化 Base URL：去尾部斜杠；若用户误把完整 endpoint 填进来，剥掉 /chat/completions 后缀
  function normalizeBase(b) {
    b = (b || '').trim().replace(/\/+$/, '');
    b = b.replace(/\/chat\/completions\/?$/i, '');
    return b;
  }

  function loadAICfg() {
    try { return JSON.parse(localStorage.getItem(AI_CFG_KEY)) || {}; }
    catch (e) { return {}; }
  }
  function saveAICfg(cfg) {
    localStorage.setItem(AI_CFG_KEY, JSON.stringify(cfg));
  }
  function aiConfigured() {
    var c = loadAICfg();
    if (!c.model) return false;
    if (c.proxyUrl) return true;                 // 走网关：Base/Key 可由网关服务器端提供
    return !!(c.baseUrl && c.apiKey);
  }

  function updateAIStatus() {
    var s = $('#aiStatus');
    if (!s) return;
    var c = loadAICfg();
    var ok = aiConfigured();
    s.textContent = ok
      ? (c.proxyUrl ? '● 已配置（经网关转发），可进行真实识别' : '● 已配置，可进行真实识别')
      : '○ 未配置，识别不可用';
    s.style.color = ok ? '#2f4f4f' : '#6b6459';
  }

  function openAIModal() {
    var m = $('#aiModal');
    m.classList.remove('hidden');
    m.classList.add('flex');
  }
  function closeAIModal() {
    var m = $('#aiModal');
    m.classList.add('hidden');
    m.classList.remove('flex');
  }

  // 读取弹窗当前表单里的配置（用于「测试连接」，无需先保存）
  function readFormCfg() {
    return {
      baseUrl: normalizeBase($('#aiBaseUrl').value),
      apiKey: $('#aiApiKey').value.trim(),
      model: $('#aiModel').value.trim(),
      proxyUrl: $('#aiProxy').value.trim()
    };
  }

  // 在状态行展示测试结果（ok=绿 / err=红 / loading=灰）
  function setTestStatus(kind, msg) {
    var s = $('#aiStatus');
    if (!s) return;
    s.style.color = kind === 'ok' ? '#2f4f4f' : kind === 'err' ? '#9c4a2e' : '#6b6459';
    s.textContent = msg;
  }

  // 测试模型连接：发一个极小的文本请求，验证地址/密钥/网关/模型是否可用
  function testAIConnection() {
    var cfg = readFormCfg();
    if (!cfg.model) { setTestStatus('err', '✗ 请先填写模型名称'); return; }
    if (!cfg.proxyUrl && (!cfg.baseUrl || !cfg.apiKey)) {
      setTestStatus('err', '✗ 直连模式需填写 Base URL 与 API Key（或填写网关地址改走代理）');
      return;
    }

    var btn = $('#aiTest');
    var oldText = btn.textContent;
    btn.disabled = true;
    btn.textContent = '测试中…';
    setTestStatus('loading', '⏳ 正在连接模型…');

    var t = aiRequestTarget(cfg);
    // 实际请求的上游 endpoint（用于错误提示，便于排查路径问题）
    var shownUrl = cfg.proxyUrl ? (cfg.proxyUrl + ' → ' + t.endpoint) : t.endpoint;
    var payload = buildTestPayload(cfg, t.proto);

    // 超时保护：15 秒无响应则中断，避免一直卡在「测试中…」
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);

    fetch(t.url, {
      method: 'POST',
      headers: t.headers,
      body: JSON.stringify(payload),
      signal: ctrl ? ctrl.signal : undefined
    })
      .then(function (res) {
        return res.text().then(function (txt) { return { status: res.status, ok: res.ok, txt: txt }; });
      })
      .then(function (r) {
        if (!r.ok) {
          var hint = r.status === 404 ? '（路径不对：请检查 Base URL 是否需要 /v1，或是否多写了 /chat/completions）'
            : r.status === 401 ? '（密钥无效或缺失）'
            : r.status === 403 ? '（无权限，请检查密钥/额度）' : '';
          setTestStatus('err', '✗ 连接失败：HTTP ' + r.status + hint + '　请求地址：' + shownUrl);
          return;
        }
        var data;
        try { data = JSON.parse(r.txt); }
        catch (e) { setTestStatus('err', '✗ 返回内容非 JSON：' + r.txt.slice(0, 140)); return; }
        if (data && data.error) {
          var em = data.error.message || JSON.stringify(data.error);
          setTestStatus('err', '✗ 接口报错：' + String(em).slice(0, 140));
          return;
        }
        var content = extractText(data, t.proto);
        if (content != null) {
          setTestStatus('ok', '✓ 连接正常，模型已响应：' + String(content).trim().slice(0, 40));
        } else {
          setTestStatus('ok', '✓ 连接成功（接口返回格式非标准，识别功能仍可尝试）');
        }
      })
      .catch(function (err) {
        if (err && err.name === 'AbortError') {
          setTestStatus('err', '✗ 连接超时（15 秒无响应），请检查地址是否可达或改用网关');
          return;
        }
        var m = (err && err.message) ? err.message : '网络错误';
        setTestStatus('err', '✗ 请求失败：' + m + '（可能是跨域/地址错误，建议配置网关地址）');
      })
      .then(function () {
        clearTimeout(timer);
        btn.disabled = false;
        btn.textContent = oldText;
      });
  }

  function initAISettings() {
    var cfg = loadAICfg();
    $('#aiBaseUrl').value = cfg.baseUrl || '';
    $('#aiApiKey').value = cfg.apiKey || '';
    $('#aiModel').value = cfg.model || '';
    $('#aiProxy').value = cfg.proxyUrl || '';
    updateAIStatus();

    $('#btnAISettings').addEventListener('click', openAIModal);
    $('#aiModalClose').addEventListener('click', closeAIModal);
    $('#aiTest').addEventListener('click', testAIConnection);
    $('#aiModal').addEventListener('click', function (e) {
      if (e.target === $('#aiModal')) closeAIModal();
    });
    $('#aiSave').addEventListener('click', function () {
      saveAICfg({
        baseUrl: normalizeBase($('#aiBaseUrl').value),
        apiKey: $('#aiApiKey').value.trim(),
        model: $('#aiModel').value.trim(),
        proxyUrl: $('#aiProxy').value.trim()
      });
      updateAIStatus();
      toast('模型设置已保存');
      closeAIModal();
    });
    $('#aiClear').addEventListener('click', function () {
      localStorage.removeItem(AI_CFG_KEY);
      $('#aiBaseUrl').value = ''; $('#aiApiKey').value = ''; $('#aiModel').value = ''; $('#aiProxy').value = '';
      updateAIStatus();
      toast('已清除模型设置');
    });
  }

  function clampPct(v) {
    v = parseFloat(v);
    if (isNaN(v)) return 50;
    return Math.max(2, Math.min(98, v));
  }

  // 从模型返回文本中稳健地解析出 objects 数组（兼容 ```json 包裹与纯文本）
  function parseRecognizedObjects(text) {
    if (!text) return [];
    var raw = text;
    var m = text.match(/\{[\s\S]*\}/);
    if (m) raw = m[0];
    try {
      var obj = JSON.parse(raw);
      if (Array.isArray(obj)) return obj;
      return obj.objects || [];
    } catch (e) {
      return [];
    }
  }

  // 识别 API 协议：Anthropic（.../messages）或 OpenAI（.../chat/completions）
  function detectProtocol(baseUrl) {
    var b = (baseUrl || '').toLowerCase();
    if (b.indexOf('/messages') !== -1 || b.indexOf('anthropic') !== -1) return 'anthropic';
    return 'openai';
  }

  // 计算完整请求 endpoint（Anthropic 用 .../messages，OpenAI 用 .../chat/completions）
  function aiEndpoint(cfg) {
    var b = (cfg.baseUrl || '').replace(/\/+$/, '');
    if (detectProtocol(cfg.baseUrl) === 'anthropic') {
      return /\/messages$/i.test(b) ? b : (b + '/v1/messages');
    }
    return b + '/chat/completions';
  }

  // 拆分 dataURL → { mediaType, b64 }（Anthropic 需要分离的 base64）
  function splitDataUrl(dataUrl) {
    var m = /^data:([^;]+);base64,(.*)$/i.exec(dataUrl || '');
    if (m) return { mediaType: m[1], b64: m[2] };
    return { mediaType: 'image/jpeg', b64: (dataUrl || '').replace(/^data:[^,]*,/, '') };
  }

  // 依据配置生成实际请求目标（直连 or 经网关转发），并附带协议信息
  function aiRequestTarget(cfg) {
    var proto = detectProtocol(cfg.baseUrl);
    var endpoint = aiEndpoint(cfg);
    function withAuth(h) {
      if (proto === 'anthropic') {
        h['anthropic-version'] = '2023-06-01';
        if (cfg.apiKey) { h['x-api-key'] = cfg.apiKey; h['Authorization'] = 'Bearer ' + cfg.apiKey; }
      } else if (cfg.apiKey) {
        h['Authorization'] = 'Bearer ' + cfg.apiKey;
      }
      return h;
    }
    if (cfg.proxyUrl) {
      // 经网关：把完整目标 endpoint 交给网关（X-Target-URL），鉴权头一并透传
      var ph = withAuth({ 'Content-Type': 'application/json', 'X-Target-URL': endpoint });
      return { url: cfg.proxyUrl, headers: ph, proto: proto, endpoint: endpoint };
    }
    return { url: endpoint, headers: withAuth({ 'Content-Type': 'application/json' }), proto: proto, endpoint: endpoint };
  }

  // 构造测试请求体（按协议）
  function buildTestPayload(cfg, proto) {
    if (proto === 'anthropic') {
      return { model: cfg.model, max_tokens: 16, messages: [{ role: 'user', content: '连接测试，请只回复：ok' }] };
    }
    return { model: cfg.model, temperature: 0, max_tokens: 5, messages: [{ role: 'user', content: '连接测试，请只回复：ok' }] };
  }

  // 构造识别请求体（按协议）
  function buildVisionPayload(cfg, proto, dataUrl, prompt) {
    if (proto === 'anthropic') {
      var im = splitDataUrl(dataUrl);
      return {
        model: cfg.model,
        max_tokens: 1024,
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image', source: { type: 'base64', media_type: im.mediaType, data: im.b64 } }
          ]
        }]
      };
    }
    return {
      model: cfg.model,
      temperature: 0,
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: prompt },
          { type: 'image_url', image_url: { url: dataUrl } }
        ]
      }]
    };
  }

  // 从响应中提取文本（按协议）
  function extractText(data, proto) {
    if (proto === 'anthropic') {
      if (data && data.content && data.content.length) {
        return data.content.filter(function (c) { return c && c.type === 'text'; })
          .map(function (c) { return c.text; }).join('\n');
      }
      return null;
    }
    return (data && data.choices && data.choices[0] && data.choices[0].message)
      ? data.choices[0].message.content : null;
  }

  // 调用一次多模态接口，识别单张图片（支持经网关转发）
  function callVisionAPI(cfg, dataUrl, allowedText) {
    var prompt =
      '你是全屋空间视觉识别助手。请识别室内照片中的家具、家电、厨卫设施、门窗结构、装饰绿植和风水供奉物件，' +
      '只能从以下类型里选择（请返回英文 key）：' + allowedText + '。' +
      '为每个识别到的物件给出其在图片中的归一化中心坐标 xPct、yPct（范围 0-100，图片左上角为原点）。' +
      '严格只输出 JSON，格式：{"objects":[{"itemKey":"key","xPct":数字,"yPct":数字}]}；' +
      '未识别到任何物件时输出 {"objects":[]}。不要输出除 JSON 以外的任何文字。';

    var t = aiRequestTarget(cfg);
    var payload = buildVisionPayload(cfg, t.proto, dataUrl, prompt);
    return fetch(t.url, {
      method: 'POST',
      headers: t.headers,
      body: JSON.stringify(payload)
    }).then(function (res) {
      if (!res.ok) {
        return res.text().then(function (txt) {
          throw new Error('HTTP ' + res.status + ' ' + txt.slice(0, 140));
        });
      }
      return res.json();
    }).then(function (data) {
      if (data && data.error) {
        throw new Error(data.error.message || JSON.stringify(data.error));
      }
      var content = extractText(data, t.proto);
      return parseRecognizedObjects(typeof content === 'string' ? content : JSON.stringify(content));
    });
  }

  function recognizeImageByAI() {
    if (!state.images.length) { toast('请先上传图片再进行识别'); return; }

    if (!aiConfigured()) {
      toast('请先在右上角「模型设置」配置多模态 API');
      openAIModal();
      return;
    }

    var cfg = loadAICfg();
    var allowedText = D.ITEMS.map(function (it) {
      return it.key + '（' + it.name + '；别名：' + it.aliases.join('/') + '）';
    }).join('、');

    var btn = $('#btnAIRecognize');
    var oldHtml = btn.innerHTML;
    btn.disabled = true;
    btn.classList.add('opacity-70');
    btn.innerHTML = '🤖 识别中…';
    toast('🤖 AI 识别中，请稍候…');

    // 逐张串行识别，避免并发触发限流
    var total = 0;
    var chain = Promise.resolve();
    state.images.forEach(function (img) {
      chain = chain.then(function () {
        return callVisionAPI(cfg, img.src, allowedText).then(function (objs) {
          (objs || []).forEach(function (o) {
            if (!o || !D.ITEM_MAP[o.itemKey]) return;
            addMark(img.id, o.itemKey, clampPct(o.xPct), clampPct(o.yPct));
            total++;
          });
        });
      });
    });

    chain.then(function () {
      toast(total
        ? ('AI 识别完成，新增 ' + total + ' 个标记，请核对并为每个物件指定方位')
        : '未识别到可标记的风水物件，可手动标记');
    }).catch(function (err) {
      console.error('[AI识别失败]', err);
      toast('识别失败：' + (err && err.message ? err.message : '请检查 API 配置与网络'));
    }).then(function () {
      btn.disabled = false;
      btn.classList.remove('opacity-70');
      btn.innerHTML = oldHtml;
    });
  }

  /* ===========================================================================
   * 6. 罗盘 + 方位录入
   * ======================================================================== */
  var COMPASS_8 = [
    { name: '正北', key: 'N' }, { name: '东北', key: 'NE' }, { name: '正东', key: 'E' }, { name: '东南', key: 'SE' },
    { name: '正南', key: 'S' }, { name: '西南', key: 'SW' }, { name: '正西', key: 'W' }, { name: '西北', key: 'NW' }
  ];
  function degToDir(deg) {
    var idx = Math.round(deg / 45) % 8;
    return COMPASS_8[idx];
  }

  function initCompass() {
    var slider = $('#compassSlider');
    var ring = $('#compassRing');
    var label = $('#compassLabel');
    function update() {
      state.compassDeg = parseInt(slider.value, 10);
      ring.style.transform = 'rotate(' + state.compassDeg + 'deg)';
      var d = degToDir(state.compassDeg);
      label.textContent = d.name + ' · ' + d.key + '（' + state.compassDeg + '°）';
    }
    slider.addEventListener('input', update);
    update();
  }

  function renderDirAssign() {
    var box = $('#dirAssign');
    box.innerHTML = '';
    if (!state.marks.length) {
      box.innerHTML = '<p class="text-xs text-ink-soft">尚未标记物件。可在「图片上传识别」模块添加物件后，回到此处指定方位。</p>';
      return;
    }
    state.marks.forEach(function (mark) {
      var item = D.ITEM_MAP[mark.itemKey];
      var row = el('div', 'flex items-center justify-between gap-2 bg-cream/50 rounded-lg px-3 py-2');
      var label = el('span', 'text-sm', item.icon + ' ' + item.name +
        ' <span class="text-[11px] text-ink-soft">· ' + spaceNameForImage(mark.imgId) + '</span>');
      var sel = el('select', 'bg-white border border-clay/30 rounded-lg px-2 py-1 text-sm');
      var opt0 = el('option'); opt0.value = ''; opt0.textContent = '选择方位';
      sel.appendChild(opt0);
      D.DIRECTIONS.forEach(function (dir) {
        var o = el('option'); o.value = dir.key; o.textContent = dir.name;
        if (mark.dir === dir.key) o.selected = true;
        sel.appendChild(o);
      });
      sel.addEventListener('change', function () {
        mark.dir = sel.value;
        renderMarkList();
      });
      row.appendChild(label);
      row.appendChild(sel);
      box.appendChild(row);
    });
  }
  /* ===========================================================================
   * 7. 布局年度轮换预览
   * ======================================================================== */
  function renderRotate() {
    var nextYear = state.year + 1;
    var thisStars = state.stars;
    var nextStars = computeFlyingStars(nextYear);
    $('#rotFrom').textContent = state.year;
    $('#rotTo').textContent = nextYear;

    var box = $('#rotateResult');
    box.innerHTML = '';

    // 追踪几颗关键星（8白财星、9紫喜庆、1白、5黄煞、2黑病）在两年的方位迁移
    var track = [8, 9, 1, 5, 2];
    function dirOfStar(stars, num) {
      var found = '';
      Object.keys(stars).forEach(function (k) { if (stars[k] === num) found = k; });
      return found;
    }

    track.forEach(function (num) {
      var star = D.STARS[num];
      var from = dirOfStar(thisStars, num);
      var to = dirOfStar(nextStars, num);
      var isGood = star.level === 'daji' || star.level === 'ji';
      var card = el('div', 'rounded-xl border p-3 ' + (isGood ? 'border-gold/40 bg-gold/5' : 'border-clay/20 bg-cream/50'));
      card.innerHTML =
        '<div class="flex items-center justify-between">' +
          '<span class="font-semibold text-ink">' + star.fullName + '<span class="text-xs text-ink-soft ml-1">' + star.title + '</span></span>' +
          '<span class="text-xs px-2 py-0.5 rounded-full" style="background:' + levelColor(star.level) + '20;color:' + levelColor(star.level) + '">' + star.luck + '</span>' +
        '</div>' +
        '<div class="mt-2 flex items-center gap-2 text-sm">' +
          '<span class="px-2 py-1 rounded-lg bg-white border border-clay/20">' + state.year + '：<b>' + D.DIR_NAME[from] + '</b></span>' +
          '<span class="text-clay-deep">→</span>' +
          '<span class="px-2 py-1 rounded-lg bg-white border border-clay/20">' + nextYear + '：<b>' + D.DIR_NAME[to] + '</b></span>' +
        '</div>' +
        '<p class="text-xs text-ink-soft mt-2">' +
          (isGood
            ? ('明年' + (from === to ? '仍在 ' + D.DIR_NAME[to] + '，摆件可保持不动。' : '将移至 ' + D.DIR_NAME[to] + '，宜把招财/吉祥摆件（如流水、聚宝盆）挪往此方。'))
            : ('明年凶煞移至 ' + D.DIR_NAME[to] + '，此方宜静、忌动土，原有摆件应及时避让。')) +
        '</p>';
      box.appendChild(card);
    });
  }

  /* ===========================================================================
   * 8. 智能分析报告生成（核心）
   * ======================================================================== */

  // 针对单个物件 + 其所在方位 + 当年飞星，给出结构化判定
  function judgeItemAtDir(item, dirKey, spaceKey) {
    var star = D.STARS[state.stars[dirKey]];
    var dirName = D.DIR_NAME[dirKey];
    var isGoodStar = (star.level === 'daji' || star.level === 'ji');
    var conclusion, advice;

    var likesDir = item.like.indexOf(dirKey) >= 0;
    var dislikesDir = item.dislike.indexOf(dirKey) >= 0;

    if (item.avoidSpaces.indexOf(spaceKey) >= 0) {
      conclusion = '⚠️ 空间不宜';
      advice = item.name + '通常不宜放在' + D.SPACE_NAME[spaceKey] + '，' + item.tips;
    } else if (dislikesDir) {
      conclusion = '⚠️ 不宜';
      advice = item.name + '不宜置于' + dirName + '，' + item.tips;
    } else if (star.level === 'daxiong') {
      conclusion = '⚠️ 犯煞';
      advice = dirName + '为' + star.fullName + '（' + star.title + '），' +
        (item.wuxing === '水' || item.wuxing === '火'
          ? '尤忌流水/火属摆件动此凶方，建议移至当年吉方。'
          : '此方宜静忌动，' + star.cure);
    } else if (isGoodStar && likesDir) {
      conclusion = '✅ 大吉';
      advice = dirName + '为' + star.fullName + '（' + star.luck + '），恰合' + item.name + '喜用方位，布局相得益彰。';
    } else if (isGoodStar) {
      conclusion = '✅ 吉';
      advice = dirName + '为' + star.fullName + '（' + star.luck + '），' + star.good;
    } else if (likesDir) {
      conclusion = '◎ 平顺';
      advice = dirName + '虽逢' + star.name + '（' + star.luck + '），但为' + item.name + '喜用方，可留用并辅以化解：' + star.cure;
    } else {
      conclusion = '△ 中平';
      advice = dirName + '为' + star.name + '（' + star.luck + '），' + star.cure;
    }

    return {
      item: item, dirKey: dirKey, dirName: dirName, star: star,
      conclusion: conclusion, advice: advice,
      spaceKey: spaceKey, spaceName: D.SPACE_NAME[spaceKey] || '其他空间'
    };
  }

  function marksByImage() {
    var byImage = {};
    state.marks.forEach(function (m) {
      if (!byImage[m.imgId]) byImage[m.imgId] = [];
      byImage[m.imgId].push(m);
    });
    return byImage;
  }

  // 冲突检测：物件组合只在同一张照片内核对，避免跨空间误报
  function detectConflicts() {
    var conflicts = [];
    var byImage = marksByImage();
    Object.keys(byImage).forEach(function (imgId) {
      var byKey = {};
      var startIndex = conflicts.length;
      byImage[imgId].forEach(function (m) {
        if (!byKey[m.itemKey]) byKey[m.itemKey] = [];
        byKey[m.itemKey].push(m);
      });

    // 供奉类（神台 / 财神像）落于凶方
    ['shentai', 'caishen'].forEach(function (k) {
      (byKey[k] || []).forEach(function (m) {
        if (!m.dir) return;
        var star = D.STARS[state.stars[m.dir]];
        if (star.level === 'daxiong') {
          conflicts.push('神位犯煞：' + D.ITEM_MAP[k].name + '位于' + D.DIR_NAME[m.dir] + '（' + star.fullName + '凶方），神台宜安于吉方清净、背有实墙处，神像高度须过人头，建议移位。');
        }
      });
    });

    // 水局（鱼缸 / 流水）：忌中宫、正南（火）、凶方
    ['yugang', 'liushui'].forEach(function (k) {
      (byKey[k] || []).forEach(function (m) {
        if (!m.dir) return;
        var name = D.ITEM_MAP[k].name;
        var star = D.STARS[state.stars[m.dir]];
        if (m.dir === 'C') conflicts.push('水局失位：' + name + '置于中宫，中宫属土、水土相激主动荡，建议移至当年一白/八白吉方，水流或鱼头朝屋内。');
        if (m.dir === 'S') conflicts.push('水火相冲：' + name + '位于正南（火位），水火相激主口舌是非，宜移往北方或当年财星方。');
        if (star.level === 'daxiong') conflicts.push('水动凶方：' + name + '位于' + D.DIR_NAME[m.dir] + '（' + star.fullName + '），水动引凶气，务必迁离。');
      });
    });

    // 山水字画 + 大门 → 水冲门
    if ((byKey['shanshui'] || []).length > 0 && (byKey['door'] || []).length > 0) {
      conflicts.push('水冲大门提示：检测到山水字画与大门并存，请确认画中水流朝屋内、瀑布不直泻、且未正对大门，避免"水流冲门"财气外泄。');
    }

    // 镜子：通用摆放禁忌提示
    (byKey['jingzi'] || []).forEach(function (m) {
      conflicts.push('明镜宜藏：镜子忌正对大门（财气反射外泄）、忌正对床（惊扰睡眠招是非）、忌照神台，宜嵌于柜门内或侧墙。');
    });

    // 床位：落于凶方
    (byKey['chuang'] || []).forEach(function (m) {
      if (!m.dir) return;
      var star = D.STARS[state.stars[m.dir]];
      if (star.level === 'daxiong') conflicts.push('床位犯煞：床位于' + D.DIR_NAME[m.dir] + '（' + star.fullName + '凶方），久睡此方易损健康，宜调整床位或以化煞物化解，床头须靠实墙。');
    });

    // 花瓶插花：桃花有度提示
    (byKey['huaping'] || []).forEach(function (m) {
      conflicts.push('桃花有度：花瓶插花催桃花人缘，已婚者忌卧室摆花过多，花谢须及时更换，忌久置枯花干枝招衰气。');
    });

    // 厨房水火相激：炉灶 与 水槽 / 冰箱 / 洗衣机 并存
    if ((byKey['luzao'] || []).length > 0 &&
        ((byKey['shuicao'] || []).length + (byKey['bingxiang'] || []).length + (byKey['xiyiji'] || []).length) > 0) {
      conflicts.push('厨房水火相激：检测到炉灶与水槽/冰箱/洗衣机并存，灶（火）与水口（水）忌正对或紧邻，宜错位成 L 形、以橱柜相隔，避免水火对冲伤家人和气。');
    }

    // 空调：冷风直吹提示
    if ((byKey['kongtiao'] || []).length > 0) {
      conflicts.push('冷风忌冲：空调出风忌直吹床头、沙发主位与餐桌坐处，长期冷风直吹主气场不宁、易招病气，宜调整风向或加装导风板。');
    }

    // 沙发 / 床 与 大门直冲提示
    if (((byKey['shafa'] || []).length + (byKey['chuang'] || []).length) > 0 && (byKey['door'] || []).length > 0) {
      conflicts.push('坐卧忌冲门：沙发主位与床位忌与大门/房门直线相冲，宜背靠实墙、避开门路，若无法移位可加屏风、玄关柜或帘幔缓冲气流。');
    }

      // 横梁与常坐卧家具同图时，提示人工核对是否压顶
      if ((byKey['beam'] || []).length > 0 &&
          ((byKey['chuang'] || []).length + (byKey['shafa'] || []).length +
           (byKey['canzhuo'] || []).length + (byKey['shuzhuo'] || []).length) > 0) {
        conflicts.push('横梁压顶核对：照片中同时出现横梁与床、沙发、餐桌或书桌，请确认家具未处于横梁正下方。');
      }

      // 楼梯/长走廊与大门同图时，提示核对直冲
      if ((byKey['door'] || []).length > 0 &&
          ((byKey['stairs'] || []).length + (byKey['corridor'] || []).length) > 0) {
        conflicts.push('门路直冲核对：照片中大门与楼梯或长走廊同时出现，请确认未形成一线直冲，必要时用屏风或玄关柜缓冲。');
      }

      // 给本张照片新增的提示统一加空间标签
      for (var ci = startIndex; ci < conflicts.length; ci++) {
        conflicts[ci] = '【空间：' + spaceNameForImage(imgId) + '】' + conflicts[ci];
      }
    });

    return conflicts;
  }

  function groupJudgedBySpace(judged) {
    var grouped = {};
    judged.forEach(function (j) {
      if (!grouped[j.spaceKey]) grouped[j.spaceKey] = [];
      grouped[j.spaceKey].push(j);
    });
    return D.SPACES.map(function (space) {
      return { key: space.key, name: space.name, items: grouped[space.key] || [] };
    }).filter(function (group) { return group.items.length > 0; });
  }

  function esc(s) { return String(s).replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function buildReport() {
    var meta = currentYearMeta();
    var assigned = state.marks.filter(function (m) { return m.dir; });
    var judged = assigned.map(function (m) {
      var image = imageForMark(m);
      return judgeItemAtDir(D.ITEM_MAP[m.itemKey], m.dir, image ? image.spaceKey : 'other');
    });
    var spaceGroups = groupJudgedBySpace(judged);
    var conflicts = detectConflicts();

    /* ---------- 生成 HTML（右侧面板展示） ---------- */
    var html = '';
    html += '<div class="report-block mb-4">' +
      '<div class="text-center pb-3 border-b border-clay/20">' +
        '<div class="text-teal font-bold text-base">📜 居家风水布局勘测报告</div>' +
        '<div class="text-xs text-ink-soft mt-1">' + state.year + ' ' + meta.ganzhi + '（属' + meta.zodiac + '）· ' + meta.note + '</div>' +
      '</div></div>';

    // (1) 物件方位吉凶判定
    html += '<div class="report-block mb-4">';
    html += '<h4 class="font-bold text-clay-deep mb-2">一、物件方位吉凶判定</h4>';
    if (!judged.length) {
      html += '<p class="text-xs text-ink-soft">尚未为物件指定方位。请在「方位罗盘录入」模块为已标记物件选择方位。</p>';
    } else {
      spaceGroups.forEach(function (group) {
        html += '<div class="text-xs font-bold text-teal mt-3 mb-1">空间：' + group.name + '</div>';
        group.items.forEach(function (j) {
          html += '<div class="mb-2 rounded-lg bg-cream/50 p-2.5">' +
          '<div class="flex items-center justify-between">' +
            '<span class="font-semibold">' + j.item.icon + ' ' + j.item.name + '</span>' +
            '<span class="text-xs font-bold" style="color:' + levelColor(j.star.level) + '">' + j.conclusion + '</span>' +
          '</div>' +
          '<div class="text-xs text-ink-soft mt-1">所在方位：' + j.dirName + ' · ' + j.star.fullName + '（' + j.star.title + '）</div>' +
          '<div class="text-xs text-ink mt-1 leading-snug">' + esc(j.advice) + '</div>' +
          '</div>';
        });
      });
    }
    html += '</div>';

    // (2) 冲突提示
    html += '<div class="report-block mb-4">';
    html += '<h4 class="font-bold text-clay-deep mb-2">二、冲突与犯忌提示</h4>';
    if (!conflicts.length) {
      html += '<p class="text-xs text-ink-soft">未检测到明显布局冲突。（更多冲突需结合物件相对关系与实拍细节，可接入 AI 深化分析）</p>';
    } else {
      html += '<ul class="space-y-1.5">';
      conflicts.forEach(function (c) {
        html += '<li class="text-xs bg-clay/5 border-l-2 border-clay rounded px-2 py-1.5 leading-snug">' + esc(c) + '</li>';
      });
      html += '</ul>';
    }
    html += '</div>';

    // (3) 针对性调整方案
    html += '<div class="report-block mb-4">';
    html += '<h4 class="font-bold text-clay-deep mb-2">三、针对性调整方案</h4>';
    var advices = buildAdvices(judged);
    html += '<ul class="space-y-1.5">';
    advices.forEach(function (a) {
      html += '<li class="text-xs flex gap-1.5"><span class="text-clay-deep">▸</span><span class="leading-snug">' + esc(a) + '</span></li>';
    });
    html += '</ul></div>';

    // (4) 完整禁忌清单
    html += '<div class="report-block mb-4">';
    html += '<h4 class="font-bold text-clay-deep mb-2">四、完整民俗禁忌清单</h4>';
    ['bedroom', 'offering', 'forbidden'].forEach(function (key) {
      var t = D.TABOOS[key];
      html += '<div class="mb-2"><div class="text-xs font-semibold text-teal">' + t.title + '</div><ul class="mt-1 space-y-1">';
      t.list.forEach(function (item) {
        html += '<li class="text-xs text-ink-soft leading-snug">· ' + esc(item) + '</li>';
      });
      html += '</ul></div>';
    });
    html += '</div>';

    // (5) 结尾免责
    html += '<div class="report-block text-[11px] text-ink-soft bg-cream/60 rounded-lg p-2.5 leading-relaxed">' + esc(D.TEXTS.disclaimer) + '</div>';

    /* ---------- 生成 Markdown（复制 / 下载 MD） ---------- */
    state.lastReportMarkdown = buildReportMarkdown(meta, judged, conflicts, advices, spaceGroups);

    return html;
  }

  function buildAdvices(judged) {
    var list = [];
    // 基于飞星找当年最旺财方 & 最凶方，给通用建议
    var best = null, worst = null;
    D.DIRECTIONS.forEach(function (dir) {
      if (dir.key === 'C') return;
      var star = D.STARS[state.stars[dir.key]];
      if (!best || star.num === 8) { if (star.num === 8) best = dir; }
      if (!worst || star.level === 'daxiong') { if (star.level === 'daxiong' && star.num === 5) worst = dir; }
    });
    if (best) list.push('当年财星八白飞临【' + best.name + '】，宜在此方摆放流水摆件、聚宝盆或招财吉祥物，保持明亮通透以旺正财。');
    if (worst) list.push('五黄大煞飞临【' + worst.name + '】，此方切忌动土、装修、摆流水鱼缸与红色火属之物，宜静置金属风铃化解。');

    // 针对具体物件
    judged.forEach(function (j) {
      if (j.conclusion.indexOf('大吉') >= 0 || j.conclusion.indexOf('吉') === 1) {
        list.push(j.item.name + '现处' + j.dirName + '为吉，维持现状即可，勿随意挪动破坏格局。');
      } else if (j.conclusion.indexOf('犯煞') >= 0 || j.conclusion.indexOf('不宜') >= 0) {
        // 推荐一个该物件喜用且飞星吉的方位
        var rec = recommendDirForItem(j.item);
        list.push('建议将' + j.item.name + '从' + j.dirName + '迁至【' + rec + '】方，' + j.item.tips);
      }
    });

    if (!judged.length) {
      list.push('先在图片模块标记物件并指定方位，即可获得针对每件物品的精准调整方案。');
    }
    list.push('神台、流水、挂画三类物件的方位每年随飞星变动，建议每年立春后参照「布局年度轮换」重新校准一次。');
    return list;
  }

  function recommendDirForItem(item) {
    // 在物件喜用方位中，选飞星最吉者
    var cands = item.like.length ? item.like : ['N', 'SE', 'E', 'SW'];
    var scored = cands.map(function (k) {
      var star = D.STARS[state.stars[k]];
      var score = (star.level === 'daji') ? 3 : (star.level === 'ji') ? 2 : (star.level === 'zhong') ? 1 : -1;
      return { key: k, score: score };
    }).sort(function (a, b) { return b.score - a.score; });
    return D.DIR_NAME[scored[0].key];
  }

  function buildReportMarkdown(meta, judged, conflicts, advices, spaceGroups) {
    var L = [];
    L.push('# 居家风水智能布局勘测报告');
    L.push('');
    L.push('- **流年：** ' + state.year + ' ' + meta.ganzhi + '（属' + meta.zodiac + '）');
    L.push('- **流年概要：** ' + meta.note);
    L.push('');
    L.push('## 一、物件方位吉凶判定');
    L.push('');
    if (!judged.length) {
      L.push('尚未为物件指定方位。');
    } else {
      spaceGroups.forEach(function (group) {
        L.push('### 空间：' + group.name);
        L.push('');
        group.items.forEach(function (j, i) {
          L.push((i + 1) + '. **' + j.item.name + '** · ' + j.dirName + ' · ' + j.conclusion);
          L.push('   - **飞星：** ' + j.star.fullName + '（' + j.star.title + '）');
          L.push('   - **建议：** ' + j.advice);
        });
        L.push('');
      });
    }
    L.push('');
    L.push('## 二、冲突与犯忌提示');
    L.push('');
    if (!conflicts.length) L.push('未检测到明显布局冲突。');
    else conflicts.forEach(function (c, i) { L.push((i + 1) + '. ' + c); });
    L.push('');
    L.push('## 三、针对性调整方案');
    L.push('');
    advices.forEach(function (a, i) { L.push((i + 1) + '. ' + a); });
    L.push('');
    L.push('## 四、完整民俗禁忌清单');
    L.push('');
    ['bedroom', 'offering', 'forbidden'].forEach(function (key) {
      var t = D.TABOOS[key];
      L.push('### ' + t.title);
      L.push('');
      t.list.forEach(function (item) { L.push('- ' + item); });
      L.push('');
    });
    L.push('---');
    L.push('');
    L.push('> ' + D.TEXTS.disclaimer);
    L.push('');
    L.push('*生成时间：' + new Date().toLocaleString('zh-CN') + '*');
    return L.join('\n');
  }

  /* ---------------------------------------------------------------------------
   * 【文本生成 API 接口点位】—— 可选：调用 LLM 对报告润色/扩写
   * async function generateReportByLLM(structuredData) {
   *   const res = await fetch('https://your-endpoint/v1/chat/completions', {
   *     method: 'POST',
   *     headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer <KEY>' },
   *     body: JSON.stringify({
   *       model: 'your-llm',
   *       messages: [
   *         { role: 'system', content: '你是资深居家风水顾问，结合流年飞星与民俗规则输出专业、克制、实用的布局建议。' },
   *         { role: 'user', content: JSON.stringify(structuredData) }
   *       ]
   *     })
   *   });
   *   const data = await res.json();
   *   return data.choices[0].message.content;
   * }
   * 在 generateReport() 中，可将本地 buildReport() 结果作为兜底，
   * 若 LLM 可用则用其返回内容替换 reportContent。
   * ------------------------------------------------------------------------ */

  function generateReport() {
    var missingSpaces = state.images.filter(function (img) { return !img.spaceKey; });
    if (missingSpaces.length) {
      toast('还有 ' + missingSpaces.length + ' 张照片未选择所属空间，请先在照片标题栏补充');
      switchModule('upload');
      return;
    }
    // 校验：已标记物件必须先指定方位（未定方位不允许生成）
    var missing = state.marks.filter(function (m) { return !m.dir; });
    if (missing.length) {
      toast('还有 ' + missing.length + ' 个物件未指定方位，请在「已标记物件」为其选择方位后再生成');
      switchModule('upload');
      renderMarkList();
      if (window.innerWidth < 1024) $('#markList').scrollIntoView({ behavior: 'smooth' });
      return;
    }

    var loading = $('#reportLoading');
    var content = $('#reportContent');
    // 显示加载动画
    loading.classList.remove('hidden');
    loading.classList.add('flex');
    content.style.display = 'none';

    // 模拟推演耗时，营造质感（真实接入 LLM 时替换为 await 请求）
    setTimeout(function () {
      var html = buildReport();
      content.innerHTML = html;
      loading.classList.add('hidden');
      loading.classList.remove('flex');
      content.style.display = 'block';
      content.classList.remove('fade-in'); void content.offsetWidth; content.classList.add('fade-in');
      toast('报告已生成');
      // 移动端生成后滚动到报告
      if (window.innerWidth < 1024) content.scrollIntoView({ behavior: 'smooth' });
    }, 1100);
  }

  /* ===========================================================================
   * 9. 复制 / 下载报告
   * ======================================================================== */
  function copyReport() {
    if (!state.lastReportMarkdown) { toast('请先生成报告'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(state.lastReportMarkdown).then(
        function () { toast('已复制 Markdown 到剪贴板'); },
        function () { fallbackCopy(); }
      );
    } else { fallbackCopy(); }
  }
  function fallbackCopy() {
    var ta = el('textarea');
    ta.value = state.lastReportMarkdown;
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('已复制到剪贴板'); }
    catch (e) { toast('复制失败，请手动选择'); }
    document.body.removeChild(ta);
  }
  function downloadReport() {
    if (!state.lastReportMarkdown) { toast('请先生成报告'); return; }
    var blob = new Blob([state.lastReportMarkdown], { type: 'text/markdown;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = el('a');
    a.href = url;
    a.download = '居家风水勘测报告_' + state.year + '.md';
    document.body.appendChild(a); a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast('Markdown 报告已下载');
  }

  /* ===========================================================================
   * 10. 静态文案注入
   * ======================================================================== */
  function injectTexts() {
    $('#aboutText').textContent = D.TEXTS.about;
    $('#disclaimer').textContent = D.TEXTS.disclaimer;
  }

  /* ===========================================================================
   * 11. 初始化
   * ======================================================================== */
  function init() {
    injectTexts();
    initMenu();
    initYearSelect();
    initUpload();
    initPalette();
    initCompass();
    initAISettings();

    renderYearAll();
    renderMarkList();
    renderDirAssign();

    $('#btnAIRecognize').addEventListener('click', recognizeImageByAI);
    $('#btnGenerate').addEventListener('click', generateReport);
    var btnGenPanel = $('#btnGeneratePanel');
    if (btnGenPanel) btnGenPanel.addEventListener('click', generateReport);
    $('#btnCopy').addEventListener('click', copyReport);
    $('#btnDownload').addEventListener('click', downloadReport);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
