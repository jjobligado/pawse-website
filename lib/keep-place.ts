/**
 * A refresh stays where the reader was. Left alone, the browser restores the
 * position through the page's smooth scrolling, so it visibly travels down from
 * the top. This records the section on screen as the page is left, and puts it
 * back with no animation. The section (not just the pixel) matters for Reduce
 * Motion, which reloads into a page with a much shorter hero.
 *
 * Runs as a plain script at the end of the page, before the app's JavaScript.
 * It only acts on a reload or a return through history; new visits start as usual.
 */
export const KEEP_PLACE_SCRIPT = `(function(){try{var w=window,d=document,h=history,K="pawse-place:"+location.pathname;
var find=function(id){return id==="footer"?d.querySelector("main ~ footer"):d.getElementById(id)};
w.addEventListener("pagehide",function(){try{var s=null,l=d.querySelectorAll("main section[id], main ~ footer");for(var i=0;i<l.length;i++){if(l[i].getBoundingClientRect().top<=65)s=l[i]}var r=s&&s.getBoundingClientRect();sessionStorage.setItem(K,JSON.stringify({y:w.scrollY,id:s?s.id||"footer":null,off:r?-r.top:0,h:r?r.height:0}));h.scrollRestoration="manual"}catch(e){}});
w.addEventListener("pageshow",function(e){if(e.persisted)h.scrollRestoration="auto"});
var n=performance.getEntriesByType("navigation")[0],p=n&&n.type!=="navigate"?JSON.parse(sessionStorage.getItem(K)):null;
if(!p||!p.y){h.scrollRestoration="auto";return}
var done=false,go=function(){if(done)return;var y=p.y,el=p.id&&find(p.id);if(el){var r=el.getBoundingClientRect(),off=p.off;if(p.id==="hero"&&Math.abs(r.height-p.h)>p.h*0.2)off=0;y=r.top+w.scrollY+off}w.scrollTo({top:y,behavior:"instant"})};
["wheel","touchstart","pointerdown","keydown"].forEach(function(t){w.addEventListener(t,function(){done=true},{once:true,passive:true})});
go();d.addEventListener("DOMContentLoaded",go);
w.addEventListener("load",function(){go();setTimeout(go,100);setTimeout(go,400);setTimeout(function(){go();done=true;h.scrollRestoration="auto"},1000)})
}catch(e){}})()`;
