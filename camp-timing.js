// Optional browser-only measurement. No timing information leaves the page.
export function campTimer(manager){
  let busy=false,serial=0,run,failed=0;
  const panel=document.createElement('output');
  panel.style.cssText='position:fixed;bottom:5px;left:5px;z-index:99;background:#151b18;color:white;font:13px system-ui;padding:6px;pointer-events:none';
  document.body.append(panel);
  manager.onStart=()=>{busy=true;serial++;};
  manager.onLoad=()=>{busy=false;};
  manager.onError=()=>{failed++;};
  const elapsed=()=>Math.round(performance.now()-run.start);
  function clear(){
    if(run?.sync)run.gl.deleteSync(run.sync);
    run=null;
  }
  return {
    clear,
    begin(start,gl){
      clear();
      run={start,gl,failed,frames:0,serial:-1};
      panel.textContent='Timing camp…';
    },
    built(){if(run)run.built=elapsed();},
    frame(settled){
      if(!run)return;
      const {gl}=run;
      run.frames++;
      if(!run.first)run.first=elapsed();
      if(run.serial!==serial){
        if(run.sync)gl.deleteSync(run.sync);
        run.sync=null;run.assets=null;run.serial=serial;
      }
      // Include any new texture requests initiated during shader compilation.
      if(busy)return;
      if(!run.assets){run.assets=elapsed();return;}
      if(!settled)return;
      if(!run.sync){
        run.sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
        return;
      }
      const result=gl.clientWaitSync(run.sync,0,0);
      if(result===gl.TIMEOUT_EXPIRED)return;
      const ms=elapsed();
      const ok=result!==gl.WAIT_FAILED&&failed===run.failed&&!gl.isContextLost();
      const summary='Camp '+(ok?'complete':'incomplete')+' '+ms+' ms · built '+run.built+' · first '+run.first+' · assets '+run.assets+' · frames '+run.frames;
      panel.textContent=summary;
      console.info(summary);
      clear();
    }
  };
}
