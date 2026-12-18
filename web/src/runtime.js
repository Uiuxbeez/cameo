import { api } from './api';
const loaded=new Map();
function script(src){if(!loaded.has(src))loaded.set(src,new Promise((resolve,reject)=>{const el=document.createElement('script');el.src=src;el.onload=resolve;el.onerror=()=>reject(new Error(`Could not load ${src}`));document.head.append(el);}));return loaded.get(src);}
export function initPage(root,{preview}){
 const abort=new AbortController(),signal=abort.signal,cleanups=[];
 const on=(el,event,handler)=>el?.addEventListener(event,handler,{signal});
 const all=selector=>Array.from(root.querySelectorAll(selector));
 let saved;try{saved=localStorage.getItem('cameo-theme');}catch{}
 const theme=value=>{document.documentElement.dataset.cameoTheme=value;all('.cameo-theme-toggle').forEach(b=>{b.setAttribute('aria-pressed',String(value==='dark'));b.setAttribute('aria-label',`Switch to ${value==='dark'?'light':'dark'} mode`);b.innerHTML=`<i class="ti ti-${value==='dark'?'sun':'moon'}"></i>`;});};
 theme(saved||'light');all('.cameo-theme-toggle').forEach(b=>on(b,'click',()=>{const value=document.documentElement.dataset.cameoTheme==='dark'?'light':'dark';theme(value);try{localStorage.setItem('cameo-theme',value);}catch{}}));
 const scroll=()=>{root.querySelector('.s2-header')?.classList.toggle('is-scrolled',window.scrollY>10);const top=root.querySelector('.hero-section-one > .header-top');if(top)top.hidden=window.scrollY>10;};on(window,'scroll',scroll);scroll();
 on(root.querySelector('.back-to-top button'),'click',()=>window.scrollTo({top:0,behavior:'smooth'}));
 const closeMenu=()=>{root.querySelector('#mobile_btn')?.setAttribute('aria-expanded','false');document.documentElement.classList.remove('menu-opened');root.querySelector('.main-menu-wrapper')?.classList.remove('opened');root.querySelector('.sidebar-overlay')?.classList.remove('opened');};
 root.querySelector('#mobile_btn')?.setAttribute('aria-expanded','false');
 on(root.querySelector('#mobile_btn'),'click',()=>{root.querySelector('#mobile_btn').setAttribute('aria-expanded','true');document.documentElement.classList.add('menu-opened');root.querySelector('.main-menu-wrapper')?.classList.add('opened');root.querySelector('.sidebar-overlay')?.classList.add('opened');});
 on(root.querySelector('#menu_close'),'click',closeMenu);on(root.querySelector('.sidebar-overlay'),'click',closeMenu);
 all('.has-submenu > a').forEach(a=>on(a,'click',e=>{if(window.innerWidth<992){e.preventDefault();const menu=a.nextElementSibling;menu.style.display=menu.style.display==='block'?'none':'block';a.setAttribute('aria-expanded',String(menu.style.display==='block'));}}));
 const topInfo=root.querySelector('.hero-section-one > .header-top > div');
 const navbar=root.querySelector('.s2-header .navbar');
 if(topInfo&&navbar){const align=()=>{const rect=navbar.getBoundingClientRect();topInfo.style.width=rect.width+'px';topInfo.style.maxWidth='none';topInfo.style.marginLeft=rect.left+'px';topInfo.style.marginRight='0';topInfo.style.padding='0';};const observer=new ResizeObserver(align);observer.observe(navbar);on(window,'resize',align);align();cleanups.push(()=>observer.disconnect());}
 const slides=all('.cameo-hero-slider > .tab-content > .tab-pane');
 const fill=root.querySelector('.cameo-hero-progress > span');
 if(slides.length>1 && !matchMedia('(prefers-reduced-motion: reduce)').matches){
  // Each slide shows for HOLD ms while the top line fills (halved from 6 s at the client's request, Dec 2026)
  const HOLD=3000;
  let active=Math.max(0,slides.findIndex(s=>s.classList.contains('active'))),elapsed=0,previous=null,frame;
  const tick=time=>{if(previous!==null)elapsed+=time-previous;previous=time;
   if(elapsed>HOLD && (!fill||fill.style.transform==='scaleX(1)')){slides[active].classList.remove('active','show');active=(active+1)%slides.length;slides[active].classList.add('active','show');elapsed=0;}
   if(fill)fill.style.transform='scaleX('+Math.min(elapsed/HOLD,1)+')';frame=requestAnimationFrame(tick);
  };
  on(document,'visibilitychange',()=>{previous=null;});frame=requestAnimationFrame(tick);cleanups.push(()=>cancelAnimationFrame(frame));
 }
 // Older saved pages lost details/summary tags during sanitization. Restore
 // the surviving question text and answer paragraphs without replacing edits.
 all('.signage-faq .col-lg-7').forEach(column=>{
  if(column.querySelector('details'))return;
  Array.from(column.childNodes).forEach(node=>{
   if(node.nodeType!==3||!node.textContent.trim())return;
   let answer=node.nextSibling;while(answer?.nodeType===3&&!answer.textContent.trim())answer=answer.nextSibling;if(answer?.tagName!=='P')return;
   const details=document.createElement('details'),summary=document.createElement('summary');
   details.className='signage-faq-item';summary.textContent=node.textContent.trim();node.replaceWith(details);details.append(summary,answer);
  });
 });
 all('.ca-client-track').forEach(track=>{if(!track.firstElementChild)return;const clone=track.firstElementChild.cloneNode(true);clone.setAttribute('aria-hidden','true');clone.querySelectorAll('[tabindex]').forEach(el=>el.removeAttribute('tabindex'));track.append(clone);cleanups.push(()=>clone.remove());});
 all('.s2-portfolio').forEach(section=>section.querySelectorAll('[data-filter]').forEach(button=>on(button,'click',()=>{section.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));section.querySelectorAll('[data-category]').forEach(card=>card.hidden=button.dataset.filter!=='All'&&button.dataset.filter!==card.dataset.category);})));
 const template=root.querySelector('#project-cards'),results=root.querySelector('#project-results'),more=root.querySelector('#load-projects');let lightbox;
 if(template&&results&&more){const cards=Array.from(template.content.children),inView=filter=>filter==='All'?cards:cards.filter(c=>c.dataset.category===filter);let matching=inView(root.querySelector('.ca-project-filters [aria-pressed="true"]')?.dataset.filter||'All'),shown=0;const step=Number(results.dataset.batch)||6;const render=()=>{const batch=matching.slice(shown,shown+step).map(c=>c.cloneNode(true));results.append(...batch);shown+=batch.length;more.hidden=shown>=matching.length;root.querySelector('.ca-project-status').textContent=`Showing ${shown} of ${matching.length} photos`;lightbox?.reload();return batch[0];};
 all('.ca-project-filters [data-filter]').forEach(button=>on(button,'click',()=>{all('.ca-project-filters [data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));matching=inView(button.dataset.filter);shown=0;results.replaceChildren();render();}));on(more,'click',()=>render()?.querySelector('a')?.focus({preventScroll:true}));render();let lastY=window.scrollY;on(window,'scroll',()=>{const down=window.scrollY>lastY;lastY=window.scrollY;if(down&&!more.hidden&&results.getBoundingClientRect().bottom<innerHeight+100)render();});}
 // Photos that change per visit (Home Head Office card): data-random-src and data-random-alt hold the
 // choices, split by "|". The markup's own src is the first choice, so the card works without JavaScript.
 all('img[data-random-src]').forEach(img=>{
  const srcs=img.dataset.randomSrc.split('|'),alts=(img.dataset.randomAlt||'').split('|'),i=Math.floor(Math.random()*srcs.length);
  img.src=srcs[i];if(alts[i])img.alt=alts[i];
 });
 // Looping project videos (Home About card): play only while on screen, start muted. In the video's
 // [data-video-scope]: [data-video-toggle] pauses and plays, [data-video-sound] turns the sound on and off.
 all('video[data-bg-video]').forEach(video=>{
  const scope=video.closest('[data-video-scope]')||video.parentElement,toggle=scope.querySelector('[data-video-toggle]'),sound=scope.querySelector('[data-video-sound]');
  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,visible=false,muted=true;
  const sync=()=>{video.muted=muted;video.loop=true;if(visible&&!paused)video.play().catch(()=>{if(!muted){muted=true;sync();}});else video.pause();
   if(toggle){toggle.setAttribute('aria-label',`${paused?'Play':'Pause'} video`);toggle.setAttribute('aria-pressed',String(paused));toggle.innerHTML=`<i class="ti ti-player-${paused?'play':'pause'}" aria-hidden="true"></i>`;}
   if(sound){sound.setAttribute('aria-label',`Turn sound ${muted?'on':'off'}`);sound.setAttribute('aria-pressed',String(!muted));sound.innerHTML=`<i class="ti ti-volume${muted?'-off':''}" aria-hidden="true"></i>`;}};
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();},{threshold:0.25});observer.observe(scope);cleanups.push(()=>observer.disconnect());
  on(toggle,'click',()=>{paused=!paused;sync();});
  on(sound,'click',()=>{muted=!muted;if(!muted)paused=false;sync();});
  sync();
 });
 // Service photo galleries (scripts/service-gallery.mjs): filter chips by group, and past data-initial photos a
 // "Show all" button. Hidden photos also leave the lightbox, so it steps through only what is shown.
 all('.cs-gallery').forEach(gallery=>{
  const grid=gallery.querySelector('.cs-gallery-grid'),items=Array.from(grid?.children||[]),chips=Array.from(gallery.querySelectorAll('[data-gallery-filter]')),showAll=gallery.querySelector('[data-gallery-more]'),limit=Number(grid?.dataset.initial)||0;
  let filter='all',open=!limit;
  const render=()=>{let shown=0,total=0,firstNew=null;items.forEach(li=>{const match=filter==='all'||li.dataset.group===filter;if(match)total++;const show=match&&(open||shown<limit);if(show){shown++;if(li.hidden&&!firstNew)firstNew=li;}li.hidden=!show;li.querySelector('a')?.classList.toggle('image-popup',show);});if(showAll){showAll.hidden=open||total<=limit;showAll.textContent=`Show all ${total} photos`;}lightbox?.reload();return firstNew;};
  chips.forEach(chip=>on(chip,'click',()=>{filter=chip.dataset.galleryFilter;chips.forEach(c=>c.setAttribute('aria-pressed',String(c===chip)));render();}));
  on(showAll,'click',()=>{open=true;render()?.querySelector('a')?.focus();});
  render();
 });
 all('#ca-enquiry').forEach(form=>{
  const note=form.querySelector('[role="status"]');on(form,'submit',async e=>{e.preventDefault();if(preview){if(note)note.textContent='Preview only. Enquiries are submitted from the published page.';return;}const button=form.querySelector('[type="submit"]');button.disabled=true;try{const data=Object.fromEntries(new FormData(form));const result=await api('/enquiries',{method:'POST',body:JSON.stringify(data)});if(note)note.textContent=result.message;form.reset();}catch(error){if(note)note.textContent=error.message;}finally{button.disabled=false;}});
 });
 if(document.documentElement.classList.contains('cameo-home-enh'))import('./home-motion.js').then(m=>{if(signal.aborted)return;cleanups.push(m.initHomeMotion(root));}).catch(error=>console.warn(error.message));
 if(preview)on(root,'click',e=>{const a=e.target.closest('a');if(a?.getAttribute('href')&&!a.getAttribute('href').startsWith('#'))e.preventDefault();});
 (async()=>{
  try{
   await script('/assets/js/bootstrap.bundle.min.js');
   if(signal.aborted)return;
   if(root.querySelector('.swiper')){await script('/assets/plugins/swiper/swiper-bundle.min.js');if(signal.aborted)return;all('.swiper').forEach(el=>{const instance=new window.Swiper(el,{slidesPerView:1,spaceBetween:24,loop:el.querySelectorAll('.swiper-slide').length>3,autoplay:matchMedia('(prefers-reduced-motion: reduce)').matches?false:{delay:5000},breakpoints:{768:{slidesPerView:2},1200:{slidesPerView:3}},navigation:{nextEl:el.parentElement.querySelector('.swiper-button-next'),prevEl:el.parentElement.querySelector('.swiper-button-prev')},pagination:{el:el.querySelector('.swiper-pagination'),clickable:true}});cleanups.push(()=>instance.destroy());});}
   if(root.querySelector('.image-popup,.video-popup')){await script('/assets/plugins/lightbox/glightbox.min.js');if(signal.aborted)return;lightbox=window.GLightbox({selector:'.image-popup,.video-popup'});lightbox.on('slide_after_load',({slideNode})=>slideNode.querySelector('video[data-autoplay]')?.play().catch(()=>{}));cleanups.push(()=>lightbox.destroy());}
   const mapEl=root.querySelector('#cameo-uae-map');
   if(mapEl){await script('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js');if(signal.aborted)return;const L=window.L,map=L.map(mapEl,{scrollWheelZoom:false}).setView([24.65,54.8],7);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; OpenStreetMap contributors'}).addTo(map);const places={dubai:[25.2048,55.2708],abudhabi:[24.4539,54.3773],sharjah:[25.3463,55.4209]};Object.entries(places).forEach(([name,point])=>{const label=name==='abudhabi'?'Abu Dhabi':name==='dubai'?'Dubai':'Sharjah',left=name==='dubai';L.marker(point,{title:label,alt:label,icon:L.divIcon({className:'cameo-live-pin-wrap',html:'<span class="cameo-live-pin"></span>',iconSize:[40,40],iconAnchor:[20,34]})}).addTo(map).bindTooltip(label,{permanent:true,direction:left?'left':'right',offset:[left?-12:12,-16],className:'cameo-map-tooltip'});});all('[data-location]').forEach(b=>on(b,'click',()=>{map.flyTo(places[b.dataset.location],10);all('[data-location]').forEach(x=>x.classList.toggle('is-selected',x===b));}));cleanups.push(()=>map.remove());}
  }catch(error){console.warn(error.message);}
 })();
 return()=>{abort.abort();cleanups.forEach(fn=>fn());closeMenu();all('.offcanvas').forEach(el=>window.bootstrap?.Offcanvas?.getInstance(el)?.dispose());document.querySelectorAll('.offcanvas-backdrop').forEach(el=>el.remove());};
}
