/**
 * Builds the 1-click browser bookmarklet for sending the active browser tab's
 * URL and public page metadata (title, channel, cast, runtime, year, tags)
 * directly to Goonerboxd /submit without server-side scraping or geo-blocks.
 */
export function buildSubmitBookmarklet(origin: string): string {
  const base = origin.replace(/\/+$/, '');
  const body = `(function(){try{var d=document,u=location.href,t='',cr='',pf=[],rt=0,yr='',tg=[];function addLd(o){if(!o||typeof o!='object')return;if(Array.isArray(o)){o.forEach(addLd);return;}if(Array.isArray(o['@graph']))addLd(o['@graph']);var tp=String(o['@type']||'').toLowerCase();if(tp.indexOf('video')<0&&tp.indexOf('movie')<0)return;if(!t&&typeof o.name=='string')t=o.name;if(!rt&&o.duration){var s=String(o.duration),m=s.match(/^PT(?:(\\d+)H)?(?:(\\d+)M)?(?:(\\d+)S)?$/i);if(m){var sec=(+(m[1]||0))*3600+(+(m[2]||0))*60+(+(m[3]||0));if(sec>0)rt=Math.max(1,Math.round(sec/60));}else if(+s>0){rt=Math.max(1,Math.round(+s/60));}}if(!yr&&typeof o.uploadDate=='string'){var ym=o.uploadDate.match(/^(\\d{4})/);if(ym)yr=ym[1];}if(!cr&&o.author){cr=typeof o.author=='string'?o.author:(o.author.name||'');}if(Array.isArray(o.actor)){o.actor.forEach(function(a){var n=typeof a=='string'?a:(a&&a.name);if(n&&pf.indexOf(n)<0)pf.push(n);});}if(typeof o.keywords=='string'){o.keywords.split(',').forEach(function(k){k=k.trim().toLowerCase();if(k&&k.length<=28&&tg.indexOf(k)<0)tg.push(k);});}}d.querySelectorAll('script[type="application/ld+json"]').forEach(function(el){try{addLd(JSON.parse(el.textContent||''));}catch(e){}});function gm(sel){var el=d.querySelector(sel);return el?(el.getAttribute('content')||'').trim():'';}if(!t)t=gm('meta[property="og:title"]')||gm('meta[name="twitter:title"]')||d.title||'';t=t.replace(/\\s*[-|:]\\s*(pornhub(?:\\.com)?|xvideos(?:\\.com)?|xhamster(?:\\.com)?|spankbang(?:\\.com)?|eporner(?:\\.com)?|redtube(?:\\.com)?|youporn(?:\\.com)?|xnxx(?:\\.com)?|manyvids(?:\\.com)?|clips4sale(?:\\.com)?).*$/i,'').trim().slice(0,320);if(!rt){var vd=+gm('meta[property="video:duration"]');if(vd>0)rt=Math.max(1,Math.round(vd/60));}var p=new URLSearchParams({url:u});if(t)p.set('title',t);if(cr)p.set('creator',cr.slice(0,80));if(pf.length)p.set('performers',pf.slice(0,8).join(', '));if(rt>0)p.set('runtime',String(rt));if(yr)p.set('year',yr);if(tg.length)p.set('tags',tg.slice(0,6).join(', '));var dest=${JSON.stringify(`${base}/submit`)}+'?'+p.toString();if(!window.open(dest,'_blank','noopener'))location.href=dest;}catch(e){alert('Could not capture page metadata.');}})();`;
  return `javascript:${body}`;
}

export function sanitizeNextPath(raw: string | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\n') || trimmed.includes('\r')) {
    return '';
  }
  return trimmed.slice(0, 1200);
}
