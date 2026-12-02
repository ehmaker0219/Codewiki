const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const app = fs.readFileSync('js/app.js','utf8');
let completed = ['a'], writes = 0, mark = null;
const link = {getAttribute:()=> 'a',querySelector:()=>mark,insertAdjacentHTML(){writes++;mark={remove(){writes++;mark=null;}};}};
const context = {window:{CodeWikiProgress:{getStatus:()=> 'syncing',needsRetry:()=>false}},
  getReadDocs:()=>completed,currentDocId:'a',document:{getElementById:()=>null},
  categoryNav:{querySelectorAll:()=>[link],set innerHTML(value){throw Error('Unexpected full navigation rerender');}}};
vm.runInNewContext(app.slice(app.indexOf('  function refreshProgress()'),app.indexOf('  function getCategoryName')),context);
context.refreshProgress();assert.equal(writes,1);
context.refreshProgress();context.refreshProgress();assert.equal(writes,1,'sync status events must not rewrite completion marks');
completed=[];context.refreshProgress();assert.equal(writes,2);

const events = {}, visits = [];
const target = {hasAttribute:()=>false,getAttribute:()=> 'newly-rendered'};
const delegated = {document:{addEventListener:(name,fn)=>events[name]=fn},window:{},
  hoverPreviewCard:{classList:{add(){}}},navigateTo:id=>visits.push(id)};
vm.runInNewContext(app.slice(app.indexOf('  function initWikiLinks()'),app.indexOf('  function movePreviewCard')),delegated);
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
const hiddenClasses = new Set();
const featureNav = {document:{querySelectorAll(selector){
  assert.ok(selector.split(',').every(part=>part.trim().startsWith('.docked-sidebar ')), 'feature controls/content must not be reset');
  return selected;
}}, appShell:{classList:{contains:name=>hiddenClasses.has(name)}}};
vm.runInNewContext(app.slice(app.indexOf('  function clearDocumentSelection()'),app.indexOf('  let pendingNavigation')),featureNav);
featureNav.clearDocumentSelection();
assert.ok(selected.every(node=>!node.active&&node.current===null));
assert.equal(featureNav.isDocumentViewHidden(),false);
for (const name of ['study-hidden','mentoring-hidden','foundation-hidden','members-hidden','board-mode-shell','map-hidden','object-game-hidden']) {
  hiddenClasses.add(name);
  assert.equal(featureNav.isDocumentViewHidden(),true,`${name}: returning to a document must render it again`);
  hiddenClasses.delete(name);
}
console.log('PASS: incremental completion marks, delegated links, shared feature navigation and document visibility');
