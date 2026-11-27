import { DEALS } from './deals.js';
import { usd, pct } from './format.js';

const view = document.getElementById('view');

const VERDICTS = {
  'new-low': { label: 'New low', cls: 'v-new-low', explain: 'This is the lowest price on record for this item - a genuine record low, not just a seasonal markdown.' },
  strong: { label: 'Strong deal', cls: 'v-strong', explain: 'A deep cut of 40% or more off the usual price - well beyond a typical sale.' },
  good: { label: 'Good price', cls: 'v-good', explain: 'A solid saving of 25-39% off the usual price - a fair Black Friday price.' },
  routine: { label: 'Routine sale', cls: 'v-routine', explain: 'A modest discount under 25% - a normal sale price rather than a standout deal. Check the price history before buying.' },
};

const GROUPS = [...new Set(DEALS.map((d) => d.group))];
const STORES = [...new Set(DEALS.map((d) => d.store))].sort();

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function verdictBadge(deal) {
  const v = VERDICTS[deal.verdict];
  return `<span class="badge ${v.cls}">${v.label}</span>`;
}

function dealCard(deal) {
  return `<article class="card">
    <div class="card-top">
      <span class="store">${esc(deal.store)}</span>
      ${verdictBadge(deal)}
    </div>
    <h3 class="card-name"><a href="#/deal/${deal.id}">${esc(deal.name)}</a></h3>
    <p class="card-sub">${esc(deal.subcategory)}</p>
    <p class="price"><span class="sale">${usd(deal.sale)}</span> <span class="usual">${usd(deal.usual)}</span></p>
    <p class="saving">Save ${usd(deal.savings)} (${pct(deal.discount)} off)</p>
    <p class="checked">Price checked ${esc(deal.checkedAt)}</p>
    <div class="card-links">
      <a class="btn btn-store" href="${deal.url}" target="_blank" rel="noopener noreferrer">View at store</a>
      <a class="btn btn-ghost" href="#/deal/${deal.id}">Details</a>
    </div>
  </article>`;
}

function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  return { path: pathPart || '/', query: new URLSearchParams(queryPart || '') };
}

function statsBar() {
  const totalSavings = DEALS.reduce((sum, d) => sum + d.savings, 0);
  const avgDiscount = Math.round(DEALS.reduce((sum, d) => sum + d.discount, 0) / DEALS.length);
  return `<section class="stats" aria-label="Deal summary">
    <div class="stat"><strong>${DEALS.length}</strong><span>verified deals</span></div>
    <div class="stat"><strong>${STORES.length}</strong><span>stores</span></div>
    <div class="stat"><strong>${pct(avgDiscount)}</strong><span>average discount</span></div>
    <div class="stat"><strong>${usd(totalSavings)}</strong><span>total savings</span></div>
  </section>`;
}

function filterForm(state) {
  const groupOptions = ['<option value="">All categories</option>']
    .concat(GROUPS.map((g) => `<option value="${esc(g)}"${state.group === g ? ' selected' : ''}>${esc(g)}</option>`))
    .join('');
  const storeOptions = ['<option value="">All stores</option>']
    .concat(STORES.map((s) => `<option value="${esc(s)}"${state.store === s ? ' selected' : ''}>${esc(s)}</option>`))
    .join('');
  const discountOptions = [['', 'Any discount'], ['20', '20%+ off'], ['30', '30%+ off'], ['40', '40%+ off'], ['50', '50%+ off']]
    .map(([v, label]) => `<option value="${v}"${state.discount === v ? ' selected' : ''}>${label}</option>`)
    .join('');
  const sortOptions = [
    ['discount', 'Biggest discount'],
    ['savings', 'Biggest savings'],
    ['price-asc', 'Lowest price'],
    ['price-desc', 'Highest price'],
  ]
    .map(([v, label]) => `<option value="${v}"${state.sort === v ? ' selected' : ''}>${label}</option>`)
    .join('');
  return `<form class="filters" id="filters" onsubmit="return false">
    <input type="search" id="q" placeholder="Search deals, stores, products..." value="${esc(state.q)}" aria-label="Search deals">
    <select id="f-group" aria-label="Filter by category">${groupOptions}</select>
    <select id="f-store" aria-label="Filter by store">${storeOptions}</select>
    <select id="f-discount" aria-label="Filter by minimum discount">${discountOptions}</select>
    <select id="f-sort" aria-label="Sort deals">${sortOptions}</select>
  </form>`;
}

function applyFilters(state) {
  let list = DEALS.slice();
  if (state.q) {
    const q = state.q.toLowerCase();
    list = list.filter((d) => (d.name + ' ' + d.store + ' ' + d.subcategory + ' ' + d.group).toLowerCase().includes(q));
  }
  if (state.group) list = list.filter((d) => d.group === state.group);
  if (state.store) list = list.filter((d) => d.store === state.store);
  if (state.discount) list = list.filter((d) => d.discount >= Number(state.discount));
  switch (state.sort) {
    case 'savings':
      list.sort((a, b) => b.savings - a.savings);
      break;
    case 'price-asc':
      list.sort((a, b) => a.sale - b.sale);
      break;
    case 'price-desc':
      list.sort((a, b) => b.sale - a.sale);
      break;
    default:
      list.sort((a, b) => b.discount - a.discount);
  }
  return list;
}

function stateFromQuery(query) {
  return {
    q: query.get('q') || '',
    group: query.get('group') || '',
    store: query.get('store') || '',
    discount: query.get('discount') || '',
    sort: query.get('sort') || 'discount',
  };
}

function syncHash(state) {
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  if (state.group) params.set('group', state.group);
  if (state.store) params.set('store', state.store);
  if (state.discount) params.set('discount', state.discount);
  if (state.sort && state.sort !== 'discount') params.set('sort', state.sort);
  const qs = params.toString();
  history.replaceState(null, '', '#/' + (qs ? '?' + qs : ''));
}

function renderHome(state) {
  const list = applyFilters(state);
  const countLine = `<p class="count">Showing ${list.length} of ${DEALS.length} deals</p>`;
  const grid = list.length
    ? `<div class="grid">${list.map(dealCard).join('')}</div>`
    : `<div class="empty"><p><strong>No deals match.</strong></p><p>Try a different search or <a href="#/">clear filters</a>.</p></div>`;
  view.innerHTML = `
    <h2>Black Friday 2026 - verified deals</h2>
    <p class="lede">Every deal below was found and price-checked by our agent on 27 Nov 2026 at the store named on the deal. No inflated "was" prices, no placeholders - each card says honestly whether it is really a deal.</p>
    ${statsBar()}
    ${filterForm(state)}
    ${countLine}
    ${grid}`;
  bindFilters(state);
}

function bindFilters(state) {
  const q = document.getElementById('q');
  const group = document.getElementById('f-group');
  const store = document.getElementById('f-store');
  const discount = document.getElementById('f-discount');
  const sort = document.getElementById('f-sort');
  let timer = null;
  const update = () => {
    state.q = q.value.trim();
    state.group = group.value;
    state.store = store.value;
    state.discount = discount.value;
    state.sort = sort.value;
    syncHash(state);
    renderHome(state);
    const next = document.getElementById('q');
    if (next) {
      next.focus();
      next.setSelectionRange(next.value.length, next.value.length);
    }
  };
  q.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(update, 250);
  });
  for (const el of [group, store, discount, sort]) el.addEventListener('change', update);
}

function renderDetail(slug) {
  const deal = DEALS.find((d) => d.id === slug);
  if (!deal) {
    view.innerHTML = `<p class="back"><a href="#/">&larr; Back to all deals</a></p><div class="empty"><p><strong>Deal not found.</strong></p><p><a href="#/">See all 24 verified deals</a>.</p></div>`;
    return;
  }
  const v = VERDICTS[deal.verdict];
  const related = DEALS.filter((d) => d.group === deal.group && d.id !== deal.id).slice(0, 3);
  view.innerHTML = `
    <p class="back"><a href="#/">&larr; Back to all deals</a></p>
    <article class="detail">
      <div class="card-top">
        <span class="store">${esc(deal.store)}</span>
        <span class="sub">${esc(deal.subcategory)} &middot; ${esc(deal.group)}</span>
        ${verdictBadge(deal)}
      </div>
      <h2>${esc(deal.name)}</h2>
      <p class="price big"><span class="sale">${usd(deal.sale)}</span> <span class="usual">${usd(deal.usual)}</span></p>
      <p class="saving big">You save ${usd(deal.savings)} - ${pct(deal.discount)} off the usual price</p>
      <section class="verdict-box ${v.cls}">
        <h3>Is it really a deal? ${v.label}</h3>
        <p>${v.explain}</p>
        <p>${esc(deal.verdictNote)}</p>
      </section>
      <dl class="facts">
        <div><dt>Store</dt><dd>${esc(deal.store)}</dd></div>
        <div><dt>Sale price</dt><dd>${usd(deal.sale)}</dd></div>
        <div><dt>Usual price</dt><dd>${usd(deal.usual)}</dd></div>
        <div><dt>Discount</dt><dd>${pct(deal.discount)} off</dd></div>
        <div><dt>You save</dt><dd>${usd(deal.savings)}</dd></div>
        <div><dt>Price checked</dt><dd>${esc(deal.checkedAt)}</dd></div>
        <div><dt>Source</dt><dd>${esc(deal.source)}</dd></div>
        ${deal.note ? `<div><dt>Please note</dt><dd>${esc(deal.note)}</dd></div>` : ''}
      </dl>
      <p><a class="btn btn-store" href="${deal.url}" target="_blank" rel="noopener noreferrer">View at ${esc(deal.store)}</a></p>
      <p class="fineprint">Prices may change - always confirm at the store before buying.</p>
    </article>
    <section class="related">
      <h3>More ${esc(deal.group)} deals</h3>
      <div class="grid">${related.map(dealCard).join('')}</div>
    </section>`;
}

function route() {
  const { path, query } = parseHash();
  const match = path.match(/^\/deal\/([\w-]+)$/);
  if (match) {
    renderDetail(match[1]);
  } else {
    renderHome(stateFromQuery(query));
  }
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();
