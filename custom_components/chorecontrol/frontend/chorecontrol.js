var se=Object.defineProperty;var ie=Object.getOwnPropertyDescriptor;var g=(o,e,t,s)=>{for(var i=s>1?void 0:s?ie(e,t):e,r=o.length-1,n;r>=0;r--)(n=o[r])&&(i=(s?n(e,t,i):n(i))||i);return s&&i&&se(e,t,i),i};var tt=globalThis,et=tt.ShadowRoot&&(tt.ShadyCSS===void 0||tt.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,gt=Symbol(),Tt=new WeakMap,F=class{constructor(e,t,s){if(this._$cssResult$=!0,s!==gt)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(et&&e===void 0){let s=t!==void 0&&t.length===1;s&&(e=Tt.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),s&&Tt.set(t,e))}return e}toString(){return this.cssText}},Mt=o=>new F(typeof o=="string"?o:o+"",void 0,gt),E=(o,...e)=>{let t=o.length===1?o[0]:e.reduce((s,i,r)=>s+(n=>{if(n._$cssResult$===!0)return n.cssText;if(typeof n=="number")return n;throw Error("Value passed to 'css' function must be a 'css' function result: "+n+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+o[r+1],o[0]);return new F(t,o,gt)},Ot=(o,e)=>{if(et)o.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let s=document.createElement("style"),i=tt.litNonce;i!==void 0&&s.setAttribute("nonce",i),s.textContent=t.cssText,o.appendChild(s)}},$t=et?o=>o:o=>o instanceof CSSStyleSheet?(e=>{let t="";for(let s of e.cssRules)t+=s.cssText;return Mt(t)})(o):o;var{is:oe,defineProperty:re,getOwnPropertyDescriptor:ne,getOwnPropertyNames:ae,getOwnPropertySymbols:le,getPrototypeOf:de}=Object,st=globalThis,Rt=st.trustedTypes,ce=Rt?Rt.emptyScript:"",he=st.reactiveElementPolyfillSupport,Y=(o,e)=>o,W={toAttribute(o,e){switch(e){case Boolean:o=o?ce:null;break;case Object:case Array:o=o==null?o:JSON.stringify(o)}return o},fromAttribute(o,e){let t=o;switch(e){case Boolean:t=o!==null;break;case Number:t=o===null?null:Number(o);break;case Object:case Array:try{t=JSON.parse(o)}catch{t=null}}return t}},it=(o,e)=>!oe(o,e),Pt={attribute:!0,type:String,converter:W,reflect:!1,useDefault:!1,hasChanged:it};Symbol.metadata??=Symbol("metadata"),st.litPropertyMetadata??=new WeakMap;var S=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=Pt){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let s=Symbol(),i=this.getPropertyDescriptor(e,s,t);i!==void 0&&re(this.prototype,e,i)}}static getPropertyDescriptor(e,t,s){let{get:i,set:r}=ne(this.prototype,e)??{get(){return this[t]},set(n){this[t]=n}};return{get:i,set(n){let d=i?.call(this);r?.call(this,n),this.requestUpdate(e,d,s)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??Pt}static _$Ei(){if(this.hasOwnProperty(Y("elementProperties")))return;let e=de(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(Y("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(Y("properties"))){let t=this.properties,s=[...ae(t),...le(t)];for(let i of s)this.createProperty(i,t[i])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[s,i]of t)this.elementProperties.set(s,i)}this._$Eh=new Map;for(let[t,s]of this.elementProperties){let i=this._$Eu(t,s);i!==void 0&&this._$Eh.set(i,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let s=new Set(e.flat(1/0).reverse());for(let i of s)t.unshift($t(i))}else e!==void 0&&t.push($t(e));return t}static _$Eu(e,t){let s=t.attribute;return s===!1?void 0:typeof s=="string"?s:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let s of t.keys())this.hasOwnProperty(s)&&(e.set(s,this[s]),delete this[s]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Ot(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,s){this._$AK(e,s)}_$ET(e,t){let s=this.constructor.elementProperties.get(e),i=this.constructor._$Eu(e,s);if(i!==void 0&&s.reflect===!0){let r=(s.converter?.toAttribute!==void 0?s.converter:W).toAttribute(t,s.type);this._$Em=e,r==null?this.removeAttribute(i):this.setAttribute(i,r),this._$Em=null}}_$AK(e,t){let s=this.constructor,i=s._$Eh.get(e);if(i!==void 0&&this._$Em!==i){let r=s.getPropertyOptions(i),n=typeof r.converter=="function"?{fromAttribute:r.converter}:r.converter?.fromAttribute!==void 0?r.converter:W;this._$Em=i;let d=n.fromAttribute(t,r.type);this[i]=d??this._$Ej?.get(i)??d,this._$Em=null}}requestUpdate(e,t,s,i=!1,r){if(e!==void 0){let n=this.constructor;if(i===!1&&(r=this[e]),s??=n.getPropertyOptions(e),!((s.hasChanged??it)(r,t)||s.useDefault&&s.reflect&&r===this._$Ej?.get(e)&&!this.hasAttribute(n._$Eu(e,s))))return;this.C(e,t,s)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:s,reflect:i,wrapped:r},n){s&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,n??t??this[e]),r!==!0||n!==void 0)||(this._$AL.has(e)||(this.hasUpdated||s||(t=void 0),this._$AL.set(e,t)),i===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,r]of this._$Ep)this[i]=r;this._$Ep=void 0}let s=this.constructor.elementProperties;if(s.size>0)for(let[i,r]of s){let{wrapped:n}=r,d=this[i];n!==!0||this._$AL.has(i)||d===void 0||this.C(i,void 0,r,d)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(s=>s.hostUpdate?.()),this.update(t)):this._$EM()}catch(s){throw e=!1,this._$EM(),s}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};S.elementStyles=[],S.shadowRootOptions={mode:"open"},S[Y("elementProperties")]=new Map,S[Y("finalized")]=new Map,he?.({ReactiveElement:S}),(st.reactiveElementVersions??=[]).push("2.1.2");var vt=globalThis,Ut=o=>o,ot=vt.trustedTypes,Nt=ot?ot.createPolicy("lit-html",{createHTML:o=>o}):void 0,yt="$lit$",C=`lit$${Math.random().toFixed(9).slice(2)}$`,_t="?"+C,pe=`<${_t}>`,H=document,Z=()=>H.createComment(""),J=o=>o===null||typeof o!="object"&&typeof o!="function",wt=Array.isArray,Bt=o=>wt(o)||typeof o?.[Symbol.iterator]=="function",bt=`[ 	
\f\r]`,G=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Ht=/-->/g,Lt=/>/g,U=RegExp(`>|${bt}(?:([^\\s"'>=/]+)(${bt}*=${bt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Dt=/'/g,It=/"/g,zt=/^(?:script|style|textarea|title)$/i,xt=o=>(e,...t)=>({_$litType$:o,strings:e,values:t}),l=xt(1),Oe=xt(2),Re=xt(3),T=Symbol.for("lit-noChange"),c=Symbol.for("lit-nothing"),jt=new WeakMap,N=H.createTreeWalker(H,129);function Kt(o,e){if(!wt(o)||!o.hasOwnProperty("raw"))throw Error("invalid template strings array");return Nt!==void 0?Nt.createHTML(e):e}var qt=(o,e)=>{let t=o.length-1,s=[],i,r=e===2?"<svg>":e===3?"<math>":"",n=G;for(let d=0;d<t;d++){let a=o[d],u,f,h=-1,p=0;for(;p<a.length&&(n.lastIndex=p,f=n.exec(a),f!==null);)p=n.lastIndex,n===G?f[1]==="!--"?n=Ht:f[1]!==void 0?n=Lt:f[2]!==void 0?(zt.test(f[2])&&(i=RegExp("</"+f[2],"g")),n=U):f[3]!==void 0&&(n=U):n===U?f[0]===">"?(n=i??G,h=-1):f[1]===void 0?h=-2:(h=n.lastIndex-f[2].length,u=f[1],n=f[3]===void 0?U:f[3]==='"'?It:Dt):n===It||n===Dt?n=U:n===Ht||n===Lt?n=G:(n=U,i=void 0);let m=n===U&&o[d+1].startsWith("/>")?" ":"";r+=n===G?a+pe:h>=0?(s.push(u),a.slice(0,h)+yt+a.slice(h)+C+m):a+C+(h===-2?d:m)}return[Kt(o,r+(o[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),s]},Q=class o{constructor({strings:e,_$litType$:t},s){let i;this.parts=[];let r=0,n=0,d=e.length-1,a=this.parts,[u,f]=qt(e,t);if(this.el=o.createElement(u,s),N.currentNode=this.el.content,t===2||t===3){let h=this.el.content.firstChild;h.replaceWith(...h.childNodes)}for(;(i=N.nextNode())!==null&&a.length<d;){if(i.nodeType===1){if(i.hasAttributes())for(let h of i.getAttributeNames())if(h.endsWith(yt)){let p=f[n++],m=i.getAttribute(h).split(C),$=/([.?@])?(.*)/.exec(p);a.push({type:1,index:r,name:$[2],strings:m,ctor:$[1]==="."?nt:$[1]==="?"?at:$[1]==="@"?lt:D}),i.removeAttribute(h)}else h.startsWith(C)&&(a.push({type:6,index:r}),i.removeAttribute(h));if(zt.test(i.tagName)){let h=i.textContent.split(C),p=h.length-1;if(p>0){i.textContent=ot?ot.emptyScript:"";for(let m=0;m<p;m++)i.append(h[m],Z()),N.nextNode(),a.push({type:2,index:++r});i.append(h[p],Z())}}}else if(i.nodeType===8)if(i.data===_t)a.push({type:2,index:r});else{let h=-1;for(;(h=i.data.indexOf(C,h+1))!==-1;)a.push({type:7,index:r}),h+=C.length-1}r++}}static createElement(e,t){let s=H.createElement("template");return s.innerHTML=e,s}};function L(o,e,t=o,s){if(e===T)return e;let i=s!==void 0?t._$Co?.[s]:t._$Cl,r=J(e)?void 0:e._$litDirective$;return i?.constructor!==r&&(i?._$AO?.(!1),r===void 0?i=void 0:(i=new r(o),i._$AT(o,t,s)),s!==void 0?(t._$Co??=[])[s]=i:t._$Cl=i),i!==void 0&&(e=L(o,i._$AS(o,e.values),i,s)),e}var rt=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:s}=this._$AD,i=(e?.creationScope??H).importNode(t,!0);N.currentNode=i;let r=N.nextNode(),n=0,d=0,a=s[0];for(;a!==void 0;){if(n===a.index){let u;a.type===2?u=new I(r,r.nextSibling,this,e):a.type===1?u=new a.ctor(r,a.name,a.strings,this,e):a.type===6&&(u=new dt(r,this,e)),this._$AV.push(u),a=s[++d]}n!==a?.index&&(r=N.nextNode(),n++)}return N.currentNode=H,i}p(e){let t=0;for(let s of this._$AV)s!==void 0&&(s.strings!==void 0?(s._$AI(e,s,t),t+=s.strings.length-2):s._$AI(e[t])),t++}},I=class o{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,s,i){this.type=2,this._$AH=c,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=s,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=L(this,e,t),J(e)?e===c||e==null||e===""?(this._$AH!==c&&this._$AR(),this._$AH=c):e!==this._$AH&&e!==T&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):Bt(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==c&&J(this._$AH)?this._$AA.nextSibling.data=e:this.T(H.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:s}=e,i=typeof s=="number"?this._$AC(e):(s.el===void 0&&(s.el=Q.createElement(Kt(s.h,s.h[0]),this.options)),s);if(this._$AH?._$AD===i)this._$AH.p(t);else{let r=new rt(i,this),n=r.u(this.options);r.p(t),this.T(n),this._$AH=r}}_$AC(e){let t=jt.get(e.strings);return t===void 0&&jt.set(e.strings,t=new Q(e)),t}k(e){wt(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,s,i=0;for(let r of e)i===t.length?t.push(s=new o(this.O(Z()),this.O(Z()),this,this.options)):s=t[i],s._$AI(r),i++;i<t.length&&(this._$AR(s&&s._$AB.nextSibling,i),t.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let s=Ut(e).nextSibling;Ut(e).remove(),e=s}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},D=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,s,i,r){this.type=1,this._$AH=c,this._$AN=void 0,this.element=e,this.name=t,this._$AM=i,this.options=r,s.length>2||s[0]!==""||s[1]!==""?(this._$AH=Array(s.length-1).fill(new String),this.strings=s):this._$AH=c}_$AI(e,t=this,s,i){let r=this.strings,n=!1;if(r===void 0)e=L(this,e,t,0),n=!J(e)||e!==this._$AH&&e!==T,n&&(this._$AH=e);else{let d=e,a,u;for(e=r[0],a=0;a<r.length-1;a++)u=L(this,d[s+a],t,a),u===T&&(u=this._$AH[a]),n||=!J(u)||u!==this._$AH[a],u===c?e=c:e!==c&&(e+=(u??"")+r[a+1]),this._$AH[a]=u}n&&!i&&this.j(e)}j(e){e===c?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},nt=class extends D{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===c?void 0:e}},at=class extends D{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==c)}},lt=class extends D{constructor(e,t,s,i,r){super(e,t,s,i,r),this.type=5}_$AI(e,t=this){if((e=L(this,e,t,0)??c)===T)return;let s=this._$AH,i=e===c&&s!==c||e.capture!==s.capture||e.once!==s.once||e.passive!==s.passive,r=e!==c&&(s===c||i);i&&this.element.removeEventListener(this.name,this,s),r&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},dt=class{constructor(e,t,s){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=s}get _$AU(){return this._$AM._$AU}_$AI(e){L(this,e)}},Vt={M:yt,P:C,A:_t,C:1,L:qt,R:rt,D:Bt,V:L,I,H:D,N:at,U:lt,B:nt,F:dt},ue=vt.litHtmlPolyfillSupport;ue?.(Q,I),(vt.litHtmlVersions??=[]).push("3.3.3");var Ft=(o,e,t)=>{let s=t?.renderBefore??e,i=s._$litPart$;if(i===void 0){let r=t?.renderBefore??null;s._$litPart$=i=new I(e.insertBefore(Z(),r),r,void 0,t??{})}return i._$AI(o),i};var At=globalThis,_=class extends S{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Ft(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return T}};_._$litElement$=!0,_.finalized=!0,At.litElementHydrateSupport?.({LitElement:_});var me=At.litElementPolyfillSupport;me?.({LitElement:_});(At.litElementVersions??=[]).push("4.2.2");var j=o=>(e,t)=>{t!==void 0?t.addInitializer(()=>{customElements.define(o,e)}):customElements.define(o,e)};var fe={attribute:!0,type:String,converter:W,reflect:!1,hasChanged:it},ge=(o=fe,e,t)=>{let{kind:s,metadata:i}=t,r=globalThis.litPropertyMetadata.get(i);if(r===void 0&&globalThis.litPropertyMetadata.set(i,r=new Map),s==="setter"&&((o=Object.create(o)).wrapped=!0),r.set(t.name,o),s==="accessor"){let{name:n}=t;return{set(d){let a=e.get.call(this);e.set.call(this,d),this.requestUpdate(n,a,o,!0,d)},init(d){return d!==void 0&&this.C(n,void 0,o,d),d}}}if(s==="setter"){let{name:n}=t;return function(d){let a=this[n];e.call(this,d),this.requestUpdate(n,a,o,!0,d)}}throw Error("Unsupported decorator location: "+s)};function b(o){return(e,t)=>typeof t=="object"?ge(o,e,t):((s,i,r)=>{let n=i.hasOwnProperty(r);return i.constructor.createProperty(r,s),n?Object.getOwnPropertyDescriptor(i,r):void 0})(o,e,t)}function y(o){return b({...o,state:!0,attribute:!1})}var Yt="chorecontrol-screens",Wt=new URL(import.meta.url).searchParams.get("v"),ht=class{constructor(e,t){this.connection=e;this.changed=t;this.attempt=0;this.wait=1e3;this.connect=async()=>{let e=++this.attempt;clearTimeout(this.retry),this.stop?.().catch(()=>{}),this.stop=void 0;try{let t=await this.connection.subscribeMessage(s=>e===this.attempt&&this.receive(s),{type:"chorecontrol/subscribe"},{resubscribe:!1});e!==this.attempt?t().catch(()=>{}):this.stop=t}catch(t){if(e!==this.attempt)return;let s=t?.code==="not_allowed";this.changed(s?"stranger":"offline"),this.again(s?3e4:void 0)}};this.lost=()=>this.changed("offline");this.check=async()=>{if(document.hidden)return;let e=new Promise((t,s)=>setTimeout(s,1e4));try{await Promise.race([this.connection.ping(),e])}catch{this.lost(),this.connection.reconnect(!0)}};e.addEventListener("ready",this.connect),e.addEventListener("disconnected",this.lost),this.checking=window.setInterval(this.check,3e4),this.connect()}close(){this.attempt++,clearTimeout(this.retry),clearInterval(this.checking),this.connection.removeEventListener("ready",this.connect),this.connection.removeEventListener("disconnected",this.lost),this.stop?.().catch(()=>{})}again(e){clearTimeout(this.retry),this.retry=window.setTimeout(this.connect,e??this.wait),e||(this.wait=Math.min(this.wait*2,15e3))}receive(e){if(e.stopped){this.changed("offline"),this.again();return}if(this.wait=1e3,Wt&&e.screens!==Wt&&sessionStorage.getItem(Yt)!==e.screens){sessionStorage.setItem(Yt,e.screens),location.reload();return}if(!e.me){this.changed("stranger");return}this.changed(e.online?"online":"offline",e)}};var B=E`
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
    vertical-align: -0.2em;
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
`;var Gt={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},Zt=o=>(...e)=>({_$litDirective$:o,values:e}),pt=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,s){this._$Ct=e,this._$AM=t,this._$Ci=s}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}};var{I:$e}=Vt,Jt=o=>o;var Qt=()=>document.createComment(""),z=(o,e,t)=>{let s=o._$AA.parentNode,i=e===void 0?o._$AB:e._$AA;if(t===void 0){let r=s.insertBefore(Qt(),i),n=s.insertBefore(Qt(),i);t=new $e(r,n,o,o.options)}else{let r=t._$AB.nextSibling,n=t._$AM,d=n!==o;if(d){let a;t._$AQ?.(o),t._$AM=o,t._$AP!==void 0&&(a=o._$AU)!==n._$AU&&t._$AP(a)}if(r!==i||d){let a=t._$AA;for(;a!==r;){let u=Jt(a).nextSibling;Jt(s).insertBefore(a,i),a=u}}}return t},O=(o,e,t=o)=>(o._$AI(e,t),o),be={},Xt=(o,e=be)=>o._$AH=e,te=o=>o._$AH,ut=o=>{o._$AR(),o._$AA.remove()};var ee=(o,e,t)=>{let s=new Map;for(let i=e;i<=t;i++)s.set(o[i],i);return s},x=Zt(class extends pt{constructor(o){if(super(o),o.type!==Gt.CHILD)throw Error("repeat() can only be used in text expressions")}dt(o,e,t){let s;t===void 0?t=e:e!==void 0&&(s=e);let i=[],r=[],n=0;for(let d of o)i[n]=s?s(d,n):n,r[n]=t(d,n),n++;return{values:r,keys:i}}render(o,e,t){return this.dt(o,e,t).values}update(o,[e,t,s]){let i=te(o),{values:r,keys:n}=this.dt(e,t,s);if(!Array.isArray(i))return this.ut=n,r;let d=this.ut??=[],a=[],u,f,h=0,p=i.length-1,m=0,$=r.length-1;for(;h<=p&&m<=$;)if(i[h]===null)h++;else if(i[p]===null)p--;else if(d[h]===n[m])a[m]=O(i[h],r[m]),h++,m++;else if(d[p]===n[$])a[$]=O(i[p],r[$]),p--,$--;else if(d[h]===n[$])a[$]=O(i[h],r[$]),z(o,a[$+1],i[h]),h++,$--;else if(d[p]===n[m])a[m]=O(i[p],r[m]),z(o,i[h],i[p]),p--,m++;else if(u===void 0&&(u=ee(n,m,$),f=ee(d,h,p)),u.has(d[h]))if(u.has(d[p])){let k=f.get(n[m]),ft=k!==void 0?i[k]:null;if(ft===null){let Ct=z(o,i[h]);O(Ct,r[m]),a[m]=Ct}else a[m]=O(ft,r[m]),z(o,i[h],ft),i[k]=null;m++}else ut(i[p]),p--;else ut(i[h]),h++;for(;m<=$;){let k=z(o,a[$+1]);O(k,r[m]),a[m++]=k}for(;h<=p;){let k=i[h++];k!==null&&ut(k)}return this.ut=n,Xt(o,a),T}});var Et=o=>Date.parse(`${o}T00:00:00Z`),mt=(o,e)=>Math.round((Et(e)-Et(o))/864e5),R=(o,e)=>new Date(Et(o)).toLocaleDateString(void 0,{timeZone:"UTC",...e}),M=o=>`${o} point${o===1?"":"s"}`;function ve(o,e="and"){let t=o[o.length-1]??"";return o.length>1?`${o.slice(0,-1).join(", ")} ${e} ${t}`:t}var K=(o,e)=>o.kids.find(t=>t.id===e)?.name??"",P=(o,e)=>ve(e.map(t=>K(o,t)).filter(Boolean));function q(o,e,t=!1){if(o.timing==="redo")return t?"sent back":"";if(!o.due)return t?"any time":"";let s=mt(e,o.due),i=R(o.due,{weekday:"long"});return s===0?t?"today":"":s===1?"due tomorrow":s>1?`due ${s<7?i:R(o.due,{day:"numeric",month:"short"})}`:t?s===-1?"1 day overdue":`${-s} days overdue`:s===-1?"from yesterday":`from ${s>-7?i:R(o.due,{day:"numeric",month:"short"})}`}var kt=["coral","blue","green","purple","teal","pink"];function X(o,e){return e.color&&kt.includes(e.color)?e.color:kt[o.kids.indexOf(e)%kt.length]}var ye=["Nearly, have another look","One bit was missed","Please put things away too"],St=o=>`${o.turn_id}/${o.done_on}/${o.kids.join()}`,_e=["Great job!","Thank you!"],A=class extends _{constructor(){super(...arguments);this.redoing=null;this.doers={}}render(){let t=this.board.chores_to_check??[],s=this.board.rewards_to_ok??[];return l`<div class="page">
      ${t.length||s.length?l`<div class="waits">
              ${t.length?this.toCheck(t):c}
              ${s.length?this.toOk(s):c}
            </div>`:l`<p class="calm">Nothing is waiting for you.</p>`}
      ${this.board.holiday?l`<p class="calm">It's a day off. Regular chores are paused.</p>`:c}
      <div class="duo">
        ${x(this.board.kids,i=>i.id,i=>this.kid(i))}
        ${this.grabs()} ${this.soon()}
      </div>
    </div>`}toCheck(t){let s=()=>this.act("approve",{turn_ids:t.map(i=>i.turn_id)},`${t.length} chores approved`);return l`<section class="wait" aria-labelledby="check">
      <header>
        <h2 id="check">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="M7.5 12.5l3 3 6-6.5" /></svg
          >Chores to check (${t.length})
        </h2>
        ${t.length>1?l`<button ?disabled=${this.busy.has("approve")} @click=${s}>
                Approve all chores
              </button>`:c}
      </header>
      ${x(t,i=>i.turn_id,i=>this.check(i))}
    </section>`}check(t){let s=this.doers[St(t)]??t.kids,i=t.done_on?mt(this.board.today,t.done_on):0,r=i===0?"today":i===-1?"yesterday":R(t.done_on,{weekday:"short",day:"numeric",month:"short"}),n=t.who==="together",d=this.board.kids.filter(a=>[...t.kids,...t.could_join].includes(a.id));return l`<div class="row">
      <p>
        <strong>${P(this.board,t.kids)}: ${t.name}</strong>
        <small>${M(t.points)}${n?" each":""} · done ${r}</small>
      </p>
      ${n&&d.length>1?l`<div class="who" role="group" aria-label="Who helped with ${t.name}">
              <small>Who helped?</small>
              ${d.map(a=>l`<button
                    aria-pressed=${s.includes(a.id)}
                    @click=${()=>this.toggle(t,s,a.id)}
                  >
                    ${s.includes(a.id)?"\u2713 ":""}${a.name}
                  </button>`)}
            </div>`:c}
      ${this.redoing===t.turn_id?this.notes(t):this.answer(t,s)}
    </div>`}toggle(t,s,i){let r=s.includes(i)?s.filter(n=>n!==i):[...s,i];r.length&&(this.doers={...this.doers,[St(t)]:r})}answer(t,s){let i=`${t.name}, ${P(this.board,t.kids)}`;return l`<div class="btns">
      <button aria-label="Redo ${i}" @click=${()=>this.ask(t.turn_id)}>Redo</button>
      <button
        class="solid"
        aria-label="Approve ${i}"
        ?disabled=${this.busy.has("approve")}
        @click=${()=>this.approve(t,s)}
      >
        Approve
      </button>
    </div>`}async ask(t){this.redoing=t,await this.updateComplete,this.renderRoot.querySelector(".notes button")?.focus()}approve(t,s){let i=t.who==="together"&&this.doers[St(t)];this.act("approve",{turn_ids:[t.turn_id],...i?{kids:s}:{}},`Approved. Say something to ${P(this.board,s)}?`,{offer:_e.map(r=>({label:r,run:()=>{this.act("thank",{turn_id:t.turn_id,words:r},"It will show on the wall")}}))})}notes(t){let s=i=>{this.redoing=null,this.act("redo",{turn_id:t.turn_id,note:i.trim()},"Sent back, still worth full points")};return l`<form
      class="notes"
      @submit=${i=>{i.preventDefault(),s(new FormData(i.target).get("note"))}}
    >
      ${ye.map(i=>l`<button type="button" @click=${()=>s(i)}>${i}</button>`)}
      <input
        name="note"
        maxlength="200"
        aria-label="Your own note"
        placeholder="Or your own words"
      />
      <button class="solid">Send back</button>
      <button type="button" class="plain" @click=${()=>this.redoing=null}>Cancel</button>
    </form>`}toOk(t){let s=t.map(i=>i.redemption_id);return l`<section class="wait gift" aria-labelledby="ok">
      <header>
        <h2 id="ok">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C9 8 6.5 6.5 7 4.5S11 3 12 8c1-5 4.5-5.5 5-3.5S15 8 12 8"
            /></svg
          >Rewards to OK (${t.length})
        </h2>
        ${t.length>1?l`<button
                ?disabled=${this.busy.has("approve_rewards")}
                @click=${()=>this.act("approve_rewards",{redemption_ids:s},`${t.length} rewards approved`)}
              >
                Approve all rewards
              </button>`:c}
      </header>
      ${x(t,i=>i.redemption_id,i=>{let r=K(this.board,i.kid_id);return l`<div class="row">
            <p>
              <strong>${r}: ${i.name}</strong>
              <small>Spends ${M(i.cost)}, ${i.left} left after</small>
            </p>
            <div class="btns">
              <button
                aria-label="Not now: ${i.name}, ${r}"
                ?disabled=${this.busy.has("decline_reward")}
                @click=${()=>this.act("decline_reward",{redemption_id:i.redemption_id},`${M(i.cost)} given back to ${r}`)}
              >
                Not now
              </button>
              <button
                class="solid"
                aria-label="Approve ${i.name}, ${r}"
                ?disabled=${this.busy.has("approve_rewards")}
                @click=${()=>this.act("approve_rewards",{redemption_ids:[i.redemption_id]},`${i.name} approved for ${r}`)}
              >
                Approve
              </button>
            </div>
          </div>`})}
    </section>`}kid(t){let s=this.board.today,i=r=>l`<li>
        <span>${r.name}</span>
        <span class=${r.timing==="late"?"late":""}>${q(r,s,!0)}</span>
      </li>`;return l`<section class="kid ${X(this.board,t)}" aria-label=${t.name}>
      <div class="top">
        <h2>${t.name}</h2>
        <strong>${M(t.points)}</strong>
      </div>
      <small>
        ${t.total?`${t.finished} of ${t.total} done today`:"Nothing due today"}${t.goal?` \xB7 saving for ${t.goal.name}`:""}
      </small>
      <ul>
        ${t.todo.map(i)}
        ${t.done.map(r=>l`<li>
              <span>✓ ${r.name}</span>
              <span>${r.state==="waiting"?"waiting for you":"approved"}</span>
            </li>`)}
        ${[...t.early,...t.bonus].map(r=>l`<li>
              <span>${r.name}</span>
              <span>${q(r,s,!0)}${r.bonus?", optional":", can do early"}</span>
            </li>`)}
      </ul>
    </section>`}grabs(){let t=this.board.up_for_grabs;return l`<section class="kid sun" aria-label="Up for grabs">
      <h2>Up for grabs</h2>
      <ul>
        ${t.length?t.map(s=>l`<li>
                    <span>${s.name}</span>
                    <span class=${s.timing==="late"?"late":""}
                      >${q(s,this.board.today,!0)}</span
                    >
                  </li>`):l`<li>Nothing right now</li>`}
      </ul>
    </section>`}soon(){let{coming_up:t=[],slipped:s=[],today:i}=this.board,r=[...new Set(t.map(d=>d.due))],n=d=>d.who==="anyone"?"":` (${P(this.board,d.kids)})`;return l`<section class="kid line" aria-label="Coming up">
      <h2>Coming up</h2>
      <ul>
        ${r.length?r.map(d=>l`<li>
                    <span
                      >${mt(i,d)===1?"Tomorrow":R(d,{weekday:"long"})}</span
                    >
                    <span
                      >${t.filter(a=>a.due===d).map(a=>a.name+n(a)).join(", ")}</span
                    >
                  </li>`):l`<li>Only the daily chores</li>`}
      </ul>
      ${s.length?l`<p class="slipped">
              <small>
                Didn't happen:
                ${s.map(d=>d.name+(d.kid_id?` (${K(this.board,d.kid_id)})`:"")).join(", ")}.
                No points lost, and the kids don't see this.
              </small>
            </p>`:c}
    </section>`}};A.styles=[B,E`
      :host {
        display: block;
        container-type: inline-size;
      }
      .page {
        max-width: 1080px;
        margin: 0 auto;
        padding: 0 16px 120px;
      }
      h2 {
        font-size: 20px;
      }
      .calm {
        margin: 16px 0 22px;
      }
      .waits {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr));
        margin: 0 -16px 22px;
      }
      .wait {
        background: var(--sun);
        color: #1d1b22;
        padding: 16px;
      }
      .wait h2 {
        display: flex;
        align-items: center;
        gap: 10px;
        margin: 0 auto 0 0;
      }
      .wait h2 svg {
        width: 28px;
        height: 28px;
        flex: none;
        fill: none;
        stroke: currentColor;
        stroke-width: 2;
        stroke-linecap: round;
        stroke-linejoin: round;
      }
      .wait > header {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
        min-height: 44px;
        margin-bottom: 12px;
      }
      .wait small {
        color: #4b3c0c;
      }
      .wait button,
      .wait input {
        background: #fff;
        color: #1d1b22;
        border-color: #fff;
      }
      .wait button:hover {
        border-color: #1d1b22;
      }
      .wait .solid,
      .who [aria-pressed="true"] {
        background: #1d1b22;
        color: #fff;
        border-color: #1d1b22;
      }
      .wait .solid:hover {
        border-color: #fff;
      }
      .wait .plain {
        background: none;
        border-color: transparent;
        text-decoration: underline;
        text-underline-offset: 3px;
      }
      .wait.gift {
        background: #0b6b57;
        color: #fff;
      }
      .gift small {
        color: #d5efe8;
      }
      .gift button {
        background: none;
        color: #fff;
        border-color: #fff;
      }
      .gift .solid {
        background: #fff;
        color: #0b6b57;
        border-color: #fff;
      }
      .gift button:hover {
        box-shadow: 0 0 0 2px #fff;
      }
      .gift :focus-visible {
        outline-color: #fff;
      }
      .row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 12px;
        align-items: center;
        padding: 12px 0;
        border-top: 1px solid #0003;
      }
      .gift .row {
        border-color: #fff5;
      }
      .row > p {
        flex: 1 1 190px;
        overflow-wrap: anywhere;
      }
      .row > p small {
        display: block;
      }
      .btns,
      .notes,
      .who {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }
      .who {
        order: 1;
        flex-basis: 100%;
      }
      .notes {
        flex-basis: 100%;
      }
      .notes input {
        flex: 1 1 180px;
        min-height: 44px;
        border: 2px solid #fff;
        border-radius: 12px;
        padding: 6px 12px;
      }
      .notes input::placeholder {
        color: #5b5763;
        opacity: 1;
      }
      .duo {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
        gap: 22px 32px;
      }
      .kid {
        border-top: 8px solid var(--c);
        padding-top: 10px;
      }
      .sun {
        --c: var(--sun);
      }
      .line {
        --c: var(--line);
      }
      .kid .top {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 12px;
      }
      .kid ul {
        margin-top: 6px;
      }
      .kid li {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding: 7px 0;
        border-top: 1px solid var(--line);
        overflow-wrap: anywhere;
      }
      .kid li span + span {
        color: var(--soft);
        text-align: right;
        font-size: 14px;
      }
      .kid li .late {
        font-weight: 600;
        color: var(--ink);
      }
      .slipped {
        margin-top: 12px;
      }
    `],g([b({attribute:!1})],A.prototype,"board",2),g([b({attribute:!1})],A.prototype,"act",2),g([b({attribute:!1})],A.prototype,"busy",2),g([y()],A.prototype,"redoing",2),g([y()],A.prototype,"doers",2),A=g([j("chorecontrol-today")],A);var we=(o,e)=>o.chore_id===e.chore_id&&o.period===e.period&&o.slot===e.slot,V=o=>`${o.chore_id}/${o.period}/${o.slot}`,xe=o=>l`<svg viewBox="0 0 24 24" class=${o?"on":""}>
    <path d="M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z" />
  </svg>`,w=class extends _{constructor(){super(...arguments);this.tab="chores";this.picked={}}rest(){this.picked={}}done(t,s,i=s){let r=P(this.board,i),n=i.length>1?" each":"",{chore_id:d,period:a,slot:u}=t;this.act("done",{chore_id:d,period:a,slot:u,kids:s},`Nice one, ${r}! +${t.points}${n}`,{then:()=>{let f=this.board.kids.flatMap(p=>p.done).find(p=>we(p,t));return this.board.kids.filter(p=>i.includes(p.id)&&p.total>0&&!p.todo.length&&!t.bonus).length&&t.timing!=="early"&&this.celebrate(),!f||f.state!=="waiting"?null:`Nice one, ${r}! +${t.points}${n} once a parent has seen it`}}).then(f=>{f&&(this.picked={...this.picked,[V(t)]:[]})})}celebrate(){this.dispatchEvent(new CustomEvent("celebrate",{bubbles:!0,composed:!0}))}pick(t,s){let i=this.picked[V(t)]??[],r=i.includes(s)?i.filter(n=>n!==s):[...i,s];this.picked={...this.picked,[V(t)]:r}}render(){let s=this.me.role==="kid"?this.board.kids.filter(r=>r.id===this.me.member_id):this.board.kids,i=this.tab==="chores";return l`<div class="frame">
      <div class="cols" style="--n:${s.length+(i?1:0)}">
        ${x(s,r=>r.id,r=>l`<section class="col ${X(this.board,r)}" aria-label=${r.name}>
              ${this.head(r)}
              <div class="list">${i?this.chores(r):this.rewards(r)}</div>
            </section>`)}
        ${i?this.grabs(s):c}
      </div>
    </div>`}head(t){let{goal:s}=t,i=s?s.cost-t.points:0,r=t.on_the_way?`${t.on_the_way} more on the way`:"";return l`<div class="head">
      <div class="top">
        <h2>${t.name}</h2>
        <b>${t.points}<small> ${t.points===1?"point":"points"}</small></b>
      </div>
      ${t.total?l`<div
              class="stars"
              role="img"
              aria-label="${t.finished} of ${t.total} done today"
            >
              ${Array.from({length:t.total},(n,d)=>xe(d<t.finished))}
            </div>`:c}
      ${s?l`<div class="meter">
                <i style="width:${Math.min(100,t.points/Math.max(1,s.cost)*100)}%"></i>
              </div>
              <small>
                ${i>0?`${i} to go for ${s.name}`:`You can get ${s.name}!`}${r?` \xB7 ${r}`:""}
              </small>`:r?l`<small>${r}</small>`:this.board.rewards.length&&this.tab==="chores"?l`<small>Pick something to save for in Rewards</small>`:c}
    </div>`}chores(t){let s=(r,n)=>n.length?l`<h3>${r}</h3>
            ${x(n,V,d=>this.item(d,t))}`:c,i=this.board.holiday?"Day off!":t.finished?"All done for today!":"Nothing to do today";return l`
      ${t.thanks.slice(-2).map(r=>l`<p class="praise"><strong>${r.words}</strong> for: ${r.name}</p>`)}
      ${t.todo.length?s("To do",t.todo):l`<h3 class="rest">${i}</h3>`}
      ${s("Can do early",t.early)} ${s("If you'd like to",t.bonus)}
      ${t.done.length?l`<h3>Done</h3>
              ${x(t.done,r=>r.turn_id,r=>l`<div class="item ok">
                    <p><strong>✓ ${r.name}</strong></p>
                    <span
                      >${r.state==="waiting"?"a parent will check":`+${r.points}`}</span
                    >
                  </div>`)}`:c}
    `}about(t,s=""){let i=q(t,this.board.today);return l`<p>
      <strong
        >${t.icon?l`<ha-icon .icon=${t.icon}></ha-icon>`:c}${t.name}</strong
      >
      <small>${M(t.points)}${s}${i?` \xB7 ${i}`:""}</small>
      ${t.description?l`<small>${t.description}</small>`:c}
    </p>`}item(t,s){let i=t.doers.length?t.doers:[s.id],r=this.me.role==="kid"?[s.id]:i;return l`<div class="item">
      ${this.about(t)}
      <button
        ?disabled=${this.busy.has("done")}
        aria-label="${t.name}: done by ${s.name}"
        @click=${()=>this.done(t,r,i)}
      >
        Done
      </button>
      ${t.timing==="redo"?l`<p class="almost">Almost there! ${t.note??"Have another look."}</p>`:c}
    </div>`}grabs(t){let s=n=>t.filter(d=>n.includes(d.id)),i=this.board.up_for_grabs.filter(n=>s(n.kids).length),r=this.board.can_join.map(n=>({turn:n,left:s(n.could_join)})).filter(({left:n})=>n.length);return l`<section class="col sun" aria-label="Up for grabs">
      <div class="head">
        <h2>Up for grabs</h2>
        <p>
          Anyone can do these.${this.me.role==="kid"?"":" Click your name when it's done."}
        </p>
      </div>
      <div class="list">
        ${i.length||r.length?c:l`<h3 class="rest">Nothing right now</h3>`}
        ${x(i,V,n=>this.grab(n,s(n.kids)))}
        ${r.length?l`<h3>Did you help too?</h3>
                ${r.map(({turn:n,left:d})=>l`<div class="item">
                      <p>
                        <strong>${n.name}</strong>
                        <small>done by ${P(this.board,n.kids)}</small>
                      </p>
                      <div class="names">
                        ${d.map(a=>this.name(a,`${n.name}: ${a.name} helped`,()=>this.join(n,a)))}
                      </div>
                    </div>`)}`:c}
      </div>
    </section>`}join(t,s){let{chore_id:i,period:r,slot:n}=t;this.act("done",{chore_id:i,period:r,slot:n,kids:[s.id]},`Thanks for helping, ${s.name}! +${t.points} once a parent has seen it`)}name(t,s,i,r){return l`<button
      class="pick ${X(this.board,t)}"
      ?disabled=${this.busy.has("done")}
      aria-label=${s}
      aria-pressed=${r??c}
      @click=${i}
    >
      ${r?"\u2713 ":""}${this.me.role==="kid"?"I did it":t.name}
    </button>`}grab(t,s){let i=t.who==="together"&&this.me.role!=="kid",r=this.picked[V(t)]??[];return l`<div class="item">
      ${this.about(t,t.who==="together"?" each, do it together":"")}
      <div class="names">
        ${s.map(n=>i?this.name(n,`${t.name}: ${n.name}`,()=>this.pick(t,n.id),r.includes(n.id)):this.name(n,`${t.name}: ${n.name} did it`,()=>this.done(t,[n.id])))}
        ${i&&r.length?l`<button
                class="now"
                ?disabled=${this.busy.has("done")}
                @click=${()=>this.done(t,r)}
              >
                Done${r.length>1?" together":""}
              </button>`:c}
      </div>
    </div>`}rewards(t){return this.board.rewards.length?x(this.board.rewards,s=>s.id,s=>{let{state:i,why:r}=t.rewards[s.id],n=t.goal?.id===s.id,d=h=>`${s.name}: ${h}, ${t.name}`,a=i==="ready"?l`<button
                ?disabled=${this.busy.has("ask")}
                aria-label=${d("get this")}
                @click=${()=>this.ask(s.id,s.name,s.cost,t)}
              >
                Get this
              </button>`:i==="asked"?l`<span>Asked a parent</span>`:n?l`<span>Saving for this</span>`:i==="short"?l`<button
                      class="pick"
                      ?disabled=${this.busy.has("set_goal")}
                      aria-label=${d("save for this")}
                      @click=${()=>this.act("set_goal",{kid:t.id,reward_id:s.id},`${t.name} is saving for ${s.name}`)}
                    >
                      Save for this
                    </button>`:c,u=s.cost-t.points,f=i==="short"?`${u} to go`:["gone","resting"].includes(i)?r:"";return l`<div class="item ${i==="ready"?"ready":""}">
          <p>
            <strong
              >${s.icon?l`<ha-icon .icon=${s.icon}></ha-icon>`:c}${s.name}</strong
            >
            <small>${M(s.cost)}${f?` \xB7 ${f}`:""}</small>
            ${s.description?l`<small>${s.description}</small>`:c}
          </p>
          ${a}
        </div>`}):l`<h3 class="rest">No rewards yet</h3>`}ask(t,s,i,r){this.act("ask",{reward_id:t,kid:r.id},`${s} for ${K(this.board,r.id)}!`,{then:()=>this.board.kids.find(d=>d.id===r.id)?.rewards[t]?.state==="asked"?`You earned it, ${r.name}! ${M(i)} set aside until a parent says yes`:null})}};w.styles=[B,E`
      :host {
        flex: 1;
        display: flex;
        flex-direction: column;
      }
      .frame {
        flex: 1;
        display: flex;
        container-type: inline-size;
      }
      .cols {
        flex: 1;
        display: grid;
        grid-template-columns: repeat(var(--n), minmax(0, 1fr));
        font-size: clamp(16px, 1.25cqi, 25px);
      }
      @container (max-width: 999px) {
        .cols {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @container (max-width: 619px) {
        .cols {
          grid-template-columns: minmax(0, 1fr);
          align-content: start;
        }
        .cols .head {
          min-height: 0;
        }
      }
      .col {
        background: var(--tint);
      }
      /* Room to scroll past the message at the bottom. */
      .cols .col:last-child .list {
        padding-bottom: 100px;
      }
      .sun {
        --tint: light-dark(#fff3d1, #33290f);
        --c: var(--sun);
        --ct: #1d1b22;
      }
      .head {
        background: var(--c);
        color: var(--ct);
        padding: 0.8em 1.1em;
        min-height: 9.4em;
        display: flex;
        flex-direction: column;
        gap: 0.35em;
      }
      .head small {
        color: inherit;
      }
      .head .top {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: baseline;
        gap: 0 10px;
      }
      .head h2,
      .head b {
        font-size: 1.9em;
        line-height: 1.05;
        overflow-wrap: anywhere;
      }
      .head b small {
        font-size: 0.55em;
      }
      .stars {
        display: flex;
        flex-wrap: wrap;
        gap: 0.15em;
      }
      .stars svg {
        width: 1.5em;
        height: 1.5em;
        stroke: currentColor;
        stroke-width: 1.6;
        fill: none;
      }
      .stars .on {
        fill: var(--sun);
        stroke: var(--sun);
      }
      .meter {
        height: 0.6em;
        border-radius: 1em;
        background: #0004;
        overflow: hidden;
      }
      .meter i {
        display: block;
        height: 100%;
        background: var(--sun);
      }
      .list {
        padding: 0.5em 1.1em 1.2em;
      }
      h3 {
        font-size: 0.95em;
        margin: 0.7em 0 0.2em;
      }
      .rest {
        font-size: 1.15em;
        padding: 0.3em 0;
      }
      .item {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: 0.2em 0.8em;
        align-items: center;
        padding: 0.5em 0;
        border-top: 1px solid color-mix(in srgb, var(--ink) 16%, transparent);
      }
      .item:first-child {
        border-top: 0;
      }
      .item strong {
        font-weight: 600;
        font-size: 1.1em;
        line-height: 1.2;
        overflow-wrap: anywhere;
      }
      .item small {
        display: block;
      }
      .item button {
        min-height: max(44px, 2.7em);
        padding: 0.3em 1.1em;
        border-color: transparent;
        background: var(--c);
        color: var(--ct);
      }
      .item button:hover {
        box-shadow: 0 0 0 3px var(--ink);
      }
      .item .pick {
        background: var(--bg);
        color: var(--ink);
        border: 2px solid var(--c);
      }
      .item .pick[aria-pressed="true"] {
        background: var(--c);
        color: var(--ct);
      }
      .item .now {
        background: light-dark(#1d1b22, #f4f1ec);
        color: light-dark(#fff, #17181c);
      }
      .names {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5em;
        grid-column: 1 / -1;
      }
      .ok {
        color: var(--soft);
      }
      .ok strong {
        font-weight: 400;
        font-size: 1em;
      }
      .ok span {
        font-size: 0.85em;
      }
      .praise {
        background: var(--sun);
        color: #1d1b22;
        border-radius: 12px;
        padding: 0.6em 0.9em;
        margin-top: 0.7em;
      }
      .almost {
        grid-column: 1 / -1;
        background: var(--bg);
        border-radius: 10px;
        padding: 0.4em 0.7em;
      }
    `],g([b({attribute:!1})],w.prototype,"board",2),g([b({attribute:!1})],w.prototype,"me",2),g([b({attribute:!1})],w.prototype,"act",2),g([b({attribute:!1})],w.prototype,"busy",2),g([b()],w.prototype,"tab",2),g([y()],w.prototype,"picked",2),w=g([j("chorecontrol-wall")],w);var Ae=12e3,ke=9e4;(async()=>{let o=new URL("lexend.woff2",import.meta.url).href,e=new FontFace("ChoreControl",`url("${o}")`,{weight:"100 900"});document.fonts.add(await e.load())})().catch(()=>{});var v=class extends _{constructor(){super(...arguments);this.narrow=!1;this.status="starting";this.board=null;this.me=null;this.busy=new Set;this.toast=null;this.party=0;this.dark=!1;this.noSidebar=!1;this.awake=()=>{clearTimeout(this.idle),this.idle=window.setTimeout(()=>{this.me?.role==="screen"&&(this.view!=="chores"&&this.go("chores"),this.renderRoot.querySelector("chorecontrol-wall")?.rest(),this.scrollTo({top:0}))},ke)};this.act=async(t,s,i,r)=>{if(this.busy.has(t))return!1;this.busy=new Set([...this.busy,t]);try{let n=await this._hass.connection.sendMessagePromise({type:`chorecontrol/${t}`,...s});return await this.updateComplete,this.tell({words:r?.then?.()??i,undo:n?.action,offer:r?.offer?.map(({label:d,run:a})=>({label:d,run:()=>a(n??{})}))}),!0}catch(n){let a=typeof n?.code=="string"&&"message"in n;return this.tell({words:a?n.message:"That didn't go through. Check it, and try again."}),!1}finally{this.busy=new Set([...this.busy].filter(n=>n!==t))}};this.fade=()=>{clearTimeout(this.hide),this.hide=window.setTimeout(()=>this.toast=null,Ae)};this.celebrate=()=>{this.party++}}set hass(t){let s=t.connection!==this._hass?.connection;this._hass=t,this.dark=!!t.themes?.darkMode,this.noSidebar=t.dockedSidebar==="always_hidden",s&&this.isConnected&&this.listen()}connectedCallback(){super.connectedCallback(),this._hass&&this.listen(),this.addEventListener("pointerdown",this.awake),this.addEventListener("keydown",this.awake),this.awake()}disconnectedCallback(){super.disconnectedCallback(),this.live?.close(),this.live=void 0,clearTimeout(this.hide),clearTimeout(this.idle),this.removeEventListener("pointerdown",this.awake),this.removeEventListener("keydown",this.awake)}listen(){this.live?.close(),this.live=new ht(this._hass.connection,(t,s)=>{this.status=t,s?.board&&(this.board=s.board,this.me=s.me),t==="stranger"&&(this.board=this.me=null)})}get view(){let t=this.route?.path.replace("/","");return t==="chores"||t==="rewards"?t:this.me?.role==="parent"?"today":"chores"}go(t){let s=this.route?.prefix??"/chorecontrol";history.replaceState(null,"",`${s}/${t}`),window.dispatchEvent(new CustomEvent("location-changed",{detail:{replace:!0}})),this.scrollTo({top:0})}tell(t){this.toast=t,this.fade()}undo(t){this.act("undo",{action_id:t},"Undone").then(s=>{s&&this.tell({words:"Undone"})})}render(){return l`<div class="all" style="color-scheme:${this.dark?"dark":"light"}">
      ${this.header()} ${this.body()}
      ${this.party&&!matchMedia("(prefers-reduced-motion: reduce)").matches?l`<div class="party p${this.party%2}" aria-hidden="true">
              ${Array.from({length:14},(t,s)=>l`<i style="--i:${s}">★</i>`)}
            </div>`:c}
      <div
        class="toast"
        role="status"
        @pointerenter=${()=>clearTimeout(this.hide)}
        @pointerleave=${this.fade}
      >
        ${this.toast?l`<div>
                <span>${this.toast.words}</span>
                ${this.toast.offer?.map(({label:t,run:s})=>l`<button @click=${s}>${t}</button>`)}
                ${this.toast.undo?l`<button class="undo" @click=${()=>this.undo(this.toast.undo)}>
                        Undo
                      </button>`:c}
              </div>`:c}
      </div>
    </div>`}header(){let t=this.me?.role==="parent",s=(this.board?.chores_to_check?.length??0)+(this.board?.rewards_to_ok?.length??0),i=(r,n)=>l`<button
        aria-current=${this.view===r?"page":c}
        @click=${()=>this.go(r)}
      >
        ${n}
      </button>`;return l`<header>
      ${this.narrow||this.noSidebar?l`<button
              class="menu"
              aria-label="Menu"
              @click=${()=>this.dispatchEvent(new CustomEvent("hass-toggle-menu",{bubbles:!0,composed:!0}))}
            >
              <svg viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18" /></svg>
            </button>`:c}
      <h1>
        ${this.board?R(this.board.today,{weekday:"long",day:"numeric",month:"long"}):"Chores"}
      </h1>
      ${this.board?l`<nav aria-label="Screens">
              ${t?i("today",s?`Today (${s})`:"Today"):c}
              ${i("chores","Chores")} ${i("rewards","Rewards")}
            </nav>`:c}
      ${this.status==="offline"?l`<p class="lost" role="alert">
              Not connected. Trying again…${this.board?" This may be out of date.":""}
            </p>`:c}
    </header>`}body(){if(this.status==="stranger")return l`<div class="note">
        <h2>This login isn't in the family yet</h2>
        <p>
          Ask a parent to open <b>Settings &gt; Devices &amp; services &gt; ChoreControl</b> and add
          it, as a person or as a shared screen. This page will notice.
        </p>
      </div>`;let{board:t,me:s}=this;if(!t||!s)return l`<div class="note"><p>One moment…</p></div>`;let i=this.view==="today"&&s.role==="parent"?l`<chorecontrol-today
            .board=${t}
            .act=${this.act}
            .busy=${this.busy}
          ></chorecontrol-today>`:l`<chorecontrol-wall
            .board=${t}
            .me=${s}
            .act=${this.act}
            .busy=${this.busy}
            .tab=${this.view==="rewards"?"rewards":"chores"}
            @celebrate=${this.celebrate}
          ></chorecontrol-wall>`;return l`<main ?inert=${this.status!=="online"}>${i}</main>`}};v.styles=[B,E`
      :host {
        display: block;
        height: calc(100dvh - var(--safe-area-inset-top, 0px) - var(--safe-area-inset-bottom, 0px));
        overflow-y: auto;
        overscroll-behavior: contain;
      }
      .all {
        min-height: 100%;
        display: flex;
        flex-direction: column;
        background: var(--bg);
        color: var(--ink);
        font:
          16px/1.45 ChoreControl,
          system-ui,
          sans-serif;
      }
      header {
        display: flex;
        flex-wrap: wrap;
        gap: 6px 10px;
        align-items: center;
        padding: 10px 16px;
      }
      h1 {
        font-size: clamp(22px, 2vw, 32px);
        line-height: 1.1;
        margin-right: auto;
      }
      nav {
        display: flex;
        gap: 6px;
      }
      nav [aria-current] {
        background: light-dark(#1d1b22, #f4f1ec);
        color: light-dark(#fff, #17181c);
        border-color: transparent;
      }
      .menu {
        border-color: transparent;
        padding: 6px;
        width: 44px;
      }
      .menu svg {
        display: block;
        width: 26px;
        margin: auto;
        stroke: currentColor;
        stroke-width: 2;
      }
      .lost {
        flex-basis: 100%;
        background: #1d1b22;
        color: #fff;
        border-radius: 12px;
        padding: 10px 16px;
        font-weight: 600;
      }
      main {
        flex: 1;
        display: flex;
        flex-direction: column;
      }
      main[inert] {
        opacity: 0.55;
      }
      .note {
        max-width: 560px;
        padding: 24px 16px;
      }
      .toast {
        position: fixed;
        z-index: 5;
        inset: auto 12px calc(18px + env(safe-area-inset-bottom, 0px));
        display: flex;
        justify-content: center;
        pointer-events: none;
      }
      .toast div {
        pointer-events: auto;
        background: #1d1b22;
        color: #fff;
        border: 2px solid #fff;
        border-radius: 16px;
        padding: 10px 12px 10px 20px;
        display: flex;
        flex-wrap: wrap;
        gap: 8px 14px;
        align-items: center;
        font-size: 18px;
      }
      .toast button {
        background: #fff;
        color: #1d1b22;
        border-color: #fff;
      }
      .toast .undo {
        background: none;
        color: #fff;
      }
      .toast button:hover {
        box-shadow: 0 0 0 2px #fff;
      }
      .toast :focus-visible {
        outline-color: #fff;
      }
      .party {
        position: fixed;
        z-index: 4;
        inset: 0;
        overflow: hidden;
        pointer-events: none;
      }
      .party i {
        position: absolute;
        left: calc(4% + var(--i) * 7%);
        bottom: -1.5em;
        font-style: normal;
        font-size: calc(36px + mod(var(--i) * 17px, 44px));
        color: var(--sun);
        -webkit-text-stroke: 2px #1d1b22;
        opacity: 0;
        animation: up0 1.8s ease-out calc(mod(var(--i) * 5, 9) * 60ms) 1;
      }
      .p1 i {
        animation-name: up1;
      }
      @keyframes up0 {
        from {
          opacity: 1;
        }
        to {
          transform: translateY(-85vh) rotate(200deg);
          opacity: 0;
        }
      }
      @keyframes up1 {
        from {
          opacity: 1;
        }
        to {
          transform: translateY(-85vh) rotate(200deg);
          opacity: 0;
        }
      }
    `],g([b({type:Boolean})],v.prototype,"narrow",2),g([b({attribute:!1})],v.prototype,"route",2),g([y()],v.prototype,"status",2),g([y()],v.prototype,"board",2),g([y()],v.prototype,"me",2),g([y()],v.prototype,"busy",2),g([y()],v.prototype,"toast",2),g([y()],v.prototype,"party",2),g([y()],v.prototype,"dark",2),g([y()],v.prototype,"noSidebar",2),v=g([j("chorecontrol-panel")],v);export{v as Panel};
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
lit-html/directive.js:
lit-html/directives/repeat.js:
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

lit-html/directive-helpers.js:
  (**
   * @license
   * Copyright 2020 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
