async launcher=>{
 const c=await launcher.context().browser().newContext(),p=await c.newPage(),report={checks:[],views:[],errors:[]};const ok=(v,s)=>{if(!v)throw Error(s);report.checks.push(s);};
 try{
  for(const base of ['http://localhost:4341','http://localhost:4351']){const response=await c.request.get(base+'/dev/feature-resolution');ok(response.status()===404,base+' experiment route is absent when disabled / production');}
  const enabled=await c.request.get('__BASE__/dev/feature-resolution');ok(enabled.status()===200,'flagged dev server alone exposes the experiment route');
  await c.addInitScript(()=>sessionStorage.setItem('vorolens-portal','seen'));await p.goto('__BASE__/');await p.waitForFunction(()=>!!document.querySelector('#panel-adaptive')&&!document.querySelector('#panel-adaptive').inert);await p.getByRole('link',{name:'Tutorial',exact:true}).click();await p.waitForFunction(()=>!!document.querySelector('#computation-tutorial')?.__voroLensDiagnostics?.trace);
  const normal=await p.evaluate(()=>{const t=document.querySelector('#computation-tutorial').__voroLensDiagnostics.trace;return {grid:[t.source.width,t.source.height],experiment:!!t.analysis,marker:document.documentElement.dataset.featureExperiment};});ok(normal.grid[0]===220&&!normal.experiment&&!normal.marker,'even a flagged dev server leaves ordinary Lens at the unchanged baseline');return report;
 }catch(error){report.failure=error.message;return report;}finally{await c.close();}
}
