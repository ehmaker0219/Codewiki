const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const app = fs.readFileSync('js/app.js','utf8');
const html = fs.readFileSync('index.html','utf8');
const auth = fs.readFileSync('js/auth.js','utf8');
assert.equal(fs.existsSync('js/progress.js'), false, 'learning completion module js/progress.js is removed');
assert.equal(html.includes('js/progress.js'), false, 'index.html does not load js/progress.js');
assert.equal(auth.includes('CodeWikiProgress'), false, 'auth.js does not sync CodeWikiProgress');
for (const retired of ['CodeWikiProgress', 'toggleReadBtn', 'readSyncStatus', 'retryReadSync', 'read-check-mark', 'cw-progress-change']) {
  assert.equal(app.includes(retired), false, `app.js omits retired completion symbol: ${retired}`);
}

const events = {}, visits = [];
const target = {hasAttribute:()=>false,getAttribute:()=> 'newly-rendered'};
const delegated = {document:{addEventListener:(name,fn)=>events[name]=fn},window:{WIKI_DOCS:{}},
  hoverPreviewCard:{classList:{add(){}}},navigateTo:id=>visits.push(id)};
vm.runInNewContext(app.slice(app.indexOf('  function parseDocHash('),app.indexOf('  function documentPath('))+
  app.slice(app.indexOf('  function initWikiLinks()'),app.indexOf('  function movePreviewCard')),delegated);
delegated.initWikiLinks();
events.click({target:{closest:()=>target},preventDefault(){}});
assert.deepEqual(visits,['newly-rendered'],'new links work without rebinding after rendering');
events.click({ctrlKey:true,target:{closest:()=>target},preventDefault(){throw Error('Modified link click should use browser navigation');}});
assert.equal(visits.length,1);

// Newly added review tabs must lose their selected state when a feature opens,
// including aria-current (not just the visible highlight).
const selected = ['new-review', 'sql-classic'].map(id => ({ id, active:true, current:'page',
  classList:{remove(name){assert.equal(name,'active');selected.find(node=>node.id===id).active=false;}},
  removeAttribute(name){assert.equal(name,'aria-current');this.current=null;}
}));
const window = {location:{hash:"#doc/welcome-abap"}};
let previewClosures = 0;
const featureNav = {closeWikiPreview(){ previewClosures++; }, document:{querySelectorAll(selector){
  assert.ok(selector.split(',').every(part=>part.trim().startsWith('.docked-sidebar ')), 'feature controls/content must not be reset');
  return selected;
}}, window};
vm.runInNewContext(app.slice(app.indexOf('  const pageRoutes'),app.indexOf('  let pendingNavigation')),featureNav);
featureNav.clearDocumentSelection();
assert.ok(selected.every(node=>!node.active&&node.current===null));
assert.equal(featureNav.isDocumentViewHidden(),false);
const eventsSeen = [];
for (const name of ['study', 'mentoring', 'foundation', 'fi', 'planner', 'admin', 'board', 'map', 'screen-map', 'data-game', 'alv']) {
  featureNav.registerPage(name, () => eventsSeen.push(name));
  window.location.hash = name === 'admin' ? '#admin/students' : '#' + name;
  const before = previewClosures;
  featureNav.activateRoute()();
  assert.ok(previewClosures > before, 'clear the wiki preview before entering ' + name);
  assert.equal(featureNav.isDocumentViewHidden(), true);
  window.location.hash = '#doc/welcome-abap';
  assert.equal(featureNav.activateRoute(), null);
  assert.equal(featureNav.isDocumentViewHidden(), false);
  assert.deepEqual(eventsSeen.splice(0), [name, name], 'only the active screen should receive entry and exit');
}
for (const [id, name] of Object.entries({ openObjectGameBtn:'data-game', openMentoringBtn:'mentoring', openFoundationBtn:'foundation', openFiStudyBtn:'fi' })) {
  assert.match(html, new RegExp('<a [^>]*href="#' + name + '"[^>]*id="' + id + '"'), id + ' supports the native link menu');
}
window.CodeWikiFoundation = {isPageHash: h => ['#foundation/screen','#foundation/report','#foundation/alv/process-init'].includes(h)};
window.CodeWikiFiStudy = {isPageHash: h => h === '#fi/step2'};
for (const hash of ['#foundation/report', '#foundation/screen', '#foundation/alv/process-init', '#fi/step2']) {
  const name = hash.slice(1).split('/')[0];
  window.location.hash = hash;
  assert.equal(featureNav.studentPage(hash), true);
  assert.equal(featureNav.returnDestination(hash), hash);
  featureNav.activateRoute()();
  window.location.hash = '#doc/welcome-abap';
  featureNav.activateRoute();
  assert.deepEqual(eventsSeen.splice(0), [name,name], 'enter and leave the owning page once');
  window.CodeWikiTelemetry = {isMenuEnabled: key => key !== 'page:' + name};
  assert.equal(featureNav.returnDestination(hash), '#doc/welcome-abap');
  delete window.CodeWikiTelemetry;
}
for (const invalid of ['#foundation/unknown', '#fi/step99']) {
  assert.equal(featureNav.studentPage(invalid), false);
  assert.equal(featureNav.returnDestination(invalid), '#doc/welcome-abap');
}
console.log('PASS: retired completion removal, delegated links, shared feature navigation and document visibility');
