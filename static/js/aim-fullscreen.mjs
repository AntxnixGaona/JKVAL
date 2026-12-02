/** Native fullscreen with a reversible full-window fallback for embedded browsers. */
export function setupFullscreen(stage, button) {
  const exit=document.createElement('button');
  exit.type='button';exit.className='aim-fullscreen-toggle';exit.textContent='AMPLIAR PANTALLA';
  stage.append(exit);
  let expanded=false,anchor=null,previousFocus=null;
  const native=()=>document.fullscreenElement===stage||document.webkitFullscreenElement===stage;
  function sync(){
    const on=expanded||native();
    for(const control of [button,exit]){control.textContent=on?'SALIR DE PANTALLA COMPLETA':'AMPLIAR PANTALLA';control.setAttribute('aria-pressed',String(on));}
    window.dispatchEvent(new Event('resize'));
  }
  function restore(){
    if(!expanded)return;
    expanded=false;stage.classList.remove('aim-stage--expanded');document.body.classList.remove('aim-expanded');
    anchor.replaceWith(stage);anchor=null;sync();previousFocus?.focus({preventScroll:true});
  }
  function expand(){
    previousFocus=document.activeElement;anchor=document.createComment('aim-stage-location');stage.replaceWith(anchor);
    document.body.append(stage);expanded=true;stage.classList.add('aim-stage--expanded');document.body.classList.add('aim-expanded');sync();exit.focus();
  }
  async function toggle(){
    if(expanded){document.exitPointerLock?.();restore();return;}
    if(native()){
      document.exitPointerLock?.();
      try{await (document.exitFullscreen?.() ?? document.webkitExitFullscreen?.());}catch{}
      sync();return;
    }
    try{
      if(stage.requestFullscreen)await stage.requestFullscreen();
      else if(stage.webkitRequestFullscreen)stage.webkitRequestFullscreen();
      else expand();
    }catch{expand();}
    sync();
  }
  button.addEventListener('click',toggle);exit.addEventListener('click',toggle);
  document.addEventListener('fullscreenchange',sync);document.addEventListener('webkitfullscreenchange',sync);
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&expanded){document.exitPointerLock?.();restore();}});
  sync();
}
