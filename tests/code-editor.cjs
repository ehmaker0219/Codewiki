const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('js/app.js','utf8');
const context=vm.createContext({});
vm.runInContext(source.slice(source.indexOf('  function renderEditorCode'),source.indexOf('  // 개별 블록(Block) 렌더러')),context);
const html=context.renderEditorCode('DATA lv TYPE string VALUE \'<tag>\'. " comment\n* full comment');
assert.match(html,/sap-code-keyword">DATA/);
assert.match(html,/sap-code-string">'&lt;tag&gt;'/);
assert.match(html,/sap-code-comment">" comment/);
assert.match(html,/sap-code-comment">\* full comment/);
assert.doesNotMatch(html,/sap-code-note/);
const annotated=context.renderEditorCode(`*화면 생성용
DATA go_grid TYPE REF TO cl_gui_alv_grid. "Grid 변수
*  gs_layout-no_toolbar = 'X'. "툴바 숨기기
* MESSAGE '조회 실패' TYPE 'E'.`);
const notes=[...annotated.matchAll(/<span class="[^"]*\bsap-code-note\b[^"]*">([^<]*)<\/span>/g)];
assert.deepEqual(notes.map(m=>m[1].replace(/^[*"]\s*/,'')),['화면 생성용','Grid 변수','툴바 숨기기']);
assert.match(annotated,/sap-code-comment">\*  gs_layout-no_toolbar = 'X'\./);
assert.match(annotated,/sap-code-comment">\* MESSAGE '조회 실패' TYPE 'E'\./);
assert.ok(!html.includes('<tag>'));
assert.equal((html.match(/sap-code-number/g)||[]).length,2);
assert.ok(!context.renderEditorCode('DATA',false).includes('sap-code-keyword'));
const events=context.renderEditorCode('METHODS on_click FOR EVENT hotspot_click OF cl_gui_alv_grid.\nSET HANDLER go_handler->on_click FOR go_alv_grid.');
assert.match(events,/sap-code-keyword">EVENT<\/span> hotspot_click/);
assert.match(events,/sap-code-keyword">HANDLER<\/span> go_handler/);
const alv=context.renderEditorCode(`TYPE-POOLS icon.
CLASS-METHODS on_button_click FOR EVENT button_click OF cl_gui_alv_grid.
SET HANDLER lcl_event_handler=>on_button_click FOR ALL INSTANCES ACTIVATION 'X'.
CLASS-EVENTS status_changed.
RAISE EVENT status_changed.`);
for (const token of ['TYPE-POOLS','CLASS-METHODS','ALL','INSTANCES','ACTIVATION','CLASS-EVENTS','RAISE']) {
  assert.ok(alv.includes('sap-code-keyword">' + token + '</span>'), token);
}
assert.match(alv,/sap-code-keyword">EVENT<\/span> button_click/);
assert.doesNotMatch(alv,/sap-code-keyword">(?:on_button_click|lcl_event_handler|cl_gui_alv_grid)/);
const entries=context.renderEditorCode(`DELETE ADJACENT DUPLICATES FROM gt_spfli COMPARING carrid connid.
FOR ALL ENTRIES IN gt_spfli`);
for (const token of ['ADJACENT','DUPLICATES','COMPARING','ENTRIES']) {
  assert.ok(entries.includes('sap-code-keyword">' + token + '</span>'), token);
}
console.log('PASS: keywords, strings, comments, HTML escaping, line numbers and plain-text mode');
