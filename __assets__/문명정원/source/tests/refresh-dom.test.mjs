import test from 'node:test';
import assert from 'node:assert/strict';
import {patchDOM,restoreScroll,captureActionFocus,restoreActionFocus} from '../public/game/refresh-dom.mjs';

// Small DOM boundary with real parent/sibling mutation semantics. The shipping
// diff is exercised directly; browser QA additionally checks native focus/scroll.
class Node {
  constructor(tag,attrs={},children=[]){this.nodeType=tag==='#text'?3:1;this.localName=tag;this.nodeValue=tag==='#text'?attrs:null;this.attrs=new Map(tag==='#text'?[]:Object.entries(attrs));this.childNodes=[];for(const child of children)this.insertBefore(child,null);this.mutations=0;}
  get attributes(){return [...this.attrs].map(([name,value])=>({name,value}));}
  get id(){return this.getAttribute('id')||'';}
  hasAttribute(name){return this.attrs.has(name);}
  getAttribute(name){return this.attrs.get(name)??null;}
  setAttribute(name,value){this.attrs.set(name,value);this.mutations++;}
  removeAttribute(name){this.attrs.delete(name);this.mutations++;}
  get firstChild(){return this.childNodes[0]||null;}
  get nextSibling(){return this.parentNode?.childNodes[this.parentNode.childNodes.indexOf(this)+1]||null;}
  insertBefore(child,cursor){if(child.parentNode)child.parentNode.removeChild(child);const index=cursor?this.childNodes.indexOf(cursor):this.childNodes.length;assert.ok(index>=0);this.childNodes.splice(index,0,child);child.parentNode=this;this.mutations++;return child;}
  removeChild(child){this.childNodes.splice(this.childNodes.indexOf(child),1);child.parentNode=null;this.mutations++;}
  cloneNode(deep){return new Node(this.localName,this.nodeType===3?this.nodeValue:Object.fromEntries(this.attrs),deep?this.childNodes.map(child=>child.cloneNode(true)):[]);}
}
const text=value=>new Node('#text',value);
const el=(tag,attrs,children=[])=>new Node(tag,attrs,children);
const student=(id,score)=>el('tr',{'data-refresh-key':'student-'+id},[el('td',{},[text(String(score))]),el('td',{},[el('button',{'data-action':'visit','data-id':id},[text('방문')])])]);

test('an unchanged DOM refresh does not write attributes, move nodes or replace controls',()=>{
  const root=el('tbody',{},[student('one',10),student('two',20)]),first=root.firstChild,button=first.childNodes[1].firstChild;
  patchDOM(root,root.cloneNode(true));
  assert.equal(root.firstChild,first);assert.equal(first.childNodes[1].firstChild,button);
  assert.equal(root.mutations,0);assert.equal(button.mutations,0);
});

test('score changes, joining students and rank reordering preserve existing row and button identities',()=>{
  const root=el('tbody',{},[student('one',10),student('two',20)]),one=root.childNodes[0],two=root.childNodes[1],button=two.childNodes[1].firstChild;
  patchDOM(root,el('tbody',{},[student('two',30),student('new',25),student('one',10)]));
  assert.equal(root.childNodes[0],two);assert.equal(root.childNodes[2],one);
  assert.equal(two.childNodes[1].firstChild,button);assert.equal(two.firstChild.firstChild.nodeValue,'30');
  patchDOM(root,el('tbody',{},[student('new',25),student('one',10)]));
  assert.equal(root.childNodes.length,2);assert.equal(root.childNodes[1],one);assert.equal(two.parentNode,null);
});

test('presence busy and retry states preserve the refresh button and the explanatory paragraph',()=>{
  const button=el('button',{'data-action':'presence-refresh'},[text('접속 새로고침')]);
  const note=el('p',{'data-refresh-key':'explanation'},[text('최근 90초 응답')]);
  const root=el('section',{},[button,note]);
  patchDOM(root,el('section',{},[el('button',{'data-action':'presence-refresh','aria-busy':'true'},[text('확인 중…')]),el('p',{'data-refresh-key':'error'},[text('확인 필요')]),note.cloneNode(true)]));
  assert.equal(root.firstChild,button);assert.equal(root.childNodes[2],note);assert.equal(button.hasAttribute('disabled'),false);
  assert.equal(button.getAttribute('aria-busy'),'true');assert.equal(button.firstChild.nodeValue,'확인 중…');
  patchDOM(root,el('section',{},[el('button',{'data-action':'presence-refresh'},[text('접속 새로고침')]),note.cloneNode(true)]));
  assert.equal(root.firstChild,button);assert.equal(root.childNodes[1],note);assert.equal(root.childNodes.length,2);
});

test('scroll restoration explicitly bypasses CSS smooth scrolling and preserves both axes',()=>{
  const calls=[],scroll={scrollTop:0,scrollLeft:0,scrollTo(options){calls.push(options);this.scrollTop=options.top;this.scrollLeft=options.left;}};
  restoreScroll(scroll,1200,45);assert.deepEqual(calls,[{top:1200,left:45,behavior:'instant'}]);
  restoreScroll(scroll,1200,45);assert.equal(calls.length,1,'unchanged offsets are left alone');
});

test('focus restoration distinguishes the two copy-code controls instead of selecting the upper one',()=>{
  const controls=Array.from({length:2},()=>({dataset:{action:'copy-code'},closest(){return this;},focus(options){this.focused=options;}}));
  const root={contains:node=>controls.includes(node),querySelectorAll:()=>controls};
  const remembered=captureActionFocus(root,controls[1]);
  restoreActionFocus(root,remembered);
  assert.equal(controls[0].focused,undefined);assert.deepEqual(controls[1].focused,{preventScroll:true});
  const outside={dataset:{action:'copy-code'},closest(){return this;}};
  assert.equal(captureActionFocus(root,outside),null,'a dialog button must not restore focus into the page behind it');
});
