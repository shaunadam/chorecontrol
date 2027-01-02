var Mt=Object.defineProperty;var Nt=Object.getOwnPropertyDescriptor;var $=(o,t,e,s)=>{for(var i=s>1?void 0:s?Nt(t,e):t,r=o.length-1,n;r>=0;r--)(n=o[r])&&(i=(s?n(t,e,i):n(i))||i);return s&&i&&Mt(t,e,i),i};var D=globalThis,I=D.ShadowRoot&&(D.ShadyCSS===void 0||D.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,F=Symbol(),lt=new WeakMap,P=class{constructor(t,e,s){if(this._$cssResult$=!0,s!==F)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=t,this.t=e}get styleSheet(){let t=this.o,e=this.t;if(I&&t===void 0){let s=e!==void 0&&e.length===1;s&&(t=lt.get(e)),t===void 0&&((this.o=t=new CSSStyleSheet).replaceSync(this.cssText),s&&lt.set(e,t))}return t}toString(){return this.cssText}},dt=o=>new P(typeof o=="string"?o:o+"",void 0,F),O=(o,...t)=>{let e=o.length===1?o[0]:t.reduce((s,i,r)=>s+(n=>{if(n._$cssResult$===!0)return n.cssText;if(typeof n=="number")return n;throw Error("Value passed to 'css' function must be a 'css' function result: "+n+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+o[r+1],o[0]);return new P(e,o,F)},pt=(o,t)=>{if(I)o.adoptedStyleSheets=t.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of t){let s=document.createElement("style"),i=D.litNonce;i!==void 0&&s.setAttribute("nonce",i),s.textContent=e.cssText,o.appendChild(s)}},Y=I?o=>o:o=>o instanceof CSSStyleSheet?(t=>{let e="";for(let s of t.cssRules)e+=s.cssText;return dt(e)})(o):o;var{is:Lt,defineProperty:Dt,getOwnPropertyDescriptor:It,getOwnPropertyNames:jt,getOwnPropertySymbols:Bt,getPrototypeOf:qt}=Object,j=globalThis,ut=j.trustedTypes,zt=ut?ut.emptyScript:"",Kt=j.reactiveElementPolyfillSupport,T=(o,t)=>o,U={toAttribute(o,t){switch(t){case Boolean:o=o?zt:null;break;case Object:case Array:o=o==null?o:JSON.stringify(o)}return o},fromAttribute(o,t){let e=o;switch(t){case Boolean:e=o!==null;break;case Number:e=o===null?null:Number(o);break;case Object:case Array:try{e=JSON.parse(o)}catch{e=null}}return e}},B=(o,t)=>!Lt(o,t),ft={attribute:!0,type:String,converter:U,reflect:!1,useDefault:!1,hasChanged:B};Symbol.metadata??=Symbol("metadata"),j.litPropertyMetadata??=new WeakMap;var y=class extends HTMLElement{static addInitializer(t){this._$Ei(),(this.l??=[]).push(t)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(t,e=ft){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(t)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(t,e),!e.noAccessor){let s=Symbol(),i=this.getPropertyDescriptor(t,s,e);i!==void 0&&Dt(this.prototype,t,i)}}static getPropertyDescriptor(t,e,s){let{get:i,set:r}=It(this.prototype,t)??{get(){return this[e]},set(n){this[e]=n}};return{get:i,set(n){let c=i?.call(this);r?.call(this,n),this.requestUpdate(t,c,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(t){return this.elementProperties.get(t)??ft}static _$Ei(){if(this.hasOwnProperty(T("elementProperties")))return;let t=qt(this);t.finalize(),t.l!==void 0&&(this.l=[...t.l]),this.elementProperties=new Map(t.elementProperties)}static finalize(){if(this.hasOwnProperty(T("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(T("properties"))){let e=this.properties,s=[...jt(e),...Bt(e)];for(let i of s)this.createProperty(i,e[i])}let t=this[Symbol.metadata];if(t!==null){let e=litPropertyMetadata.get(t);if(e!==void 0)for(let[s,i]of e)this.elementProperties.set(s,i)}this._$Eh=new Map;for(let[e,s]of this.elementProperties){let i=this._$Eu(e,s);i!==void 0&&this._$Eh.set(i,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(t){let e=[];if(Array.isArray(t)){let s=new Set(t.flat(1/0).reverse());for(let i of s)e.unshift(Y(i))}else t!==void 0&&e.push(Y(t));return e}static _$Eu(t,e){let s=e.attribute;return s===!1?void 0:typeof s=="string"?s:typeof t=="string"?t.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(t=>this.enableUpdating=t),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(t=>t(this))}addController(t){(this._$EO??=new Set).add(t),this.renderRoot!==void 0&&this.isConnected&&t.hostConnected?.()}removeController(t){this._$EO?.delete(t)}_$E_(){let t=new Map,e=this.constructor.elementProperties;for(let s of e.keys())this.hasOwnProperty(s)&&(t.set(s,this[s]),delete this[s]);t.size>0&&(this._$Ep=t)}createRenderRoot(){let t=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return pt(t,this.constructor.elementStyles),t}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(t=>t.hostConnected?.())}enableUpdating(t){}disconnectedCallback(){this._$EO?.forEach(t=>t.hostDisconnected?.())}attributeChangedCallback(t,e,s){this._$AK(t,s)}_$ET(t,e){let s=this.constructor.elementProperties.get(t),i=this.constructor._$Eu(t,s);if(i!==void 0&&s.reflect===!0){let r=(s.converter?.toAttribute!==void 0?s.converter:U).toAttribute(e,s.type);this._$Em=t,r==null?this.removeAttribute(i):this.setAttribute(i,r),this._$Em=null}}_$AK(t,e){let s=this.constructor,i=s._$Eh.get(t);if(i!==void 0&&this._$Em!==i){let r=s.getPropertyOptions(i),n=typeof r.converter=="function"?{fromAttribute:r.converter}:r.converter?.fromAttribute!==void 0?r.converter:U;this._$Em=i;let c=n.fromAttribute(e,r.type);this[i]=c??this._$Ej?.get(i)??c,this._$Em=null}}requestUpdate(t,e,s,i=!1,r){if(t!==void 0){let n=this.constructor;if(i===!1&&(r=this[t]),s??=n.getPropertyOptions(t),!((s.hasChanged??B)(r,e)||s.useDefault&&s.reflect&&r===this._$Ej?.get(t)&&!this.hasAttribute(n._$Eu(t,s))))return;this.C(t,e,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(t,e,{useDefault:s,reflect:i,wrapped:r},n){s&&!(this._$Ej??=new Map).has(t)&&(this._$Ej.set(t,n??e??this[t]),r!==!0||n!==void 0)||(this._$AL.has(t)||(this.hasUpdated||s||(e=void 0),this._$AL.set(t,e)),i===!0&&this._$Em!==t&&(this._$Eq??=new Set).add(t))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let t=this.scheduleUpdate();return t!=null&&await t,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,r]of this._$Ep)this[i]=r;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[i,r]of s){let{wrapped:n}=r,c=this[i];n!==!0||this._$AL.has(i)||c===void 0||this.C(i,void 0,r,c)}}let t=!1,e=this._$AL;try{t=this.shouldUpdate(e),t?(this.willUpdate(e),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(e)):this._$EM()}catch(s){throw t=!1,this._$EM(),s}t&&this._$AE(e)}willUpdate(t){}_$AE(t){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(t)),this.updated(t)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(t){return!0}update(t){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(t){}firstUpdated(t){}};y.elementStyles=[],y.shadowRootOptions={mode:"open"},y[T("elementProperties")]=new Map,y[T("finalized")]=new Map,Kt?.({ReactiveElement:y}),(j.reactiveElementVersions??=[]).push("2.1.2");var et=globalThis,mt=o=>o,q=et.trustedTypes,gt=q?q.createPolicy("lit-html",{createHTML:o=>o}):void 0,At="$lit$",v=`lit$${Math.random().toFixed(9).slice(2)}$`,wt="?"+v,Wt=`<${wt}>`,S=document,H=()=>S.createComment(""),M=o=>o===null||typeof o!="object"&&typeof o!="function",st=Array.isArray,Vt=o=>st(o)||typeof o?.[Symbol.iterator]=="function",Z=`[ 	
\f\r]`,R=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,$t=/-->/g,yt=/>/g,w=RegExp(`>|${Z}(?:([^\\s"'>=/]+)(${Z}*=${Z}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),vt=/'/g,_t=/"/g,xt=/^(?:script|style|textarea|title)$/i,it=o=>(t,...e)=>({_$litType$:o,strings:t,values:e}),u=it(1),re=it(2),ne=it(3),E=Symbol.for("lit-noChange"),l=Symbol.for("lit-nothing"),bt=new WeakMap,x=S.createTreeWalker(S,129);function St(o,t){if(!st(o)||!o.hasOwnProperty("raw"))throw Error("invalid template strings array");return gt!==void 0?gt.createHTML(t):t}var Ft=(o,t)=>{let e=o.length-1,s=[],i,r=t===2?"<svg>":t===3?"<math>":"",n=R;for(let c=0;c<e;c++){let a=o[c],p,h,d=-1,f=0;for(;f<a.length&&(n.lastIndex=f,h=n.exec(a),h!==null);)f=n.lastIndex,n===R?h[1]==="!--"?n=$t:h[1]!==void 0?n=yt:h[2]!==void 0?(xt.test(h[2])&&(i=RegExp("</"+h[2],"g")),n=w):h[3]!==void 0&&(n=w):n===w?h[0]===">"?(n=i??R,d=-1):h[1]===void 0?d=-2:(d=n.lastIndex-h[2].length,p=h[1],n=h[3]===void 0?w:h[3]==='"'?_t:vt):n===_t||n===vt?n=w:n===$t||n===yt?n=R:(n=w,i=void 0);let g=n===w&&o[c+1].startsWith("/>")?" ":"";r+=n===R?a+Wt:d>=0?(s.push(p),a.slice(0,d)+At+a.slice(d)+v+g):a+v+(d===-2?c:g)}return[St(o,r+(o[e]||"<?>")+(t===2?"</svg>":t===3?"</math>":"")),s]},N=class o{constructor({strings:t,_$litType$:e},s){let i;this.parts=[];let r=0,n=0,c=t.length-1,a=this.parts,[p,h]=Ft(t,e);if(this.el=o.createElement(p,s),x.currentNode=this.el.content,e===2||e===3){let d=this.el.content.firstChild;d.replaceWith(...d.childNodes)}for(;(i=x.nextNode())!==null&&a.length<c;){if(i.nodeType===1){if(i.hasAttributes())for(let d of i.getAttributeNames())if(d.endsWith(At)){let f=h[n++],g=i.getAttribute(d).split(v),A=/([.?@])?(.*)/.exec(f);a.push({type:1,index:r,name:A[2],strings:g,ctor:A[1]==="."?G:A[1]==="?"?Q:A[1]==="@"?X:C}),i.removeAttribute(d)}else d.startsWith(v)&&(a.push({type:6,index:r}),i.removeAttribute(d));if(xt.test(i.tagName)){let d=i.textContent.split(v),f=d.length-1;if(f>0){i.textContent=q?q.emptyScript:"";for(let g=0;g<f;g++)i.append(d[g],H()),x.nextNode(),a.push({type:2,index:++r});i.append(d[f],H())}}}else if(i.nodeType===8)if(i.data===wt)a.push({type:2,index:r});else{let d=-1;for(;(d=i.data.indexOf(v,d+1))!==-1;)a.push({type:7,index:r}),d+=v.length-1}r++}}static createElement(t,e){let s=S.createElement("template");return s.innerHTML=t,s}};function k(o,t,e=o,s){if(t===E)return t;let i=s!==void 0?e._$Co?.[s]:e._$Cl,r=M(t)?void 0:t._$litDirective$;return i?.constructor!==r&&(i?._$AO?.(!1),r===void 0?i=void 0:(i=new r(o),i._$AT(o,e,s)),s!==void 0?(e._$Co??=[])[s]=i:e._$Cl=i),i!==void 0&&(t=k(o,i._$AS(o,t.values),i,s)),t}var J=class{constructor(t,e){this._$AV=[],this._$AN=void 0,this._$AD=t,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(t){let{el:{content:e},parts:s}=this._$AD,i=(t?.creationScope??S).importNode(e,!0);x.currentNode=i;let r=x.nextNode(),n=0,c=0,a=s[0];for(;a!==void 0;){if(n===a.index){let p;a.type===2?p=new L(r,r.nextSibling,this,t):a.type===1?p=new a.ctor(r,a.name,a.strings,this,t):a.type===6&&(p=new tt(r,this,t)),this._$AV.push(p),a=s[++c]}n!==a?.index&&(r=x.nextNode(),n++)}return x.currentNode=S,i}p(t){let e=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(t,s,e),e+=s.strings.length-2):s._$AI(t[e])),e++}},L=class o{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(t,e,s,i){this.type=2,this._$AH=l,this._$AN=void 0,this._$AA=t,this._$AB=e,this._$AM=s,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let t=this._$AA.parentNode,e=this._$AM;return e!==void 0&&t?.nodeType===11&&(t=e.parentNode),t}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(t,e=this){t=k(this,t,e),M(t)?t===l||t==null||t===""?(this._$AH!==l&&this._$AR(),this._$AH=l):t!==this._$AH&&t!==E&&this._(t):t._$litType$!==void 0?this.$(t):t.nodeType!==void 0?this.T(t):Vt(t)?this.k(t):this._(t)}O(t){return this._$AA.parentNode.insertBefore(t,this._$AB)}T(t){this._$AH!==t&&(this._$AR(),this._$AH=this.O(t))}_(t){this._$AH!==l&&M(this._$AH)?this._$AA.nextSibling.data=t:this.T(S.createTextNode(t)),this._$AH=t}$(t){let{values:e,_$litType$:s}=t,i=typeof s=="number"?this._$AC(t):(s.el===void 0&&(s.el=N.createElement(St(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===i)this._$AH.p(e);else{let r=new J(i,this),n=r.u(this.options);r.p(e),this.T(n),this._$AH=r}}_$AC(t){let e=bt.get(t.strings);return e===void 0&&bt.set(t.strings,e=new N(t)),e}k(t){st(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,s,i=0;for(let r of t)i===e.length?e.push(s=new o(this.O(H()),this.O(H()),this,this.options)):s=e[i],s._$AI(r),i++;i<e.length&&(this._$AR(s&&s._$AB.nextSibling,i),e.length=i)}_$AR(t=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);t!==this._$AB;){let s=mt(t).nextSibling;mt(t).remove(),t=s}}setConnected(t){this._$AM===void 0&&(this._$Cv=t,this._$AP?.(t))}},C=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(t,e,s,i,r){this.type=1,this._$AH=l,this._$AN=void 0,this.element=t,this.name=e,this._$AM=i,this.options=r,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=l}_$AI(t,e=this,s,i){let r=this.strings,n=!1;if(r===void 0)t=k(this,t,e,0),n=!M(t)||t!==this._$AH&&t!==E,n&&(this._$AH=t);else{let c=t,a,p;for(t=r[0],a=0;a<r.length-1;a++)p=k(this,c[s+a],e,a),p===E&&(p=this._$AH[a]),n||=!M(p)||p!==this._$AH[a],p===l?t=l:t!==l&&(t+=(p??"")+r[a+1]),this._$AH[a]=p}n&&!i&&this.j(t)}j(t){t===l?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,t??"")}},G=class extends C{constructor(){super(...arguments),this.type=3}j(t){this.element[this.name]=t===l?void 0:t}},Q=class extends C{constructor(){super(...arguments),this.type=4}j(t){this.element.toggleAttribute(this.name,!!t&&t!==l)}},X=class extends C{constructor(t,e,s,i,r){super(t,e,s,i,r),this.type=5}_$AI(t,e=this){if((t=k(this,t,e,0)??l)===E)return;let s=this._$AH,i=t===l&&s!==l||t.capture!==s.capture||t.once!==s.once||t.passive!==s.passive,r=t!==l&&(s===l||i);i&&this.element.removeEventListener(this.name,this,s),r&&this.element.addEventListener(this.name,this,t),this._$AH=t}handleEvent(t){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,t):this._$AH.handleEvent(t)}},tt=class{constructor(t,e,s){this.element=t,this.type=6,this._$AN=void 0,this._$AM=e,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(t){k(this,t)}};var Yt=et.litHtmlPolyfillSupport;Yt?.(N,L),(et.litHtmlVersions??=[]).push("3.3.3");var Et=(o,t,e)=>{let s=e?.renderBefore??t,i=s._$litPart$;if(i===void 0){let r=e?.renderBefore??null;s._$litPart$=i=new L(t.insertBefore(H(),r),r,void 0,e??{})}return i._$AI(o),i};var ot=globalThis,_=class extends y{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let t=super.createRenderRoot();return this.renderOptions.renderBefore??=t.firstChild,t}update(t){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(t),this._$Do=Et(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return E}};_._$litElement$=!0,_.finalized=!0,ot.litElementHydrateSupport?.({LitElement:_});var Zt=ot.litElementPolyfillSupport;Zt?.({LitElement:_});(ot.litElementVersions??=[]).push("4.2.2");var kt=o=>(t,e)=>{e!==void 0?e.addInitializer(()=>{customElements.define(o,t)}):customElements.define(o,t)};var Jt={attribute:!0,type:String,converter:U,reflect:!1,hasChanged:B},Gt=(o=Jt,t,e)=>{let{kind:s,metadata:i}=e,r=globalThis.litPropertyMetadata.get(i);if(r===void 0&&globalThis.litPropertyMetadata.set(i,r=new Map),s==="setter"&&((o=Object.create(o)).wrapped=!0),r.set(e.name,o),s==="accessor"){let{name:n}=e;return{set(c){let a=t.get.call(this);t.set.call(this,c),this.requestUpdate(n,a,o,!0,c)},init(c){return c!==void 0&&this.C(n,void 0,o,c),c}}}if(s==="setter"){let{name:n}=e;return function(c){let a=this[n];t.call(this,c),this.requestUpdate(n,a,o,!0,c)}}throw Error("Unsupported decorator location: "+s)};function Ct(o){return(t,e)=>typeof e=="object"?Gt(o,t,e):((s,i,r)=>{let n=i.hasOwnProperty(r);return i.constructor.createProperty(r,s),n?Object.getOwnPropertyDescriptor(i,r):void 0})(o,t,e)}function b(o){return Ct({...o,state:!0,attribute:!1})}var Pt="chorecontrol-screens",Ot=new URL(import.meta.url).searchParams.get("v"),K=class{constructor(t,e){this.connection=t;this.changed=e;this.attempt=0;this.wait=1e3;this.connect=async()=>{let t=++this.attempt;clearTimeout(this.retry),this.stop?.().catch(()=>{}),this.stop=void 0;try{let e=await this.connection.subscribeMessage(s=>t===this.attempt&&this.receive(s),{type:"chorecontrol/subscribe"},{resubscribe:!1});t!==this.attempt?e().catch(()=>{}):this.stop=e}catch(e){if(t!==this.attempt)return;let s=e?.code==="not_allowed";this.changed(s?"stranger":"offline"),this.again(s?3e4:void 0)}};this.lost=()=>this.changed("offline");this.check=async()=>{if(document.hidden)return;let t=new Promise((e,s)=>setTimeout(s,1e4));try{await Promise.race([this.connection.ping(),t])}catch{this.lost(),this.connection.reconnect(!0)}};t.addEventListener("ready",this.connect),t.addEventListener("disconnected",this.lost),this.checking=window.setInterval(this.check,3e4),this.connect()}close(){this.attempt++,clearTimeout(this.retry),clearInterval(this.checking),this.connection.removeEventListener("ready",this.connect),this.connection.removeEventListener("disconnected",this.lost),this.stop?.().catch(()=>{})}again(t){clearTimeout(this.retry),this.retry=window.setTimeout(this.connect,t??this.wait),t||(this.wait=Math.min(this.wait*2,15e3))}receive(t){if(t.stopped){this.changed("offline"),this.again();return}if(this.wait=1e3,Ot&&t.screens!==Ot&&sessionStorage.getItem(Pt)!==t.screens){sessionStorage.setItem(Pt,t.screens),location.reload();return}if(!t.me){this.changed("stranger");return}this.changed(t.online?"online":"offline",t)}};var Tt=O`
  :host {
    --bg: light-dark(#fff, #17181c);
    --ink: light-dark(#1d1b22, #f4f1ec);
    --soft: light-dark(#5b5763, #bdb8c2);
    --line: light-dark(#d9d5de, #43414b);
    --field: light-dark(#fff, #24252b);
    --sun: #ffc83d;
  }
  * {
    box-sizing: border-box;
    min-width: 0;
  }
  h1,
  h2,
  h3,
  p,
  ul {
    margin: 0;
    padding: 0;
  }
  ul {
    list-style: none;
  }
  button,
  input {
    font: inherit;
    color: inherit;
  }
  button {
    cursor: pointer;
    border: 2px solid var(--line);
    background: var(--field);
    border-radius: 12px;
    min-height: 44px;
    min-width: 44px;
    padding: 6px 14px;
    font-weight: 600;
  }
  button:hover {
    border-color: currentColor;
  }
  button[disabled] {
    cursor: default;
    opacity: 0.6;
  }
  :focus-visible {
    outline: 3px solid #1668b8;
    outline-offset: 2px;
  }
  small {
    font-size: 0.82em;
    color: var(--soft);
  }
  ha-icon {
    --mdc-icon-size: 1.25em;
    vertical-align: middle;
    margin-top: -0.15em;
    margin-right: 0.35em;
  }
  .coral {
    --c: #c23d1a;
    --ct: #fff;
    --tint: light-dark(#ffe9e1, #351b13);
  }
  .blue {
    --c: #1562ab;
    --ct: #fff;
    --tint: light-dark(#e2f0fd, #12263a);
  }
  .green {
    --c: #1f7a3d;
    --ct: #fff;
    --tint: light-dark(#e3f5e6, #14301c);
  }
  .purple {
    --c: #7440b0;
    --ct: #fff;
    --tint: light-dark(#f1e8fb, #291a3b);
  }
  .teal {
    --c: #0b6b73;
    --ct: #fff;
    --tint: light-dark(#dff4f5, #0f2d30);
  }
  .pink {
    --c: #b3266b;
    --ct: #fff;
    --tint: light-dark(#fde6f0, #371527);
  }
`;var nt=o=>Date.parse(`${o}T00:00:00Z`),Qt=(o,t)=>Math.round((nt(t)-nt(o))/864e5),W=(o,t)=>new Date(nt(o)).toLocaleDateString(void 0,{timeZone:"UTC",...t}),V=o=>`${o} point${o===1?"":"s"}`;function at(o,t="and"){let e=o[o.length-1]??"";return o.length>1?`${o.slice(0,-1).join(", ")} ${t} ${e}`:e}var ct=(o,t)=>o.kids.find(e=>e.id===t)?.name??"",ht=(o,t)=>at(t.map(e=>ct(o,e)).filter(Boolean)),Ut=(o,t,e="")=>`Done and approved, because you're a parent. +${t}${e} for ${o}`;function Rt(o,t,e=!1){if(o.timing==="redo")return e?"sent back":"";if(!o.due)return e?"any time":"";let s=Qt(t,o.due),i=W(o.due,{weekday:"long"});return s===0?e?"today":"":s===1?"due tomorrow":s>1?`due ${s<7?i:W(o.due,{day:"numeric",month:"short"})}`:e?s===-1?"1 day overdue":`${-s} days overdue`:s===-1?"from yesterday":`from ${s>-7?i:W(o.due,{day:"numeric",month:"short"})}`}var rt=["coral","blue","green","purple","teal","pink"];function Ht(o,t){return t.color&&rt.includes(t.color)?t.color:rt[o.kids.indexOf(t)%rt.length]}var Ze=Array.from({length:7},(o,t)=>W(`2024-01-0${t+1}`,{weekday:"long"}));var Xt=1e4,m=class extends _{constructor(){super(...arguments);this.config={type:""};this.board=null;this.me=null;this.status="starting";this.dark=!1;this.busy=!1;this.said=null;this.open=()=>{history.pushState(null,"","/chorecontrol"),window.dispatchEvent(new CustomEvent("location-changed",{detail:{replace:!1}}))}}static getStubConfig(){return{}}static getConfigForm(){return{schema:[{name:"title",selector:{text:{}}},{name:"kid",selector:{text:{}}},{name:"chores",default:!0,selector:{boolean:{}}},{name:"approvals",default:!0,selector:{boolean:{}}}],computeLabel:({name:e})=>({title:"Title",kid:"Only this kid (name)",chores:"List what's left to do",approvals:"Show parents what to approve"})[e]}}setConfig(e){this.config=e}getCardSize(){return 6}getGridOptions(){return{columns:12,min_columns:6}}set hass(e){let s=e.connection!==this._hass?.connection;this._hass=e,this.dark=!!e.themes?.darkMode,s&&this.isConnected&&this.listen()}connectedCallback(){super.connectedCallback(),this._hass&&this.listen()}disconnectedCallback(){super.disconnectedCallback(),this.live?.close(),this.live=void 0,clearTimeout(this.hush)}listen(){this.live?.close(),this.live=new K(this._hass.connection,(e,s)=>{this.status=e,s?.board&&([this.board,this.me]=[s.board,s.me]),e==="stranger"&&(this.board=this.me=null)})}async act(e,s,i){this.busy=!0;try{let r=await this._hass.connection.sendMessagePromise({type:`chorecontrol/${e}`,...s}),n=e!=="undo"&&typeof r=="object"?r?.action:void 0;this.said={words:i,undo:n}}catch(r){let{code:n,message:c}=r??{},a=typeof n=="string"&&c;this.said={words:a?c:"That didn't go through. Try again."}}finally{this.busy=!1,clearTimeout(this.hush),this.hush=window.setTimeout(()=>this.said=null,Xt)}}render(){return u`<ha-card style="color-scheme:${this.dark?"dark":"light"}">
      <div class="top">
        <h2>${this.config.title||"Chores"}</h2>
        <button @click=${this.open}>Open</button>
      </div>
      ${this.body()}
      <div role="status">
        ${this.said?u`<p class="said">
                ${this.said.words}
                ${this.said.undo?u`<button
                        ?disabled=${this.busy}
                        @click=${()=>this.act("undo",{action_id:this.said.undo},"Undone")}
                      >
                        Undo
                      </button>`:l}
              </p>`:l}
      </div>
    </ha-card>`}body(){let{board:e,me:s,config:i}=this;if(this.status==="stranger")return u`<p>This login isn't in the family yet. A parent can add it under Family.</p>`;if(!e||!s)return u`<p>One moment…</p>`;let r=i.kid?.trim().toLowerCase(),n=e.kids.filter(h=>!r||h.name.toLowerCase()===r);if(!n.length)return u`<p>${r?`There's no kid called ${i.kid}.`:"No kids yet."}</p>`;let c=h=>h.some(d=>n.some(f=>f.id===d)),a=(e.chores_to_check??[]).filter(h=>c(h.kids)),p=(e.rewards_to_ok??[]).filter(h=>c([h.kid_id]));return u`<div ?inert=${this.status!=="online"}>
      ${i.approvals!==!1&&a.length+p.length?u`<section class="wait" aria-label="Waiting for you">
              ${a.map(h=>this.check(h))} ${p.map(h=>this.ask(h))}
              ${a.length>1?this.all(a):l}
            </section>`:l}
      ${n.map(h=>this.kid(h))} ${r?l:this.grabs()}
    </div>`}all(e){let s=e.map(i=>i.turn_id);return u`<button
      class="solid"
      ?disabled=${this.busy}
      @click=${()=>this.act("approve",{turn_ids:s},`${e.length} chores approved`)}
    >
      Approve all ${e.length} chores
    </button>`}check(e){let s=ht(this.board,e.kids);return u`<div class="row">
      <p>
        <ha-icon icon="mdi:check-circle-outline"></ha-icon><strong>${s}: ${e.name}</strong>
        <small>${V(e.points)}${e.kids.length>1?" each":""}</small>
      </p>
      <button
        aria-label="Approve ${e.name}, ${s}"
        ?disabled=${this.busy}
        @click=${()=>this.act("approve",{turn_ids:[e.turn_id]},`${e.name} approved for ${s}`)}
      >
        Approve
      </button>
    </div>`}ask(e){let s=ct(this.board,e.kid_id);return u`<div class="row">
      <p>
        <ha-icon icon="mdi:gift"></ha-icon><strong>${s} would like: ${e.name}</strong>
        <small>spends ${V(e.cost)}</small>
      </p>
      <button
        aria-label="Approve ${e.name}, ${s}"
        ?disabled=${this.busy}
        @click=${()=>this.act("approve_rewards",{redemption_ids:[e.redemption_id]},`${e.name} approved for ${s}`)}
      >
        Approve
      </button>
    </div>`}kid(e){let s=e.total>0&&e.finished>=e.total;return u`<section class="kid ${Ht(this.board,e)}" aria-label=${e.name}>
      <div class="name">
        <h3>${e.name}</h3>
        <strong>${V(e.points)}</strong>
      </div>
      ${e.total?u`<div class="bar" aria-hidden="true">
                <i style="width:${100*e.finished/e.total}%"></i>
              </div>
              <small
                >${s?"All done for today!":`${e.finished} of ${e.total} done today`}</small
              >`:u`<small>Nothing to do today</small>`}
      ${this.config.chores===!1?l:e.todo.map(i=>this.item(i,e))}
    </section>`}item(e,s){let{me:i,board:r}=this,n=e.doers.length?e.doers:[s.id],c=i.role!=="kid"||n.length===1&&n[0]===i.member_id,a=ht(r,n),p=n.length>1?" each":"",h=e.needs_approval?i.role==="parent"?Ut(a,e.points,p):`Nice one, ${a}! +${e.points}${p} once a parent has seen it`:`Nice one, ${a}! +${e.points}${p}`,{chore_id:d,period:f,slot:g}=e,A=Rt(e,r.today);return u`<div class="row">
      <p>
        ${e.icon?u`<ha-icon .icon=${e.icon}></ha-icon>`:l}${e.name}
        ${A?u`<small>${A}</small>`:l}
      </p>
      ${c?u`<button
              aria-label="${e.name}: done by ${a}"
              ?disabled=${this.busy}
              @click=${()=>this.act("done",{chore_id:d,period:f,slot:g,kids:n},h)}
            >
              Done
            </button>`:l}
    </div>`}grabs(){let e=this.board.up_for_grabs;return e.length?u`<p class="grabs"><strong>Up for grabs:</strong> ${at(e.map(s=>s.name))}</p>`:l}};m.styles=[Tt,O`
      :host {
        --ink: var(--primary-text-color);
        --soft: var(--secondary-text-color);
        --line: var(--divider-color);
        --field: transparent;
      }
      ha-card {
        padding: 16px;
        color: var(--ink);
      }
      .top,
      .name,
      .row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
      }
      h2 {
        font-size: 22px;
        font-weight: 600;
      }
      h3 {
        font-size: 18px;
      }
      section {
        margin-top: 16px;
      }
      .row {
        padding: 4px 0;
      }
      .row p {
        overflow-wrap: anywhere;
      }
      .row button {
        flex: none;
      }
      .wait {
        background: var(--sun);
        color: #1d1b22;
        border-radius: 14px;
        padding: 8px 14px 12px;
      }
      .wait small {
        display: block;
        color: #4b3c0c;
      }
      .wait button {
        border-color: #0005;
      }
      .wait .solid {
        width: 100%;
        margin-top: 6px;
        background: #1d1b22;
        color: #fff;
      }
      .bar {
        height: 8px;
        margin: 6px 0;
        border-radius: 4px;
        background: var(--line);
        overflow: hidden;
      }
      .bar i {
        display: block;
        height: 100%;
        background: var(--c);
      }
      .kid {
        border-left: 5px solid var(--c);
        padding-left: 12px;
      }
      .grabs,
      .said {
        margin-top: 16px;
      }
    `],$([b()],m.prototype,"config",2),$([b()],m.prototype,"board",2),$([b()],m.prototype,"me",2),$([b()],m.prototype,"status",2),$([b()],m.prototype,"dark",2),$([b()],m.prototype,"busy",2),$([b()],m.prototype,"said",2),m=$([kt("chorecontrol-card")],m);(window.customCards??=[]).push({type:"chorecontrol-card",name:"ChoreControl",description:"What needs approving, and each kid's chores and points.",preview:!0});export{m as Card};
/*! Bundled license information:

@lit/reactive-element/css-tag.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/reactive-element.js:
lit-html/lit-html.js:
lit-element/lit-element.js:
@lit/reactive-element/decorators/custom-element.js:
@lit/reactive-element/decorators/property.js:
@lit/reactive-element/decorators/state.js:
@lit/reactive-element/decorators/event-options.js:
@lit/reactive-element/decorators/base.js:
@lit/reactive-element/decorators/query.js:
@lit/reactive-element/decorators/query-all.js:
@lit/reactive-element/decorators/query-async.js:
@lit/reactive-element/decorators/query-assigned-nodes.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/is-server.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/decorators/query-assigned-elements.js:
  (**
   * @license
   * Copyright 2021 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
