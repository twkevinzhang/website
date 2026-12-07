const en = document.documentElement.lang === 'en';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const card = document.getElementById('bc');
const flip = document.getElementById('flip');
const [front, back] = card.querySelectorAll('.bc__face');
flip.addEventListener('click', () => {
  const on = card.classList.toggle('is-flipped');
  flip.setAttribute('aria-pressed', on);
  front.inert = on;
  back.inert = !on;
});

if (!calm && matchMedia('(hover: hover)').matches) {
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 12}deg`);
    card.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 12}deg`);
  });
  card.addEventListener('pointerleave', () => {
    card.style.removeProperty('--rx');
    card.style.removeProperty('--ry');
  });
}

if (!calm && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('js');
  const reveal = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      target.classList.add('in');
      reveal.unobserve(target);
    }
  }, { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.reveal').forEach((el) => reveal.observe(el));

  const count = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      count.unobserve(target);
      const end = Number(target.dataset.count);
      let start;
      const step = (t) => {
        start ??= t;
        const p = Math.min((t - start) / 1200, 1);
        target.textContent = Math.round(end * (1 - (1 - p) ** 3));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  });
  document.querySelectorAll('[data-count]').forEach((el) => count.observe(el));

  const line = document.querySelector('.timeline');
  const grow = () => {
    const r = line.getBoundingClientRect();
    line.style.setProperty('--grow', Math.max(0, Math.min(1, (innerHeight * 0.7 - r.top) / r.height)));
  };
  addEventListener('scroll', grow, { passive: true });
  grow();
}

const track = document.getElementById('track');
const slides = [...track.children];
const prev = document.getElementById('prev');
const next = document.getElementById('next');
const current = () => Math.round(track.scrollLeft / track.clientWidth);
const go = (i) => track.scrollTo({ left: i * track.clientWidth, behavior: calm ? 'auto' : 'smooth' });
const dots = slides.map((slide, i) => {
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.setAttribute('aria-label', slide.getAttribute('aria-label'));
  dot.addEventListener('click', () => go(i));
  document.getElementById('dots').append(dot);
  return dot;
});
const sync = () => {
  const now = current();
  dots.forEach((d, i) => d.setAttribute('aria-current', i === now));
  slides.forEach((s, i) => { s.inert = i !== now; });
  prev.disabled = now === 0;
  next.disabled = now === slides.length - 1;
};
prev.addEventListener('click', () => go(current() - 1));
next.addEventListener('click', () => go(current() + 1));
track.addEventListener('keydown', (e) => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!step) return;
  e.preventDefault();
  go(current() + step);
});
track.addEventListener('scroll', sync, { passive: true });
sync();

const deck = track.closest('.deck');
const full = document.getElementById('full');
const setFull = (on) => {
  const now = current();
  deck.classList.toggle('is-full', on);
  full.setAttribute('aria-pressed', on);
  full.textContent = on ? (en ? 'Exit full screen' : '離開全螢幕') : (en ? 'Full screen' : '全螢幕');
  requestAnimationFrame(() => track.scrollTo({ left: now * track.clientWidth, behavior: 'auto' }));
  if (on) track.focus({ preventScroll: true });
};
full.addEventListener('click', () => {
  const on = !deck.classList.contains('is-full');
  setFull(on);
  if (on) deck.requestFullscreen?.().catch(() => {});
  else if (document.fullscreenElement) document.exitFullscreen();
});
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && deck.classList.contains('is-full')) setFull(false);
});
// arrows and presenter remotes work anywhere while presenting
addEventListener('keydown', (e) => {
  if (!deck.classList.contains('is-full')) return;
  if (e.key === 'Escape') return full.click();
  const step = { ArrowLeft: -1, PageUp: -1, ArrowRight: 1, PageDown: 1 }[e.key];
  if (!step || e.defaultPrevented) return;
  e.preventDefault();
  go(current() + step);
});

// code behind each message, in diagram order (safe-swim-backend, ntsu-moe, ntsu-eg-platform)
const UML_CODE = {
  'web-alert.svg': [
    ['usecase/alert/impl.go:83', 'func (i *impl) PushAlert(ctx, input) (*ulid.ID, error) {\n  if !config.ValidPositionKey(input.Position) {\n    return nil, errors.New("ErrInvalidPosition")\n  }'],
    ['usecase/alert/impl.go:95', 'id, err := i.alertRepo.CreateAlert(ctx, model.Alert{\n  SerialNumber: serialNumber,\n  Position:     input.Position,\n  Level:        level,\n})'],
    ['usecase/alert/impl.go:106', 'publicImagePath, err := i.storage.PublicUpload(\n  ctx, file.ToFile(*input.Picture))'],
    ['usecase/alert/impl.go:106', en ? '// Cloud Storage returns a public URL so LINE can read the image\npublicImagePath' : '// Cloud Storage 回傳公開網址，LINE 才讀得到圖片\npublicImagePath'],
    ['usecase/alert/impl.go:111', 'i.broadcaster.Image(publicImagePath)'],
    ['usecase/alert/impl.go:116', en ? 'i.broadcaster.Message(fmt.Sprintf(\n  "安心泳系統於 %v 偵測異常\\n泳池名稱： %v…",\n  time, poolName, level))' : 'i.broadcaster.Message(fmt.Sprintf(\n  "安心泳系統於 %v 偵測異常\\n泳池名稱： %v…",\n  時間, 泳池名稱, level))'],
    ['usecase/alert/impl.go:125', 'return id, nil'],
  ],
  'web-health.svg': [
    ['usecase/connection_event/impl.go:96', 'for _, address := range config.Addresses() {\n  wg.Add(1)\n  go func(address url.URL) {\n    desc, res, err := client.Describe(address.ToGortsplibURL())'],
    ['usecase/connection_event/impl.go:86', 'for res := range resChan {\n  if res.Error == nil {\n    i.writeSucceedToDB(ctx, res)'],
    ['usecase/connection_event/impl.go:87', '    i.closeDBRepairReports(ctx, res)\n// → repairReportUseCase.CloseRepairReports(ctx, []url.URL{res.Address})'],
    ['usecase/connection_event/impl.go:89', '  } else {\n    i.writeFailedToDB(ctx, res) // Status: Disconnected, Message: err'],
  ],
  'web-tag.svg': [
    ['pins-table.vue:268', "emits('playVideo', fromElementUiDate(row.at))"],
    ['youtube-player.vue:8', '`https://youtube.com/embed/${clipId}?start=${startSec}`'],
    ['[videoId].edit.vue:138', 'async function saveClick() {'],
    ['src/api/video/index.ts:129', 'mutation putVideo($groupId: Uint!, $id: Uint!, $input: VideoInput!)'],
    ['usecase/video/impl.go:147', 'i.rbacService.CanDo(by, groupId,\n  rbac.ResourceVideo, videoId, rbac.ActionUpdate)'],
    ['repository/video/mysql/mysql.go:260', 'm.db.Where("video_id = ?", videoId).Delete(model.Pin{})'],
    ['repository/video/mysql/mysql.go:264', 'm.db.Create(&newPins)'],
  ],
  'web-apply.svg': [
    ['use_case/video/impl.go:52', 'func (i *impl) ListVideos(ctx, by, param)'],
    ['use_case/video/impl.go:89', 'i.rbacService.ListActionsForUserByResourceIds(\n  by, groupId, rbac.ResourceVideo, videoIds...)'],
    ['use_case/video/impl.go:104', 'if readable != usecase.Approved {\n  v.Source = ""\n}'],
    ['use_case/application/impl.go:34', 'func (i impl) CreateApplication(ctx, by, groupId, videoId, action, from)'],
    ['use_case/application/impl.go:45', 'func (i impl) ApproveApplication(ctx, by, formId)'],
    ['use_case/application/impl.go:70', 'i.rbacService.GrantPermissionsToUser(\n  app.RequestByUid, …, app.RequestAction)'],
    ['use_case/application/impl.go:83', 'return nil'],
  ],
  'web-sync.svg': [
    ['sync/src/sync/sync-orders.ts:34', 'const orderItems = await dbUtility.scan({\n  TableName: process.env.ORDER_ITEM_TABLE_NAME,\n});'],
    ['sync/src/sync/sync-orders.ts:41', 'for (const orderItemsChunk of chunk(orderItems, 800)) {'],
    ['sync/src/sync/sync-orders.ts:43', 'await sapRepository.getSaleOrder(\n  orderItemsChunk.map(({ orderId, gmcSku }) =>\n    ({ orderId, gmcSku })));'],
    ['sync/src/clients/SapClient.ts', 'unmadeQuantity: item.unmade_quantity,\nstockQuantity: item.stock_quantity,\nshippingQuantity: item.shipping_quantity,'],
    ['sync/src/sync/sync-orders.ts:122', 'await dbUtility.transactWrite(orderItemsTransactions);'],
  ],
  'web-ship.svg': [
    ['check-update-shipping-date-by-xlsx/app.ts:43', '// POST /admin/orders/xlsx/shipping-date/check\nexport async function handler(event) {'],
    ['check-update-shipping-date-by-xlsx/app.ts:73', "if (!validator.validHeaders()) {\n  return response.error('Header format does not match.', 400);\n}"],
    ['check-update-shipping-date-by-xlsx/app.ts:108', "await dbUtility.flatQueries(orderItems.map(…\n  IndexName: 'query-by-orderId-and-gmcSku'"],
    ['check-update-shipping-date-by-xlsx/app.ts:134', 'return response.json({ orders: orderItems });'],
    ['update-shipping-date-by-xlsx/app.ts:22', '// PUT /admin/orders/xlsx/shipping-date\nexport async function handler(event) {'],
    ['update-shipping-date-by-xlsx/app.ts:108', 'await dbUtility.transactWrite(transactWriteOrderItem);\n// SET #shippingDate = :shippingDate'],
  ],
};

// sequence diagrams: point at (or tap) a participant to light up the messages it takes part in
document.querySelectorAll('.uml img').forEach(async (img) => {
  let svg;
  try {
    const res = await fetch(img.src);
    if (!res.ok) return;
    svg = new DOMParser().parseFromString(await res.text(), 'image/svg+xml').documentElement;
  } catch { return; }
  if (svg.nodeName !== 'svg') return;
  svg.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  ['style', 'preserveAspectRatio'].forEach((a) => svg.removeAttribute(a));
  svg.setAttribute('role', 'group');
  svg.setAttribute('aria-label', img.alt);
  const fig = img.closest('figure');
  const heads = [...svg.querySelectorAll('.participant-head')];
  const messages = [...svg.querySelectorAll('.message')];
  const ends = (m) => [m.getAttribute('data-entity-1'), m.getAttribute('data-entity-2')];
  let pinned = null;
  const light = (uid) => {
    const on = new Set(uid ? [uid] : []);
    messages.forEach((m) => {
      const hit = !!uid && ends(m).includes(uid);
      m.classList.toggle('is-on', hit);
      if (hit) ends(m).forEach((e) => on.add(e));
    });
    svg.querySelectorAll('[data-entity-uid]').forEach((n) => n.classList.toggle('is-on', on.has(n.dataset.entityUid)));
    fig.classList.toggle('is-focus', !!uid);
  };
  heads.forEach((h) => {
    const uid = h.dataset.entityUid;
    h.setAttribute('tabindex', '0');
    h.setAttribute('role', 'button');
    h.setAttribute('aria-pressed', 'false');
    h.setAttribute('aria-label', h.textContent.trim());
    h.addEventListener('pointerenter', () => light(uid));
    h.addEventListener('focus', () => light(uid));
    h.addEventListener('blur', () => light(pinned));
    const toggle = () => {
      pinned = pinned === uid ? null : uid;
      heads.forEach((x) => x.setAttribute('aria-pressed', x === h && pinned === uid));
      light(pinned ?? uid);
    };
    h.addEventListener('click', toggle);
    h.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
  });
  const code = UML_CODE[img.src.split('/').pop()] || [];
  const tip = document.createElement('div');
  tip.className = 'uml__tip';
  tip.id = `tip-${img.src.split('/').pop().replace('.svg', '')}`;
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  let cur = null, playing = false, timer = null;
  const showMsg = (m, i) => {
    cur = m;
    const [where, src] = code[i];
    tip.replaceChildren(Object.assign(document.createElement('p'), { textContent: where }), Object.assign(document.createElement('pre'), { textContent: src }));
    tip.hidden = false;
    const box = fig.getBoundingClientRect(), r = m.getBoundingClientRect();
    const left = r.left - box.left + fig.scrollLeft;
    const minL = fig.scrollLeft + 8, maxL = fig.scrollLeft + fig.clientWidth - tip.offsetWidth - 8;
    tip.style.left = `${Math.max(minL, Math.min(left, maxL))}px`;
    const below = r.bottom - box.top + 6;
    tip.style.top = `${below + tip.offsetHeight > fig.clientHeight ? r.top - box.top - tip.offsetHeight - 6 : below}px`;
    messages.forEach((x) => x.classList.toggle('is-on', x === m));
    svg.querySelectorAll('[data-entity-uid]').forEach((n) => n.classList.toggle('is-on', ends(m).includes(n.dataset.entityUid)));
    fig.classList.add('is-focus');
  };
  const hideMsg = () => { if (playing) return; cur = null; tip.hidden = true; light(pinned); };
  const order = [...messages].sort((a, b) => a.dataset.sourceLine - b.dataset.sourceLine).filter((_, i) => code[i]);
  order.forEach((m, i) => {
    m.setAttribute('tabindex', '0');
    m.setAttribute('aria-describedby', tip.id);
    m.addEventListener('pointerenter', (e) => !playing && e.pointerType !== 'touch' && showMsg(m, i));
    m.addEventListener('focus', () => !playing && showMsg(m, i));
    m.addEventListener('blur', hideMsg);
    m.addEventListener('click', (e) => {
      if (playing) stop();
      if (e.pointerType === 'mouse' || cur !== m) showMsg(m, i); else hideMsg();
    });
  });
  svg.addEventListener('pointerleave', hideMsg);
  // replay the request one message at a time, with its code
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'uml__play';
  const idle = () => { btn.textContent = en ? '▶ Play' : '▶ 播放'; btn.setAttribute('aria-pressed', 'false'); };
  const stop = () => { clearTimeout(timer); playing = false; idle(); hideMsg(); };
  const step = (k) => {
    if (k === order.length) { timer = setTimeout(stop, 1800); return; }
    btn.textContent = `■ ${k + 1}/${order.length}`;
    order[k].scrollIntoView?.({ block: 'nearest', inline: 'center' });
    showMsg(order[k], k);
    timer = setTimeout(() => step(k + 1), 1800);
  };
  btn.addEventListener('click', () => {
    if (playing) return stop();
    playing = true;
    btn.setAttribute('aria-pressed', 'true');
    step(0);
  });
  idle();
  btn.setAttribute('aria-label', `${en ? 'Play step by step: ' : '逐步播放'}${fig.querySelector('figcaption').firstChild.textContent}`);
  fig.querySelector('figcaption').append(btn);
  img.replaceWith(svg);
  fig.append(tip);
});
