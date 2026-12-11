/**
 * The Arcade — the front door. A marquee, the player's loot, one huge
 * PLAY button, and six worlds of levels (one level per technique).
 */
import { el } from '../engine/util.js';
import { levelOf, listProfiles } from '../engine/state.js';
import { SUTRAS, getSutra, isSubSutra } from '../data/sutras.js';
import { avatarSVG, defaultAvatar } from '../ui/avatars.js';
import {
  arcadeOf, levelRec, isOpen, nextLevel, totalStars, realmList, ORDERED,
  cardList, cardState, chestReady, openChest, POWERS, buyPower, rushBest, rushPool,
} from './store.js';
import { burst, ring, coinShower, confetti, centerOf, callout } from './fx.js';
import * as S from './sfx.js';

const put = (node, ...kids) => { node.replaceChildren(...kids.flat().filter(k => k !== null && k !== undefined && k !== false)); return node; };
const go = (h) => { location.hash = h; };
const idxOf = (tid) => ORDERED.findIndex(t => t.id === tid) + 1;

function marquee() {
  const word = (w, cls) => el('span', { class: `mq-word ${cls}` }, ...[...w].map((ch, i) => el('span', { class: 'mq-ch', style: `animation-delay:${i * 0.07}s` }, ch)));
  const bulbs = (n) => el('div', { class: 'mq-bulbs' }, ...Array.from({ length: n }, (_, i) => el('i', { style: `animation-delay:${(i % 4) * 0.18}s` })));
  const items = SUTRAS.map(s => `<span class="tk-d">${s.deva}</span><span class="tk-i">${s.iast}</span><span class="tk-sep">✦</span>`).join('');
  return el('div', { class: 'mq' },
    bulbs(24),
    el('div', { class: 'mq-inner' },
      el('div', { class: 'mq-top' }, 'ANAADI · GAṆITA LOKA'),
      el('div', { class: 'mq-title' }, word('VEDIC', 'w1'), word('SUPER', 'w2'), word('MATH', 'w3')),
      el('div', { class: 'mq-sub' }, el('span', {}, '★'), ' A R C A D E ', el('span', {}, '★'))),
    el('div', { class: 'mq-ticker', 'aria-hidden': 'true' }, el('div', { class: 'mq-track', html: items + items })),
    bulbs(24));
}

export function mountArcade(container, { profile }) {
  const A = arcadeOf(profile);
  const lv = levelOf(profile);
  const stars = totalStars(profile);
  const cards = cardList();
  const owned = cards.filter(c => cardState(profile, c.key)).length;
  const next = nextLevel(profile);
  const nr = levelRec(profile, next.id);

  const coinEl = el('b', { 'data-coins': '1' }, (A.coins || 0).toLocaleString());
  const loot = el('div', { class: 'ax-loot' },
    el('div', { class: 'ax-me' },
      el('span', { class: 'ax-me-av', html: avatarSVG(profile.avatar ?? defaultAvatar(profile.name), 46) }),
      el('div', {}, el('div', { class: 'ax-me-name' }, profile.name), el('div', { class: 'ax-me-lv' }, `LV ${lv.idx} · ${lv.title}`))),
    el('div', { class: 'ax-loot-items' },
      el('button', { class: 'ax-loot-i coin', onclick: () => shop() }, el('span', { class: 'ax-coin-ico' }), coinEl, el('small', {}, 'coins')),
      el('div', { class: 'ax-loot-i star' }, el('span', {}, '★'), el('b', {}, `${stars}`), el('small', {}, `/ ${ORDERED.length * 3}`)),
      el('button', { class: 'ax-loot-i card', onclick: () => go('#/arcade/cards') }, el('span', {}, '🂠'), el('b', {}, `${owned}`), el('small', {}, `/ ${cards.length} cards`))));

  const s = next.sutraId ? getSutra(next.sutraId) : null;
  const playBtn = el('button', { class: 'ax-play-btn', style: `--tc:${next.color};`, onclick: () => go(`#/arcade/play/${next.id}`) },
    el('span', { class: 'ax-play-label' }, nr.stars ? 'IMPROVE' : 'PLAY'),
    el('span', { class: 'ax-play-lvl' }, `LEVEL ${idxOf(next.id)} · ${next.title}`),
    s ? el('span', { class: 'ax-play-sutra' }, s.iast) : null);

  const chestOn = chestReady(profile);
  const pool = rushPool(profile);
  const rushOpen = ORDERED.filter(t => levelRec(profile, t.id).stars > 0).length >= 2;
  const tiles = el('div', { class: 'ax-tiles' },
    el('button', { class: `ax-tile chest ${chestOn ? 'ready' : ''}`, onclick: () => chest() },
      el('span', { class: 'ax-tile-art chest-art' }, chestOn ? '🎁' : '📦'),
      el('b', {}, 'Daily chest'), el('small', {}, chestOn ? 'Ready! Tap to open' : 'Opened · back tomorrow')),
    el('button', { class: `ax-tile rush ${rushOpen ? '' : 'locked'}`, onclick: () => rushOpen ? go('#/arcade/rush') : callout('CLEAR 2 LEVELS', { cls: 'bad small', ms: 1000 }) },
      el('span', { class: 'ax-tile-art' }, '⚡'),
      el('b', {}, 'Saṅgama Rush'), el('small', {}, rushOpen ? `Endless · best ${rushBest(profile).toLocaleString()}` : 'Clear 2 levels to unlock')),
    el('button', { class: 'ax-tile cards', onclick: () => go('#/arcade/cards') },
      el('span', { class: 'ax-tile-art' }, '🃏'),
      el('b', {}, 'Sūtra cards'), el('small', {}, `${owned} of ${cards.length} collected`)),
    el('button', { class: 'ax-tile shop', onclick: () => shop() },
      el('span', { class: 'ax-tile-art' }, '🛒'),
      el('b', {}, 'Power-ups'), el('small', {}, POWERS.map(p => `${p.glyph}${A.power[p.id] || 0}`).join('  '))));

  const worlds = el('div', { class: 'ax-worlds' }, ...realmList().map(r => world(r)));

  function world(r) {
    const got = r.techniques.reduce((s2, t) => s2 + levelRec(profile, t.id).stars, 0);
    const max = r.techniques.length * 3;
    const anyOpen = r.techniques.some(t => isOpen(profile, t.id));
    return el('section', { class: `ax-world w${r.n} ${anyOpen ? '' : 'locked'}` },
      el('header', { class: 'ax-world-head' },
        el('span', { class: 'ax-world-n' }, `WORLD ${r.n}`),
        el('h2', {}, r.name, el('span', { class: 'ax-world-sk' }, r.sk)),
        el('span', { class: 'ax-world-stars' }, `★ ${got}/${max}`)),
      el('div', { class: 'ax-levels' }, ...r.techniques.map((t, i) => node(t, i))));
  }
  function node(t, i) {
    const rec = levelRec(profile, t.id);
    const open = isOpen(profile, t.id);
    const isNext = t.id === next.id;
    return el('button', {
      class: `ax-node ${open ? '' : 'locked'} ${isNext ? 'next' : ''} ${rec.stars === 3 ? 'perfect' : ''}`,
      style: `--tc:${t.color};--i:${i};`,
      onclick: (e) => open ? levelSheet(t) : lockedNudge(e.currentTarget, t),
      'aria-label': `Level ${idxOf(t.id)} ${t.title}${open ? '' : ' (locked)'}`,
    },
      el('span', { class: 'ax-node-disc' }, open ? String(idxOf(t.id)) : '🔒', rec.hard ? el('span', { class: 'ax-crown' }, '♛') : null),
      el('span', { class: 'ax-node-stars' }, ...[0, 1, 2].map(k => el('i', { class: k < rec.stars ? 'on' : '' }, '★'))),
      el('span', { class: 'ax-node-title' }, t.title),
      isNext ? el('span', { class: 'ax-node-here' }, 'NEXT') : null);
  }
  function lockedNudge(n, t) {
    n.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 260 });
    S.sfxMiss();
    const prev = ORDERED[idxOf(t.id) - 2];
    callout('LOCKED', { cls: 'bad small', sub: prev ? `clear “${prev.title}” — or finish its lesson in Learn` : '', ms: 1500 });
  }

  /* ---------- sheets ---------- */
  function sheet(...kids) {
    const ov = el('div', { class: 'ax-overlay light', onclick: (e) => { if (e.target === ov) close(); } });
    const close = () => { ov.classList.add('out'); setTimeout(() => ov.remove(), 180); window.removeEventListener('keydown', esc); };
    const esc = (e) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', esc);
    ov.append(el('div', { class: 'ax-sheet pop' }, el('button', { class: 'ax-sheet-x', 'aria-label': 'close', onclick: close }, '✕'), ...kids));
    document.body.append(ov);
    return { ov, close };
  }
  function levelSheet(t) {
    S.sfxBlip();
    const rec = levelRec(profile, t.id);
    const st = t.sutraId ? getSutra(t.sutraId) : null;
    sheet(
      el('div', { class: 'ax-ls-head', style: `--tc:${t.color}` },
        el('div', { class: 'ax-ls-n' }, `LEVEL ${idxOf(t.id)}`),
        el('h2', {}, t.title),
        el('div', { class: 'ax-ls-stars' }, ...[0, 1, 2].map(k => el('i', { class: k < rec.stars ? 'on' : '' }, '★')))),
      st ? el('div', { class: 'ax-ls-sutra' },
        el('div', { class: 'ax-ls-kind' }, isSubSutra(t.sutraId) ? 'Sub-sūtra' : 'Sūtra'),
        el('div', { class: 'ax-deva' }, st.deva), el('div', { class: 'ax-iast' }, st.iast), el('div', { class: 'ax-meaning' }, `“${st.meaning}”`))
        : el('div', { class: 'ax-ls-sutra' }, el('div', { class: 'ax-ls-kind' }, 'Abhyāsa · supporting skill'), el('div', { class: 'ax-meaning' }, t.subtitle || '')),
      el('div', { class: 'ax-ls-meta' },
        el('div', {}, el('b', {}, rec.best ? rec.best.toLocaleString() : '—'), el('span', {}, 'high score')),
        el('div', {}, el('b', {}, String(rec.plays || 0)), el('span', {}, 'plays')),
        el('div', {}, el('b', {}, rec.stars === 3 ? (rec.hard ? '♛' : 'open') : '★★★'), el('span', {}, rec.stars === 3 ? 'hard mode' : 'for hard mode'))),
      el('ul', { class: 'ax-ls-how' },
        el('li', {}, el('b', {}, '★'), ' Untie the boss'),
        el('li', {}, el('b', {}, '★★'), ' …losing at most one heart'),
        el('li', {}, el('b', {}, '★★★'), ' …flawless, 85%+ accuracy')),
      el('div', { class: 'ax-btns' },
        el('button', { class: 'ax-btn go big pulse', onclick: () => { document.querySelectorAll('.ax-overlay').forEach(o => o.remove()); go(`#/arcade/play/${t.id}`); } }, '▶ PLAY'),
        rec.stars === 3 ? el('button', { class: 'ax-btn hard', onclick: () => { document.querySelectorAll('.ax-overlay').forEach(o => o.remove()); go(`#/arcade/play/${t.id}/hard`); } }, '♛ HARD') : null,
        el('button', { class: 'ax-btn', onclick: () => { document.querySelectorAll('.ax-overlay').forEach(o => o.remove()); go(`#/t/${t.id}/learn`); } }, 'Lesson')));
  }

  function chest() {
    if (!chestReady(profile)) { callout('COME BACK TOMORROW', { cls: 'bad small', ms: 1100 }); return; }
    const box = el('button', { class: 'ax-chest-box shake-loop' }, '🎁');
    const label = el('p', { class: 'ax-panel-sub' }, 'Tap the chest!');
    const { ov } = sheet(el('div', { class: 'ax-panel-title' }, 'DAILY CHEST'), box, label);
    let taps = 0;
    box.onclick = () => {
      taps++;
      S.sfxBlip();
      const c = centerOf(box);
      burst(c.x, c.y, { n: 8 + taps * 4, power: 0.5 });
      box.style.transform = `scale(${1 + taps * 0.12}) rotate(${taps % 2 ? 8 : -8}deg)`;
      if (taps < 3) { label.textContent = taps === 1 ? 'Again!' : 'One more!'; return; }
      const prize = openChest(profile);
      box.disabled = true;
      box.classList.remove('shake-loop');
      box.textContent = prize.kind === 'coins' ? '💰' : prize.pw.glyph;
      box.style.transform = 'scale(1.5)';
      S.sfxUnlock();
      ring(c.x, c.y, { r1: 220, color: '#ffd166', w: 14 });
      burst(c.x, c.y, { n: 60, power: 1.4 });
      if (prize.kind === 'coins') { coinShower(c.x, c.y, 24); setTimeout(S.sfxCoin, 200); }
      if (prize.jackpot) { confetti(160); callout('JACKPOT!', { cls: 'fever', ms: 1400 }); }
      put(label, el('b', { class: 'ax-prize' }, prize.kind === 'coins' ? `+${prize.n} coins` : `+1 ${prize.pw.what} (${prize.pw.name})`));
      ov.addEventListener('click', () => {}, { once: true });
      setTimeout(() => refresh(), 50);
    };
  }

  function shop() {
    S.sfxBlip();
    const coinLbl = el('b', {}, String(A.coins || 0));
    const rows = POWERS.map(pw => {
      const have = el('span', { class: 'ax-shop-have' }, `×${A.power[pw.id] || 0}`);
      const btn = el('button', { class: 'ax-btn go', onclick: (e) => {
        if (!buyPower(profile, pw.id)) { callout('NOT ENOUGH COINS', { cls: 'bad small', ms: 900 }); S.sfxMiss(); return; }
        S.sfxCoin();
        const c = centerOf(e.currentTarget); burst(c.x, c.y, { n: 20, power: 0.7 });
        have.textContent = `×${A.power[pw.id]}`; coinLbl.textContent = String(A.coins); refresh();
      } }, el('span', { class: 'ax-coin-ico' }), String(pw.cost));
      return el('div', { class: 'ax-shop-row' },
        el('span', { class: 'ax-shop-g' }, pw.glyph),
        el('div', { class: 'ax-shop-t' }, el('b', {}, `${pw.what} `, el('span', { class: 'ax-shop-sk' }, pw.name)), el('small', {}, pw.desc)),
        have, btn);
    });
    sheet(el('div', { class: 'ax-panel-title' }, 'POWER-UPS'),
      el('p', { class: 'ax-panel-sub' }, 'You have ', el('span', { class: 'ax-coin-ico inline' }), ' ', coinLbl, ' coins. Use power-ups from the bar at the bottom of any run.'),
      el('div', { class: 'ax-shop' }, ...rows),
      el('p', { class: 'ax-panel-fine' }, 'Coins come only from playing — never from money.'));
  }

  function refresh() {
    coinEl.textContent = (A.coins || 0).toLocaleString();
    const t = tiles.querySelector('.chest');
    if (t && !chestReady(profile)) { t.classList.remove('ready'); t.querySelector('small').textContent = 'Opened · back tomorrow'; t.querySelector('.ax-tile-art').textContent = '📦'; }
    const sh = tiles.querySelector('.shop small');
    if (sh) sh.textContent = POWERS.map(p => `${p.glyph}${A.power[p.id] || 0}`).join('  ');
  }

  // household high scores for the rush
  const board = listProfiles().filter(p => p.arcade?.rush?.best).sort((a, b) => b.arcade.rush.best - a.arcade.rush.best).slice(0, 5);
  const hiscore = board.length ? el('div', { class: 'ax-hiscore' },
    el('div', { class: 'ax-hiscore-t' }, 'HIGH SCORES · Saṅgama Rush'),
    ...board.map((p, i) => el('div', { class: `ax-hs-row ${p.id === profile.id ? 'me' : ''}` },
      el('span', {}, ['1ST', '2ND', '3RD', '4TH', '5TH'][i]), el('span', {}, p.name.toUpperCase()), el('b', {}, p.arcade.rush.best.toLocaleString())))) : null;

  const howto = !A.seenIntro ? el('div', { class: 'ax-howto' },
    el('b', {}, 'How it works: '), 'every level is one Vedic technique. See the trick, pop the right bubbles, zap the fakes, then type answers to untie the boss. Earn stars, coins and sūtra cards.',
    el('button', { class: 'ax-howto-x', onclick: (e) => { A.seenIntro = true; e.currentTarget.parentElement.remove(); } }, 'Got it')) : null;

  const root = el('div', { class: 'ax-hub' }, marquee(), loot, howto, el('div', { class: 'ax-hero' }, playBtn, tiles), hiscore, worlds);
  container.append(root);
  void pool;
  return { destroy() { document.querySelectorAll('.ax-overlay').forEach(o => o.remove()); } };
}

/* ============ the card album ============ */
export function mountCards(container, { profile }) {
  const cards = cardList();
  const owned = cards.filter(c => cardState(profile, c.key)).length;
  const foils = cards.filter(c => cardState(profile, c.key) === 'foil').length;
  const grid = el('div', { class: 'ax-album' }, ...cards.map(c => {
    const st = cardState(profile, c.key);
    const lvl = Math.min(...c.techs.map(t => idxOf(t.id)));
    if (!st) return el('div', { class: 'sutra-card locked', style: `--tc:${c.color};` },
      el('div', { class: 'sc-kind' }, c.skill ? 'Abhyāsa skill' : c.sub ? 'Sub-sūtra' : 'Sūtra'),
      el('div', { class: 'sc-q' }, '?'),
      el('div', { class: 'sc-meaning' }, `Clear level ${lvl} to collect`));
    return el('div', { class: `sutra-card ${st === 'foil' ? 'foil' : ''}`, style: `--tc:${c.color};` },
      el('div', { class: 'sc-kind' }, c.skill ? 'Abhyāsa skill' : c.sub ? 'Sub-sūtra' : 'Sūtra'),
      c.sutra ? el('div', { class: 'sc-deva' }, c.sutra.deva) : el('div', { class: 'sc-deva skill' }, c.title),
      c.sutra ? el('div', { class: 'sc-iast' }, c.sutra.iast) : null,
      el('div', { class: 'sc-meaning' }, c.sutra ? `“${c.sutra.meaning}”` : (c.techs[0].subtitle || '')),
      el('div', { class: 'sc-techs' }, ...c.techs.map(t => el('span', {}, t.title))),
      st !== 'foil' ? el('div', { class: 'sc-foil-hint' }, '★★★ any of its levels for the foil') : null);
  }));
  container.append(el('div', { class: 'ax-hub' },
    el('div', { class: 'ax-album-head' },
      el('button', { class: 'ax-btn small', onclick: () => go('#/') }, '◀ Arcade'),
      el('div', {}, el('h1', {}, 'Sūtra cards'), el('p', {}, `${owned} of ${cards.length} collected · ${foils} foil. Clear a level to win its card; three stars turns it to foil.`))),
    grid));
  // tilt-shine on hover
  grid.querySelectorAll('.sutra-card:not(.locked)').forEach(c => {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--rx', `${(0.5 - y) * 14}deg`); c.style.setProperty('--ry', `${(x - 0.5) * 18}deg`);
      c.style.setProperty('--mx', `${x * 100}%`); c.style.setProperty('--my', `${y * 100}%`);
    });
    c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });
  return { destroy() {} };
}
