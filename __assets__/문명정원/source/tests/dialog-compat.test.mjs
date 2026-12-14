import test from 'node:test';
import assert from 'node:assert/strict';
import {installDialogCompatibility} from '../public/game/dialog-compat.mjs';

function fixture(){
  const doc=new EventTarget(),timers=[];
  class Element extends EventTarget{
    constructor(){super();this.attrs=new Map();this.children=[];this.ownerDocument=doc;this.tabIndex=0;}
    setAttribute(k,v){this.attrs.set(k,v);}
    hasAttribute(k){return this.attrs.has(k);}
    removeAttribute(k){this.attrs.delete(k);}
    contains(el){return el===this||this.children.includes(el);}
    getClientRects(){return this.hidden?[]:[{}];}
    querySelectorAll(){return this.children;}
    focus(){doc.activeElement=this;}
  }
  doc.defaultView={Event,setTimeout(callback){timers.push(callback);}};
  doc.createElement=()=>new Element();
  const root=new Element(),dialog=new Element(),launcher=new Element(),first=new Element(),last=new Element();
  root.children=[launcher,dialog];dialog.children=[first,last];dialog.parentNode=root;
  root.insertBefore=(el,before)=>{root.children.splice(root.children.indexOf(before),0,el);};
  doc.documentElement=root;doc.activeElement=launcher;
  const classes=new Set();doc.body={classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)}};
  return {doc,root,dialog,launcher,first,last,classes,timers};
}
function key(doc,value,shiftKey=false){
  const event=new Event('keydown',{cancelable:true});Object.assign(event,{key:value,shiftKey});doc.dispatchEvent(event);return event;
}

test('fully supported browsers retain both native dialog methods and markup',()=>{
  const dialog={showModal(){},close(){}};const {showModal,close}=dialog;
  assert.equal(installDialogCompatibility(dialog),false);
  assert.equal(dialog.showModal,showModal);assert.equal(dialog.close,close);
});

test('tablets with no dialog APIs can open, close, reopen and receive queued close events',()=>{
  const f=fixture();assert.equal(installDialogCompatibility(f.dialog),true);
  assert.equal(installDialogCompatibility(f.dialog),true);assert.equal(f.root.children.length,3);
  const backdrop=f.root.children[1];assert.equal(backdrop.hidden,true);
  let closed=0;f.dialog.addEventListener('close',()=>closed++);
  f.dialog.close();assert.equal(f.timers.length,0,'closing an already closed dialog is safe during navigation');
  f.dialog.showModal();assert.equal(f.dialog.open,true);assert.equal(backdrop.hidden,false);
  assert.equal(f.classes.has('dialog-compat-open'),true);assert.equal(f.doc.activeElement,f.first);
  f.dialog.showModal();f.dialog.close('saved');assert.equal(f.dialog.open,false);
  assert.equal(f.dialog.returnValue,'saved');assert.equal(backdrop.hidden,true);
  assert.equal(f.doc.activeElement,f.launcher);assert.equal(f.classes.size,0);assert.equal(closed,0);
  f.timers.shift()();assert.equal(closed,1);f.dialog.showModal();assert.equal(f.dialog.open,true);
});

test('a partially supported dialog uses one consistent fallback and reflects its open attribute',()=>{
  const f=fixture();f.dialog.showModal=()=>assert.fail('partial native implementation must not run');
  Object.defineProperty(f.dialog,'open',{get(){return this.hasAttribute('open');},set(v){if(v)this.setAttribute('open','');else this.removeAttribute('open');}});
  installDialogCompatibility(f.dialog);f.dialog.showModal();assert.equal(f.dialog.hasAttribute('open'),true);
  f.dialog.close();assert.equal(f.dialog.hasAttribute('open'),false);
});

test('Escape honors cancellation while a protected operation is busy, then closes normally',()=>{
  const f=fixture();installDialogCompatibility(f.dialog);f.dialog.showModal();
  const block=event=>event.preventDefault();f.dialog.addEventListener('cancel',block);
  assert.equal(key(f.doc,'Escape').defaultPrevented,true);assert.equal(f.dialog.open,true);
  f.dialog.removeEventListener('cancel',block);key(f.doc,'Escape');assert.equal(f.dialog.open,false);
});

test('keyboard focus wraps within the modal and returns from background controls',()=>{
  const f=fixture();installDialogCompatibility(f.dialog);f.dialog.showModal();
  f.last.focus();assert.equal(key(f.doc,'Tab').defaultPrevented,true);assert.equal(f.doc.activeElement,f.first);
  key(f.doc,'Tab',true);assert.equal(f.doc.activeElement,f.last);
  f.launcher.focus();const focus=new Event('focusin');f.doc.dispatchEvent(focus);assert.equal(f.doc.activeElement,f.first);
  f.dialog.children=[];key(f.doc,'Tab');assert.equal(f.doc.activeElement,f.dialog);
});
