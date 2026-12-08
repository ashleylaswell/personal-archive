(() => {
  'use strict';
  const root = document.querySelector('#s9');
  const collection = root.querySelector('.collection'), detail = root.querySelector('.detail'), gallery = root.querySelector('.gallery');
  const config = window.ARCHIVE || {profile:{}, posts:[], series:[]};
  const profile = config.profile || {};
  const posts = (config.posts || []).filter(p => p.title && p.id);
  const byId = new Map(posts.map(p => [p.id,p]));
  const series = (config.series || []).map(s => ({...s, ids:(s.ids||[]).filter(id=>byId.has(id))})).filter(s=>s.ids.length);
  const bySeries = new Map(series.map(s=>[s.id,s]));
  const formats = ['Videos','Writing','Photos','Projects','Other'];
  let topic = 'All topics', medium = 'All';
  const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safeURL = value => {
    if (!value || typeof value!=='string') return '';
    const s = value.trim();
    if (/^https?:\/\//i.test(s)) {try {return new URL(s).href;} catch {return '';}}
    if (/^(?:\.\/)?media\/[\w./%() -]+$/i.test(s) && !s.includes('..')) return s;
    return '';
  };
  const videoEmbed = value => {try {const u=new URL(value); let id='';if(u.hostname==='youtu.be') id=u.pathname.split('/')[1]; else if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)) id=u.searchParams.get('v')||u.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/)?.[1];if(/^[\w-]{11}$/.test(id||''))return 'https://www.youtube-nocookie.com/embed/'+id;if(['vimeo.com','www.vimeo.com','player.vimeo.com'].includes(u.hostname)){const v=u.pathname.match(/(?:\/video)?\/(\d+)\/?$/)?.[1];if(v)return 'https://player.vimeo.com/video/'+v;}}catch{}return '';};
  const groups = p => series.filter(s=>s.ids.includes(p.id));
  const meta = p => [p.format,...(p.topics||[]),p.date].filter(Boolean).map(esc).join(' · ');
  const cover = (p, showFallback=true) => {const src=safeURL(p.cover);return src?`<div class="cover"><img loading="lazy" src="${esc(src)}" alt="${esc(p.coverAlt||p.title)}"></div>`:showFallback?`<div class="cover"><span class="format">${esc(p.format||'Post')}</span></div>`:'';};
  const nav = (type,id='') => { const hash='#'+type+(id?'/'+encodeURIComponent(id):''); if(location.hash===hash) route();else location.hash=hash; };
  root.querySelector('.name').textContent=profile.name||'Ashley Laswell';document.title=profile.name||'Personal archive';root.querySelector('.sub').textContent=profile.subtitle||'Personal archive';root.querySelector('.intro').textContent=profile.intro||'';
  const topics = ['All topics',...new Set(posts.flatMap(p=>p.topics||[]))];
  const visible = () => posts.filter(p=>(topic==='All topics'||(p.topics||[]).includes(topic))&&(medium==='All'||p.format===medium)).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const filterButton = (kind,t,selected) => `<button data-${kind}="${esc(t)}" class="${selected?'active':''}" aria-pressed="${selected}">${esc(t)}</button>`;
  function render(){
    root.querySelector('.topics').innerHTML=topics.length>1?topics.map(t=>filterButton('topic',t,t===topic)).join(''):'';
    root.querySelector('.media').innerHTML=['All',...formats].map(t=>filterButton('medium',t,t===medium)).join('');
    const current=visible();
    gallery.innerHTML=current.map(p=>`<button class="tile" data-post="${esc(p.id)}">${cover(p)}<div class="copy"><div class="meta">${meta(p)}</div><h3>${esc(p.title)}</h3><p>${esc(p.summary||'')}</p><span class="seriesline">${groups(p).map(s=>esc(s.name)+' · Part '+(s.ids.indexOf(p.id)+1)).join(' / ')}</span></div></button>`).join('');
    root.querySelector('.empty').hidden=!!current.length;root.querySelector('.empty').textContent=posts.length?'No entries here yet. Try another topic or format.':'The collection is just getting started.';root.querySelector('.random').disabled=!current.length;
  }
  const seriesCard = s=>`<button class="seriescard" data-series="${esc(s.id)}"><small>${s.ids.length} ${s.ids.length===1?'entry':'entries'}</small><strong>${esc(s.name)}</strong><p>${esc(s.description||'')}</p></button>`;
  const relatedCard = (p,label='')=>`<button class="related" data-post="${esc(p.id)}"><small>${esc(label||p.format)}</small><strong>${esc(p.title)}</strong><small>${esc(p.date||'')}</small></button>`;
  function postPage(p){
    const group=groups(p), embed=videoEmbed(p.video), video=safeURL(p.video), link=safeURL(p.link);
    const body=`<p class="article-body">${esc(p.body||p.summary||'')}</p>`;
    const videoHTML=embed?`<iframe class="video-frame" title="${esc(p.title)}" src="${esc(embed)}" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`:video&&/\.(mp4|webm|ogg)(?:\?|$)/i.test(video)?`<video controls playsinline preload="metadata" ${safeURL(p.cover)?'poster="'+esc(safeURL(p.cover))+'"':''} src="${esc(video)}"></video>`:video?`<p><a href="${esc(video)}" target="_blank" rel="noopener noreferrer">Watch video</a></p>`:'';
    const related=[...new Set(p.related||[])].map(id=>byId.get(id)).filter(q=>q&&q.id!==p.id);
    detail.innerHTML=`<button class="back" data-nav="collection">← Back to collection</button><div class="meta">${meta(p)}</div><h1>${esc(p.title)}</h1>${group.map(s=>`<button class="serieslabel" data-series="${esc(s.id)}">${esc(s.name)} · Part ${s.ids.indexOf(p.id)+1} of ${s.ids.length} ↗</button>`).join('')}${videoHTML||cover(p,false)}${body}${link?`<p><a href="${esc(link)}" target="_blank" rel="noopener noreferrer">${esc(p.linkLabel||'Open project / original post')} ↗</a></p>`:''}${group.map(s=>{const i=s.ids.indexOf(p.id);return `<h2 class="seriesheading">${esc(s.name)}</h2><div class="relatedrow">${[s.ids[i-1],s.ids[i+1]].filter(Boolean).map(id=>relatedCard(byId.get(id),id===s.ids[i-1]?'Previous':'Next')).join('')}</div><button class="serieslabel" data-series="${esc(s.id)}">View entire series ↗</button>`;}).join('')}${related.length?`<h2 class="seriesheading">Related entries</h2><div class="relatedrow">${related.map(q=>relatedCard(q)).join('')}</div>`:''}`;
  }
  function route(){
    let [type,id]=location.hash.slice(1).split('/');try{id=decodeURIComponent(id||'')}catch{id=''};if(!['collection','series','about','work','post'].includes(type))type='collection';
    collection.hidden=type!=='collection';detail.hidden=!collection.hidden;root.querySelectorAll('nav button').forEach(b=>{const a=b.dataset.nav===(type==='post'?'collection':type);b.classList.toggle('active',a);b.setAttribute('aria-current',a?'page':'false');});
    if(type==='collection')render();
    if(type==='about')detail.innerHTML=`<h1>About</h1><p class="article-body">${esc(profile.about||'More to come.')}</p>`;
    if(type==='work')detail.innerHTML=`<h1>Work & résumé</h1><p class="article-body">${esc(profile.work||'More to come.')}</p>${safeURL(profile.resume)?`<p><a href="${esc(safeURL(profile.resume))}" target="_blank" rel="noopener noreferrer">View résumé ↗</a></p>`:''}${profile.contact?`<p>${esc(profile.contact)}</p>`:''}`;
    if(type==='series'){const s=bySeries.get(id);detail.innerHTML=s?`<button class="back" data-nav="series">← All series</button><h1>${esc(s.name)}</h1><p>${esc(s.description||'')}</p><div class="serieslist">${s.ids.map((pid,i)=>`<button class="seriescard" data-post="${esc(pid)}"><small>Part ${i+1} · ${meta(byId.get(pid))}</small><strong>${esc(byId.get(pid).title)}</strong><p>${esc(byId.get(pid).summary||'')}</p></button>`).join('')}</div>`:`<h1>Series</h1><p>Follow an interest or project as it develops over time.</p><div class="serieslist">${series.map(seriesCard).join('')}</div>${series.length?'':'<p>No series yet.</p>'}`;}
    if(type==='post'){const p=byId.get(id);if(p)postPage(p);else detail.innerHTML='<h1>Entry not found</h1><button class="back" data-nav="collection">Back to collection</button>';}
  }
  root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.nav)nav(b.dataset.nav);else if(b.dataset.topic){topic=b.dataset.topic;medium='All';render();}else if(b.dataset.medium){medium=b.dataset.medium;render();}else if(b.dataset.series)nav('series',b.dataset.series);else if(b.dataset.post)nav('post',b.dataset.post);else if(b.classList.contains('random')){const a=visible();if(a.length)nav('post',a[Math.floor(Math.random()*a.length)].id);}});
  addEventListener('hashchange',()=>{route();window.scrollTo(0,0);});route();
})();
