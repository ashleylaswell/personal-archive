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
  const cover = (p, showFallback=true) => {
    const panels=Array.isArray(p.coverPanels)?p.coverPanels.filter(panel=>safeURL(panel.src)&&Array.isArray(panel.crop)&&panel.crop.length===4&&panel.crop.every(Number.isFinite)&&Number.isFinite(panel.x)&&Number.isFinite(panel.w)&&Number.isFinite(panel.imageWidth)&&Number.isFinite(panel.imageHeight)): [];
    if(panels.length){
      const layers=panels.map(panel=>`<svg x="${panel.x}" y="0" width="${panel.w}" height="400" viewBox="${panel.crop.join(' ')}" preserveAspectRatio="xMidYMid slice" overflow="hidden"><image href="${esc(safeURL(panel.src))}" x="0" y="0" width="${panel.imageWidth}" height="${panel.imageHeight}"/></svg>`).join('');
      return `<div class="cover"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="640" height="400" role="img" aria-label="${esc(p.coverAlt||p.title)}" style="width:100%;height:auto;aspect-ratio:8/5"><rect width="640" height="400" fill="#171a1d"/>${layers}</svg></div>`;
    }
    const src=safeURL(p.cover);return src?`<div class="cover${p.format==='Photos'||(showFallback&&(p.id==='closing-time'||p.coverFit==='contain'))?' photo-cover':''}">${p.format==='Photos'&&!showFallback?`<a class="photo-enlarge" href="${esc(src)}" target="_blank" rel="noopener" aria-label="Open full-size photograph"><img loading="lazy" src="${esc(src)}" alt="${esc(p.coverAlt||p.title)}"></a>`:`<img loading="lazy" src="${esc(src)}" alt="${esc(p.coverAlt||p.title)}">`}</div>`:showFallback?`<div class="cover"><span class="format">${esc(p.format||'Post')}</span></div>`:'';};
  const standalonePage = p => /^media\/[\w.-]+\.html$/.test(p?.page||'') ? p.page : '';
  const nav = (type,id='') => { const page=type==='post'?standalonePage(byId.get(id)):''; if(page){location.assign(page);return;} const hash='#'+type+(id?'/'+encodeURIComponent(id):''); if(location.hash===hash) route();else location.hash=hash; };
  root.querySelector('.name').textContent=profile.name||'Ashley Laswell';document.title=profile.name||'Personal archive';root.querySelector('.sub').textContent=profile.subtitle||'Personal archive';root.querySelector('.intro').textContent=profile.intro||'';
  const topics = ['All topics',...new Set(posts.flatMap(p=>p.topics||[]))];
  const visible = () => posts.filter(p=>(topic==='All topics'||(p.topics||[]).includes(topic))&&(medium==='All'||p.format===medium)).sort((a,b)=>Number(Boolean(b.pinned))-Number(Boolean(a.pinned))||(b.date||'').localeCompare(a.date||''));
  const filterButton = (kind,t,selected) => `<button data-${kind}="${esc(t)}" class="${selected?'active':''}" aria-pressed="${selected}">${esc(t)}</button>`;
  function render(){
    root.querySelector('.topics').innerHTML=topics.length>1?topics.map(t=>filterButton('topic',t,t===topic)).join(''):'';
    root.querySelector('.media').innerHTML=['All',...formats].map(t=>filterButton('medium',t,t===medium)).join('');
    const current=visible();
    gallery.innerHTML=current.map(p=>`<button class="tile${p.pinned?' pinned-tile':''}" data-post="${esc(p.id)}">${cover(p)}${p.pinned?'<span class="pin-indicator"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3l5 5-3 1-4 4v4l-3 1-5-5 1-3h4l4-4zM6 18l-3 3"/></svg> Pinned</span>':''}<div class="copy"><div class="meta">${meta(p)}</div><h3>${esc(p.title)}</h3><p>${esc(p.summary||'')}</p><span class="seriesline">${groups(p).map(s=>esc(s.name)+' · Part '+(s.ids.indexOf(p.id)+1)).join(' / ')}</span></div></button>`).join('');
    root.querySelector('.empty').hidden=!!current.length;root.querySelector('.empty').textContent=posts.length?'No entries here yet. Try another topic or format.':'The collection is just getting started.';root.querySelector('.random').disabled=!current.length;
  }
  const seriesCard = s=>`<button class="seriescard" data-series="${esc(s.id)}"><small>${s.ids.length} ${s.ids.length===1?'entry':'entries'}</small><strong>${esc(s.name)}</strong><p>${esc(s.description||'')}</p></button>`;
  const relatedCard = (p,label='')=>`<button class="related" data-post="${esc(p.id)}"><small>${esc(label||p.format)}</small><strong>${esc(p.title)}</strong><small>${esc(p.date||'')}</small></button>`;
  const pinStyle=document.createElement('style');
  pinStyle.textContent='#s9 .pinned-tile{position:relative}#s9 .pin-indicator{position:absolute;z-index:1;top:10px;left:10px;display:inline-flex;align-items:center;gap:5px;background:#29343d;color:#c5e2f6;border:1px solid #46545e;border-radius:5px;padding:5px 8px;font-size:11px;line-height:1.2;font-weight:600}';
  root.appendChild(pinStyle);
  const readingStyle=document.createElement('style');
  readingStyle.textContent=`#s9 .reading-head{max-width:780px;margin:0 0 28px}#s9 .reading-head .meta{font-size:12px;color:var(--muted)}#s9 .reading-head h1{font-size:clamp(30px,4.5vw,43px);line-height:1.15;letter-spacing:-1.3px;margin:13px 0}#s9 .reading-head .reading-description{font-size:17px;line-height:1.6;color:var(--muted);margin:0 0 21px;max-width:720px}#s9 .reading-byline{display:flex;align-items:center;gap:10px;font-size:13px}#s9 .reading-avatar{display:grid;place-items:center;background:#29343d;color:#c5e2f6;border:1px solid #46545e;border-radius:50%;width:34px;height:34px;font-weight:600;font-size:12px}#s9 .reading-layout{display:grid;grid-template-columns:190px minmax(0,1fr);gap:32px;border-top:1px solid var(--line);padding-top:26px}#s9 .reading-layout.no-contents{display:block}#s9 .reading-contents{position:sticky;top:16px;align-self:start}#s9 .reading-contents h2{font-size:12px;color:var(--muted);letter-spacing:0;margin:0 0 10px}#s9 .reading-contents button{display:block;text-align:left;border:0;background:none;border-left:1px solid var(--line);padding:8px 0 8px 11px;color:var(--muted);font-size:12px;line-height:1.5;width:100%}#s9 .reading-contents button:hover,#s9 .reading-contents button.selected{color:var(--accent);border-left-color:var(--accent)}#s9 .reading-body{max-width:650px;min-width:0;margin:0}#s9 .reading-body p{font-size:16px;line-height:1.85;color:#d4d8dd;margin:0 0 20px;white-space:pre-wrap;overflow-wrap:anywhere}#s9 .reading-body h2{font-size:25px;line-height:1.35;letter-spacing:-.6px;margin:40px 0 20px;padding-top:22px;border-top:1px solid var(--line);color:var(--ink);scroll-margin-top:24px}#s9 .reading-body .statement,#s9 .reading-body blockquote{font-size:21px;line-height:1.55;letter-spacing:-.3px;color:#c5e2f6;margin:30px 0;padding:7px 0 7px 20px;border-left:2px solid #789bb2;overflow-wrap:anywhere}#s9 .reading-end{margin-top:38px;border-top:1px solid var(--line);padding-top:20px;display:flex;gap:7px;flex-wrap:wrap}#s9 .reading-topic{background:#24282c;padding:5px 10px;border-radius:5px;font-size:12px;color:var(--muted)}#s9 #reading-start{scroll-margin-top:24px}@media(max-width:700px){#s9 .reading-layout{grid-template-columns:1fr;gap:26px}#s9 .reading-contents{position:static;background:var(--panel);border:1px solid var(--line);padding:16px;border-radius:9px}#s9 .reading-contents button{padding:6px 10px}#s9 .reading-body p{font-size:15px;line-height:1.8}#s9 .reading-body h2{font-size:23px}#s9 .reading-head .reading-description{font-size:16px}}`;
  readingStyle.textContent += '#s9 .inspiration-board{margin:24px 0;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--panel)}#s9 .inspiration-board figcaption{padding:12px 15px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px}#s9 .inspiration-board small{color:var(--muted)}#s9 .board-placeholder{min-height:150px;display:grid;place-items:center;background:#25292d;color:var(--muted);font-size:13px;border-top:1px dashed var(--line)}#s9 .reading-body .board-note{font-size:12px;color:var(--muted)}';
  readingStyle.textContent += '#s9 .board-link{display:block;text-decoration:none}#s9 .board-link img{display:block;width:100%;height:auto;background:#25292d;cursor:zoom-in}#s9 .board-link span{display:block;padding:9px 15px;font-size:12px;color:var(--accent)}#s9 .board-link:hover span{text-decoration:underline}';
  root.addEventListener('error',event=>{const img=event.target;if(img instanceof HTMLImageElement&&img.closest('.board-link')){const link=img.closest('.board-link');link.hidden=true;const fallback=link.parentElement.querySelector('.board-placeholder');if(fallback)fallback.hidden=false;}},true);
  root.appendChild(readingStyle);
  function writingPage(p){
    const source=p.body||p.summary||'';
    const inline=value=>esc(value).replace(/\*([^*\n]+)\*/g,'<em>$1</em>');
    const sections=[];
    const highlights=new Set(p.highlights||[]);
    const blocks=source.trim().split(/\r?\n\s*\r?\n/).filter(Boolean).map(block=>{
      const heading=block.match(/^#{2,3}\s+([^\n]+)$/);
      if(heading){const id='reading-section-'+(sections.length+1);sections.push([id,heading[1]]);return '<h2 id="'+id+'">'+inline(heading[1])+'</h2>';}
      const board=block.match(/^\[board:([^|]+)\|([^\]]+)\]$/);
      if(board){
        const asset=p.boards?.[board[1]],src=safeURL(asset?.src);
        const fallback='<div class="board-placeholder"'+(src?' hidden':'')+'>Image coming later</div>';
        const image=src?'<a class="board-link" href="'+esc(src)+'" target="_blank" rel="noopener" aria-label="Open full-size '+esc(board[1])+' board"><img src="'+esc(src)+'" alt="'+esc(asset.alt||board[1]+' — '+board[2])+'" loading="lazy" decoding="async" width="'+Number(asset.width||2048)+'" height="'+Number(asset.height||1120)+'"><span>View full-size image ↗</span></a>':'';
        return '<figure class="inspiration-board"><figcaption><strong>'+esc(board[1])+'</strong><small>'+esc(board[2])+'</small></figcaption>'+image+fallback+'</figure>';
      }
      if(block.startsWith('[board-note] '))return '<p class="board-note">'+esc(block.slice(13))+'</p>';
      if(/^>\s/.test(block))return '<blockquote>'+inline(block.replace(/^>\s?/gm,''))+'</blockquote>';
      return '<p'+(highlights.has(block)?' class="statement"':'')+'>'+inline(block)+'</p>';
    }).join('');
    const words=source.trim().split(/\s+/).length,minutes=Math.max(1,Math.ceil(words/200));
    const name=profile.name||'Ashley Laswell',initials=name.split(/\s+/).map(t=>t[0]).slice(0,2).join('');
    let date=p.date||'';if(/^\d{4}-\d{2}-\d{2}$/.test(date))date=new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});
    const toc=sections.length?'<aside class="reading-contents"><h2>In this essay</h2>'+(source.startsWith('### ')?sections:[['reading-start','Introduction'],...sections]).map(([id,label],i)=>'<button data-reading-target="'+id+'"'+(i===0?' class="selected"':'')+'>'+esc(label)+'</button>').join('')+'</aside>':'';
    const related=[...new Set(p.related||[])].map(id=>byId.get(id)).filter(q=>q&&q.id!==p.id),group=groups(p);
    detail.innerHTML='<button class="back" data-nav="collection">← Back to collection</button><div class="reading-head"><div class="meta">Writing · '+esc(date)+' · '+minutes+' min read</div><h1>'+esc(p.title)+'</h1>'+(p.summary?'<p class="reading-description">'+esc(p.summary)+'</p>':'')+'<div class="reading-byline"><span class="reading-avatar" aria-hidden="true">'+esc(initials)+'</span>'+esc(name)+'</div></div>'+group.map(s=>'<button class="serieslabel" data-series="'+esc(s.id)+'">'+esc(s.name)+' · Part '+(s.ids.indexOf(p.id)+1)+' of '+s.ids.length+' ↗</button>').join('')+(p.hideArticleCover?'':cover(p,false))+'<div class="reading-layout'+(toc?'':' no-contents')+'">'+toc+'<article class="reading-body" id="reading-start">'+blocks+'<div class="reading-end">'+(p.topics||[]).map(t=>'<span class="reading-topic">'+esc(t)+'</span>').join('')+'</div></article></div>'+group.map(s=>{const i=s.ids.indexOf(p.id);return '<h2 class="seriesheading">'+esc(s.name)+'</h2><div class="relatedrow">'+[s.ids[i-1],s.ids[i+1]].filter(Boolean).map(id=>relatedCard(byId.get(id),id===s.ids[i-1]?'Previous':'Next')).join('')+'</div><button class="serieslabel" data-series="'+esc(s.id)+'">View entire series ↗</button>';}).join('')+(related.length?'<h2 class="seriesheading">Related entries</h2><div class="relatedrow">'+related.map(q=>relatedCard(q)).join('')+'</div>':'');
  }
  const projectStyle=document.createElement('style');
  projectStyle.textContent=`#s9 .project-page{max-width:800px}#s9 .project-page h1{font-size:clamp(32px,4.5vw,43px);margin:12px 0 10px;letter-spacing:-1.3px}#s9 .project-page .project-deck{font-size:17px;color:var(--muted);margin:0 0 20px;line-height:1.6;max-width:760px}#s9 .project-page .video-frame{display:block;max-width:800px;margin:0 0 18px}#s9 .project-actions{display:flex;flex-wrap:wrap;gap:9px;margin:0 0 12px}#s9 .project-actions a{display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:7px;padding:10px 14px;font-size:13px;font-weight:600;text-decoration:none;color:var(--ink)}#s9 .project-actions .primary{background:#9ac6e3;border-color:#9ac6e3;color:#15212a}#s9 .project-actions a:hover{border-color:var(--accent)}#s9 .project-page .project-platforms{font-size:12px;color:var(--muted);margin:10px 0 26px}#s9 .project-page .project-content{border-top:1px solid var(--line);padding-top:5px;max-width:720px}#s9 .project-page h2{font-size:25px;line-height:1.3;margin:30px 0 15px;letter-spacing:-.6px}#s9 .project-page p{font-size:15px;line-height:1.8;margin:0 0 17px;color:#d4d8dd;max-width:720px}#s9 .project-quote{border-left:2px solid #789bb2;margin:25px 0;padding:8px 0 8px 19px;color:#c5e2f6;font-size:20px;line-height:1.55;font-style:italic}#s9 .project-quote small{display:block;font-size:12px;color:var(--muted);font-style:normal;margin-top:10px}#s9 .project-trials{display:grid;gap:10px}#s9 .project-trial{background:var(--panel);border-radius:8px;padding:16px;border:1px solid var(--line)}#s9 .project-trial small{display:block;font-size:11px;color:var(--muted);margin-bottom:7px}#s9 .project-trial strong{display:block;font-size:16px;margin-bottom:6px}#s9 .project-trial p{font-size:13px;color:var(--muted);margin:0}#s9 .project-development{border-top:1px solid var(--line);margin-top:28px}#s9 .project-systems{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;margin:0 0 22px}#s9 .project-systems strong{font-size:14px}#s9 .project-systems p{font-size:13px;color:var(--muted);margin:4px 0 0}#s9 .project-tools{display:flex;flex-wrap:wrap;gap:7px;margin:15px 0 28px}#s9 .project-tools span{font-size:12px;background:#24282c;padding:6px 10px;border-radius:5px;color:var(--muted)}@media(max-width:500px){#s9 .project-page h2{font-size:23px}#s9 .project-page .project-deck{font-size:16px}#s9 .project-systems{gap:15px}}`;
  root.appendChild(projectStyle);
  const behindStyle=document.createElement('style');
  behindStyle.textContent=`#s9 .behind-video{max-width:720px;margin:20px 0 28px;border:1px solid var(--line);border-radius:8px;background:var(--panel)}#s9 .behind-video summary{cursor:pointer;padding:12px 15px;color:var(--ink);font-size:14px;font-weight:600}#s9 .behind-video summary:hover{color:var(--accent)}#s9 .behind-video summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:6px}#s9 .behind-video .behind-copy{padding:0 15px 2px}#s9 .behind-video .behind-copy p{font-size:14px;line-height:1.7;margin:0 0 14px;color:var(--muted)}`;
  root.appendChild(behindStyle);
  function projectPage(p){
    const embed=videoEmbed(p.video),video=safeURL(p.video);
    const trailer=embed?'<iframe class="video-frame" title="'+esc(p.title)+' — Original trailer" src="'+esc(embed)+'" loading="lazy" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe>':cover(p,false);
    const links=(p.links||[]).filter(x=>safeURL(x.url));
    const actions=links.map((x,i)=>'<a'+(i===0?' class="primary"':'')+' href="'+esc(safeURL(x.url))+'" target="_blank" rel="noopener noreferrer">'+esc(x.label)+' ↗</a>').join('');
    const sections=p.projectSections.map(section=>{
      const paras=(section.paragraphs||[]).map(t=>'<p>'+esc(t)+'</p>').join('');
      const quote=section.quote?'<blockquote class="project-quote">'+esc(section.quote.text)+'<small>'+esc(section.quote.source)+'</small></blockquote>':'';
      const trials=section.trials?'<div class="project-trials">'+section.trials.map(t=>'<div class="project-trial"><small>'+esc(t.label)+'</small><strong>'+esc(t.wish)+'</strong><p>'+esc(t.description)+'</p></div>').join('')+'</div>':'';
      return '<section><h2>'+esc(section.title)+'</h2>'+paras+quote+trials+'</section>';
    }).join('');
    const systems=(p.systems||[]).map(x=>'<div><strong>'+esc(x.title)+'</strong><p>'+esc(x.description)+'</p></div>').join('');
    const tags=(p.tools||[]).map(x=>'<span>'+esc(x)+'</span>').join('');
    const group=groups(p),related=[...new Set(p.related||[])].map(id=>byId.get(id)).filter(q=>q&&q.id!==p.id);
    detail.innerHTML='<button class="back" data-nav="collection">← Back to collection</button><article class="project-page"><div class="meta">'+meta(p)+'</div><h1>'+esc(p.title)+'</h1><p class="project-deck">'+esc(p.summary||'')+'</p>'+trailer+'<div class="project-actions">'+actions+'</div><div class="project-platforms">'+esc(p.platforms||'')+'</div><div class="project-content">'+sections+'<section class="project-development"><h2>Behind the development</h2><div class="project-systems">'+systems+'</div><div class="project-tools">'+tags+'</div></section></div></article>'+group.map(g=>'<button class="serieslabel" data-series="'+esc(g.id)+'">'+esc(g.name)+' · Part '+(g.ids.indexOf(p.id)+1)+' of '+g.ids.length+' ↗</button>').join('')+(related.length?'<h2 class="seriesheading">Related entries</h2><div class="relatedrow">'+related.map(q=>relatedCard(q)).join('')+'</div>':'');
  }
  function postPage(p){
    const page=standalonePage(p);if(page){location.replace(page);return;}
    if(p.format==='Writing'){writingPage(p);return;}
    if(p.format==='Projects'&&Array.isArray(p.projectSections)){projectPage(p);return;}
    const group=groups(p), embed=videoEmbed(p.video), video=safeURL(p.video), link=safeURL(p.link);
    const source=p.body||p.summary||'';
    const inline=value=>esc(value).replace(/\*([^*\n]+)\*/g,'<em>$1</em>');
    const body=p.format==='Writing'
      ? '<div class="reading-body">'+source.trim().split(/\r?\n\s*\r?\n/).filter(Boolean).map(block=>{
          const heading=block.match(/^#{2,3}\s+([^\n]+)$/);
          return heading?'<h2>'+inline(heading[1])+'</h2>':'<p>'+inline(block)+'</p>';
        }).join('')+'</div>'
      : `<p class="article-body">${esc(source)}</p>`;
    const videoHTML=embed?`<iframe class="video-frame" title="${esc(p.title)}" src="${esc(embed)}" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`:video&&/\.(mp4|webm|ogg)(?:\?|$)/i.test(video)?`<video controls playsinline preload="metadata" ${safeURL(p.cover)?'poster="'+esc(safeURL(p.cover))+'"':''} src="${esc(video)}"></video>`:video?`<p><a href="${esc(video)}" target="_blank" rel="noopener noreferrer">Watch video</a></p>`:'';
    const related=[...new Set(p.related||[])].map(id=>byId.get(id)).filter(q=>q&&q.id!==p.id);
    detail.innerHTML=`<button class="back" data-nav="collection">← Back to collection</button><div class="meta">${meta(p)}</div><h1>${esc(p.title)}</h1>${group.map(s=>`<button class="serieslabel" data-series="${esc(s.id)}">${esc(s.name)} · Part ${s.ids.indexOf(p.id)+1} of ${s.ids.length} ↗</button>`).join('')}${videoHTML||cover(p,false)}${body}${Array.isArray(p.behindVideo)&&p.behindVideo.length?`<details class="behind-video"><summary>Behind the video <small>(spoilers)</small></summary><div class="behind-copy">${p.behindVideo.map(t=>`<p>${esc(t)}</p>`).join('')}</div></details>`:''}${link?`<p><a href="${esc(link)}" target="_blank" rel="noopener noreferrer">${esc(p.linkLabel||'Open project / original post')} ↗</a></p>`:''}${group.map(s=>{const i=s.ids.indexOf(p.id);return `<h2 class="seriesheading">${esc(s.name)}</h2><div class="relatedrow">${[s.ids[i-1],s.ids[i+1]].filter(Boolean).map(id=>relatedCard(byId.get(id),id===s.ids[i-1]?'Previous':'Next')).join('')}</div><button class="serieslabel" data-series="${esc(s.id)}">View entire series ↗</button>`;}).join('')}${related.length?`<h2 class="seriesheading">Related entries</h2><div class="relatedrow">${related.map(q=>relatedCard(q)).join('')}</div>`:''}`;
  }

  // Professional history is independent of collection content and survives editor exports.
  const workData = {
  "overview": "I’m interested in working with people who care about what they’re building. I enjoy drawing on my diverse experiences to bring fresh perspectives, make connections across different fields, and find better ways of doing things. I enjoy taking initiative, solving problems and seeing ideas through.",
  "jobs": [
    [
      "Ice Skating Host",
      "The Sports Facilities Companies",
      "Chicago, IL",
      "Nov 2026 – Present",
      "Assist guests, monitor activity on the ice, communicate rink rules and support safe daily rink operations at Gallagher Way."
    ],
    [
      "Operations / Cleaning Crew",
      "Chicago Cubs",
      "Chicago, IL",
      "Feb 2026 – Present",
      "Support stadium operations at Wrigley Field, maintaining clean, safe and operationally ready facilities during sporting events and other activities."
    ],
    [
      "Juice Bar Attendant",
      "Chicago Health Foods",
      "Chicago, IL",
      "Jan 2025 – Jan 2026",
      "Prepared smoothies, sandwiches and other food items while assisting customers in a fast-paced health food store."
    ],
    [
      "Ice Skater",
      "Jack Frost Holiday Pop-Up",
      "Chicago, IL",
      "Dec 2024 – Jan 2025",
      "Skated at a seasonal attraction, assisted guests and maintained awareness of rink safety."
    ],
    [
      "Event Staff / Food Runner / Busser",
      "Instawork",
      "Chicago, IL",
      "2024 (temporary roles)",
      "Supported corporate events, conventions, stadiums and hotels through food service, bussing and other event operations."
    ],
    [
      "Data Entry Specialist",
      "Rehab Medical",
      "Indianapolis, IN",
      "Apr – Jul 2024",
      "Entered and verified patient and insurance information using Brightree, organized documentation and supported billing workflows."
    ],
    [
      "Associate Developer",
      "MDMi (Materials Data Management, Inc.)",
      "Indianapolis, IN",
      "Mar – Aug 2023",
      "Developed database schemas and automated processes using Python and Django, cleaned and structured data, and created technical documentation."
    ],
    [
      "Software Developer Intern",
      "E-gineering",
      "Indianapolis, IN",
      "Jun – Aug 2022",
      "Developed and deployed a full-stack web application with a focus on frontend development, translating business requirements into functional software features."
    ],
    [
      "Janitor / Working Supervisor",
      "Jancoa",
      "Batesville, IN",
      "Sep 2018 – Nov 2019",
      "Promoted to working supervisor, supported daily commercial cleaning operations and trained employees on procedures and safety standards."
    ]
  ],
  "education": [
    [
      "Ivy Tech Community College",
      "Associate's Degree in Software Development",
      "Indianapolis, IN · Dec 2022"
    ],
    [
      "42 Silicon Valley",
      "Software Engineering Bootcamp",
      "Jan 2020"
    ]
  ],
  "links": [
    [
      "LinkedIn",
      "https://www.linkedin.com/in/ashleylaswell"
    ],
    [
      "GitHub",
      "https://github.com/ashleylaswell"
    ],
    [
      "Contact",
      "mailto:ashleylaswell@gmail.com"
    ]
  ]
};
  const workStyle = document.createElement('style');
  workStyle.textContent = "\n#s9 .work-profile{max-width:850px;margin:0 auto;padding-top:20px;padding-bottom:12px}\n#s9 .work-profile h1{margin:4px 0 14px;font-size:32px}\n#s9 .work-profile .work-overview{max-width:750px;font-size:14px;line-height:1.75;margin:0 0 21px}\n#s9 .work-actions{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 29px}\n#s9 .work-actions button,#s9 .work-actions a{display:inline-flex;align-items:center;gap:7px;border:1px solid var(--line);border-radius:7px;padding:9px 13px;background:none;color:var(--ink);font-size:12px;text-decoration:none;font-weight:600;line-height:1.4}\n#s9 .work-actions .primary{background:#29343d;color:#c5e2f6;border-color:#46545e}\n#s9 .work-actions a:hover,#s9 .work-actions button:hover{border-color:var(--accent)}\n#s9 .work-section{border-top:1px solid var(--line);padding-top:23px;margin-top:25px}\n#s9 .work-section h2{font-size:21px;margin:0 0 12px}\n#s9 .work-row{display:grid;grid-template-columns:52px minmax(0,1fr);gap:13px;padding:16px 0;border-bottom:1px solid var(--line)}\n#s9 .work-row:last-child{border-bottom:0;padding-bottom:3px}\n#s9 .work-icon{background:#24282c;color:var(--muted);border:1px solid var(--line);border-radius:8px;width:52px;height:52px;display:grid;place-items:center}\n#s9 .work-icon svg{width:20px;height:20px}\n#s9 .work-brand{position:relative;overflow:hidden;font-size:13px;font-weight:650;letter-spacing:.3px}\n#s9 .work-brand img{display:none;width:100%;height:100%;object-fit:contain;padding:4px;box-sizing:border-box}\n#s9 .work-brand.has-logo{background:#fff;border-color:#e1e4e6}\n#s9 .work-brand.has-logo.work-brand-dark{background:#24282c;border-color:var(--line)}\n#s9 .work-brand.has-logo img{display:block}\n#s9 .work-brand.has-logo span{display:none}\n#s9 .work-org-link{color:inherit;text-decoration:none}\n#s9 .work-org-link:hover{text-decoration:underline;color:var(--accent)}\n#s9 .work-profile h3{font-size:16px;font-weight:650;line-height:1.35;margin:0 0 4px;min-height:0;letter-spacing:-.15px}\n#s9 .work-org{font-size:13px;color:var(--ink)}\n#s9 .work-date{font-size:12px;color:var(--muted);margin-top:5px;line-height:1.5}\n#s9 .work-profile .work-desc{margin:7px 0 0;font-size:13px;line-height:1.65;max-width:none}\n#s9 .work-skills{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px 24px}\n#s9 .work-skillgroup h3{margin:3px 0 9px;font-size:13px}\n#s9 .work-chips{display:flex;flex-wrap:wrap;gap:6px}\n#s9 .work-chip{background:#24282c;color:var(--ink);font-size:12px;border:1px solid var(--line);border-radius:6px;padding:6px 9px}\n@media(max-width:500px){#s9 .work-skills{grid-template-columns:1fr}#s9 .work-profile h1{font-size:28px}#s9 .work-row{gap:11px}}\n";
  root.appendChild(workStyle);
  const workIcon = kind => kind==='education'
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m2 9 10-5 10 5-10 5L2 9Z"/><path d="M6 11v6c4 3 8 3 12 0v-6M22 9v7"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 12h18M10 12v3h4v-3"/></svg>';
  // Brand images are sourced from organization sites or identified profile/logo listings.
  const workBrands = {
  "Chicago Cubs": [
    "CC",
    "https://www.neweracap.com/cdn/shop/collections/CC2022_PrimaryClubMark.png?v=1647628893&width=700",
    "https://www.mlb.com/cubs"
  ],
  "Chicago Health Foods": [
    "CHF",
    "https://cdn.shopify.com/s/files/1/0999/0888/files/CH_logo_No_Address_Resized.png?v=1516990832",
    "https://chicagohealthfoods.com/"
  ],
  "Jack Frost Holiday Pop-Up": [
    "JF",
    "https://irp.cdn-website.com/65da76b7/dms3rep/multi/opt/JACK-FROST-008200f2-b993c5a5-e744508e-533w.png",
    "https://www.welcometojacks.com/",
    "dark"
  ],
  "Instawork": [
    "IW",
    "https://images.seeklogo.com/logo-png/58/1/instawork-logo-png_seeklogo-589412.png",
    "https://www.instawork.com/"
  ],
  "Rehab Medical": [
    "RM",
    "https://m.bbb.org/prod/ProfileImages/91941d00-2394-4b74-b03d-d7e73b0fde93.jpeg",
    "https://www.rehabmedical.com/"
  ],
  "E-gineering": [
    "EG",
    "https://www.workandlearnindiana.com/images/organizations/10248-1735848147.png",
    "https://www.e-gineering.com/"
  ],
  "Jancoa": [
    "J",
    "https://m.bbb.org/prod/ProfileImages/2025/ff9b42c5-0750-4694-86c5-3f5a154891e3.png",
    "https://jancoa.com/"
  ],
  "Ivy Tech Community College": [
    "IT",
    "https://www.ivytech.edu/media/dumcd2ld/ivy-icon.png",
    "https://www.ivytech.edu/"
  ],
  "42 Silicon Valley": [
    "42",
    "https://images.seeklogo.com/logo-png/48/1/42-silicon-valley-logo-png_seeklogo-486019.png",
    ""
  ],
  "The Sports Facilities Companies": [
    "SFC",
    "https://www.sportstravelmagazine.com/wp-content/uploads/2023/05/Sports-Facilities-Companies.jpg",
    "https://sportsfacilities.com/"
  ],
  "MDMi (Materials Data Management, Inc.)": [
    "MDMi",
    "https://trademarks.justia.com/media/image.php?serial=99905601",
    "https://mdmi.com/"
  ]
};
  function brandTile(name){
    const [initials,src,site,tone]=workBrands[name]||[name.slice(0,2).toUpperCase(),"",""];
    return '<div class="work-icon work-brand'+(tone==="dark"?' work-brand-dark':'')+'" aria-hidden="true"><span>'+esc(initials)+'</span>'+(src?'<img alt="" decoding="async" referrerpolicy="no-referrer" src="'+esc(src)+'" onload="this.parentElement.classList.add(\'has-logo\')" onerror="this.remove()">':'')+'</div>';
  }
  function brandName(name){
    const site=workBrands[name]?.[2];
    return site?'<a class="work-org-link" href="'+esc(site)+'" target="_blank" rel="noopener noreferrer">'+esc(name)+'</a>':esc(name);
  }
  function workPage(){
    const overview=workData.overview;
    const resume=safeURL(profile.resume);
    const actions=resume ? '<a class="primary" href="'+esc(resume)+'" target="_blank" rel="noopener noreferrer">View résumé ↗</a>' : '<button class="primary" data-resume-download>Download résumé</button>';
    detail.innerHTML='<article class="work-profile"><h1>Work &amp; résumé</h1><p class="work-overview">'+esc(overview)+'</p><div class="work-actions">'+actions+workData.links.map(([label,url])=>'<a href="'+esc(url)+'" '+(url.startsWith('https:')?'target="_blank" rel="noopener noreferrer"':'')+'>'+esc(label)+(url.startsWith('https:')?' ↗':'')+'</a>').join('')+'</div><section class="work-section"><h2>Experience</h2>'+workData.jobs.map(([role,org,location,date,desc])=>'<div class="work-row">'+brandTile(org)+'<div><h3>'+esc(role)+'</h3><div class="work-org">'+brandName(org)+'</div><div class="work-date">'+esc(date)+' · '+esc(location)+'</div><p class="work-desc">'+esc(desc)+'</p></div></div>').join('')+'</section><section class="work-section"><h2>Education &amp; training</h2>'+workData.education.map(([school,degree,date])=>'<div class="work-row">'+brandTile(school)+'<div><h3>'+brandName(school)+'</h3><div class="work-org">'+esc(degree)+'</div><div class="work-date">'+esc(date)+'</div></div></div>').join('')+'</section></article>';
  }
  function downloadResume(){
    const name=profile.name||'Ashley Laswell';
    const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(name)+' — Résumé</title><style>body{font:14px/1.45 Arial,sans-serif;color:#171717;max-width:760px;margin:36px auto;padding:0 24px}h1{font-size:30px;margin:0 0 5px}h2{font-size:17px;border-bottom:1px solid #aaa;padding-bottom:5px;margin:22px 0 10px}h3{font-size:14px;margin:0 0 3px}p{margin:5px 0 10px}.date{color:#444;font-size:12px}.item{break-inside:avoid;margin:0 0 12px}a{color:#222}button{padding:8px 14px;margin-bottom:18px;cursor:pointer}@page{margin:14mm}@media print{body{margin:0;padding:0;max-width:none;font-size:11px}button{display:none}h1{font-size:24px}h2{font-size:14px;margin:15px 0 8px}h3{font-size:12px}.item{margin-bottom:8px}p{margin:3px 0 6px}.date{font-size:10px}}</style><body><button onclick="window.print()">Print / save as PDF</button><h1>'+esc(name)+'</h1><div>Chicago, IL · <a href="mailto:ashleylaswell@gmail.com">ashleylaswell@gmail.com</a> · <a href="https://www.linkedin.com/in/ashleylaswell">LinkedIn</a> · <a href="https://github.com/ashleylaswell">GitHub</a></div><h2>Professional background</h2><p>'+esc(workData.overview)+'</p><h2>Experience</h2>'+workData.jobs.map(([role,org,location,date,desc])=>'<div class="item"><h3>'+esc(role)+' — '+esc(org)+'</h3><div class="date">'+esc(date)+' · '+esc(location)+'</div><p>'+esc(desc)+'</p></div>').join('')+'<h2>Education &amp; training</h2>'+workData.education.map(([school,degree,date])=>'<div class="item"><h3>'+esc(school)+'</h3><div>'+esc(degree)+' · '+esc(date)+'</div></div>').join('')+'</body></html>';
    const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='Ashley-Laswell-Resume.html';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  function route(){
    let [type,id]=location.hash.slice(1).split('/');try{id=decodeURIComponent(id||'')}catch{id=''};if(!['collection','series','about','work','post'].includes(type))type='collection';
    collection.hidden=type!=='collection';detail.hidden=!collection.hidden;root.querySelectorAll('nav button').forEach(b=>{const a=b.dataset.nav===(type==='post'?'collection':type);b.classList.toggle('active',a);b.setAttribute('aria-current',a?'page':'false');});
    if(type==='collection')render();
    if(type==='about')detail.innerHTML=`<h1>About</h1><p class="article-body">${esc(profile.about||'More to come.')}</p>`;
    if(type==='work')workPage();
    if(type==='series'){const s=bySeries.get(id);detail.innerHTML=s?`<button class="back" data-nav="series">← All series</button><h1>${esc(s.name)}</h1><p>${esc(s.description||'')}</p><div class="serieslist">${s.ids.map((pid,i)=>`<button class="seriescard" data-post="${esc(pid)}"><small>Part ${i+1} · ${meta(byId.get(pid))}</small><strong>${esc(byId.get(pid).title)}</strong><p>${esc(byId.get(pid).summary||'')}</p></button>`).join('')}</div>`:`<h1>Series</h1><p>Follow an interest or project as it develops over time.</p><div class="serieslist">${series.map(seriesCard).join('')}</div>${series.length?'':'<p>No series yet.</p>'}`;}
    if(type==='post'){const p=byId.get(id);if(p)postPage(p);else detail.innerHTML='<h1>Entry not found</h1><button class="back" data-nav="collection">Back to collection</button>';}
  }
  root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.readingTarget){const target=document.getElementById(b.dataset.readingTarget);if(target){detail.querySelectorAll('[data-reading-target]').forEach(x=>x.classList.toggle('selected',x===b));target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});}}else if(b.hasAttribute('data-resume-download'))downloadResume();else if(b.dataset.nav)nav(b.dataset.nav);else if(b.dataset.topic){topic=b.dataset.topic;medium='All';render();}else if(b.dataset.medium){medium=b.dataset.medium;render();}else if(b.dataset.series)nav('series',b.dataset.series);else if(b.dataset.post)nav('post',b.dataset.post);else if(b.classList.contains('random')){const a=visible();if(a.length)nav('post',a[Math.floor(Math.random()*a.length)].id);}});
  addEventListener('hashchange',()=>{route();window.scrollTo(0,0);});route();
})();
