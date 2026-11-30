import { recordedReveal } from './recorded-reveal.js';
import { readAloud } from './read-aloud.js';
import { equationSpeech } from './math-speech.js';
import { reducedMotion } from '../motion-preference.js';
import { getCurrentTrace, loadSavedTrace, subscribeTrace, readTutorialView, saveTutorialView, getRecoveryStatus, subscribeRecovery } from './session.js';
import { updateTutorialProgress } from './tutorial-progress.js';
import { tutorialSteps } from './steps.js';
import { createDisplayAssets } from './display-assets.js';
import { nativeLensSource } from './lens-bridge.js';
import { loadDisplaySource, releaseDisplaySource } from './display-photo.js';
import { resultView, frameForStep, sitePopulation, resolveStepId } from './exhibition-view.js';
import { stepPresentation } from './presentation.js';
import { downloadRecoveryReport } from './recovery-controls.js';
import { readMathPreference, saveMathPreference, hasMathContent } from './tutorial-preferences.js';
import { readingAnchor } from './reading-anchor.js';
import { tutorialProcessor } from './tutorial-processing.js';
import { latestTask } from './latest-task.js';
import { resource, uniqueBufferBytes } from './resources.js';
import { diagnose } from './diagnostics.js';
import { cdfChartPoints, resolveSitesView } from './sampling-inspection.js';
import { stepMath, inspectionCopy } from './education.js';
import { mobileVisualLayout, MOBILE_VISUAL_QUERY, SHORT_LANDSCAPE_QUERY } from './mobile-visual-layout.js';
import { stageLayout } from './stage-layout.js';
import { placementCopy } from './placement-evidence.js';
let installed = false, cleanup = () => {}, mountedRoot=null;
const announcedRestorations = new WeakSet();
export function installTutorial() {
  if (installed) return; installed = true;
  const mount = async () => {
    const root = document.getElementById('computation-tutorial');
    if(root===mountedRoot)return;cleanup();mountedRoot=root;
    if (!root) return;
    diagnose('tutorial-mount');
    const $ = id => root.querySelector(`#trace-${id}`);
    let trace = null, analysis = null, evidence = null, view = null, population = null, background = 'source', steps = [], index = 0, feature = 'luminance', sitesView = 'lens', colorsView = 'styled', disposed = false, layoutKey = '';
    let mathExpanded = readMathPreference();
    const mobileLayout = mobileVisualLayout(root);
    const mobileViewport = matchMedia(MOBILE_VISUAL_QUERY);
    const shortLandscape = matchMedia(SHORT_LANDSCAPE_QUERY);
    const pageHeader = document.querySelector('.nav-wrap');
    const journey = root.querySelector('.journey-navigation');
    const stepNavigation = root.querySelector('.step-navigation');
    const visual = root.querySelector('.process-visual');
    let retainMobileColor = false;
    const anchor = readingAnchor(root, { preferVisual: () => mobileLayout.active });
    const speech = readAloud(root);
    const reveal = recordedReveal(root, () => speech.stop());
    const canvas = $('canvas'), strip = $('steps'), processor=tutorialProcessor(), displayAssets = createDisplayAssets({processor,maxBytes:innerWidth<900?8*1024*1024:16*1024*1024});
    let updateRequest=0;const traceResource=resource('tutorial-trace'),inspectionResource=resource('tutorial-inspection'),photoResource=resource('tutorial-native-photo');
    const queues=new Map();
    function visualStatus(message='',retry=false){$('visual-status').hidden=!message;$('visual-message').textContent=message;$('visual-retry').hidden=!retry;$('visual-frame').setAttribute('aria-busy',String(!!message&&!retry));}
    function queueFor(target){
      if(queues.has(target))return queues.get(target);
      const queue=latestTask({
        discard:entry=>{if(!entry.cached)entry.release();},
        generate:(v,signal)=>displayAssets.prepare(v.trace,v.step,v.feature,v.inspection,v.view,v.options,signal),
        apply: (entry, value) => {
          if (value.trace !== trace) return;
          const painted = displayAssets.paint(target, entry);
          target.dataset.renderRun = value.trace.runId;
          target.dataset.renderFrame = value.trace.frameId;
          target.dataset.renderStep = value.step;
          target.dataset.renderFeature = value.feature;
          if (target !== canvas) {
            target.style.width = `${painted.size[0] / value.options.pixelRatio}px`;
            target.style.height = `${painted.size[1] / value.options.pixelRatio}px`;
            reveal.syncZoom();
          }
        },
        onBusy:busy=>{if(target===canvas)visualStatus(busy?'Preparing this view…':'');},
        onError:error=>{diagnose('visualization-error',{name:error.name,step:steps[index]?.id});displayAssets.reduceMemory();if(target===canvas){visualStatus('This view could not be drawn. You can retry or continue to another step.',true);root.dataset.visualError='1';}else{$('zoom').close();visualStatus('The enlarged view could not be drawn. Try another step.',true);}}
      });queues.set(target,queue);return queue;
    }
    $('visual-retry').onclick=()=>{for(const q of queues.values())q.invalidate();delete root.dataset.visualError;draw();};
    const reduced = () => reducedMotion();
    const behavior = () => reduced() ? 'instant' : 'smooth';
    function showActiveStage() {
      const button = strip.querySelector('[aria-current="step"]');
      if (!button || strip.scrollWidth <= strip.clientWidth) return;
      const item = button.getBoundingClientRect(), bounds = strip.getBoundingClientRect();
      if (item.left < bounds.left || item.right > bounds.right) {
        strip.scrollTo({ left: strip.scrollLeft + item.left - bounds.left - (bounds.width - item.width) / 2, behavior: behavior() });
      }
    }
    let headingKey='';
    function reserveHeading() {
      const heading=$('heading'),width=heading.clientWidth,key=[innerWidth,width,steps.map(s=>s.id).join(',')].join(':');
      if(!width||headingKey===key)return;headingKey=key;
      const measure=heading.cloneNode(false);measure.removeAttribute('id');
      Object.assign(measure.style,{position:'absolute',visibility:'hidden',pointerEvents:'none',width:`${width}px`,height:'auto',minHeight:'0',margin:'0'});
      heading.parentElement.append(measure);let maximum=0;
      for(const step of steps){measure.textContent=step.title;maximum=Math.max(maximum,measure.getBoundingClientRect().height);}
      measure.remove();root.style.setProperty('--heading-height',`${Math.ceil(maximum)}px`);
    }
    // Keep the recorded fallback visible while the verified native source decodes.
    let photo=null,photoFor='',photoRequest=0,photoController=null;
    function clearPhoto(){photoController?.abort();if(photo&&trace)releaseDisplaySource(photo,trace);photo=null;photoFor='';photoRequest++;photoResource.update(0);}
    function refreshPhoto(){
      const key=`${trace.source.id}:${trace.final.width}x${trace.final.height}`;
      if(key===photoFor)return;
      clearPhoto();photoFor=key;photoController=new AbortController();const request=++photoRequest,owner=trace;
      loadDisplaySource(owner,{signal:photoController.signal}).then(image=>{if(request===photoRequest&&!disposed&&trace?.source.id===owner.source.id){photo=image;photoResource.update(image&&image!==nativeLensSource(owner)?image.naturalWidth*image.naturalHeight*4:0);draw();}else releaseDisplaySource(image,owner);}).catch(()=>{/* The recorded photo stays up. */});
    }
    function sizeStage() {
      if (!trace || disposed) return;
      if (!mobileLayout.active) reserveHeading();
      const frame = frameForStep(view, steps[index].id);
      const { width, height } = frame;
      const sideBySide = shortLandscape.matches;
      const availableWidth = sideBySide ? (visual.clientWidth - 8) * .46 : visual.clientWidth;
      const stageTop = mobileLayout.active ? 0 : visual.getBoundingClientRect().top + scrollY;
      const navigationHeight = journey.offsetHeight;
      // Leave room for the focus outline beneath a wrapped reveal toolbar.
      const revealClearance = $('reveal-controls').hidden ? 0 : 8;
      const mobileInsets = mobileLayout.active ? {
        chrome: (pageHeader?.offsetHeight ?? 0) + stepNavigation.offsetHeight + (sideBySide ? 0 : navigationHeight),
        toolbar: sideBySide ? 0 : mobileLayout.toolbar.offsetHeight + revealClearance,
      } : undefined;
      const key = [width, height, availableWidth, innerHeight, innerWidth, navigationHeight, stageTop, mobileInsets?.chrome, mobileInsets?.toolbar].join(':');
      if (key === layoutKey || availableWidth <= 0) return;
      layoutKey = key;
      const size = stageLayout({
        width, height, availableWidth, viewportHeight: innerHeight,
        desktop: !mobileLayout.active, navigationHeight, stageTop,
        allowUpscale: frame !== view.full, mobileInsets,
      });
      root.style.setProperty('--display-width', `${size.width}px`);
      root.style.setProperty('--display-height', `${size.height}px`);
      inspectionNote();

    }
    const percent = n => `${(n*100).toFixed(1)}%`;
    function inspectionNote(){
      if(!analysis||!steps[index])return;
      const copy=inspectionCopy(trace,steps[index].id,{analysis,view,population});
      $('inspection-note').textContent=copy.note;$('inspection-note').hidden=!copy.note;
    }
    function paragraphs(element,values){element.replaceChildren(...values.map(value=>{const p=document.createElement('p');p.textContent=value;return p;}));}
    function samplingData(){
      const a=analysis.sampling,q=a.highProbability;
      $('sampling-summary').textContent=`The highest-chance ${percent(q.area)} of the picture holds ${percent(q.mass)} of the total chance. ${q.expected===null?'Initial choices are unavailable for comparison.':`Across ${a.n} initial choices, this area averages ${q.expected.toFixed(1)} points and received ${q.observed}.`} This is a group of pixels chosen by their chance values, not a single object. Equal values are ordered left to right across rows.`;
      $('bins').replaceChildren(...a.bins.map((b,i)=>{const tr=document.createElement('tr');for(const [j,text]of [String(i+1),b.expected.toFixed(1),b.observed===null?'Unavailable':String(b.observed)].entries()){const cell=document.createElement(j===0?'th':'td');if(j===0)cell.scope='row';cell.textContent=text;tr.append(cell);}return tr;}));
      const points=cdfChartPoints(trace.cdf);
      $('cdf-path').setAttribute('d',points.map(([x,y],i)=>`${i?'L':'M'}${(60+x*284).toFixed(3)} ${(150-y*130).toFixed(3)}`).join(' '));
      $('cdf-end').textContent=trace.cdf.length.toLocaleString();
      $('cdf-description').textContent='Accumulated chance as pixels are counted left to right, then top to bottom. The dashed line shows equally weighted locations for comparison; it is not an extra sampling component.';
      $('cdf-note').textContent=`The line joins ${points.length-1} actual running totals from ${trace.cdf.length.toLocaleString()} pixels. It is a compact overview, not a horizontal slice through the image.${a.collapsedPositivePixels?` ${a.collapsedPositivePixels} positive weights round to zero intervals in these totals.`:''}`;
      $('cdf-figure').dataset.runId=trace.runId;
    }
    function draw() {
      if (!trace || !steps.length) return;
      const step=steps[index];
      if(!analysis.features.includes(feature))feature=analysis.features[0];
      if(!analysis.sites.includes(sitesView))sitesView=analysis.sites[0];
      if(!analysis.colors.includes(colorsView))colorsView=analysis.colors[0];
      const math=stepMath(trace,step.id,feature);
      $('math').hidden=!hasMathContent(math);
      $('math').open=!$('math').hidden&&mathExpanded;
      const advanced=$('math').open;
      // An explicit mobile choice survives a breakpoint change while the visitor reads.
      const colorMode = advanced || retainMobileColor ? colorsView : 'styled';
      const siteMode = sitesView, back = background;
      const presentation=stepPresentation(step,trace,feature,{population,evidence});
      root.dataset.step=step.id;root.dataset.stepCount=String(steps.length);
      for(const button of strip.querySelectorAll('button')){if(button.dataset.step===step.id)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');}
      $('stage-label').textContent=presentation.label;$('heading').textContent=step.title;
      // The points step always opens on the Lens points; "Where they started" is the only alternative.
      const inspectingStart=step.id==='sites'&&siteMode==='start';
      const inspectingImageColors=step.id==='colors'&&colorMode==='source'&&(!trace.selection||trace.selection.mask.some(Boolean));
      $('explanation').textContent=inspectingStart?`The faint dots are where the ${population.sampled} points were first placed. Each line runs to where that point is in your mosaic now.`:inspectingImageColors?'This comparison shows the image colors read at each point, before any style color changes.':step.text;
      $('insight').textContent=inspectingStart?'Relax moved each point toward the middle of its cell. The lines join the start and end; they do not trace the path taken.':inspectingImageColors?(analysis.visibleChangedColors?'Switch to Style colors to see the color changes.':'The style leaves these region colors unchanged in this picture.'):presentation.insight;
      $('value').textContent=presentation.value;$('value').hidden=!presentation.value;
      const placement=placementCopy(evidence),compare=step.id==='sites'&&!advanced&&evidence.hasOriginal&&evidence.eligiblePixels>0&&(inspectingStart||!analysis.movement.moved&&!analysis.movement.countDifferent);
      $('placement-comparison').hidden=!compare;
      if(import.meta.env.DEV){$('placement-comparison').dataset.evidence=JSON.stringify(evidence);root.__voroLensDiagnostics={trace,analysis,evidence,view,population,downloadRecoveryReport,displayCache:displayAssets.stats,renderTasks:()=>[...queues.values()].map(q=>q.stats())};}
      $('placement-comparison').dataset.runId=trace.runId;
      $('placement-description').textContent=placement.comparison;
      for(const name of ['higher','lower']){
        $(`${name}-expected`).textContent=`≈ ${evidence[name].expected.toFixed(0)}`;
        $(`${name}-observed`).textContent=String(evidence[name].observed);
      }
      $('placement-outcome').textContent=placement.outcome;
      $('placement-exception').textContent=placement.exception;$('placement-exception').hidden=!placement.exception||!['probability','sites'].includes(step.id);
      $('placement-blue').textContent=placement.blue;$('placement-blue').hidden=step.id!=='sites'||advanced;
      $('math-intro').textContent=inspectingImageColors?`This comparison shows the image colors read at the current point locations.${analysis.visibleChangedColors?' The style transformations below explain how the other view is obtained.':''}`:math.what;
      paragraphs($('detail'),math.how);paragraphs($('equations'),math.equations);paragraphs($('math-why'),math.why);
      for (const [i, p] of [...$('equations').children].entries()) {
        const original = document.createElement('span'); original.textContent = math.equations[i]; original.setAttribute('aria-hidden', 'true');
        p.replaceChildren(original); p.setAttribute('role', 'math'); p.setAttribute('aria-label', equationSpeech(math.equations[i]));
      }
      updateTutorialProgress($('bar'), $('progress'), index, steps.length);
      const focusedNavigation = document.activeElement;
      $('previous').disabled=index===0;$('next').disabled=index===steps.length-1;
      if (focusedNavigation === $('previous') && index === 0) $('next').focus({preventScroll:true});
      if (focusedNavigation === $('next') && index === steps.length-1) $('previous').focus({preventScroll:true});
      $('feature-controls').hidden=step.id!=='features'||analysis.features.length<2;
      $('site-controls').hidden=step.id!=='sites'||analysis.sites.length<2;
      $('color-controls').hidden=step.id!=='colors'||analysis.colors.length<2;
      $('inspect').hidden=$('color-controls').hidden;
      $('seed-background').hidden=step.id!=='sites';$('seed-background').setAttribute('aria-pressed',String(background==='probability'));$('seed-background').textContent=background==='probability'?'Show points on image':'Show points on chances';
      $('cdf-figure').hidden=step.id!=='probability';$('sampling').hidden=!['probability','sites'].includes(step.id);
      for(const [key,value]of [['feature',feature],['sites',sitesView],['colors',colorMode]])for(const button of root.querySelectorAll(`[data-${key}]`))button.setAttribute('aria-pressed',String(button.dataset[key]===value));
      root.dataset.inspection=step.id==='features'?feature:step.id==='sites'?siteMode:step.id==='colors'?colorMode:'';
      const frame=frameForStep(view,step.id),ratio=frame.width/frame.height,focused=frame!==view.full;
      root.dataset.frameShape=ratio<.4?'tall':ratio<.85?'portrait':ratio>1.8?'wide':ratio>1.15?'landscape':'square';
      root.dataset.focus=focused?'selection':'full';root.dataset.roi=[frame.x,frame.y,frame.width,frame.height].join(',');
      reveal.update(trace, step.id, frame);
      mobileLayout.place(mobileViewport.matches, !$('reveal-controls').hidden);
      $('zoom-open').hidden = false;
      sizeStage();
      renderImage(canvas, canvas.parentElement.clientWidth, colorMode);
      if ($('zoom').open) renderZoom();
      canvas.setAttribute('aria-label',`${step.title}: ${trace.source.name}${focused?', closer view of selected area':''}`);
      $('zoom-canvas').setAttribute('aria-label', canvas.getAttribute('aria-label'));
      $('zoom-canvas').setAttribute('aria-describedby', 'trace-caption trace-focus-note');
      $('selection-outline').toggleAttribute('hidden', step.id!=='original'||!view.hasSelection);
      $('point-legend').hidden=step.id!=='sites';$('legend-start').hidden=siteMode!=='start';
      const copy=inspectionCopy(trace,step.id,{analysis,view,population,feature,siteMode,colorMode,advanced,background:back});
      $('caption').textContent=copy.caption;
      $('resolution').textContent=['features','probability'].includes(step.id)?`${focused?'Closer view · ':''}Recorded ${trace.source.width} × ${trace.source.height} measuring grid`:focused?'Closer view · same selected area':view.hasSelection&&step.id==='original'?(trace.selection.kind==='placeholder'?'The outline shows the temporary circle':'The outline shows the applied selection'):'Whole picture';
      $('focus-note').textContent=copy.focus;$('focus-note').hidden=!copy.focus;
      $('view-description-text').textContent = [math.what, copy.caption, copy.focus].filter(Boolean).join(' ');
      speech.update({ index, steps: steps.map(item => ({id: item.id, title: item.title, label: stepPresentation(item, trace, feature, {population,evidence}).label})), title: step.title, explanation: $('explanation').textContent, insight: $('insight').textContent, value: presentation.value, caption: copy.caption, focus: copy.focus, mathIntro: $('math-intro').textContent, math });
      inspectionNote();showActiveStage();
    }
    let drawFrame=0;
    function requestDraw(){if(drawFrame)return;drawFrame=requestAnimationFrame(()=>{drawFrame=0;if(!disposed){draw();anchor.after();}});}
    function rememberView(){if(trace&&steps[index])saveTutorialView({runId:trace.runId,stepId:steps[index].id,feature,sitesView,colorsView,background});}
    function selectStep(next) {
      if (!steps.length) return;
      const resolved = Math.max(0, Math.min(steps.length - 1, next));
      if (resolved === index) { showActiveStage(); return; }
      speech.stop();
      anchor.before();
      index = resolved;
      $('step-status').textContent = `Step ${index + 1} of ${steps.length}. ${steps[index].title}`;
      $('restoration-note').hidden = true;
      rememberView();requestDraw();diagnose('tutorial-step',{step:steps[index].id});
    }
    function renderSteps() {
      const previous = [...strip.querySelectorAll('button')];
      if (previous.length === steps.length && previous.every((button, i) => button.dataset.step === steps[i].id)) return;
      const hadFocus = strip.contains(document.activeElement);
      strip.replaceChildren(...steps.map((step, i) => {
        const li = document.createElement('li'), button = document.createElement('button');
        button.type = 'button'; button.dataset.step = step.id;
        button.setAttribute('aria-description', step.title);
        const number = document.createElement('span'); number.className = 'stage-number'; number.textContent = String(i + 1);
        const label = document.createElement('span'); label.textContent = stepPresentation(step, trace, feature, {population,evidence}).label;
        button.append(number, document.createTextNode(' '), label); li.append(button);
        button.onclick = () => selectStep(i);
        return li;
      }));
      if (hadFocus) strip.querySelectorAll('button')[index]?.focus({ preventScroll: true });
    }
    async function update(value) {
      speech.stop();
      const request=++updateRequest;
      if (disposed) return;
      if (!value) {
        clearPhoto();trace = null; steps = []; index = 0;for(const q of queues.values())q.invalidate();displayAssets.dispose();traceResource.update(0);inspectionResource.update(0);
        strip.replaceChildren();
        $('empty').hidden = false; $('result').hidden = true;
        delete root.__voroLensDiagnostics;
        for (const key of ['runId', 'frameId', 'step', 'stepCount', 'frameShape']) delete root.dataset[key];
        return;
      }
      let oldId = steps[index]?.id;
      if(!oldId){const view=readTutorialView(value.runId);if(view){oldId=resolveStepId(view.stepId);mathExpanded=readMathPreference(view.mathOpen);if(['luminance','edges'].includes(view.feature))feature=view.feature;if(resolveSitesView(view.sitesView))sitesView=resolveSitesView(view.sitesView);if(['styled','source'].includes(view.colorsView)){colorsView=view.colorsView;retainMobileColor=mobileViewport.matches&&colorsView==='source';}if(['source','probability'].includes(view.background))background=view.background;}}
      if(trace?.source.id!==value.source.id)clearPhoto();
      for(const q of queues.values())q.invalidate();visualStatus('Reading this result…');
      let prepared;
      try{prepared=await processor.inspect(value);}catch(error){if(!disposed&&request===updateRequest)visualStatus('This result could not be read. Return to Lens to try again.',false);return;}
      if(disposed||request!==updateRequest)return;
      trace = value;traceResource.update(uniqueBufferBytes(trace));analysis=prepared.analysis;evidence=prepared.evidence;inspectionResource.update(uniqueBufferBytes(analysis));view=resultView(trace);population=sitePopulation(trace,view);steps=tutorialSteps(trace);samplingData();
      oldId=resolveStepId(oldId);root.dataset.activeCount=String(population.active);root.dataset.sampledCount=String(population.sampled??'unavailable');
      $('selection-outline').setAttribute('viewBox',`0 0 ${view.full.width} ${view.full.height}`);for(const path of $('selection-outline').querySelectorAll('path'))path.setAttribute('d',view.outline);
      if (!trace.sampledSites) sitesView = 'lens';
      const matched = steps.findIndex(s => s.id === oldId);
      index = matched >= 0 ? matched : Math.min(index, steps.length - 1);
      renderSteps();
      $('empty').hidden = true; $('result').hidden = false;
      root.dataset.runId = trace.runId; root.dataset.frameId = trace.frameId;
      $('meta').textContent = `${trace.mode === 'sam' ? 'Selected area' : 'Whole image'} · ${trace.style.label}`;
      $('source').textContent = trace.source.name;
      const messages = [];
      if (trace.interruptedRequest) messages.push('An earlier change was interrupted. This is the last saved picture.');
      if (trace.status) messages.push('Lens was still working on a change. This is the picture it had displayed.');
      if (trace.animation.paused && trace.animation.kind !== 'idle') messages.push('Your Lens animation is paused at this frame while you explore.');
      $('status').hidden = !messages.length; $('status').textContent = messages.join(' ');
      root.querySelector('.trace-footnote').textContent = trace.savedOnly
        ? 'This is your saved Lens picture. Return to Lens to continue creating.'
        : 'This follows your Lens picture. Return to Lens to continue creating.';
      draw(); sizeStage(); recoveryUpdate(getRecoveryStatus());
    }
    strip.onkeydown = event => {
      const buttons = [...strip.querySelectorAll('button')], current = buttons.indexOf(event.target);
      if (current < 0) return;
      const target = event.key === 'ArrowRight' ? current + 1 : event.key === 'ArrowLeft' ? current - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : null;
      if (target == null) return;
      event.preventDefault();
      const next = Math.max(0, Math.min(buttons.length - 1, target));
      buttons[next].focus({ preventScroll: true }); selectStep(next);
    };
    $('previous').onclick = () => selectStep(index - 1);
    $('next').onclick = () => selectStep(index + 1);
    for (const b of root.querySelectorAll('[data-feature]')) b.onclick = () => {
      speech.stop();
      feature = b.dataset.feature;
      for (const button of root.querySelectorAll('[data-feature]')) button.setAttribute('aria-pressed', String(button === b));
      requestDraw(); rememberView();
    };
    for (const [attribute, setMode] of [['sites', value => { sitesView = value; }], ['colors', value => { colorsView = value; retainMobileColor = mobileLayout.active && value === 'source'; }]]) {
      for (const button of root.querySelectorAll(`[data-${attribute}]`)) button.onclick = () => {
        speech.stop();
        setMode(button.dataset[attribute]);
        for (const option of root.querySelectorAll(`[data-${attribute}]`)) option.setAttribute('aria-pressed', String(option === button));
        requestDraw(); rememberView();
      };
    }

    $('seed-background').onclick=()=>{speech.stop();background=background==='probability'?'source':'probability';requestDraw();rememberView();};
    $('math').querySelector('summary').onclick = event => {
      event.preventDefault();
      speech.stop();
      mathExpanded = !mathExpanded;
      if (!mathExpanded && !mobileLayout.active) retainMobileColor = false;
      saveMathPreference(mathExpanded);
      requestDraw(); rememberView();
    };
    function renderImage(target, cssWidth, colorMode) {
      const step = steps[index].id;
      if(!['features','probability','density','final','region','delaunay'].includes(step) && !(step==='sites'&&background==='probability'))refreshPhoto();
      const value={trace,step,feature,inspection:{ sites:sitesView,colors:colorMode,background,analysis },view,options:{photo,cssWidth,pixelRatio:Math.min(2,window.devicePixelRatio||1),palette:{gold:getComputedStyle(target).getPropertyValue('--gold').trim()}}};
      const key=JSON.stringify([trace.runId,trace.frameId,step,feature,sitesView,colorMode,background,!!photo,cssWidth,value.options.pixelRatio,value.options.palette]);
      queueFor(target).request(key,value);
    }
    function renderZoom() {
      const colorMode = $('math').open || retainMobileColor ? colorsView : 'styled';
      renderImage($('zoom-canvas'), Math.min(1200, canvas.parentElement.clientWidth * 2), colorMode);
    }
    $('zoom-open').onclick = () => { renderZoom(); $('zoom').showModal(); $('zoom-close').focus(); };
    $('zoom-close').onclick = () => $('zoom').close();
    $('zoom').onclose = () => {
      queues.get($('zoom-canvas'))?.invalidate();
      reveal.hideZoom();
      $('zoom-canvas').width = $('zoom-canvas').height = 0;
      $('zoom-open').focus({ preventScroll: true });
    };
    const onScroll = () => { $('top').hidden = window.scrollY < 240; };
    $('top').onclick = () => {
      const html = document.documentElement, previous = html.style.scrollBehavior;
      if (reduced()) html.style.scrollBehavior = 'auto';
      root.querySelector('header').scrollIntoView({ behavior: behavior(), block: 'start' });
      root.querySelector('header').focus({ preventScroll: true });
      html.style.scrollBehavior = previous;
    };
    let resizeFrame = 0;
    const onResize = () => { cancelAnimationFrame(resizeFrame); resizeFrame=requestAnimationFrame(()=>{if(!disposed)draw();}); };
    const observer = new ResizeObserver(onResize);
    const themeObserver = new MutationObserver(onResize);
    themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    const scheme = matchMedia('(prefers-color-scheme: dark)');
    scheme.addEventListener('change',onResize);
    observer.observe(visual);
    observer.observe(journey);
    observer.observe(stepNavigation);
    observer.observe(mobileLayout.toolbar);
    if (pageHeader) observer.observe(pageHeader);
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    window.addEventListener('resize', onResize);
    document.fonts?.ready.then(()=>{if(!disposed){headingKey='';layoutKey='';sizeStage();}});
    const unsubscribe = subscribeTrace(update);
    const recoveryUpdate=value=>{if(!trace)$('empty').textContent=['loading','empty','error','unavailable'].includes(value.kind)?value.message:'The selected Lens mode is preparing a result. The last saved checkpoint is retained.';const warning=$('local-warning');warning.hidden=!trace||!['error','unavailable'].includes(value.kind);warning.textContent=value.message;
      if(value.kind==='restored'&&!announcedRestorations.has(value)){
        announcedRestorations.add(value);
        $('restoration-note').textContent='Your previous result has been restored.';
        $('restoration-note').hidden=false;
      }
    };
    const stopRecovery=subscribeRecovery(recoveryUpdate);recoveryUpdate(getRecoveryStatus());
    cleanup = () => {
      if(disposed)return;reveal.dispose();speech.dispose();disposed = true;updateRequest++;diagnose('tutorial-unmount');mountedRoot=null;clearPhoto();for(const q of queues.values())q.dispose();processor.dispose();traceResource.release();inspectionResource.release();photoResource.release(); unsubscribe(); stopRecovery(); observer.disconnect(); themeObserver.disconnect(); scheme.removeEventListener('change',onResize); cancelAnimationFrame(resizeFrame);cancelAnimationFrame(drawFrame); displayAssets.dispose(); anchor.dispose();
      $('zoom').close(); $('zoom-canvas').width = $('zoom-canvas').height = 0;
      window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onResize);
      delete root.__voroLensDiagnostics;photo=null;photoFor='';photoRequest++;canvas.width = canvas.height = 0; strip.replaceChildren(); trace = null; steps = [];
    };
    const current = getCurrentTrace();
    if (current) update(current); else {const saved=await loadSavedTrace();if(!disposed&&!trace)void update(saved);}
  };
  document.addEventListener('astro:before-swap', () => cleanup());
  document.addEventListener('astro:page-load', mount);
  mount();
}
