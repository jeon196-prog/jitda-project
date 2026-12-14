// Older tablet WebViews may render <dialog> but omit its modal methods.
// Install only on the game's dialog; supported browsers retain native behavior.
export function installDialogCompatibility(dialog){
  if(dialog.hasAttribute?.('data-dialog-compat'))return true;
  if(typeof dialog.showModal==='function'&&typeof dialog.close==='function')return false;
  const doc=dialog.ownerDocument,win=doc.defaultView;
  const backdrop=doc.createElement('div');
  backdrop.className='dialog-compat-backdrop';backdrop.hidden=true;
  backdrop.setAttribute('aria-hidden','true');dialog.parentNode.insertBefore(backdrop,dialog);
  dialog.setAttribute('data-dialog-compat','');dialog.setAttribute('role','dialog');
  dialog.setAttribute('tabindex','-1');
  if(!('open' in dialog))Object.defineProperty(dialog,'open',{
    configurable:true,get(){return this.hasAttribute('open');},
    set(value){if(value)this.setAttribute('open','');else this.removeAttribute('open');}
  });
  let previousFocus=null;
  const focusable=()=>Array.from(dialog.querySelectorAll('button,input,select,textarea,a[href],[tabindex]'))
    .filter(el=>!el.disabled&&el.tabIndex>=0&&el.getClientRects().length>0);
  const focusFirst=()=>{const items=focusable();(items.find(el=>el.hasAttribute('autofocus'))||items[0]||dialog).focus();};
  dialog.showModal=function(){
    if(this.open)return;
    previousFocus=doc.activeElement;this.open=true;this.setAttribute('aria-modal','true');
    backdrop.hidden=false;doc.body.classList.add('dialog-compat-open');focusFirst();
  };
  dialog.close=function(value){
    if(!this.open)return;
    if(value!==undefined)this.returnValue=String(value);
    this.open=false;this.removeAttribute('aria-modal');backdrop.hidden=true;
    doc.body.classList.remove('dialog-compat-open');
    if(previousFocus&&doc.documentElement.contains(previousFocus))previousFocus.focus();
    previousFocus=null;
    // Match the native queued close event, so quiz/build transitions finish first.
    win.setTimeout(()=>this.dispatchEvent(new win.Event('close')),0);
  };
  doc.addEventListener('focusin',event=>{
    if(dialog.open&&!dialog.contains(event.target))focusFirst();
  });
  doc.addEventListener('keydown',event=>{
    if(!dialog.open)return;
    if(event.key==='Escape'){
      event.preventDefault();event.stopPropagation();
      if(dialog.dispatchEvent(new win.Event('cancel',{cancelable:true})))dialog.close();
    }else if(event.key==='Tab'){
      const items=focusable(),first=items[0]||dialog,last=items[items.length-1]||dialog;
      if(!dialog.contains(doc.activeElement)||doc.activeElement===dialog||
        (!event.shiftKey&&doc.activeElement===last)||(event.shiftKey&&doc.activeElement===first)){
        event.preventDefault();(event.shiftKey?last:first).focus();
      }
    }
  },true);
  return true;
}
