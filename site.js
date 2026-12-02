(()=>{
  'use strict';
  const root=document.documentElement;
  const theme=document.getElementById('theme');
  const menu=document.getElementById('menu');
  const mobile=document.getElementById('mobile-nav');
  const safeStorage={
    read(k){try{return window.localStorage.getItem(k)}catch(_){return null}},
    write(k,v){try{window.localStorage.setItem(k,v)}catch(_){} }
  };
  if(safeStorage.read('turbine-theme')==='light')root.dataset.theme='light';
  const isLight=()=>root.dataset.theme==='light';
  function updateTheme(){
    if(!theme)return;
    const action=isLight()?'Dark':'Light';
    theme.textContent=isLight()?'◑ Dark mode':'◐ Light mode';
    theme.setAttribute('aria-label',`Switch to ${action.toLowerCase()} mode`);
    theme.setAttribute('title',`Switch to ${action.toLowerCase()} mode`);
    theme.setAttribute('aria-pressed',String(isLight()));
  }
  updateTheme();
  theme?.addEventListener('click',()=>{
    root.dataset.theme=isLight()?'dark':'light';
    safeStorage.write('turbine-theme',root.dataset.theme);
    updateTheme();
  });
  function closeMenu(returnFocus=false){
    if(!mobile||!menu)return;
    mobile.classList.remove('open');
    menu.setAttribute('aria-expanded','false');
    menu.setAttribute('aria-label','Open navigation');
    if(returnFocus)menu.focus();
  }
  menu?.setAttribute('aria-label','Open navigation');
  menu?.addEventListener('click',()=>{
    if(!mobile)return;
    const willOpen=!mobile.classList.contains('open');
    mobile.classList.toggle('open',willOpen);
    menu.setAttribute('aria-expanded',String(willOpen));
    menu.setAttribute('aria-label',willOpen?'Close navigation':'Open navigation');
  });
  mobile?.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&mobile?.classList.contains('open'))closeMenu(true);
  });
  document.addEventListener('click',e=>{
    if(mobile?.classList.contains('open')&&!mobile.contains(e.target)&&!menu?.contains(e.target))closeMenu();
  });

  // R5: native product disclosure with dismissal and focus restoration.
  const product=document.querySelector('.r5-product');
  const productSummary=product?.querySelector('summary');
  function closeProduct(focus=false){if(product?.open){product.open=false;if(focus)productSummary?.focus()}}
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&product?.open){e.preventDefault();closeProduct(true)}});
  document.addEventListener('pointerdown',e=>{if(product?.open&&!product.contains(e.target))closeProduct()});
  product?.addEventListener('click',e=>{if(e.target.closest('a'))closeProduct()});
  function syncHeaderMode(){
    if(menu&&getComputedStyle(menu).display==='none')closeMenu();
    if(product&&getComputedStyle(product.closest('.nav')).display==='none')closeProduct();
  }
  window.addEventListener('resize',syncHeaderMode,{passive:true});
  // Reveal an existing deep-linked target within a disclosure, without removing the anchor.
  function revealHash(){
    let id;try{id=decodeURIComponent(window.location.hash.slice(1))}catch(_){return}
    if(!id)return;const target=document.getElementById(id);if(!target)return;
    let el=target.parentElement;let changed=false;
    while(el){if(el.tagName==='DETAILS'&&!el.open){el.open=true;changed=true}el=el.parentElement}
    if(changed)requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
  }
  window.addEventListener('hashchange',revealHash);revealHash();
  // Keep actual sticky-header height in the anchor/overlay layout contract.
  const header=document.querySelector('.header');
  const headerRow=header?.querySelector('.head-inner');
  if(headerRow&&typeof ResizeObserver==='function'){
    const headerObserver=new ResizeObserver(()=>{
      root.style.setProperty('--header-height',`${Math.ceil(headerRow.getBoundingClientRect().height+1)}px`);
      syncHeaderMode();
    });
    headerObserver.observe(headerRow);
    if(menu)headerObserver.observe(menu);
  }

  // Page-chapter navigation: desktop remains visible; small layouts collapse.
  const chapterNav=document.querySelector('[data-chapters]');
  if(chapterNav){
    const toggle=chapterNav.querySelector('.chapter-toggle');
    const links=chapterNav.querySelector('.chapter-links');
    let wasCompact=null;
    function chapterViewport(){
      const compact=window.matchMedia('(max-width:1120px)').matches;
      if(compact!==wasCompact){
        links.hidden=compact;
        toggle?.setAttribute('aria-expanded',String(!compact));
        wasCompact=compact;
      }
    }
    chapterViewport();
    window.addEventListener('resize',chapterViewport,{passive:true});
    toggle?.addEventListener('click',()=>{
      links.hidden=!links.hidden;
      toggle.setAttribute('aria-expanded',String(!links.hidden));
    });
    links.addEventListener('click',e=>{
      if(e.target.closest('a')&&window.matchMedia('(max-width:1120px)').matches){
        links.hidden=true;toggle.setAttribute('aria-expanded','false');
      }
    });
    const chapterLinks=[...links.querySelectorAll('a[href^="#"]')];
    const sections=chapterLinks.map(a=>document.getElementById(a.hash.slice(1)));
    let scheduled=false;
    function updateCurrentChapter(){
      scheduled=false;
      const header=document.querySelector('.header');
      const base=(header?.getBoundingClientRect().height||82)+55;
      const pad=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
      const margin=sections[0]?(parseFloat(getComputedStyle(sections[0]).scrollMarginTop)||0):0;
      const offset=Math.max(base,pad+margin+12);
      let current=0;
      for(let i=0;i<sections.length;i++){
        const element=sections[i];
        if(element&&element.getBoundingClientRect().top<=offset)current=i;
      }
      const previous=links.querySelector('[aria-current=location]');
      chapterLinks.forEach((a,i)=>{
        if(i===current)a.setAttribute('aria-current','location');
        else a.removeAttribute('aria-current');
      });
      const selected=chapterLinks[current];
      if(selected&&selected!==previous&&!wasCompact){
        const lr=links.getBoundingClientRect(),ar=selected.getBoundingClientRect();
        if(ar.top<lr.top)links.scrollTop-=lr.top-ar.top+8;
        else if(ar.bottom>lr.bottom)links.scrollTop+=ar.bottom-lr.bottom+8;
      }
    }
    const scheduleChapter=()=>{
      if(!scheduled){scheduled=true;window.requestAnimationFrame(updateCurrentChapter)}
    };
    chapterLinks.forEach((a,i)=>a.addEventListener('click',()=>{
      chapterLinks.forEach((other,j)=>{
        if(i===j)other.setAttribute('aria-current','location');
        else other.removeAttribute('aria-current');
      });
      window.setTimeout(scheduleChapter,300);
    }));
    window.addEventListener('scroll',scheduleChapter,{passive:true});
    window.addEventListener('resize',scheduleChapter,{passive:true});
    window.addEventListener('hashchange',scheduleChapter);
    updateCurrentChapter();
  }

  // R8: keep the floating trial link clear of focused controls and the last page content.
  const trialLaunch=document.querySelector('.trial-launch');
  if(trialLaunch){
    let trialFrame=0;
    function measureTrial(){
      trialFrame=0;
      const fixed=getComputedStyle(trialLaunch).position==='fixed';
      const rect=trialLaunch.getBoundingClientRect();
      const inset=fixed?Math.max(0,window.innerHeight-rect.bottom):0;
      root.style.setProperty('--trial-clearance',`${Math.ceil(rect.height+inset+22)}px`);
      const focus=document.activeElement;
      const box=focus?.getBoundingClientRect();
      const overlaps=Boolean(fixed&&focus&&focus!==document.body&&focus!==root&&focus!==trialLaunch&&box&&box.width&&box.height&&box.left<rect.right+6&&box.right>rect.left-6&&box.top<rect.bottom+6&&box.bottom>rect.top-6);
      trialLaunch.toggleAttribute('data-focus-overlap',overlaps);
    }
    function scheduleTrial(){if(!trialFrame)trialFrame=requestAnimationFrame(measureTrial)}
    measureTrial();
    if(typeof ResizeObserver==='function')new ResizeObserver(scheduleTrial).observe(trialLaunch);
    window.addEventListener('resize',scheduleTrial,{passive:true});
    window.addEventListener('scroll',scheduleTrial,{passive:true});
    document.addEventListener('focusin',measureTrial);
    document.addEventListener('focusout',scheduleTrial);
  }

  // WEB-01 preview boundary: no network, mailto or tenant action is authorised.
  const form=document.querySelector('#enquiry');
  const status=document.querySelector('#form-status');
  const setStatus=(message)=>{if(status){status.textContent=message;status.classList.add('status-notice')}};
  if(form){
    const purpose=form.dataset.enquiryPurpose==='trial-interest'?'trial-interest':'general';
    setStatus(purpose==='trial-interest'?'Preview only: use sample details. No account, enquiry or trial is created.':'Preview only: no enquiry service is connected. Your information stays in this browser.');
    form.addEventListener('submit',e=>{
      e.preventDefault();
      const required=[...form.querySelectorAll('[required]')];
      for(const input of required){
        if(typeof input.value==='string')input.value=input.value.trim();
      }
      if(!form.reportValidity()){
        setStatus(purpose==='trial-interest'?'Please complete the three required trial details. Nothing has been sent.':'Please complete the required fields to check your enquiry. Nothing has been sent.');
        return;
      }
      const message=purpose==='trial-interest'
        ? 'Your trial details pass the local checks. Activation is not yet available. No information was sent and no account or trial was created.'
        : 'Your enquiry details pass the local form checks. This preview cannot send the request or initiate a trial.';
      setStatus(message);
      window.TURBINE_Telemetry?.emit('contact_attempt_blocked');
    });
  }

})();
