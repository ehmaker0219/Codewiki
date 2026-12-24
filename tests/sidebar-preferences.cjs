const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const app = fs.readFileSync('js/app.js', 'utf8');
const fragment = (start, end) => app.slice(app.indexOf(start), app.indexOf(end, app.indexOf(start)));
const source = [
  fragment('  const defaultCategories', '  // 문서 데이터'),
  fragment('  function initSidebarPreferences()', '  function initControls()'),
  fragment('  function renderCategoryNavigation()', '  function renderEditorCode('),
  fragment('  const pageRoutes', '  let pendingNavigation'),
  'const sidebarPrefs = initSidebarPreferences();',
  'const syncAccess = ' + fragment('syncAccess: () => {', '\n  };').slice('syncAccess: '.length)
].join('\n');

const storage = new Map();
const localStorage = { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) };
function boot(store = localStorage) {
  const layout = { classList: new Set() };
  layout.classList.remove = layout.classList.delete;
  layout.classList.contains = layout.classList.has;
  const node = () => ({
    addEventListener(name, handler) { this[name] = handler; },
    setAttribute(name, value) { this[name] = value; }
  });
  const toggle = node(), sidebar = node(), media = { ...node(), matches: false };
  const group = { ...node(), id: 'sbScreenProgramItem', open: true };
  const views = ['topic', 'date'].map(navView => ({ ...node(), dataset: { navView } }));
  const categoryNav = {
    querySelectorAll() {
      const [, id, expanded] = this.innerHTML.match(/data-toggle-cat="([^"]+)" aria-expanded="([^"]+)"/) || [];
      this.button = id && { ...node(), getAttribute: name => name === 'aria-expanded' ? expanded : id };
      return this.button ? [this.button] : [];
    },
    querySelector() { return null; }
  };
  let user;
  const ctx = vm.createContext({
    localStorage: store, categoryNav, currentTrack: 'abap', currentDocId: 'unit', renderedAdminRole: false,
    renderDateNavigation: () => 'dates', renderTextbookNavLabel: () => '', syncMenuLocks() {}, closeGuideLightbox() {}, closeWikiPreview() {}, isDocumentPending: () => false,
    window: {
      matchMedia: () => media, CodeWikiAuth: { getCurrentUser: () => user }, location: { hash: '#doc/unit' },
      CodeWikiLearning: { escape: String }, WIKI_CATEGORIES: [{ id: 'abap-bc405' }],
      WIKI_DOCS: { unit: { id: 'unit', categoryId: 'abap-bc405', title: 'Unit' } }
    },
    document: {
      getElementById: id => ({ appLayout: layout, sidebarToggleBtn: toggle })[id],
      querySelector: selector => selector === '.docked-sidebar' ? sidebar : null,
      querySelectorAll: selector => selector === '[data-nav-view]' ? views : [group]
    }
  });
  vm.runInContext(source, ctx);
  return {
    toggle, group, sidebar, views, categoryNav,
    login(id) { user = id && { id, role: 'student', status: 'approved' }; vm.runInContext('syncAccess()', ctx); },
    resize(matches) { media.matches = matches; media.change(); },
    collapsed() { return layout.classList.has('sidebar-collapsed'); }
  };
}

const a = boot();
a.login('A');
a.group.open = false;
a.group.toggle();
a.categoryNav.button.click();
a.views[1].onclick();
a.toggle.click();
assert.ok(a.collapsed());
a.login(null);
a.login('B');
a.group.toggle(); // delayed native event from restoring the default
assert.ok(!a.collapsed() && a.group.open && a.categoryNav.button);
assert.equal(a.categoryNav.button.getAttribute('aria-expanded'), 'true');
assert.equal(storage.size, 4, 'account changes do not persist default values');
a.login('A');
assert.ok(a.collapsed() && !a.group.open);
assert.equal(a.toggle['aria-expanded'], 'false');
assert.equal(a.views[1]['aria-pressed'], 'true');
a.views[0].onclick();
assert.equal(a.categoryNav.button.getAttribute('aria-expanded'), 'false', 'active folder stays closed');

const reload = boot();
reload.login('A');
assert.ok(reload.collapsed() && !reload.group.open);
assert.equal(reload.categoryNav.button.getAttribute('aria-expanded'), 'false');
reload.resize(true);
reload.toggle.click();
reload.login('A');
assert.ok(!reload.collapsed(), 'session refresh does not hide the overlay');
reload.resize(false);
assert.ok(reload.collapsed(), 'desktop keeps its own preference');
reload.toggle.click();
reload.resize(true);
reload.toggle.click();
reload.sidebar.click({ ctrlKey:true, target: { closest: () => true } });
assert.ok(!reload.collapsed(), 'opening a background tab leaves this sidebar open');
reload.sidebar.click({ target: { closest: () => true } });
assert.ok(reload.collapsed());
reload.resize(false);
assert.ok(!reload.collapsed(), 'mobile navigation does not overwrite desktop expansion');

const blocked = boot({ getItem() { throw Error(); }, setItem() { throw Error(); } });
blocked.login('A');
blocked.toggle.click();
assert.ok(blocked.collapsed());
console.log('PASS: account-scoped sidebar, groups, active folders, navigation view, mobile overlay and blocked storage');
