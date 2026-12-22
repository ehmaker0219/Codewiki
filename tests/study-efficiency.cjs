// Exercise our editor event wiring with a lightweight Editor double. Markdown
// correctness is separately covered against the real bundle in study-editor.cjs.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('editor/study-editor.js','utf8');
let conversions=0,textReads=0,updates=0,changes=0,instance;
const context={
  serializer:{serialize(doc){conversions++;return doc.body;}},
  encodeRichContent:doc=>doc,
  extensions:[],parse:body=>({toJSON:()=>({body})}),queueMicrotask,
  Extension:{create:options=>options},Plugin:class {constructor(options){Object.assign(this,options);}},
  Editor:class {
    constructor(options){instance=this;this.options=options;this.state={doc:options.content};}
    getText(){textReads++;return this.state.doc.body;}
    destroy(){}
  },
};
vm.createContext(context);
vm.runInContext(source.slice(source.indexOf('const serializedDocs='),source.indexOf('const activeTypes=')),context);
vm.runInContext(source.slice(source.indexOf('function create('),source.indexOf('window.CodeWikiStudyEditor=')),context);
const view=context.create({element:{replaceChildren(){}},onChange(){changes++;},onState(){updates++;},onLimit(){}});
view.setContent('long note');
const limit=instance.options.extensions.at(-1).addProseMirrorPlugins()[0];
const nextDoc={body:'long note updated'};
assert.equal(limit.filterTransaction({docChanged:true,doc:nextDoc},instance.state),true);
instance.state.doc=nextDoc;
instance.options.onTransaction();
instance.options.onUpdate({editor:instance});
instance.options.onSelectionUpdate?.();
assert.equal(conversions,1,'limit check and save share one serialization per immutable document');
assert.equal(updates,1,'one toolbar refresh per transaction');assert.equal(changes,1);
assert.equal(view.text(),'long note updated');
for(let i=0;i<20;i++){instance.options.onTransaction();view.text();}
assert.equal(textReads,1,'cursor-only transactions do not traverse the full document text');
assert.equal(conversions,1,'cursor-only transactions do not serialize content');
view.setContent('other note');assert.equal(view.text(),'other note');assert.equal(textReads,2);
// Test the real insertion adapter, including changes applied by editor plugins.
const listeners=new Set();
instance.on=(event,fn)=>{assert.equal(event,'transaction');listeners.add(fn);};
instance.off=(event,fn)=>{assert.equal(event,'transaction');listeners.delete(fn);};
instance.state.selection={from:4,to:4};
instance.state.doc={content:{size:30},resolve:pos=>({parent:{type:{name:'paragraph'}}})};
const insertion=view.trackImagePosition(null);
instance.state.selection={from:0,to:30};
const shift=delta=>({mapping:{map:pos=>pos+delta}});
for(const fn of listeners)fn({transaction:shift(5),appendedTransactions:[shift(-1)]});
assert.equal(insertion.pos,8);
const imageId='11111111-1111-4111-8111-111111111111';
instance.commands={insertContentAt(pos,nodes,options){
  assert.equal(pos,8);assert.equal(nodes[0].attrs.imageId,imageId);
  assert.equal(options.updateSelection,false);return true;
}};
assert.equal(view.insertImage({imageId,pos:insertion.pos}),true);
assert.equal(view.insertImage({imageId,pos:null}),false,'a missing insertion point must not replace the selection');
insertion.release();assert.equal(listeners.size,0);
view.destroy();assert.equal(view.text(),'','destroy clears cached text');
// A new document shares old immutable blocks; only edited blocks need scanning.
let scans=0,encodings=0;
const blockContext=vm.createContext({
 needsRichData:block=>{scans++;return block.rich;},
 schema:{text:value=>value,nodes:{doc:{create:(_,blocks)=>blocks},codeBlock:{create:(_,body)=>body}}},
});
vm.runInContext(source.slice(source.indexOf('const encodedBlocks='),source.indexOf('const serializedDocs=')),blockContext);
const block=(text,rich=false)=>({rich,descendants(){},toJSON(){encodings++;return {text};}});
const a=block('unchanged table',true),b=block('old paragraph');
const doc=blocks=>({forEach:fn=>blocks.forEach(fn)});
const first=blockContext.encodeRichContent(doc([a,b]));
const changed=block('new paragraph',true);
const second=blockContext.encodeRichContent(doc([a,changed]));
assert.equal(scans,3,'unchanged blocks are not rescanned');
assert.equal(encodings,2,'unchanged rich blocks are not encoded again');
assert.equal(first[0],second[0]);assert.match(second[1],/new paragraph/,'edited block must invalidate cached content');
console.log('PASS: shared serialization, unchanged-block reuse, single toolbar update, cached character counts and note-switch invalidation');
