// Polling changes data inside the current panel; keep its controls, animation
// state and scroll container alive instead of recreating the game window.
function nodeKey(node){
  if(node.nodeType!==1)return null;
  if(node.hasAttribute('data-refresh-key'))return 'key:'+node.getAttribute('data-refresh-key');
  if(node.id)return 'id:'+node.id;
  if(node.hasAttribute('data-action'))return 'action:'+['data-action','data-id','data-view','data-sort','data-kind'].map(name=>node.getAttribute(name)||'').join('|');
  return null;
}
const compatible=(left,right)=>left?.nodeType===right.nodeType&&(right.nodeType!==1||left.localName===right.localName);

export function patchDOM(current,next){
  if(current.nodeType!==1){if(current.nodeValue!==next.nodeValue)current.nodeValue=next.nodeValue;return;}
  for(const attribute of [...current.attributes])if(!next.hasAttribute(attribute.name))current.removeAttribute(attribute.name);
  for(const attribute of [...next.attributes])if(current.getAttribute(attribute.name)!==attribute.value)current.setAttribute(attribute.name,attribute.value);
  const keyed=new Map([...current.childNodes].map(node=>[nodeKey(node),node]).filter(([key])=>key!==null));
  let cursor=current.firstChild;
  for(const wanted of [...next.childNodes]){
    const key=nodeKey(wanted);
    let child=key!==null?keyed.get(key):cursor&&nodeKey(cursor)===null?cursor:null;
    if(!compatible(child,wanted))child=null;
    if(!child){child=wanted.cloneNode(true);current.insertBefore(child,cursor);}
    else if(child!==cursor){if(current.moveBefore)current.moveBefore(child,cursor);else current.insertBefore(child,cursor);}
    patchDOM(child,wanted);cursor=child.nextSibling;
  }
  while(cursor){const nextSibling=cursor.nextSibling;current.removeChild(cursor);cursor=nextSibling;}
}

export function restoreScroll(element,top,left=0){
  if(!element||element.scrollTop===top&&element.scrollLeft===left)return;
  // Assigning scrollTop alone inherits CSS scroll-behavior:smooth in browsers.
  if(element.scrollTo)element.scrollTo({top,left,behavior:'instant'});
  else{element.scrollTop=top;element.scrollLeft=left;}
}

export function patchHTML(container,html){
  if(!container)return false;
  const document=container.ownerDocument,template=document.createElement('template');template.innerHTML=html;
  const focus=container.contains(document.activeElement)?document.activeElement:null;
  const scrolls=[];
  for(let node=container;node;node=node.parentElement)scrolls.push([node,node.scrollTop,node.scrollLeft]);
  const next=container.cloneNode(false);next.appendChild(template.content);
  patchDOM(container,next);
  if(focus?.isConnected&&document.activeElement!==focus)focus.focus({preventScroll:true});
  for(const [node,top,left] of scrolls)restoreScroll(node,top,left);
  return true;
}

export function captureActionFocus(root,active){
  const action=active?.closest('[data-action]');
  if(!action||!root.contains(action))return null;
  const dataset={...action.dataset};
  const matches=node=>Object.entries(dataset).every(([key,value])=>node.dataset[key]===value);
  return {dataset,index:[...root.querySelectorAll('[data-action]')].filter(matches).indexOf(action)};
}

export function restoreActionFocus(root,focus){
  if(!focus)return;
  const matches=[...root.querySelectorAll('[data-action]')].filter(node=>Object.entries(focus.dataset).every(([key,value])=>node.dataset[key]===value));
  matches[focus.index]?.focus({preventScroll:true});
}
