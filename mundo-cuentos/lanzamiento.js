(function(){
  const monthly='S/ 9.90 al mes';
  const annual='S/ 50 al año';

  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const hasFamilyAccess=()=>Boolean(window.JufanticsAccess?.hasActiveAccount?.()||window.JufanticsAccount?.hasAccess?.());
  const isFreeStory=slug=>document.querySelector(`[data-owned-story="${CSS.escape(slug)}"]`)?.dataset.free==='true';
  const storyUrl=slug=>slug==='rio-un-lugar-cerquita'?'rio-cuento.html':`lector-cuento.html?cuento=${encodeURIComponent(slug)}`;
  const activityUrl=(slug,age='6-8',preview=false)=>`${preview?'actividades-cuento.html':'experiencias.html'}?cuento=${encodeURIComponent(slug)}&edad=${encodeURIComponent(age)}${preview?'&modo=prueba':''}`;

  function cancelStrayVoice(){
    if('speechSynthesis' in window)window.speechSynthesis.cancel();
  }

  function applyAudience(){
    const childMode=window.JufanticsAccount?.active?.().type==='minor';
    document.querySelectorAll('[data-adult-commercial]').forEach(element=>{element.hidden=childMode});
  }

  function silenceReader(){
    cancelStrayVoice();
    const frame=document.querySelector('#lector iframe.readerframe');
    if(!frame||frame.src==='about:blank')return;
    try{
      frame.contentWindow?.speechSynthesis?.cancel();
      frame.contentDocument?.querySelectorAll('audio').forEach(audio=>{audio.pause();audio.currentTime=0});
    }catch(_){/* Protección adicional para el lector integrado. */}
  }

  function welcomeVideo(){
    const welcomeKey='jufantics_welcome_seen_v2';
    const requestedPage=location.hash.slice(1);
    if(requestedPage&&requestedPage!=='inicio')return;
    if(document.getElementById('jufanticoWelcome')||sessionStorage.getItem(welcomeKey)==='1')return;
    document.body.insertAdjacentHTML('afterbegin',`<aside id="jufanticoWelcome" class="welcome-video" aria-labelledby="welcomeVideoTitle"><div class="welcome-video-card"><button class="welcome-close" id="welcomeClose" type="button" aria-label="Cerrar bienvenida">×</button><div class="welcome-video-copy"><span>JUFANTICS · Mundo de Cuentos</span><h2 id="welcomeVideoTitle">¡Hola! Soy Jufántico</h2><p>La plataforma ya está lista. Puedes explorar ahora o escuchar mi saludo.</p></div><div class="welcome-media" hidden><img src="jufantico_canon.png" alt="Jufántico, compañero lector de JUFANTICS"><video id="jufanticoWelcomeVideo" muted playsinline preload="none" poster="jufantico_canon.png" aria-label="Video de bienvenida de Jufántico"><source src="assets/jufantico-bienvenida.mp4" type="video/mp4"></video></div><div class="welcome-video-actions"><button class="btn gold" id="welcomeListen" type="button">🔊 Escuchar saludo</button><button class="btn light" id="welcomeEnter" type="button">Seguir explorando</button><a class="btn alt" href="cuenta.html">Mi cuenta</a></div><p class="welcome-video-note" id="welcomeVideoNote">El video solo se descarga si eliges escucharlo.</p></div></aside>`);
    const overlay=document.getElementById('jufanticoWelcome');
    const video=document.getElementById('jufanticoWelcomeVideo');
    let autoClose=setTimeout(()=>close(),12000);
    const close=()=>{clearTimeout(autoClose);video.pause();sessionStorage.setItem(welcomeKey,'1');overlay.classList.add('closing');setTimeout(()=>overlay.remove(),260)};
    document.getElementById('welcomeClose').onclick=close;
    document.getElementById('welcomeListen').onclick=()=>{clearTimeout(autoClose);cancelStrayVoice();overlay.classList.add('video-playing');overlay.querySelector('.welcome-media').hidden=false;video.muted=false;video.currentTime=0;video.play().then(()=>{document.getElementById('welcomeListen').textContent='⏸ Reproduciendo saludo'}).catch(()=>{document.getElementById('welcomeVideoNote').textContent='Este teléfono no pudo reproducir el saludo. La plataforma sigue disponible.'})};
    document.getElementById('welcomeEnter').onclick=close;
    video.addEventListener('ended',close,{once:true});
    video.addEventListener('playing',()=>overlay.classList.add('video-ready'),{once:true});
    video.addEventListener('error',()=>{overlay.classList.add('video-unavailable');document.getElementById('welcomeVideoNote').textContent='El saludo en video no está disponible en este teléfono. Jufántico sí te acompaña y puedes entrar normalmente.'},{once:true});
  }

  cancelStrayVoice();

  window.requestPremium=function(title='la biblioteca JUFANTICS',plan=''){
    if(window.JufanticsAccount?.hasAccess?.()&&!window.JufanticsAccount?.isAdult?.()){
      alert('Las consultas de pago se realizan únicamente desde el perfil adulto.');
      window.JufanticsAccount.open();return;
    }
    const dialog=document.getElementById('launchAccess');
    const selected=plan?` Me interesa el plan ${plan}.`:'';
    document.getElementById('launchStory').textContent=title;
    const subject=encodeURIComponent('Solicitud de acceso JUFANTICS');
    const body=encodeURIComponent(`Hola JUFANTICS:\n\nDeseo información privada para acceder a ${title}.${selected}\n\nComprendo que no existe cobro automático.`);
    document.getElementById('launchWhatsApp').href=`mailto:jufantics@gmail.com?subject=${subject}&body=${body}`;
    if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
  };
  window.openOwnedStory=slug=>{
    if(hasFamilyAccess()||isFreeStory(slug)){location.href=storyUrl(slug);return}
    const card=document.querySelector(`[data-owned-story="${CSS.escape(slug)}"]`);
    requestPremium(card?.querySelector('h3')?.textContent||'este cuento');
  };
  window.openOwnedActivities=(slug,age,preview=false)=>{
    if(hasFamilyAccess()||isFreeStory(slug)||preview){location.href=activityUrl(slug,age||document.querySelector(`[data-owned-story="${CSS.escape(slug)}"]`)?.dataset.v2Age,preview&&!hasFamilyAccess()&&!isFreeStory(slug));return}
    const card=document.querySelector(`[data-owned-story="${CSS.escape(slug)}"]`);
    requestPremium(card?.querySelector('h3')?.textContent||'este cuento');
  };

  function accessDialog(){
    if(document.getElementById('launchAccess'))return;
    document.body.insertAdjacentHTML('beforeend',`<dialog id="launchAccess" class="launch-dialog" data-adult-commercial aria-labelledby="launchAccessTitle"><button class="launch-close" aria-label="Cerrar" onclick="this.closest('dialog').close()">×</button><div class="eyebrow">Zona adulta · Acceso acompañado</div><h2 id="launchAccessTitle">Biblioteca JUFANTICS</h2><p><strong id="launchStory">Este cuento</strong> forma parte del catálogo propio. Para abrirlo, entra con una cuenta familiar activa.</p><div class="launch-mini-plans"><span>${monthly} · 1 perfil menor</span><span>${annual} · hasta 2 perfiles menores</span></div><div class="actions launch-access-actions"><a class="btn gold" href="cuenta.html">Entrar o crear cuenta</a><a class="btn" href="cuenta.html?accion=recuperar">Recuperar acceso</a><button class="btn light" type="button" onclick="this.closest('dialog').close()">Seguir explorando</button></div><details class="launch-email-option"><summary>Contactar a JUFANTICS</summary><p class="fine">Si necesitas ayuda, este enlace abre la aplicación de correo de tu dispositivo.</p><a id="launchWhatsApp" class="btn light">Solicitar por correo</a></details></dialog>`);
  }

  function subscription(){
    const home=document.getElementById('inicio');
    const anchor=home?.querySelector('.v2-quick');
    if(!anchor||home.querySelector('.launch-offer'))return;
    anchor.insertAdjacentHTML('afterend',`<section class="launch-offer section" data-adult-commercial aria-labelledby="launchOfferTitle"><div><div class="eyebrow">Elige cómo empezar</div><h2 id="launchOfferTitle">Tres experiencias gratuitas. Una biblioteca para seguir creciendo.</h2><p>Conoce <strong>Los tres cerditos</strong>, <strong>Río</strong> y <strong>Dino Mordelones</strong> con lectura, voz y actividades. Los demás cuentos propios requieren una cuenta familiar activa.</p></div><div class="launch-plans"><article><span>Cuenta de lector</span><h3>Acceso gratuito</h3><strong>S/ 0.00</strong><p>Tres experiencias de lectura y actividades incluidas.</p><button class="btn light" onclick="go('lector')">Comenzar</button></article><article class="recommended"><span>Acceso flexible</span><h3>Mensual</h3><strong>S/ 9.90</strong><p>Cuenta adulta y un perfil lector durante el mes.</p><button class="btn" onclick="requestPremium('la biblioteca completa','mensual de S/ 9.90')">Solicitar acceso</button></article><article><span>Mejor valor familiar</span><h3>Anual</h3><strong>S/ 50.00</strong><p>Cuenta adulta y hasta dos perfiles lectores durante un año.</p><button class="btn gold" onclick="requestPremium('la biblioteca completa','anual de S/ 50')">Elegir anual</button></article></div><div class="actions"><button class="btn alt" type="button" onclick="JufanticsPWA.install()">📲 Instalar JUFANTICS</button></div><p class="fine">Solicitud y verificación manual por correo. No se activa ninguna renovación ni cargo desde esta página.</p></section>`);
  }

  function lockPremiumCards(){
    document.querySelectorAll('[data-owned-story]').forEach(card=>{
      const slug=card.dataset.ownedStory,free=card.dataset.free==='true',active=hasFamilyAccess();
      const mode=free?'free':active?'active':'locked';
      if(card.dataset.launchMode===mode)return;
      card.dataset.launchMode=mode;
      const status=card.querySelector('.v2-status');
      const actions=card.querySelector('.actions');
      if(free){if(status)status.textContent='Lectura gratuita';return}
      if(active){
        card.dataset.launchLocked='false';
        if(status)status.textContent='Cuenta familiar activa · Lectura habilitada';
        if(actions)actions.innerHTML=`<button class="btn" onclick="openOwnedStory('${esc(slug)}')">Leer</button><button class="btn alt" onclick="openOwnedActivities('${esc(slug)}','${esc(card.dataset.v2Age||'6-8')}')">Actividades</button>`;
      }else{
        card.dataset.launchLocked='true';
        if(status)status.textContent='Catálogo propio · Acceso protegido';
        if(actions)actions.innerHTML=`<button class="btn alt" onclick="openOwnedActivities('${esc(slug)}','${esc(card.dataset.v2Age||'6-8')}',true)">Probar 2 actividades</button><button class="btn" onclick="requestPremium('${esc(card.querySelector('h3')?.textContent)}')">Ver acceso completo</button>`;
      }
    });
  }

  function publicLibrary(){
    lockPremiumCards();
    const shelf=document.querySelector('.v2-library');
    if(shelf&&!shelf.dataset.launchObserved){
      shelf.dataset.launchObserved='true';
      new MutationObserver(lockPremiumCards).observe(shelf,{childList:true,subtree:true});
    }
    const note=document.querySelector('.v2-shelf-note');
    if(note)note.innerHTML='<h3>Una biblioteca cuidada, no una carpeta de descargas</h3><p>Los cuentos propios se leen dentro de la experiencia JUFANTICS. Los tres cerditos, Río y Dino Mordelones son gratuitos; los otros catorce cuentos se habilitan con una cuenta familiar activa. Los libros de terceros solo aparecen como referencias editoriales mientras se verifican derechos.</p><div class="v2-audit"><span>3 experiencias gratuitas</span><span>14 cuentos premium</span><span>0 libros de terceros publicados</span></div>';
    const intro=document.querySelector('#biblioteca .v4-policy');
    if(intro)intro.innerHTML='<strong>Lectura en pantalla.</strong> Los libros no incluyen descarga. Puedes conservar únicamente tus dibujos, textos, diplomas y creaciones propias.';
    const ownStories=document.querySelector('.v2-featured-book .v2-book-body p');
    if(ownStories)ownStories.textContent='Las historias propias forman parte del catálogo protegido. Puedes conocer sus portadas y solicitar acceso; sus páginas no se ofrecen como archivos descargables.';
    const comic=document.querySelector('#comics .v4-card');
    if(comic){
      const comicActions=comic.querySelector('.actions');
      if(comicActions)comicActions.innerHTML=hasFamilyAccess()?'<button class="btn" onclick="openOwnedStory(\'nico-comic\')">Leer</button><button class="btn alt" onclick="openOwnedActivities(\'nico-comic\',\'6-8\')">Actividades</button>':'<button class="btn" onclick="requestPremium(\'Nico · Cómic de fútbol\')">Ver opciones de acceso</button>';
    }
  }

  async function publicDomain(){
    if(document.getElementById('dominio-publico'))return;
    const main=document.querySelector('main.container');
    const family=document.getElementById('familia');
    const section=document.createElement('section');
    section.id='dominio-publico';section.className='page';
    section.innerHTML='<div class="public-domain-hero"><div><div class="eyebrow">Biblioteca clásica en preparación</div><h2>Historias que podemos volver a contar con una voz propia.</h2><p class="lead">Estas obras originales y relatos tradicionales son candidatos para nuevas adaptaciones JUFANTICS. Cada edición tendrá texto, ilustraciones, narración y actividades propias.</p></div><img src="assets/clasicos/biblioteca-clasica-hero.png" alt="Un libro abierto despliega montañas, bosque, mar y mundos de imaginación"></div><div class="v4-policy"><strong>Importante:</strong> que una obra original sea de dominio público o un relato sea tradicional no autoriza copiar una traducción, portada, ilustración, audio o edición moderna. Cada archivo se revisa antes de publicarse.</div><div id="publicDomainGrid" class="public-domain-grid" aria-live="polite"></div><dialog id="classicDetailDialog" class="classic-detail-dialog"><button class="launch-close" type="button" aria-label="Cerrar">×</button><div id="classicDetailBody"></div></dialog>';
    main.insertBefore(section,family||main.querySelector('.footer'));
    const nav=document.querySelector('.nav');
    const button=document.createElement('button');button.dataset.page='dominio-publico';button.textContent='Clásicos';button.onclick=()=>go('dominio-publico');
    nav.insertBefore(button,nav.querySelector('[data-page="familia"]')||null);
    try{
      const items=await fetch('dominio-publico.json').then(response=>response.json());
      const grid=document.getElementById('publicDomainGrid');
      grid.innerHTML=items.map((item,index)=>`<article class="${item.cover?'classic-featured':''}"><div class="public-domain-thumb"><img loading="lazy" src="${esc(item.cover||'assets/clasicos/biblioteca-clasica-hero.png')}" alt="Ilustración editorial original para ${esc(item.title)}" style="object-position:${item.cover?'center':`${20+(index%3)*30}% center`}"></div><span>${esc(item.origin)}${item.age?` · ${esc(item.age)}`:''}</span><h3>${esc(item.title)}</h3><p>${esc(item.author)} · ${esc(item.life)}</p><small>${esc(item.route)}</small><b>Adaptación JUFANTICS en preparación</b>${item.summary?`<button type="button" class="btn alt classic-detail-button" data-classic-index="${index}">Ver propuesta</button>`:''}</article>`).join('');
      const dialog=document.getElementById('classicDetailDialog');
      const body=document.getElementById('classicDetailBody');
      dialog.querySelector('.launch-close').addEventListener('click',()=>dialog.close());
      dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});
      grid.querySelectorAll('.classic-detail-button').forEach(button=>button.addEventListener('click',()=>{
        const item=items[Number(button.dataset.classicIndex)];
        body.innerHTML=`<div class="classic-detail-layout"><img src="${esc(item.cover)}" alt="Portada original propuesta para ${esc(item.title)}"><div><div class="eyebrow">${esc(item.origin)} · ${esc(item.age||'Edad por definir')}</div><h2>${esc(item.title)}</h2><p><strong>${esc(item.author)}</strong></p><p>${esc(item.summary)}</p><div class="v4-policy"><strong>Procedencia y derechos:</strong> ${esc(item.provenance)}</div><p class="classic-status">Estado: adaptación editorial en preparación. Todavía no es un libro completo ni está habilitada su lectura.</p></div></div>`;
        dialog.showModal();
      }));
    }catch(error){document.getElementById('publicDomainGrid').textContent='El catálogo clásico no pudo cargarse.'}
  }

  function launchCopy(){
    document.title='JUFANTICS · Mundo de Cuentos';
    const privateNote=document.querySelector('#inicio .fine');
    if(privateNote)privateNote.textContent='Prueba gratuita disponible · Acceso premium coordinado de forma personal y sin cargos automáticos.';
    const readerNote=document.querySelector('#lector .fine');
    if(readerNote)readerNote.textContent='La narración utiliza la voz disponible en tu dispositivo. El cuento y sus actividades permanecen dentro de la plataforma.';
    const footer=document.querySelector('.footer');
    if(footer)footer.innerHTML='JUFANTICS — La imaginación cobra vida · Lectura protegida · <a href="legal.html#privacidad">Privacidad</a> · <a href="legal.html#terminos">Términos</a> · <a href="legal.html#soporte">Soporte</a> · <a href="mailto:jufantics@gmail.com">jufantics@gmail.com</a>';
    const guide=document.querySelector('.nav [data-page="lecturas"]');
    if(guide)guide.textContent='Guía de 60';
  }

  document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>{
    cancelStrayVoice();welcomeVideo();accessDialog();subscription();publicLibrary();publicDomain();launchCopy();applyAudience();
    const frame=document.querySelector('#lector iframe.readerframe');
    frame?.addEventListener('load',silenceReader);
    const originalGo=window.go;
    window.go=function(name){if(name!=='lector')silenceReader();return originalGo(name)};
  },80));
  document.addEventListener('jufantics:account-changed',()=>{lockPremiumCards();publicLibrary();applyAudience()});
  document.addEventListener('jufantics:remote-auth-changed',()=>{lockPremiumCards();publicLibrary();applyAudience()});
  window.addEventListener('pagehide',silenceReader);
})();
