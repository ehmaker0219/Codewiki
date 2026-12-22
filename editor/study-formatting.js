import {Extension,Mark,Node} from '@tiptap/core';
import Highlight from '@tiptap/extension-highlight';

export const fontSizes=[10,11,12,14,16,18,20,24,28,32,36,48];
export const textColors=[['#172b4d','기본 검정'],['#174ea6','파랑'],['#b3261e','빨강'],['#137333','초록'],['#8430a4','보라'],['#b06000','주황'],['#687582','회색']];
export const highlightColors=[['#fff0a6','노랑'],['#c8e6c9','초록'],['#cfe8ff','파랑'],['#f8cddd','분홍'],['#e4d5fa','보라']];
export const alignments=['left','center','right','justify'];
const imageUuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const validImageId=value=>typeof value==='string'&&imageUuidPattern.test(value);
const validImageWidth=value=>Number.isInteger(value)&&value>=120&&value<=1400;
const validSafeImageSrc=value=>typeof value==='string'&&/^blob:|^data:image\/(?:webp|jpeg|png);base64,/i.test(value);
const validColor=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
const pastedColor=element=>{
  const own=element.getAttribute('data-color');
  if(validColor(own))return own;
  const raw=element.style.backgroundColor;
  if(validColor(raw))return raw;
  const rgb=/^rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)$/.exec(raw);
  return rgb&&rgb.slice(1).every(n=>Number(n)<=255)?'#'+rgb.slice(1).map(n=>Number(n).toString(16).padStart(2,'0')).join(''):null;
};
export const StudyHighlight=Highlight.extend({
  addAttributes(){return {color:{default:null,parseHTML:pastedColor,
    renderHTML:attrs=>validColor(attrs.color)?{'data-color':attrs.color,style:`background-color:${attrs.color}`}:{},
  }};},
}).configure({multicolor:true});

export const FontSize=Mark.create({
  name:'fontSize',
  addAttributes(){return {size:{default:14,rendered:false}};},
  parseHTML(){return [{tag:'span[style]',getAttrs:element=>{
    const value=element.style.fontSize,size=Number(value.replace(/px$/,''));
    return value.endsWith('px')&&fontSizes.includes(size)?{size}:false;
  }}];},
  renderHTML({mark}){return ['span',{style:`font-size:${fontSizes.includes(mark.attrs.size)?mark.attrs.size:14}px`},0];},
});

export const TextColor=Mark.create({
  name:'textColor',
  addAttributes(){return {color:{default:'#172b4d',rendered:false}};},
  parseHTML(){return [{tag:'span[data-text-color]',getAttrs:element=>{
    const color=element.getAttribute('data-text-color');return validColor(color)?{color}:false;
  }}];},
  renderHTML({mark}){
    const color=validColor(mark.attrs.color)?mark.attrs.color:'#172b4d';
    return ['span',{'data-text-color':color,style:`color:${color}`},0];
  },
});

// Both paragraphs and headings can occur inside a list item or table cell.
export const setAlignment=value=>({tr,dispatch})=>{
  if(value!==null&&!alignments.includes(value))return false;
  let found=false;
  tr.selection.ranges.forEach(({$from,$to})=>tr.doc.nodesBetween($from.pos,$to.pos,(node,pos)=>{
    if(!['paragraph','heading'].includes(node.type.name))return;
    found=true;
    if(dispatch&&node.attrs.textAlign!==value)tr.setNodeMarkup(pos,undefined,{...node.attrs,textAlign:value});
  }));
  return found;
};
export const ParagraphFormat=Extension.create({
  name:'paragraphFormat',
  addGlobalAttributes(){return [{types:['paragraph','heading'],attributes:{textAlign:{
    default:null,
    parseHTML:element=>alignments.includes(element.style.textAlign)?element.style.textAlign:null,
    renderHTML:attrs=>alignments.includes(attrs.textAlign)?{style:`text-align:${attrs.textAlign}`}:{},
  }}}];},
});

export const StudyImage=Node.create({
  name:'studyImage',
  group:'block',
  atom:true,
  draggable:true,
  selectable:true,
  addAttributes(){return {
    imageId:{
      default:null,
      parseHTML:element=>{
        const id=element.getAttribute('data-study-image-id');
        return validImageId(id)?id.toLowerCase():null;
      },
      renderHTML:attrs=>validImageId(attrs.imageId)?{'data-study-image-id':attrs.imageId}:{},
    },
    alt:{
      default:'',
      parseHTML:element=>{
        const raw=element.getAttribute('data-study-image-alt');
        return typeof raw==='string'?raw.slice(0,200):'';
      },
      renderHTML:attrs=>typeof attrs.alt==='string'&&attrs.alt?{'data-study-image-alt':attrs.alt.slice(0,200)}:{},
    },
    width:{
      default:null,
      parseHTML:element=>{
        const raw=Number(element.getAttribute('data-study-image-width'));
        return validImageWidth(raw)?raw:null;
      },
      renderHTML:attrs=>validImageWidth(attrs.width)?{'data-study-image-width':String(attrs.width)}:{},
    },
  };},
  parseHTML(){return [{
    tag:'figure[data-study-image-id]',
    getAttrs:element=>validImageId(element.getAttribute('data-study-image-id'))?{}:false,
  }];},
  renderHTML({HTMLAttributes}){return ['figure',{...HTMLAttributes,class:'study-image-figure'}];},
  addNodeView(){
    return ({node,editor,getPos})=>{
      let currentNode=node,activeId='',activeSrc='',requestToken=0;
      const dom=document.createElement('figure');
      dom.className='study-image-figure';
      dom.contentEditable='false';
      const frame=document.createElement('div');
      frame.className='study-image-frame';
      const img=document.createElement('img');
      img.className='study-image-el';
      img.draggable=false;
      img.hidden=true;
      const status=document.createElement('div');
      status.className='study-image-state';
      status.textContent='이미지 불러오는 중…';
      frame.append(img,status);

      const toolbar=document.createElement('div');
      toolbar.className='study-image-toolbar';
      toolbar.setAttribute('role','group');
      toolbar.setAttribute('aria-label','이미지 크기 및 관리');

      const sizeButtons=[[360,'작게'],[640,'보통'],[null,'원본']].map(([size,label])=>{
        const btn=document.createElement('button');
        btn.type='button';
        btn.textContent=label;
        btn.addEventListener('mousedown',e=>{e.preventDefault();e.stopPropagation();});
        btn.addEventListener('click',e=>{
          e.preventDefault();e.stopPropagation();
          const pos=typeof getPos==='function'?getPos():null;
          if(typeof pos!=='number'||currentNode.attrs.width===size)return;
          editor.view.dispatch(editor.state.tr.setNodeMarkup(pos,undefined,{...currentNode.attrs,width:size}));
        });
        toolbar.append(btn);
        return {size,btn};
      });

      const zoomBtn=document.createElement('button');
      zoomBtn.type='button';
      zoomBtn.textContent='크게 보기';
      zoomBtn.disabled=true;
      zoomBtn.addEventListener('mousedown',e=>{e.preventDefault();e.stopPropagation();});
      zoomBtn.addEventListener('click',e=>{
        e.preventDefault();e.stopPropagation();
        if(!activeSrc)return;
        editor.storage?.studyImageRuntime?.onZoom?.({src:activeSrc,alt:currentNode.attrs.alt||'노트 이미지'});
      });
      toolbar.append(zoomBtn);

      const delBtn=document.createElement('button');
      delBtn.type='button';
      delBtn.className='study-image-delete';
      delBtn.textContent='삭제';
      delBtn.addEventListener('mousedown',e=>{e.preventDefault();e.stopPropagation();});
      delBtn.addEventListener('click',e=>{
        e.preventDefault();e.stopPropagation();
        const pos=typeof getPos==='function'?getPos():null;
        if(typeof pos!=='number')return;
        editor.view.dispatch(editor.state.tr.delete(pos,pos+currentNode.nodeSize));
        editor.commands.focus();
      });
      toolbar.append(delBtn);

      img.addEventListener('dblclick',e=>{
        e.preventDefault();e.stopPropagation();
        if(!activeSrc)return;
        editor.storage?.studyImageRuntime?.onZoom?.({src:activeSrc,alt:currentNode.attrs.alt||'노트 이미지'});
      });

      dom.append(frame,toolbar);

      function sync(nextNode){
        currentNode=nextNode;
        const {imageId,alt,width}=nextNode.attrs;
        dom.setAttribute('data-study-image-id',imageId||'');
        if(alt)dom.setAttribute('data-study-image-alt',alt);else dom.removeAttribute('data-study-image-alt');
        if(validImageWidth(width)){
          dom.setAttribute('data-study-image-width',String(width));
          frame.style.maxWidth=width+'px';
        }else{
          dom.removeAttribute('data-study-image-width');
          frame.style.maxWidth='';
        }
        img.alt=typeof alt==='string'&&alt?alt:'노트 이미지';
        sizeButtons.forEach(({size,btn})=>btn.setAttribute('aria-pressed',String((size===null&&!width)||width===size)));
        if(!validImageId(imageId)){
          activeId='';activeSrc='';img.hidden=true;img.removeAttribute('src');
          status.hidden=false;status.className='study-image-state is-error';
          status.textContent='올바르지 않은 이미지입니다.';zoomBtn.disabled=true;
          return;
        }
        if(imageId===activeId)return;
        activeId=imageId;activeSrc='';img.hidden=true;img.removeAttribute('src');
        status.hidden=false;status.className='study-image-state';
        status.textContent='이미지 불러오는 중…';zoomBtn.disabled=true;
        const token=++requestToken;
        const resolver=editor.storage?.studyImageRuntime?.resolveImage;
        if(typeof resolver!=='function'){
          status.className='study-image-state is-error';
          status.textContent='이미지를 불러올 수 없습니다.';
          return;
        }
        Promise.resolve(resolver(imageId)).then(url=>{
          if(token!==requestToken)return;
          if(!validSafeImageSrc(url)){
            status.className='study-image-state is-error';
            status.textContent='이미지를 불러올 수 없습니다.';
            zoomBtn.disabled=true;
            return;
          }
          activeSrc=url;img.src=url;img.hidden=false;status.hidden=true;zoomBtn.disabled=false;
        }).catch(()=>{
          if(token!==requestToken)return;
          status.className='study-image-state is-error';
          status.textContent='이미지를 불러오지 못했습니다.';
          zoomBtn.disabled=true;
        });
      }

      sync(node);
      return {
        dom,
        update(updatedNode){
          if(updatedNode.type.name!=='studyImage')return false;
          sync(updatedNode);
          return true;
        },
        stopEvent(event){return Boolean(event.target&&toolbar.contains(event.target));},
        ignoreMutation(){return true;},
        destroy(){requestToken++;},
      };
    };
  },
});

export function needsRichData(node){
  // Markdown strips indentation and can merge indented paragraphs into code.
  // Treat hard breaks as new lines. Fenced code already preserves whitespace.
  return node.type.name==='studyImage'||
    (node.type.name==='paragraph'&&node.content.size===0)||
    (node.isTextblock&&!node.type.spec.code&&/\t|^ /m.test(node.textBetween(0,node.content.size,'','\n')))||
    Boolean(node.attrs.textAlign)||node.marks.some(mark=>
    ['fontSize','textColor','underline','strike'].includes(mark.type.name)||mark.type.name==='highlight'&&mark.attrs.color);
}
export function validateFormatting(node){
  if(node.type.name==='studyImage'){
    const {imageId,alt,width}=node.attrs;
    if(!validImageId(imageId))throw new Error('invalid-image-id');
    if(alt!=null&&(typeof alt!=='string'||alt.length>200))throw new Error('invalid-image-alt');
    if(width!=null&&!validImageWidth(width))throw new Error('invalid-image-width');
  }
  if(node.attrs.textAlign!=null&&!alignments.includes(node.attrs.textAlign))throw new Error('invalid-alignment');
  for(const mark of node.marks){
    if(mark.type.name==='fontSize'&&!fontSizes.includes(mark.attrs.size))throw new Error('invalid-font-size');
    if(['textColor','highlight'].includes(mark.type.name)&&mark.attrs.color!=null&&!validColor(mark.attrs.color))throw new Error('invalid-color');
  }
}
