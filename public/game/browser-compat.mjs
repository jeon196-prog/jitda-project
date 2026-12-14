// This module runs before the game modules. Keep native implementations when
// available; the fallbacks cover the newer APIs used by this game's UI.
export function installBrowserCompatibility(runtime=globalThis){
  const O=runtime.Object,A=runtime.Array;
  if(typeof O.hasOwn!=='function')O.defineProperty(O,'hasOwn',{
    configurable:true,writable:true,value:function(object,key){return O.prototype.hasOwnProperty.call(object,key);}
  });
  if(typeof A.prototype.at!=='function')O.defineProperty(A.prototype,'at',{
    configurable:true,writable:true,value:function(index){
      if(this==null)throw new TypeError('Array.at requires an array-like value');
      const object=O(this),length=Math.min(Math.max(Math.floor(+object.length||0),0),Number.MAX_SAFE_INTEGER);
      const numeric=+index,integer=Number.isNaN(numeric)?0:Math.trunc(numeric),position=integer<0?length+integer:integer;
      return position<0||position>=length?undefined:object[position];
    }
  });
}

// AbortSignal.timeout is absent on older tablet browsers. The explicit timer
// also works without AbortController and is always cleared after completion.
export async function withRequestTimeout(operation,milliseconds=10000,runtime=globalThis){
  const controller=typeof runtime.AbortController==='function'?new runtime.AbortController():null;
  let timer;
  const deadline=new Promise((_,reject)=>{
    timer=runtime.setTimeout(()=>{
      const error=new Error('교실 응답이 늦어지고 있어요. 인터넷 연결을 확인한 뒤 다시 확인해 주세요.');
      error.name='TimeoutError';error.code='REQUEST_TIMEOUT';
      reject(error);
      if(controller)controller.abort();
    },milliseconds);
  });
  try{return await Promise.race([Promise.resolve().then(()=>operation(controller?controller.signal:undefined)),deadline]);}
  finally{runtime.clearTimeout(timer);}
}

export function createRequestId(provider=globalThis.crypto){
  if(typeof provider?.randomUUID==='function')return provider.randomUUID();
  if(typeof provider?.getRandomValues!=='function')throw new Error('안전한 요청을 만들 수 없습니다. 브라우저를 업데이트한 뒤 다시 시도해 주세요.');
  const bytes=new Uint8Array(16);provider.getRandomValues(bytes);
  bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
  const hex=Array.from(bytes,value=>value.toString(16).padStart(2,'0')).join('');
  return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
}

// Nation saves contain JSON data; this fallback does not claim to clone DOM,
// transferable buffers, or arbitrary JavaScript objects.
export function cloneGameState(value,runtime=globalThis){
  return typeof runtime.structuredClone==='function'?runtime.structuredClone(value):JSON.parse(JSON.stringify(value));
}

if(typeof document!=='undefined')installBrowserCompatibility();
