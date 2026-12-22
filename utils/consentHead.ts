/**
 * Inline <head> script for the server-rendered cookie bar (components/ConsentBanner.vue).
 *
 * The page HTML is shared by every visitor (SWR route cache), so the server never looks at a cookie or a refusal signal:
 * it always renders the bar, and assets/css/main.css hides it. This script runs before the first paint and adds
 * `consent-ask` to <html> only when this browser still has to choose. A visitor who already chose, sends Do Not Track /
 * Global Privacy Control, or runs no JavaScript therefore never sees the bar. It stores and sends nothing.
 *
 * The rules repeat utils/beacon.ts (clientOptedOut) and utils/consent.ts (consentFromCookieHeader);
 * tests/unit/consentHead.test.ts runs both against the same inputs.
 *
 * A click on a bar button before hydration would be lost, so the action is kept in `window.__mgConsentClick`
 * and carried out once the component is mounted.
 */
import { CONSENT_COOKIE, CONSENT_MAX_AGE_MS, CONSENT_VERSION } from './consent'

export const CONSENT_ASK_CLASS = 'consent-ask'

export const CONSENT_HEAD_SCRIPT = `(function(){try{
var n=navigator,d=n.doNotTrack;if(d==null)d=window.doNotTrack;if(d==null)d=n.msDoNotTrack;
if(d==='1'||n.globalPrivacyControl)return;
var chosen=function(){
var p=document.cookie.split(';'),i,e,v,o,k,t=Date.now();
for(i=0;i<p.length;i++){
e=p[i].indexOf('=');if(e<0||p[i].slice(0,e).trim()!=='${CONSENT_COOKIE}')continue;
v=p[i].slice(e+1).trim();if(!v||v.length>200)return false;
try{o=JSON.parse(v.charAt(0)==='{'?v:decodeURIComponent(v))}catch(x){return false}
if(!o||typeof o!=='object'||Array.isArray(o))return false;
k=Object.keys(o).sort().join();
return k==='stats,ts,v'&&o.v===${CONSENT_VERSION}&&typeof o.stats==='boolean'&&typeof o.ts==='number'&&isFinite(o.ts)&&o.ts<=t+86400000&&t-o.ts<=${CONSENT_MAX_AGE_MS}
}
return false};
if(chosen())return;
document.documentElement.classList.add('${CONSENT_ASK_CLASS}');
document.addEventListener('click',function(e){
var b=e.target&&e.target.closest&&e.target.closest('.consent-bar[data-prehydrate] [data-consent-action]');
if(b)window.__mgConsentClick=b.getAttribute('data-consent-action')},true)
}catch(x){}})()`
