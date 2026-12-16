// Exercise the actual global search handler without mounting the whole app.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('js/app.js','utf8').split('function initSearch() {')[1];
const handler=source.match(/window\.addEventListener\("keydown", e => \{[\s\S]*?\n    \}\);/)[0];
let keydown,focused=0,prevented=0,hidden=0,plannerFocused=0;
const document={activeElement:{tagName:'BODY'}};
const window={addEventListener:(event,fn)=>{keydown=fn;}};
vm.runInNewContext(handler,{document,window,
 searchInput:{focus(){focused++;}},searchDropdown:{classList:{add(){hidden++;}}}});
const slash=()=>keydown({key:'/',preventDefault(){prevented++;}});
for(const active of [{tagName:'INPUT'},{tagName:'TEXTAREA'},{tagName:'DIV',isContentEditable:true}]){
 document.activeElement=active;slash();
 assert.equal(focused,0,'typing / in a form or rich editor must not focus search');
 assert.equal(prevented,0,'keep the slash available to the editor');
}
document.activeElement={tagName:'BODY'};slash();
assert.equal(focused,1);assert.equal(prevented,1);
window.CodeWikiPlanner={isActive:()=>true};
document.querySelector=()=>null;
slash();
assert.equal(prevented,1,'no hidden search shortcut on the Program picker');
document.querySelector=selector=>selector==='#plannerPage .dp-search-input'?{focus(){plannerFocused++;}}:null;
slash();
assert.equal(plannerFocused,1);
assert.equal(focused,1,'planner searches do not focus the wiki');
assert.equal(prevented,2);
window.CodeWikiPlanner.isActive=()=>false;
window.matchMedia=()=>({matches:true});
document.querySelector=selector=>selector==='#examPanel:not([hidden])'?{}:null;
slash();
assert.equal(focused,1,'a full-width checklist must not give focus to the article behind it');
document.querySelector=selector=>selector.includes('#guideLightboxModal:not([hidden])')?{}:null;
slash();
assert.equal(focused,1,'search must not take focus out of an open guide image');
keydown({key:'Escape'});assert.equal(hidden,1);
console.log('PASS: slash search shortcut preserves rich-editor and form input');
