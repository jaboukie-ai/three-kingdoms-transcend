/* ==========================================================================
 * mapview.js —— 大地图画面层（DOM / Canvas 绘制）
 * 职责：投影 57 据点与 82 道路到神州舆图底图上，画商队与玩家标记，
 * 状态条、据点卡、商贸/挖掘面板、结果卡。规则全在 worldmap.js，这里不自创数值。
 * ========================================================================== */
(function (root) {
  'use strict';
  var SG = (root.SG = root.SG || {});

  var FRAME_W = 1260, FRAME_H = 1140;
  var BASE_W = 2048, BASE_H = 1365;
  var COVER_SCALE = BASE_H / FRAME_H;              // 1.1974
  var COVER_OX = (FRAME_W - BASE_W / COVER_SCALE) / 2; // -225.2
  var IMG_SRC = 'assets/maps/shenzhou-landscape.jpg';

  var cur = null; // { wm, pack, engine, onResult, els, img, raf }

  function esc(s) { return String(s == null ? '' : s); }
  function num(wm, k, fb) { return wm.num ? wm.num(k, fb || 0) : (fb || 0); }

  function itemName(pack, id) {
    if (id === 'grain') return '粮草';
    try {
      var it = pack && pack.items && pack.items.get ? pack.items.get(id) : null;
      if (it && it.name) return it.name;
    } catch (e) { /* fall through */ }
    return id;
  }

  function project(node, proj) {
    var p = proj || { lon0: 101.5, lat0: 42.2, k: 65.88, cos: 0.832 };
    var fx = (node.lon - p.lon0) * p.k * p.cos;
    var fy = (p.lat0 - node.lat) * p.k;
    return { x: fx * COVER_SCALE + COVER_OX, y: fy * COVER_SCALE };
  }

  function open(args) {
    var wm = args.wm, pack = args.pack, engine = args.engine || null,
      onResult = args.onResult || function () {};
    var data = wm.data, proj = data.projection;
    var rootEl = document.getElementById('worldmap');
    if (!rootEl) return;
    close(true);
    cur = { wm: wm, pack: pack, engine: engine, onResult: onResult, selNode: wm.mapState().node, pendingTravel: null, img: null, raf: null };
    rootEl.hidden = false;

    var nodesMap = new Map();
    data.nodes.forEach(function (n) { nodesMap.set(n.id, n); });

    var img = new Image();
    img.src = IMG_SRC;
    cur.img = img;

    function framePoint(pt, canvas) {
      return { x: pt.x * (canvas.width / FRAME_W), y: pt.y * (canvas.height / FRAME_H) };
    }

    function dispPoint(node, canvas) {
      return framePoint(project(node, proj), canvas);
    }

    function draw() {
      if (!document.getElementById('worldmap')) return;
      var canvas = document.getElementById('map-canvas');
      if (!canvas) return;
      var box = canvas.parentElement.getBoundingClientRect();
      var W = Math.max(300, Math.round(box.width)), H = Math.max(300, Math.round(box.height));
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      var ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#e8d6b4'; ctx.fillRect(0, 0, W, H);
      if (img.complete && img.naturalWidth) {
        var sc = Math.max(W / img.naturalWidth, H / img.naturalHeight);
        var iw = img.naturalWidth * sc, ih = img.naturalHeight * sc;
        ctx.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih);
      }
      var here = wm.mapState().node;
      var dests = wm.destinations().map(function (d) { return d.id; });
      // roads
      data.roads.forEach(function (r) {
        var a = nodesMap.get(r.a), b = nodesMap.get(r.b); if (!a || !b) return;
        var pa = dispPoint(a, canvas), pb = dispPoint(b, canvas);
        var active = (r.a === here && dests.indexOf(r.b) >= 0) || (r.b === here && dests.indexOf(r.a) >= 0);
        ctx.strokeStyle = active ? 'rgba(142,42,32,0.85)' : 'rgba(74,54,36,0.45)';
        ctx.lineWidth = active ? 2.4 : 1.2;
        ctx.setLineDash(r.road === 'water' ? [6, 4] : r.road === 'plank' ? [2, 3] : []);
        ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
      });
      ctx.setLineDash([]);
      // nodes
      data.nodes.forEach(function (n) {
        var st = wm.nodeState(n.id); if (!st) return;
        if (st.type === 'site' && !st.revealed) return;
        var p = dispPoint(n, canvas);
        var isHere = n.id === here, isSel = n.id === cur.selNode, canGo = dests.indexOf(n.id) >= 0;
        var s = n.size === 3 ? 13 : n.size === 2 ? 11 : 9;
        ctx.beginPath();
        if (st.type === 'city') { ctx.rect(p.x - s / 2, p.y - s / 2, s, s); }
        else if (st.type === 'fort') { ctx.moveTo(p.x, p.y - s / 2); ctx.lineTo(p.x + s / 2, p.y + s / 2); ctx.lineTo(p.x - s / 2, p.y + s / 2); ctx.closePath(); }
        else if (st.type === 'manor') { ctx.arc(p.x, p.y, s / 2, 0, 7); }
        else { ctx.moveTo(p.x, p.y - s / 2); ctx.lineTo(p.x + s / 2, p.y); ctx.lineTo(p.x, p.y + s / 2); ctx.lineTo(p.x - s / 2, p.y); ctx.closePath(); }
        ctx.fillStyle = st.owner === 'player' || st.owned ? '#b98b45' : canGo ? '#8e2a20' : '#4a3624';
        ctx.fill();
        ctx.strokeStyle = 'rgba(251,245,231,0.9)'; ctx.lineWidth = 1.2; ctx.stroke();
        if (isHere || isSel) {
          ctx.beginPath(); ctx.arc(p.x, p.y, s + 6, 0, 7);
          ctx.strokeStyle = isHere ? '#b98b45' : '#8e2a20'; ctx.lineWidth = isHere ? 2.5 : 1.8; ctx.stroke();
        }
        ctx.font = 'bold 12px serif'; ctx.fillStyle = '#2a1f16';
        ctx.strokeStyle = 'rgba(251,245,231,0.85)'; ctx.lineWidth = 3;
        ctx.strokeText(n.name, p.x + s / 2 + 3, p.y + 4);
        ctx.fillText(n.name, p.x + s / 2 + 3, p.y + 4);
      });
      // caravans
      (wm.mapState().caravans || []).forEach(function (c) {
        var n = nodesMap.get(c.pos); if (!n) return;
        var p = dispPoint(n, canvas);
        ctx.beginPath(); ctx.arc(p.x - 10, p.y - 10, 5, 0, 7);
        ctx.fillStyle = '#d9b26a'; ctx.fill(); ctx.strokeStyle = '#2a1f16'; ctx.lineWidth = 1; ctx.stroke();
      });
      // player token triangle above current node
      var hn = nodesMap.get(here);
      if (hn) {
        var hp = dispPoint(hn, canvas);
        ctx.beginPath(); ctx.moveTo(hp.x, hp.y - 22); ctx.lineTo(hp.x - 7, hp.y - 32); ctx.lineTo(hp.x + 7, hp.y - 32); ctx.closePath();
        ctx.fillStyle = '#8e2a20'; ctx.fill();
      }
    }

    function notify(text) { if (cur) cur.onResult({ title: '', lines: [text], kind: 'notice' }); }

    function renderStatus() {
      var st = wm.state, v = st.vars || {};
      var set = function (id, val) { var el = document.getElementById(id); if (el) el.textContent = val; };
      set('map-stat-hp', '血 ' + Math.round(num(wm, 'hp', 0)));
      set('map-stat-prestige', '望 ' + Math.round(num(wm, 'prestige', 0)));
      set('map-stat-infamy', '恶 ' + Math.round(num(wm, 'infamy', 0)));
      set('map-stat-troops', '兵 ' + Math.round(num(wm, 'troops', 0)));
      set('map-stat-prov', '粮 ' + Math.round(num(wm, 'provisions', 0)));
      set('map-stat-gold', '钱 ' + Math.round(num(wm, 'gold', 0)));
      set('map-stat-time', SG.timeLabel ? SG.timeLabel(st) : '');
    }

    function renderCard() {
      var card = document.getElementById('map-node-card'); if (!card) return;
      var st = wm.nodeState(cur.selNode);
      if (!st) { card.innerHTML = ''; return; }
      var isHere = cur.selNode === wm.mapState().node;
      var dest = isHere ? null : wm.destinations().find(function (d) { return d.id === cur.selNode; });
      var head = '<div class="map-node__head"><span class="map-node__name">' + esc(st.name) + '</span><span class="map-node__type">'
        + esc(st.type === 'city' ? '城' : st.type === 'manor' ? '庄' : st.type === 'fort' ? '寨' : '名胜')
        + (st.province ? ' · ' + esc(st.province) : '') + '</span></div>';
      var meta = '';
      if (st.type === 'city') meta = '守军 ' + (st.garrison || 0) + (st.owner === 'player' ? ' · 已归附' : '');
      if (st.type === 'fort') meta = '威胁 ' + (st.threat || 1) + (st.owned ? ' · 已归附' : '');
      if (st.type === 'site') meta = st.dug ? '已挖过' : '可挖掘';
      if (st.desc) meta += (meta ? ' · ' : '') + st.desc;
      var html = head + (meta ? '<div class="map-node__meta">' + esc(meta) + '</div>' : '');
      var acts = isHere ? wm.actionsAt(cur.selNode) : [];
      html += '<div class="map-node__actions">';
      if (isHere) {
        acts.forEach(function (a) {
          html += '<button type="button" class="btn btn--small map-act" data-act="' + esc(a.id) + '" data-caravan="' + esc(a.caravan || '') + '"'
            + (a.disabled ? ' disabled' : '') + '>' + esc(a.label) + (a.hint ? '<small>' + esc(a.hint) + '</small>' : '') + '</button>';
        });
      } else if (dest) {
        html += '<button type="button" class="btn btn--small btn--primary" data-travel="0">往路 ' + esc(dest.roadName) + ' · ' + dest.li + ' 里 · ' + dest.hours + ' 时辰</button>';
        html += '<button type="button" class="btn btn--small" data-travel="1">急行军</button>';
      } else {
        html += '<span class="map-node__hint">尚无直通道路，先到相邻据点再转。</span>';
      }
      html += '</div>';
      card.innerHTML = html;
      card.querySelectorAll('.map-act').forEach(function (btn) {
        btn.addEventListener('click', function () { doAction(btn.getAttribute('data-act'), btn.getAttribute('data-caravan')); });
      });
      card.querySelectorAll('[data-travel]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var r = wm.travel(cur.selNode, { forced: btn.getAttribute('data-travel') === '1' });
          if (r && !r.ok) notify(r.reason || '走不了'); else { cur.selNode = wm.mapState().node; refresh(); }
        });
      });
    }

    function refresh() {
      if (!cur) return;
      draw(); renderStatus(); renderCard();
    }

    function doAction(id, caravan) {
      var r = null;
      switch (id) {
        case 'rest': r = wm.rest(); break;
        case 'heal': r = wm.heal(); break;
        case 'recruit': r = wm.recruit(); break;
        case 'scout': r = wm.scout(); break;
        case 'dig': r = wm.dig(cur.selNode); break;
        case 'attack': r = wm.attack(cur.selNode); break;
        case 'suppress': r = wm.suppress(cur.selNode); break;
        case 'pacify': r = wm.pacify(cur.selNode); break;
        case 'manor_support': r = wm.manorSupport(cur.selNode); break;
        case 'escort': r = wm.escort(caravan); break;
        case 'raid': r = wm.raid(caravan); break;
        case 'market': showMarket(); return;
        default: return;
      }
      if (r && r.ok) {
        if (r.text && !r.result) notify(r.text);
        refresh();
      } else if (r) notify(r.reason || '做不到');
      else refresh();
      if (r && r.dead) showDeadCard(r.result);
    }

    function showDeadCard(result) {
      var t = result && result.title ? result.title : '倒下了';
      notify(t + '：血条已空。读档可回到此前。');
    }

    function showMarket() {
      var panel = document.getElementById('map-market'); if (!panel) return;
      var list = wm.productsOf(cur.selNode);
      var html = '<h3>集市 · ' + esc((wm.nodeState(cur.selNode) || {}).name || '') + '</h3>';
      if (!list.length) html += '<p>此地没有货物。</p>';
      list.forEach(function (e, i) {
        var hold = wm.stockOf ? wm.stockOf(e.item) : 0;
        html += '<div class="map-row"><span>' + esc(itemName(pack, e.item)) + '（存 ' + e.stock + ' · 持 ' + hold + '）</span>'
          + '<button type="button" class="btn btn--small" data-mi="' + i + '" data-mb="1">买 ' + wm.priceBuy(e) + '</button>'
          + '<button type="button" class="btn btn--small" data-mi="' + i + '" data-mb="0">卖 ' + wm.priceSell(e) + '</button></div>';
      });
      html += '<button type="button" class="btn btn--small btn--ghost" id="map-market-close">关闭</button>';
      panel.innerHTML = html; panel.hidden = false;
      panel.querySelectorAll('[data-mi]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var e = list[Number(btn.getAttribute('data-mi'))];
          var buy = btn.getAttribute('data-mb') === '1';
          var qty = buy ? Math.min(e.stock, Math.max(1, Math.floor(num(wm, 'gold', 0) / Math.max(1, wm.priceBuy(e))))) : wm.stockOf(e.item);
          if (buy && qty > 20) qty = 20;
          var r = wm.trade(cur.selNode, e.item, Math.max(1, qty), buy);
          if (r && r.ok) { notify(r.text); showMarket(); renderStatus(); } else notify(r && r.reason ? r.reason : '交易不成');
        });
      });
      var c = document.getElementById('map-market-close');
      if (c) c.addEventListener('click', function () { panel.hidden = true; });
    }

    function onTap(e) {
      var canvas = document.getElementById('map-canvas'); if (!canvas) return;
      var rect = canvas.getBoundingClientRect();
      var x = e.clientX - rect.left, y = e.clientY - rect.top;
      var best = null, bestD = 44;
      data.nodes.forEach(function (n) {
        var st = wm.nodeState(n.id);
        if (st && st.type === 'site' && !st.revealed) return;
        var p = dispPoint(n, canvas);
        var d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) { bestD = d; best = n.id; }
      });
      if (best) { cur.selNode = best; refresh(); }
    }

    var canvasEl = document.getElementById('map-canvas');
    if (canvasEl) canvasEl.addEventListener('click', onTap);
    var mk = document.getElementById('map-market');
    if (mk) mk.hidden = true;

    function loop() { draw(); cur.raf = requestAnimationFrame(loop); }
    img.onload = function () { draw(); };
    refresh();
    cur.raf = requestAnimationFrame(loop);

    var resize = function () { draw(); };
    rootEl._mapResize = resize;
    root.addEventListener('resize', resize);
  }

  function close(keep) {
    var rootEl = document.getElementById('worldmap');
    if (cur && rootEl && rootEl._mapResize) root.removeEventListener('resize', rootEl._mapResize);
    if (cur && cur.raf) cancelAnimationFrame(cur.raf);
    cur = null;
    if (rootEl && !keep) rootEl.hidden = true;
  }

  SG.WorldMapView = { open: open, close: close, get openState() { return !!cur; } };
})(typeof globalThis !== 'undefined' ? globalThis : this);
