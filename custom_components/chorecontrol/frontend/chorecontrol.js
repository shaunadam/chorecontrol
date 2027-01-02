var _e=Object.defineProperty;var Ae=Object.getOwnPropertyDescriptor;var c=(n,i,t,e)=>{for(var s=e>1?void 0:e?Ae(i,t):i,o=n.length-1,a;o>=0;o--)(a=n[o])&&(s=(e?a(i,t,s):a(s))||s);return e&&s&&_e(i,t,s),s};var ut=globalThis,mt=ut.ShadowRoot&&(ut.ShadyCSS===void 0||ut.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,Dt=Symbol(),Gt=new WeakMap,ot=class{constructor(i,t,e){if(this._$cssResult$=!0,e!==Dt)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=i,this.t=t}get styleSheet(){let i=this.o,t=this.t;if(mt&&i===void 0){let e=t!==void 0&&t.length===1;e&&(i=Gt.get(t)),i===void 0&&((this.o=i=new CSSStyleSheet).replaceSync(this.cssText),e&&Gt.set(t,i))}return i}toString(){return this.cssText}},Zt=n=>new ot(typeof n=="string"?n:n+"",void 0,Dt),M=(n,...i)=>{let t=n.length===1?n[0]:i.reduce((e,s,o)=>e+(a=>{if(a._$cssResult$===!0)return a.cssText;if(typeof a=="number")return a;throw Error("Value passed to 'css' function must be a 'css' function result: "+a+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(s)+n[o+1],n[0]);return new ot(t,n,Dt)},Jt=(n,i)=>{if(mt)n.adoptedStyleSheets=i.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of i){let e=document.createElement("style"),s=ut.litNonce;s!==void 0&&e.setAttribute("nonce",s),e.textContent=t.cssText,n.appendChild(e)}},Nt=mt?n=>n:n=>n instanceof CSSStyleSheet?(i=>{let t="";for(let e of i.cssRules)t+=e.cssText;return Zt(t)})(n):n;var{is:Ee,defineProperty:Se,getOwnPropertyDescriptor:Ce,getOwnPropertyNames:Te,getOwnPropertySymbols:Me,getPrototypeOf:De}=Object,ft=globalThis,Qt=ft.trustedTypes,Ne=Qt?Qt.emptyScript:"",Pe=ft.reactiveElementPolyfillSupport,nt=(n,i)=>n,at={toAttribute(n,i){switch(i){case Boolean:n=n?Ne:null;break;case Object:case Array:n=n==null?n:JSON.stringify(n)}return n},fromAttribute(n,i){let t=n;switch(i){case Boolean:t=n!==null;break;case Number:t=n===null?null:Number(n);break;case Object:case Array:try{t=JSON.parse(n)}catch{t=null}}return t}},gt=(n,i)=>!Ee(n,i),Xt={attribute:!0,type:String,converter:at,reflect:!1,useDefault:!1,hasChanged:gt};Symbol.metadata??=Symbol("metadata"),ft.litPropertyMetadata??=new WeakMap;var B=class extends HTMLElement{static addInitializer(i){this._$Ei(),(this.l??=[]).push(i)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(i,t=Xt){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(i)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(i,t),!t.noAccessor){let e=Symbol(),s=this.getPropertyDescriptor(i,e,t);s!==void 0&&Se(this.prototype,i,s)}}static getPropertyDescriptor(i,t,e){let{get:s,set:o}=Ce(this.prototype,i)??{get(){return this[t]},set(a){this[t]=a}};return{get:s,set(a){let d=s?.call(this);o?.call(this,a),this.requestUpdate(i,d,e)},configurable:!0,enumerable:!0}}static getPropertyOptions(i){return this.elementProperties.get(i)??Xt}static _$Ei(){if(this.hasOwnProperty(nt("elementProperties")))return;let i=De(this);i.finalize(),i.l!==void 0&&(this.l=[...i.l]),this.elementProperties=new Map(i.elementProperties)}static finalize(){if(this.hasOwnProperty(nt("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(nt("properties"))){let t=this.properties,e=[...Te(t),...Me(t)];for(let s of e)this.createProperty(s,t[s])}let i=this[Symbol.metadata];if(i!==null){let t=litPropertyMetadata.get(i);if(t!==void 0)for(let[e,s]of t)this.elementProperties.set(e,s)}this._$Eh=new Map;for(let[t,e]of this.elementProperties){let s=this._$Eu(t,e);s!==void 0&&this._$Eh.set(s,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(i){let t=[];if(Array.isArray(i)){let e=new Set(i.flat(1/0).reverse());for(let s of e)t.unshift(Nt(s))}else i!==void 0&&t.push(Nt(i));return t}static _$Eu(i,t){let e=t.attribute;return e===!1?void 0:typeof e=="string"?e:typeof i=="string"?i.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(i=>this.enableUpdating=i),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(i=>i(this))}addController(i){(this._$EO??=new Set).add(i),this.renderRoot!==void 0&&this.isConnected&&i.hostConnected?.()}removeController(i){this._$EO?.delete(i)}_$E_(){let i=new Map,t=this.constructor.elementProperties;for(let e of t.keys())this.hasOwnProperty(e)&&(i.set(e,this[e]),delete this[e]);i.size>0&&(this._$Ep=i)}createRenderRoot(){let i=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Jt(i,this.constructor.elementStyles),i}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(i=>i.hostConnected?.())}enableUpdating(i){}disconnectedCallback(){this._$EO?.forEach(i=>i.hostDisconnected?.())}attributeChangedCallback(i,t,e){this._$AK(i,e)}_$ET(i,t){let e=this.constructor.elementProperties.get(i),s=this.constructor._$Eu(i,e);if(s!==void 0&&e.reflect===!0){let o=(e.converter?.toAttribute!==void 0?e.converter:at).toAttribute(t,e.type);this._$Em=i,o==null?this.removeAttribute(s):this.setAttribute(s,o),this._$Em=null}}_$AK(i,t){let e=this.constructor,s=e._$Eh.get(i);if(s!==void 0&&this._$Em!==s){let o=e.getPropertyOptions(s),a=typeof o.converter=="function"?{fromAttribute:o.converter}:o.converter?.fromAttribute!==void 0?o.converter:at;this._$Em=s;let d=a.fromAttribute(t,o.type);this[s]=d??this._$Ej?.get(s)??d,this._$Em=null}}requestUpdate(i,t,e,s=!1,o){if(i!==void 0){let a=this.constructor;if(s===!1&&(o=this[i]),e??=a.getPropertyOptions(i),!((e.hasChanged??gt)(o,t)||e.useDefault&&e.reflect&&o===this._$Ej?.get(i)&&!this.hasAttribute(a._$Eu(i,e))))return;this.C(i,t,e)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(i,t,{useDefault:e,reflect:s,wrapped:o},a){e&&!(this._$Ej??=new Map).has(i)&&(this._$Ej.set(i,a??t??this[i]),o!==!0||a!==void 0)||(this._$AL.has(i)||(this.hasUpdated||e||(t=void 0),this._$AL.set(i,t)),s===!0&&this._$Em!==i&&(this._$Eq??=new Set).add(i))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let i=this.scheduleUpdate();return i!=null&&await i,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[s,o]of this._$Ep)this[s]=o;this._$Ep=void 0}let e=this.constructor.elementProperties;if(e.size>0)for(let[s,o]of e){let{wrapped:a}=o,d=this[s];a!==!0||this._$AL.has(s)||d===void 0||this.C(s,void 0,o,d)}}let i=!1,t=this._$AL;try{i=this.shouldUpdate(t),i?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(e){throw i=!1,this._$EM(),e}i&&this._$AE(t)}willUpdate(i){}_$AE(i){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(i)),this.updated(i)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(i){return!0}update(i){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(i){}firstUpdated(i){}};B.elementStyles=[],B.shadowRootOptions={mode:"open"},B[nt("elementProperties")]=new Map,B[nt("finalized")]=new Map,Pe?.({ReactiveElement:B}),(ft.reactiveElementVersions??=[]).push("2.1.2");var Rt=globalThis,te=n=>n,bt=Rt.trustedTypes,ee=bt?bt.createPolicy("lit-html",{createHTML:n=>n}):void 0,Ot="$lit$",z=`lit$${Math.random().toFixed(9).slice(2)}$`,Ht="?"+z,Re=`<${Ht}>`,F=document,lt=()=>F.createComment(""),dt=n=>n===null||typeof n!="object"&&typeof n!="function",Ut=Array.isArray,re=n=>Ut(n)||typeof n?.[Symbol.iterator]=="function",Pt=`[ 	
\f\r]`,rt=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,ie=/-->/g,se=/>/g,q=RegExp(`>|${Pt}(?:([^\\s"'>=/]+)(${Pt}*=${Pt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),oe=/'/g,ne=/"/g,le=/^(?:script|style|textarea|title)$/i,Lt=n=>(i,...t)=>({_$litType$:n,strings:i,values:t}),r=Lt(1),li=Lt(2),di=Lt(3),K=Symbol.for("lit-noChange"),h=Symbol.for("lit-nothing"),ae=new WeakMap,Y=F.createTreeWalker(F,129);function de(n,i){if(!Ut(n)||!n.hasOwnProperty("raw"))throw Error("invalid template strings array");return ee!==void 0?ee.createHTML(i):i}var he=(n,i)=>{let t=n.length-1,e=[],s,o=i===2?"<svg>":i===3?"<math>":"",a=rt;for(let d=0;d<t;d++){let l=n[d],p,$,u=-1,m=0;for(;m<l.length&&(a.lastIndex=m,$=a.exec(l),$!==null);)m=a.lastIndex,a===rt?$[1]==="!--"?a=ie:$[1]!==void 0?a=se:$[2]!==void 0?(le.test($[2])&&(s=RegExp("</"+$[2],"g")),a=q):$[3]!==void 0&&(a=q):a===q?$[0]===">"?(a=s??rt,u=-1):$[1]===void 0?u=-2:(u=a.lastIndex-$[2].length,p=$[1],a=$[3]===void 0?q:$[3]==='"'?ne:oe):a===ne||a===oe?a=q:a===ie||a===se?a=rt:(a=q,s=void 0);let f=a===q&&n[d+1].startsWith("/>")?" ":"";o+=a===rt?l+Re:u>=0?(e.push(p),l.slice(0,u)+Ot+l.slice(u)+z+f):l+z+(u===-2?d:f)}return[de(n,o+(n[t]||"<?>")+(i===2?"</svg>":i===3?"</math>":"")),e]},ht=class n{constructor({strings:i,_$litType$:t},e){let s;this.parts=[];let o=0,a=0,d=i.length-1,l=this.parts,[p,$]=he(i,t);if(this.el=n.createElement(p,e),Y.currentNode=this.el.content,t===2||t===3){let u=this.el.content.firstChild;u.replaceWith(...u.childNodes)}for(;(s=Y.nextNode())!==null&&l.length<d;){if(s.nodeType===1){if(s.hasAttributes())for(let u of s.getAttributeNames())if(u.endsWith(Ot)){let m=$[a++],f=s.getAttribute(u).split(z),v=/([.?@])?(.*)/.exec(m);l.push({type:1,index:o,name:v[2],strings:f,ctor:v[1]==="."?vt:v[1]==="?"?yt:v[1]==="@"?wt:Z}),s.removeAttribute(u)}else u.startsWith(z)&&(l.push({type:6,index:o}),s.removeAttribute(u));if(le.test(s.tagName)){let u=s.textContent.split(z),m=u.length-1;if(m>0){s.textContent=bt?bt.emptyScript:"";for(let f=0;f<m;f++)s.append(u[f],lt()),Y.nextNode(),l.push({type:2,index:++o});s.append(u[m],lt())}}}else if(s.nodeType===8)if(s.data===Ht)l.push({type:2,index:o});else{let u=-1;for(;(u=s.data.indexOf(z,u+1))!==-1;)l.push({type:7,index:o}),u+=z.length-1}o++}}static createElement(i,t){let e=F.createElement("template");return e.innerHTML=i,e}};function G(n,i,t=n,e){if(i===K)return i;let s=e!==void 0?t._$Co?.[e]:t._$Cl,o=dt(i)?void 0:i._$litDirective$;return s?.constructor!==o&&(s?._$AO?.(!1),o===void 0?s=void 0:(s=new o(n),s._$AT(n,t,e)),e!==void 0?(t._$Co??=[])[e]=s:t._$Cl=s),s!==void 0&&(i=G(n,s._$AS(n,i.values),s,e)),i}var $t=class{constructor(i,t){this._$AV=[],this._$AN=void 0,this._$AD=i,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(i){let{el:{content:t},parts:e}=this._$AD,s=(i?.creationScope??F).importNode(t,!0);Y.currentNode=s;let o=Y.nextNode(),a=0,d=0,l=e[0];for(;l!==void 0;){if(a===l.index){let p;l.type===2?p=new Q(o,o.nextSibling,this,i):l.type===1?p=new l.ctor(o,l.name,l.strings,this,i):l.type===6&&(p=new xt(o,this,i)),this._$AV.push(p),l=e[++d]}a!==l?.index&&(o=Y.nextNode(),a++)}return Y.currentNode=F,s}p(i){let t=0;for(let e of this._$AV)e!==void 0&&(e.strings!==void 0?(e._$AI(i,e,t),t+=e.strings.length-2):e._$AI(i[t])),t++}},Q=class n{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(i,t,e,s){this.type=2,this._$AH=h,this._$AN=void 0,this._$AA=i,this._$AB=t,this._$AM=e,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let i=this._$AA.parentNode,t=this._$AM;return t!==void 0&&i?.nodeType===11&&(i=t.parentNode),i}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(i,t=this){i=G(this,i,t),dt(i)?i===h||i==null||i===""?(this._$AH!==h&&this._$AR(),this._$AH=h):i!==this._$AH&&i!==K&&this._(i):i._$litType$!==void 0?this.$(i):i.nodeType!==void 0?this.T(i):re(i)?this.k(i):this._(i)}O(i){return this._$AA.parentNode.insertBefore(i,this._$AB)}T(i){this._$AH!==i&&(this._$AR(),this._$AH=this.O(i))}_(i){this._$AH!==h&&dt(this._$AH)?this._$AA.nextSibling.data=i:this.T(F.createTextNode(i)),this._$AH=i}$(i){let{values:t,_$litType$:e}=i,s=typeof e=="number"?this._$AC(i):(e.el===void 0&&(e.el=ht.createElement(de(e.h,e.h[0]),this.options)),e);if(this._$AH?._$AD===s)this._$AH.p(t);else{let o=new $t(s,this),a=o.u(this.options);o.p(t),this.T(a),this._$AH=o}}_$AC(i){let t=ae.get(i.strings);return t===void 0&&ae.set(i.strings,t=new ht(i)),t}k(i){Ut(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,e,s=0;for(let o of i)s===t.length?t.push(e=new n(this.O(lt()),this.O(lt()),this,this.options)):e=t[s],e._$AI(o),s++;s<t.length&&(this._$AR(e&&e._$AB.nextSibling,s),t.length=s)}_$AR(i=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);i!==this._$AB;){let e=te(i).nextSibling;te(i).remove(),i=e}}setConnected(i){this._$AM===void 0&&(this._$Cv=i,this._$AP?.(i))}},Z=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(i,t,e,s,o){this.type=1,this._$AH=h,this._$AN=void 0,this.element=i,this.name=t,this._$AM=s,this.options=o,e.length>2||e[0]!==""||e[1]!==""?(this._$AH=Array(e.length-1).fill(new String),this.strings=e):this._$AH=h}_$AI(i,t=this,e,s){let o=this.strings,a=!1;if(o===void 0)i=G(this,i,t,0),a=!dt(i)||i!==this._$AH&&i!==K,a&&(this._$AH=i);else{let d=i,l,p;for(i=o[0],l=0;l<o.length-1;l++)p=G(this,d[e+l],t,l),p===K&&(p=this._$AH[l]),a||=!dt(p)||p!==this._$AH[l],p===h?i=h:i!==h&&(i+=(p??"")+o[l+1]),this._$AH[l]=p}a&&!s&&this.j(i)}j(i){i===h?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,i??"")}},vt=class extends Z{constructor(){super(...arguments),this.type=3}j(i){this.element[this.name]=i===h?void 0:i}},yt=class extends Z{constructor(){super(...arguments),this.type=4}j(i){this.element.toggleAttribute(this.name,!!i&&i!==h)}},wt=class extends Z{constructor(i,t,e,s,o){super(i,t,e,s,o),this.type=5}_$AI(i,t=this){if((i=G(this,i,t,0)??h)===K)return;let e=this._$AH,s=i===h&&e!==h||i.capture!==e.capture||i.once!==e.once||i.passive!==e.passive,o=i!==h&&(e===h||s);s&&this.element.removeEventListener(this.name,this,e),o&&this.element.addEventListener(this.name,this,i),this._$AH=i}handleEvent(i){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,i):this._$AH.handleEvent(i)}},xt=class{constructor(i,t,e){this.element=i,this.type=6,this._$AN=void 0,this._$AM=t,this.options=e}get _$AU(){return this._$AM._$AU}_$AI(i){G(this,i)}},ce={M:Ot,P:z,A:Ht,C:1,L:he,R:$t,D:re,V:G,I:Q,H:Z,N:yt,U:wt,B:vt,F:xt},Oe=Rt.litHtmlPolyfillSupport;Oe?.(ht,Q),(Rt.litHtmlVersions??=[]).push("3.3.3");var pe=(n,i,t)=>{let e=t?.renderBefore??i,s=e._$litPart$;if(s===void 0){let o=t?.renderBefore??null;e._$litPart$=s=new Q(i.insertBefore(lt(),o),o,void 0,t??{})}return s._$AI(n),s};var jt=globalThis,k=class extends B{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let i=super.createRenderRoot();return this.renderOptions.renderBefore??=i.firstChild,i}update(i){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(i),this._$Do=pe(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return K}};k._$litElement$=!0,k.finalized=!0,jt.litElementHydrateSupport?.({LitElement:k});var He=jt.litElementPolyfillSupport;He?.({LitElement:k});(jt.litElementVersions??=[]).push("4.2.2");var D=n=>(i,t)=>{t!==void 0?t.addInitializer(()=>{customElements.define(n,i)}):customElements.define(n,i)};var Ue={attribute:!0,type:String,converter:at,reflect:!1,hasChanged:gt},Le=(n=Ue,i,t)=>{let{kind:e,metadata:s}=t,o=globalThis.litPropertyMetadata.get(s);if(o===void 0&&globalThis.litPropertyMetadata.set(s,o=new Map),e==="setter"&&((n=Object.create(n)).wrapped=!0),o.set(t.name,n),e==="accessor"){let{name:a}=t;return{set(d){let l=i.get.call(this);i.set.call(this,d),this.requestUpdate(a,l,n,!0,d)},init(d){return d!==void 0&&this.C(a,void 0,n,d),d}}}if(e==="setter"){let{name:a}=t;return function(d){let l=this[a];i.call(this,d),this.requestUpdate(a,l,n,!0,d)}}throw Error("Unsupported decorator location: "+e)};function b(n){return(i,t)=>typeof t=="object"?Le(n,i,t):((e,s,o)=>{let a=s.hasOwnProperty(o);return s.constructor.createProperty(o,e),a?Object.getOwnPropertyDescriptor(s,o):void 0})(n,i,t)}function g(n){return b({...n,state:!0,attribute:!1})}var ue={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},me=n=>(...i)=>({_$litDirective$:n,values:i}),_t=class{constructor(i){}get _$AU(){return this._$AM._$AU}_$AT(i,t,e){this._$Ct=i,this._$AM=t,this._$Ci=e}_$AS(i,t){return this.update(i,t)}update(i,t){return this.render(...t)}};var{I:je}=ce,fe=n=>n;var ge=()=>document.createComment(""),X=(n,i,t)=>{let e=n._$AA.parentNode,s=i===void 0?n._$AB:i._$AA;if(t===void 0){let o=e.insertBefore(ge(),s),a=e.insertBefore(ge(),s);t=new je(o,a,n,n.options)}else{let o=t._$AB.nextSibling,a=t._$AM,d=a!==n;if(d){let l;t._$AQ?.(n),t._$AM=n,t._$AP!==void 0&&(l=n._$AU)!==a._$AU&&t._$AP(l)}if(o!==s||d){let l=t._$AA;for(;l!==o;){let p=fe(l).nextSibling;fe(e).insertBefore(l,s),l=p}}}return t},W=(n,i,t=n)=>(n._$AI(i,t),n),Ie={},be=(n,i=Ie)=>n._$AH=i,$e=n=>n._$AH,At=n=>{n._$AR(),n._$AA.remove()};var ve=(n,i,t)=>{let e=new Map;for(let s=i;s<=t;s++)e.set(n[s],s);return e},N=me(class extends _t{constructor(n){if(super(n),n.type!==ue.CHILD)throw Error("repeat() can only be used in text expressions")}dt(n,i,t){let e;t===void 0?t=i:i!==void 0&&(e=i);let s=[],o=[],a=0;for(let d of n)s[a]=e?e(d,a):a,o[a]=t(d,a),a++;return{values:o,keys:s}}render(n,i,t){return this.dt(n,i,t).values}update(n,[i,t,e]){let s=$e(n),{values:o,keys:a}=this.dt(i,t,e);if(!Array.isArray(s))return this.ut=a,o;let d=this.ut??=[],l=[],p,$,u=0,m=s.length-1,f=0,v=o.length-1;for(;u<=m&&f<=v;)if(s[u]===null)u++;else if(s[m]===null)m--;else if(d[u]===a[f])l[f]=W(s[u],o[f]),u++,f++;else if(d[m]===a[v])l[v]=W(s[m],o[v]),m--,v--;else if(d[u]===a[v])l[v]=W(s[u],o[v]),X(n,l[v+1],s[u]),u++,v--;else if(d[m]===a[f])l[f]=W(s[m],o[f]),X(n,s[u],s[m]),m--,f++;else if(p===void 0&&(p=ve(a,f,v),$=ve(d,u,m)),p.has(d[u]))if(p.has(d[m])){let I=$.get(a[f]),Mt=I!==void 0?s[I]:null;if(Mt===null){let Ft=X(n,s[u]);W(Ft,o[f]),l[f]=Ft}else l[f]=W(Mt,o[f]),X(n,s[u],Mt),s[I]=null;f++}else At(s[m]),m--;else At(s[u]),u++;for(;f<=v;){let I=X(n,l[v+1]);W(I,o[f]),l[f++]=I}for(;u<=m;){let I=s[u++];I!==null&&At(I)}return this.ut=a,be(n,l),K}});function y(n,i,t=!1){n.dispatchEvent(new CustomEvent("go",{detail:{path:i,replace:t},bubbles:!0,composed:!0}))}var Be=n=>{let i=n.target.value.trim();return/^\d+$/.test(i)?Number(i):NaN},T=n=>n.target.value;function _(n,i,t,e,s=String){let o=t.some(([a])=>a===i)?t:[...t,[i,s(i)]];return r`<select
    aria-label=${n}
    @change=${a=>e(o[a.target.selectedIndex][0])}
  >
    ${o.map(([a,d])=>r`<option ?selected=${a===i} .selected=${a===i}>${d}</option>`)}
  </select>`}function L(n,i,t,e=1,s=999){return r`<input
    type="number"
    inputmode="numeric"
    aria-label=${n}
    min=${e}
    max=${s}
    .value=${Number.isNaN(i)?"":String(i)}
    @input=${o=>t(Be(o))}
  />`}var P=(n,i,t)=>n!==null&&!Number.isNaN(n)&&n>=i&&n<=t,It=["bed","silverware-fork-knife","trash-can","recycle","broom","vacuum","washing-machine","tshirt-crew","paw","cat","dog-side","fish","flower","leaf","snowflake","bathtub","toothbrush","book-open-variant","pencil","music","car","garage","sofa","toy-brick","cart","ice-cream","movie-open","gamepad-variant","television","weather-night","pizza","gift","cash","star"].map(n=>`mdi:${n}`);function Et(n,i){let t=n&&!It.includes(n)?[n,...It]:It;return r`<div class="pictures" role="group" aria-label="Picture">
    <button type="button" aria-pressed=${!n} @click=${()=>i(null)}>None</button>
    ${t.map(e=>r`<button
          type="button"
          aria-label=${e.replace("mdi:","").replaceAll("-"," ")}
          aria-pressed=${e===n}
          @click=${()=>i(e)}
        >
          <ha-icon .icon=${e}></ha-icon>
        </button>`)}
  </div>`}var tt=M`
  :host {
    display: block;
    container-type: inline-size;
  }
  .page {
    max-width: 1080px;
    margin: 0 auto;
    padding: 8px 16px 120px;
  }
  .title {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 14px;
  }
  .title h2 {
    font-size: 24px;
    margin-right: auto;
  }
  h3 {
    font-size: 18px;
  }
  section {
    margin-bottom: 30px;
  }
  section > p {
    margin-bottom: 10px;
  }
  .solid,
  [aria-pressed="true"] {
    background: light-dark(#1d1b22, #f4f1ec);
    color: light-dark(#fff, #17181c);
    border-color: light-dark(#1d1b22, #f4f1ec);
  }
  .plain {
    background: none;
    border-color: transparent;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: center;
    padding: 12px 0;
    border-top: 1px solid var(--line);
  }
  .row > p {
    flex: 1 1 260px;
    overflow-wrap: anywhere;
  }
  .row > p small {
    display: block;
  }
  .btns,
  .line {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  .line {
    margin-top: 12px;
  }
  form {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 340px;
    gap: 30px;
    align-items: start;
  }
  fieldset {
    border: 0;
    margin: 0 0 24px;
    padding: 0;
  }
  legend,
  .label {
    display: block;
    font-weight: 600;
    font-size: 18px;
    margin-bottom: 8px;
    padding: 0;
  }
  input,
  select,
  textarea {
    font: inherit;
    font-size: 16px;
    color: inherit;
    background: var(--field);
    border: 2px solid var(--line);
    border-radius: 12px;
    min-height: 44px;
    padding: 6px 12px;
    max-width: 100%;
  }
  input.wide,
  textarea {
    width: 100%;
  }
  input[type="number"] {
    width: 92px;
  }
  input[type="checkbox"] {
    width: 22px;
    min-height: 22px;
    accent-color: #1668b8;
  }
  label.tick {
    display: flex;
    gap: 10px;
    align-items: center;
    min-height: 44px;
  }
  .opts {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
  }
  .opts button {
    text-align: left;
    padding: 10px 12px;
    line-height: 1.25;
  }
  .opts small {
    display: block;
    font-weight: 400;
    margin-top: 3px;
    color: inherit;
  }
  .pictures {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .pictures button {
    min-width: 46px;
    padding: 4px 8px;
  }
  .pictures ha-icon {
    margin: 0;
  }
  details {
    border-top: 1px solid var(--line);
    padding: 8px 0;
  }
  summary {
    cursor: pointer;
    font-weight: 600;
    min-height: 44px;
    padding-top: 8px;
  }
  summary small {
    display: block;
    font-weight: 400;
  }
  aside {
    background: var(--sun);
    color: #1d1b22;
    border-radius: 18px;
    padding: 18px;
    position: sticky;
    top: 12px;
  }
  aside small {
    color: #4b3c0c;
  }
  aside h3 {
    font-size: 20px;
    overflow-wrap: anywhere;
  }
  aside ol {
    list-style: none;
    margin: 12px 0;
    padding: 0;
  }
  aside li {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    padding: 6px 0;
    border-top: 1px solid #0003;
  }
  aside li span {
    text-align: right;
  }
  aside button {
    width: 100%;
    min-height: 52px;
    margin-top: 12px;
    background: #1d1b22;
    color: #fff;
    border-color: #1d1b22;
  }
  .empty {
    margin: 8px 0 20px;
  }
  @container (max-width: 820px) {
    form {
      display: block;
    }
    .opts {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    aside {
      position: static;
    }
  }
`;var R=M`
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
`;var Bt=n=>Date.parse(`${n}T00:00:00Z`),et=(n,i)=>Math.round((Bt(i)-Bt(n))/864e5),C=(n,i)=>new Date(Bt(n)).toLocaleDateString(void 0,{timeZone:"UTC",...i}),x=n=>`${n} point${n===1?"":"s"}`;function V(n,i="and"){let t=n[n.length-1]??"";return n.length>1?`${n.slice(0,-1).join(", ")} ${i} ${t}`:t}var it=(n,i)=>n.kids.find(t=>t.id===i)?.name??"",j=(n,i)=>V(i.map(t=>it(n,t)).filter(Boolean)),St=(n,i,t="")=>`Done and approved, because you're a parent. +${i}${t} for ${n}`;function Ct(n,i,t=!1){if(n.timing==="redo")return t?"sent back":"";if(!n.due)return t?"any time":"";let e=et(i,n.due),s=C(n.due,{weekday:"long"});return e===0?t?"today":"":e===1?"due tomorrow":e>1?`due ${e<7?s:C(n.due,{day:"numeric",month:"short"})}`:t?e===-1?"1 day overdue":`${-e} days overdue`:e===-1?"from yesterday":`from ${e>-7?s:C(n.due,{day:"numeric",month:"short"})}`}var ct=["coral","blue","green","purple","teal","pink"];function J(n,i){return i.color&&ct.includes(i.color)?i.color:ct[n.kids.indexOf(i)%ct.length]}var pt=Array.from({length:7},(n,i)=>C(`2024-01-0${i+1}`,{weekday:"long"})),zt={1:"first",2:"second",3:"third",4:"fourth",[-1]:"last"},A=n=>`${n} day${n===1?"":"s"}`,ye=(n,i)=>`every ${n===1?i:`${n} ${i}s`}`;function Kt(n){let i=s=>C(s,{weekday:"long",day:"numeric",month:"long"}),t=n.until?`, until ${i(n.until)}`:"";if(n.kind==="once")return`once, on ${i(n.start)}`;if(n.kind==="after")return`${A(n.gap??1)} after it was last done${t}`;if(n.kind==="anytime")return n.gap===null?"any time, once":n.gap?`any time, then again after ${A(n.gap)}`:"any time, as often as they like";if(n.unit==="day")return ye(n.every,"day")+t;if(n.unit==="week"){if(n.weekdays.length===7&&n.every===1)return`every day${t}`;let s=V(n.weekdays.map(o=>pt[o]));return`every ${n.every>1?`${n.every} weeks on `:""}${s}${t}`}let e=n.month_day===-1?"the last day":n.month_day?`day ${n.month_day}${n.month_day>28?" (or the last day of shorter months)":""}`:`the ${zt[String(n.nth)]} ${pt[n.nth_weekday??0]}`;return`${ye(n.every,"month")} on ${e}${t}`}function Wt(n,i){return i.length?n==="anyone"?i.length>1?`Whoever is first: ${V(i,"or")}`:i[0]:n==="turns"&&i.length>1?`${V(i)} take turns`:n==="together"&&i.length>1?`${V(i)} can do it together`:i.length>1?`${V(i)} each do it`:`${i[0]} does it`:"Nobody"}var ze=n=>(new Date(`${n}T00:00:00Z`).getUTCDay()+6)%7,Ke=[{name:"Make your bed",icon:"mdi:bed",points:2,unit:"day",check:!1,late:0},{name:"Dishes",icon:"mdi:silverware-fork-knife",who:"turns",unit:"day",late:0},{name:"Take out the trash",icon:"mdi:trash-can",who:"turns"},{name:"Clean your room",icon:"mdi:broom",points:10,weekdays:[5],early:2},{name:"Feed the pet",icon:"mdi:paw",points:2,who:"turns",unit:"day",late:0},{name:"Read for 20 minutes",icon:"mdi:book-open-variant",unit:"day",late:0},{name:"Change the cat litter",icon:"mdi:cat",who:"anyone",when:"after",gap:3},{name:"Rake the leaves",icon:"mdi:leaf",points:20,who:"together",when:"anytime",gap:null}],We=[["each","Each","Every kid has their own"],["anyone","Anyone","First to do it gets it"],["turns","Take turns","One kid at a time, rotating"],["together","Together","Everyone who helps gets full points"]],Ve=[["once","One time","On a date"],["repeat","Repeats","Days, weeks or months"],["after","After it's done","Counts from last time"],["anytime","Anytime","No due date"]],Vt=[1,2,3,7,14];function qt(n){let i=n.when==="repeat"&&n.unit==="month",t=n.when!=="anytime";return{kind:n.when,start:n.start,until:n.when==="once"?null:n.until,unit:n.when==="repeat"?n.unit:"day",every:n.when==="repeat"?n.every:1,weekdays:n.when==="repeat"&&n.unit==="week"?n.weekdays:[],month_day:i&&n.month!=="nth"?n.month==="last"?-1:n.monthDay:null,nth:i&&n.month==="nth"?n.nth:null,nth_weekday:i&&n.month==="nth"?n.nthWeekday:null,gap:n.when==="after"||n.when==="anytime"?n.gap:null,early:t?n.early:0,late:t&&n.when!=="after"?n.late:0}}function qe(n,i){let t=n.schedule;return{...i,id:n.id,name:n.name,description:n.description,icon:n.icon,points:n.points,who:n.who,kids:[...n.kids],when:t.kind,start:t.start,until:t.until,unit:t.kind==="repeat"?t.unit:i.unit,every:t.every,weekdays:t.weekdays.length?t.weekdays:i.weekdays,month:t.nth!==null?"nth":t.month_day===-1?"last":"day",monthDay:t.month_day&&t.month_day>0?t.month_day:i.monthDay,nth:t.nth??i.nth,nthWeekday:t.nth_weekday??i.nthWeekday,gap:t.kind==="after"||t.kind==="anytime"?t.gap:i.gap,early:t.early,late:t.late,check:n.needs_approval,autoApprove:n.auto_approve_days,bonus:n.bonus}}var E=class extends k{constructor(){super(...arguments);this.open="";this.only=null;this.draft=null;this.next=[];this.wrong="";this.tried=!1;this.asked=""}get kids(){return this.house.members.filter(t=>t.role==="kid"&&!t.archived)}names(t){return t.map(e=>this.house.members.find(s=>s.id===e)?.name??"")}blank(){let t=this.board.today;return{id:null,name:"",description:"",icon:null,points:5,who:"each",kids:this.kids.map(e=>e.id),when:"repeat",start:t,until:null,unit:"week",every:1,weekdays:[ze(t)],month:"day",monthDay:Number(t.slice(8)),nth:1,nthWeekday:5,gap:3,early:0,late:1,check:!0,autoApprove:null,bonus:!1}}willUpdate(t){if(!t.has("open"))return;this.tried=!1,this.next=[],this.asked=this.wrong="";let e=this.house.chores.find(s=>String(s.id)===this.open);this.draft=e?qe(e,this.blank()):this.open==="new"?this.blank():null}updated(){this.preview()}async preview(){let t=this.draft;if(!t||this.problem(t,!1))return;let e={schedule:qt(t),who:t.who,kids:t.kids},s=JSON.stringify(e);if(s!==this.asked){this.asked=s;try{let o=await this.read("preview",e);s===this.asked&&([this.next,this.wrong]=[o,""])}catch(o){s===this.asked&&([this.next,this.wrong]=[[],o.message??""])}}}problem(t,e=!0){if(e&&!t.name.trim())return"Give it a name to save it.";if(!t.kids.length)return"Choose at least one kid.";if(e&&!P(t.points,0,999))return"Points can be 0 to 999.";if(!t.start)return"Choose a date.";if(t.when==="repeat"){if(!P(t.every,1,365))return"Repeat every 1 to 365.";if(t.unit==="week"&&!t.weekdays.length)return"Choose at least one day.";if(t.unit==="month"&&t.month==="day"&&!P(t.monthDay,1,31))return"The day of the month can be 1 to 31."}return t.when==="after"&&!P(t.gap,1,999)?"Choose how many days after.":""}set(t){this.draft={...this.draft,...t}}render(){return r`<div class="page">${this.draft?this.form(this.draft):this.all()}</div>`}all(){let t=this.house.chores.filter(l=>!l.archived),e=l=>this.only===null||l.kids.includes(this.only),s=(l,p)=>l.name.localeCompare(p.name),o=t.filter(l=>!l.finished&&e(l)).sort(s),a=t.filter(l=>l.finished&&e(l)).sort(s),d=this.house.chores.filter(l=>l.archived&&e(l)).sort(s);return r`<div class="title">
        <h2>Chores</h2>
        ${this.kids.length?r`<button class="solid" @click=${()=>y(this,"chores/new")}>New chore</button>`:h}
      </div>
      ${this.kids.length?h:r`<p class="empty">
              Add your kids first, under
              <button class="plain" @click=${()=>y(this,"family")}>Family</button>
            </p>`}
      ${t.length>6&&this.kids.length>1?r`<div class="btns" role="group" aria-label="Show chores for">
                ${[null,...this.kids].map(l=>r`<button
                      aria-pressed=${this.only===(l?.id??null)}
                      @click=${()=>this.only=l?.id??null}
                    >
                      ${l?.name??"Everyone"}
                    </button>`)}
              </div>
              <br />`:h}
      ${o.length?N(o,l=>l.id,l=>this.row(l)):this.kids.length?r`<p class="empty">No chores here yet. New chore has ideas to start from.</p>`:h}
      ${a.length?r`<details>
              <summary>Finished (${a.length})</summary>
              ${a.map(l=>this.row(l))}
            </details>`:h}
      ${d.length?r`<details>
              <summary>Deleted (${d.length})</summary>
              ${d.map(l=>r`<div class="row">
                    <p><strong>${l.name}</strong></p>
                    <button
                      aria-label="Bring back ${l.name}"
                      @click=${()=>this.act("archive_chore",{chore_id:l.id,archived:!1},`${l.name} is back`)}
                    >
                      Bring back
                    </button>
                  </div>`)}
            </details>`:h}`}row(t){let e=t.id,s=(a,d={})=>({offer:[{label:"Undo",run:()=>{this.act(a,{chore_id:e,...d},"Undone")}}]}),o=[x(t.points)+(t.who==="together"?" each":""),t.bonus?"optional":"",t.needs_approval?"":"no check needed"].filter(Boolean);return r`<div class="row">
      <p>
        <strong>${t.icon?r`<ha-icon .icon=${t.icon}></ha-icon>`:h}${t.name}</strong
        >${t.paused?" (paused)":""}
        <small>${Wt(t.who,this.names(t.kids))}, ${Kt(t.schedule)}</small>
        <small>${o.join(" \xB7 ")}</small>
      </p>
      <div class="btns">
        <button aria-label="Edit ${t.name}" @click=${()=>y(this,`chores/${t.id}`)}>Edit</button>
        ${t.finished?h:t.paused?r`<button
                  aria-label="Resume ${t.name}"
                  @click=${()=>this.act("resume_chore",{chore_id:e},`${t.name} is on again`,s("pause_chore"))}
                >
                  Resume
                </button>`:r`<button
                  aria-label="Pause ${t.name}"
                  @click=${()=>this.act("pause_chore",{chore_id:e},`${t.name} is paused until you resume it`,s("resume_chore"))}
                >
                  Pause
                </button>`}
        <button
          aria-label="Delete ${t.name}"
          @click=${()=>this.act("archive_chore",{chore_id:e},`${t.name} deleted. Points are kept`,s("archive_chore",{archived:!1}))}
        >
          Delete
        </button>
      </div>
    </div>`}options(t,e,s,o){return r`<div class="opts" role="group" aria-label=${t}>
      ${s.map(([a,d,l])=>r`<button type="button" aria-pressed=${a===e} @click=${()=>o(a)}>
            ${d}<small>${l}</small>
          </button>`)}
    </div>`}form(t){return r`<div class="title">
        <h2>${t.id?"Edit chore":"New chore"}</h2>
        <button @click=${()=>y(this,"chores",!0)}>Cancel</button>
      </div>
      <form
        novalidate
        @submit=${e=>{e.preventDefault(),this.save()}}
      >
        <div>
          ${t.id?h:r`<fieldset>
                  <legend>Start from</legend>
                  <div class="btns">
                    ${Ke.map(e=>r`<button
                          type="button"
                          @click=${()=>this.draft={...this.blank(),...e}}
                        >
                          <ha-icon .icon=${e.icon}></ha-icon>${e.name}
                        </button>`)}
                  </div>
                </fieldset>`}
          <fieldset>
            <label class="label" for="name">What</label>
            <input
              id="name"
              class="wide"
              maxlength="60"
              autocomplete="off"
              placeholder="Take out the trash"
              .value=${t.name}
              @input=${e=>this.set({name:T(e)})}
            />
          </fieldset>
          <fieldset>
            <legend>Worth</legend>
            <div class="btns">
              ${[2,5,10,20].map(e=>r`<button
                    type="button"
                    aria-pressed=${t.points===e}
                    @click=${()=>this.set({points:e})}
                  >
                    ${e}
                  </button>`)}
              ${L("Points",t.points,e=>this.set({points:e}),0)} points
            </div>
          </fieldset>
          <fieldset>
            <legend>Who</legend>
            ${this.options("Who",t.who,We,e=>this.set({who:e}))} ${this.chooseKids(t)}
          </fieldset>
          <fieldset>
            <legend>When</legend>
            ${this.options("When",t.when,Ve,e=>this.switchTo(t,e))} ${this.when(t)}
          </fieldset>
          ${this.more(t)}
        </div>
        ${this.summary(t)}
      </form>`}switchTo(t,e){let s=e==="once"&&t.late===1?null:e!=="once"&&!t.late?1:t.late,o=e==="after"?t.gap??3:t.gap,a=e==="once"&&et(this.board.today,t.start)<0;this.set({when:e,late:s,gap:o,...a?{start:this.board.today}:{}})}chooseKids(t){let e=t.who==="turns"&&t.kids.length>1,s=o=>this.set({kids:t.kids.includes(o)?t.kids.filter(a=>a!==o):[...t.kids,o]});return r`<div class="line" role="group" aria-label="Which kids">
        ${this.kids.map(o=>r`<button
              type="button"
              aria-pressed=${t.kids.includes(o.id)}
              @click=${()=>s(o.id)}
            >
              ${t.kids.includes(o.id)?"\u2713 ":""}${o.name}
            </button>`)}
      </div>
      ${e?r`<div class="line">
              <span>Order: ${this.names(t.kids).join(", then ")}</span>
              <button
                type="button"
                class="plain"
                @click=${()=>this.set({kids:[...t.kids.slice(1),t.kids[0]]})}
              >
                Move the first to the end
              </button>
            </div>`:h}`}date(t,e,s){return r`<label
      >${t}
      <input type="date" .value=${e} @change=${o=>s(T(o))} />
    </label>`}when(t){let e=s=>r`<div class="line">${this.date(s,t.start,o=>this.set({start:o}))}</div>`;return t.when==="once"?e("On"):t.when==="after"?r`<div class="line">
          Due ${L("Days after",t.gap??NaN,s=>this.set({gap:s}))} days after it was
          last done
        </div>
        ${e("First time")}`:t.when==="anytime"?r`<div class="line">
        Then available again
        ${_("Available again",t.gap,[[null,"never, just once"],[0,"straight away"],[1,"after 1 day"],[3,"after 3 days"],[7,"after a week"],[14,"after 2 weeks"],[30,"after 30 days"]],s=>this.set({gap:s}),s=>`after ${A(s??0)}`)}
      </div>`:r`<div class="line">
        Every ${L("Every",t.every,s=>this.set({every:s}),1,365)}
        ${_("Unit",t.unit,[["day",t.every===1?"day":"days"],["week",t.every===1?"week":"weeks"],["month",t.every===1?"month":"months"]],s=>this.set({unit:s}))}
      </div>
      ${t.unit==="week"?this.weekdays(t):h}
      ${t.unit==="month"?this.month(t):h} ${e("Starting")}`}weekdays(t){let e=s=>this.set({weekdays:t.weekdays.includes(s)?t.weekdays.filter(o=>o!==s):[...t.weekdays,s].sort()});return r`<div class="line" role="group" aria-label="Days of the week">
      ${pt.map((s,o)=>r`<button
            type="button"
            aria-label=${s}
            aria-pressed=${t.weekdays.includes(o)}
            @click=${()=>e(o)}
          >
            ${s.slice(0,2)}
          </button>`)}
    </div>`}month(t){return r`<div class="line">
      On
      ${_("Day of the month",t.month,[["day","a day of the month"],["last","the last day"],["nth","a weekday"]],e=>this.set({month:e}))}
      ${t.month==="day"?L("Which day",t.monthDay,e=>this.set({monthDay:e}),1,31):h}
      ${t.month==="nth"?r`${_("Which one",t.nth,[1,2,3,4,-1].map(e=>[e,`the ${zt[String(e)]}`]),e=>this.set({nth:e}))}
            ${_("Weekday",t.nthWeekday,pt.map((e,s)=>[s,e]),e=>this.set({nthWeekday:e}))}`:h}
    </div>`}more(t){let e=t.when!=="anytime",s=e&&t.when!=="after",o=[e?t.early?`up to ${A(t.early)} early`:"not early":"",s?t.late===null?"stays until it's done":t.late?`stays open ${A(t.late)} after`:"that day only":"",t.check?"a parent checks it":"no check needed",t.bonus?"optional":""].filter(Boolean);return r`<details>
      <summary>More options <small>${o.join(" \xB7 ")}</small></summary>
      ${e?r`<div class="line">
              Can be done early
              ${_("Can be done early",t.early,[[0,"no, only on the day"],...Vt.map(a=>[a,`up to ${A(a)} before`])],a=>this.set({early:a}),a=>`up to ${A(a)} before`)}
            </div>`:h}
      ${s?r`<div class="line">
              If it isn't done, keep it open
              ${_("Keep it open",t.late,[[0,"no, just that day"],...Vt.map(a=>[a,`${A(a)} more`]),[null,"until it's done"]],a=>this.set({late:a}),a=>`${A(a??0)} more`)}
            </div>`:h}
      <div class="line">
        A parent checks it
        ${_("A parent checks it",t.check,[[!0,"yes, then points are given"],[!1,"no, points straight away"]],a=>this.set({check:a}))}
      </div>
      ${t.check?r`<div class="line">
              If nobody checks it
              ${_("If nobody checks it",t.autoApprove,[[null,"keep waiting"],...Vt.slice(0,4).map(a=>[a,`approve it after ${A(a)}`])],a=>this.set({autoApprove:a}),a=>`approve it after ${A(a??0)}`)}
            </div>`:h}
      ${t.when==="repeat"?r`<div class="line">
              ${this.date("Ends (optional)",t.until??"",a=>this.set({until:a||null}))}
              ${t.until?r`<button
                      type="button"
                      class="plain"
                      @click=${()=>this.set({until:null})}
                    >
                      No end
                    </button>`:h}
            </div>`:h}
      ${e?r`<label class="tick line">
              <input
                type="checkbox"
                .checked=${t.bonus}
                @change=${a=>this.set({bonus:a.target.checked})}
              />
              Optional: nice to do, never overdue
            </label>`:h}
      <div class="line">
        <label class="label" for="about">Notes for the kids</label>
        <textarea
          id="about"
          rows="2"
          maxlength="300"
          placeholder="Both bins, and put a new bag in"
          .value=${t.description}
          @input=${a=>this.set({description:T(a)})}
        ></textarea>
      </div>
      <p class="label line">Picture</p>
      ${Et(t.icon,a=>this.set({icon:a}))}
    </details>`}summary(t){let e=this.problem(t),s=p=>t.who==="anyone"?"Anyone":t.who==="together"?"Together":p.length===this.kids.length&&p.length>2?"Everyone":V(this.names(p)),o=p=>C(p,{weekday:"short",day:"numeric",month:"short",...p.slice(0,4)!==this.board.today.slice(0,4)?{year:"numeric"}:{}}),a=this.problem(t,!1)?[]:this.next,d=(p,$)=>r`<li><strong>${p}</strong><span>${$}</span></li>`,l=t.who==="together"?" for everyone who helps":"";return r`<aside aria-label="What this will do">
      <h3>${t.name.trim()||"This chore"}</h3>
      <p>
        ${this.problem(t,!1)?h:r`${Wt(t.who,this.names(t.kids))}, ${Kt(qt(t))}.`}
        ${P(t.points,0,999)?`${x(t.points)}${l}.`:h}
      </p>
      <ol>
        ${a.map(({due:p,kids:$})=>d(p?o(p):"From today",s($)))}
        ${t.when==="after"&&a.length?d(`Then ${A(t.gap??0)} after`,s(t.who==="turns"?[t.kids[1]??t.kids[0]]:t.kids)):h}
      </ol>
      ${!a.length&&this.asked&&!this.wrong&&!this.problem(t,!1)?r`<p>No dates left. Choose a later one.</p>`:h}
      <button ?disabled=${this.busy.has("save_chore")}>
        ${t.id?"Save changes":"Save chore"}
      </button>
      <p role="alert"><small>${this.wrong||(this.tried?e:"")}</small></p>
    </aside>`}async save(){let t=this.draft;if(this.tried=!0,this.problem(t))return;await this.act("save_chore",{...t.id?{chore_id:t.id}:{},name:t.name.trim(),description:t.description.trim(),icon:t.icon,who:t.who,kids:t.kids,schedule:qt(t),points:t.points,needs_approval:t.check,auto_approve_days:t.check?t.autoApprove:null,bonus:t.when==="anytime"?!1:t.bonus},t.id?`${t.name.trim()} saved`:`${t.name.trim()} added`,t.id?void 0:{offer:[{label:"Add another",run:()=>y(this,"chores/new")}]})&&y(this,"chores",!0)}};E.styles=[R,tt],c([b({attribute:!1})],E.prototype,"board",2),c([b({attribute:!1})],E.prototype,"house",2),c([b({attribute:!1})],E.prototype,"act",2),c([b({attribute:!1})],E.prototype,"read",2),c([b({attribute:!1})],E.prototype,"busy",2),c([b()],E.prototype,"open",2),c([g()],E.prototype,"only",2),c([g()],E.prototype,"draft",2),c([g()],E.prototype,"next",2),c([g()],E.prototype,"wrong",2),c([g()],E.prototype,"tried",2),E=c([D("chorecontrol-chores")],E);var Ye=["Extra help","Great attitude","Correction"],w=class extends k{constructor(){super(...arguments);this.open=null;this.adding=null;this.draft={name:"",login:null,color:null};this.amount=5;this.reason="";this.entries=[];this.more=!1;this.sure=!1;this.off={first:"",last:""};this.seen=""}updated(t){if(!this.open||this.open.panel!=="history")this.seen="";else if(t.has("open")||t.has("board")){let e=this.house.members.find(a=>a.id===this.open.id)?.points,s=this.board.kids.find(a=>a.id===this.open.id)?.points??e,o=`${this.open.id}/${s}`;o!==this.seen&&(this.seen=o,this.load(this.open.id))}}async load(t,e){try{let s=await this.read("history",{kid:t,...e?{before:e}:{}});if(this.open?.id!==t)return;this.entries=e?[...this.entries,...s.entries]:s.entries,this.more=s.more}catch{this.seen=""}}toggle(t,e){let s=this.open?.id===t.id&&this.open.panel===e;this.adding=null,this.sure=!1,this.entries=[],this.more=!1,this.amount=5,this.reason="",this.draft={name:t.name,login:t.ha_user_id,color:t.color},this.open=s?null:{id:t.id,panel:e}}add(t){this.open=null,this.amount=0,this.draft={name:"",login:null,color:null},this.adding=this.adding===t?null:t}render(){let t=this.house.members.filter(o=>!o.archived),e=t.filter(o=>o.role==="kid"),s=t.filter(o=>o.role==="parent");return r`<div class="page">
      <section>
        <div class="title">
          <h2>Kids</h2>
          <button class="solid" @click=${()=>this.add("kid")}>Add a kid</button>
        </div>
        ${this.adding==="kid"?this.newMember("kid"):h}
        ${e.map(o=>this.kid(o))}
        ${e.length?h:r`<p class="empty">Nobody yet.</p>`}
      </section>
      <section>
        <div class="title">
          <h2>Parents</h2>
          <button @click=${()=>this.add("parent")}>Add a parent</button>
        </div>
        ${this.adding==="parent"?this.newMember("parent"):h}
        ${s.map(o=>r`<div class="row">
                <p>
                  <strong>${o.name}</strong>${o.id===this.me.member_id?" (you)":""}
                  <small>${this.signsIn(o)}</small>
                </p>
                <button
                  aria-label="Edit ${o.name}"
                  aria-expanded=${this.open?.id===o.id}
                  @click=${()=>this.toggle(o,"edit")}
                >
                  Edit
                </button>
              </div>
              ${this.open?.id===o.id?this.edit(o):h}`)}
      </section>
      ${this.notifications(t)} ${this.daysOff()} ${this.screens()}
    </div>`}signsIn(t){let e=this.house.logins.find(s=>s.id===t.ha_user_id);return e?`Signs in as ${e.name??"someone"}`:"No login of their own"}kid(t){let e=this.board.kids.find(a=>a.id===t.id),s=this.open?.id===t.id?this.open.panel:null,o=(a,d)=>r`<button
        aria-label="${d}: ${t.name}"
        aria-expanded=${s===a}
        @click=${()=>this.toggle(t,a)}
      >
        ${d}
      </button>`;return r`<div class="kid ${e?J(this.board,e):""}">
      <div class="row">
        <p>
          <strong>${t.name}</strong> ${x(e?.points??t.points)}
          <small>${this.signsIn(t)}</small>
        </p>
        <div class="btns">
          ${o("points","Points")} ${o("history","History")} ${o("edit","Edit")}
        </div>
      </div>
      ${s==="points"?this.adjust(t):h}
      ${s==="history"?this.history():h}
      ${s==="edit"?this.edit(t):h}
    </div>`}adjust(t){let e=o=>{let a=o*this.amount;this.act("adjust",{kid:t.id,delta:a,reason:this.reason.trim()},o>0?`${x(this.amount)} for ${t.name}`:`${x(this.amount)} taken off ${t.name}'s total`).then(d=>d&&(this.open=null))},s=P(this.amount,1,9999)&&!!this.reason.trim();return r`<div class="box">
      <div class="btns">
        ${Ye.map(o=>r`<button
              aria-pressed=${this.reason===o}
              @click=${()=>this.reason=o}
            >
              ${o}
            </button>`)}
      </div>
      <div class="line">
        ${L("How many points",this.amount,o=>this.amount=o,1,9999)} points for
        <input
          aria-label="Reason"
          maxlength="100"
          placeholder="What for?"
          .value=${this.reason}
          @input=${o=>this.reason=T(o)}
        />
      </div>
      <div class="line">
        <button
          class="solid"
          ?disabled=${!s||this.busy.has("adjust")}
          @click=${()=>e(1)}
        >
          Add
        </button>
        <button ?disabled=${!s||this.busy.has("adjust")} @click=${()=>e(-1)}>
          Take off
        </button>
        ${s?h:r`<small>Choose how many and what for.</small>`}
      </div>
    </div>`}history(){let t=e=>e.kind==="start"?"Starting points":e.kind==="refund"?`${e.name??"A reward"}, given back`:e.name??(e.kind==="chore"?"A chore":"A reward");return r`<div class="box">
      ${this.entries.length?r`<ul aria-label="Points history">
              ${this.entries.map(e=>r`<li>
                    <span
                      >${t(e)}
                      <small
                        >${C(e.day,{weekday:"short",day:"numeric",month:"short"})}</small
                      ></span
                    >
                    <span
                      ><strong>${e.delta>0?"+":"\u2212"}${Math.abs(e.delta)}</strong> =
                      ${e.total}</span
                    >
                  </li>`)}
            </ul>`:r`<p>No points yet.</p>`}
      ${this.more?r`<button @click=${()=>this.load(this.open.id,this.entries.at(-1).id)}>
              Older
            </button>`:h}
    </div>`}login(t){let e=new Set([...this.house.members.filter(o=>!o.archived&&o.id!==t?.id).map(o=>o.ha_user_id),...this.house.screens]),s=this.house.logins.filter(o=>!e.has(o.id));return r`<div class="line">
      Signs in to Home Assistant as
      ${_("Login",this.draft.login,[[null,"nobody"],...s.map(o=>[o.id,o.name??"(no name)"])],o=>this.draft={...this.draft,login:o},()=>"a login that's gone")}
    </div>`}name(){return r`<div class="line">
      <label for="name">Name</label>
      <input
        id="name"
        maxlength="60"
        autocomplete="off"
        .value=${this.draft.name}
        @input=${t=>this.draft={...this.draft,name:T(t)}}
      />
    </div>`}colors(){let t=(e,s)=>r`<button
        class="swatch ${e??""}"
        aria-label=${s}
        aria-pressed=${this.draft.color===e}
        @click=${()=>this.draft={...this.draft,color:e}}
      >
        ${e?this.draft.color===e?"\u2713":"":"Automatic"}
      </button>`;return r`<div class="line" role="group" aria-label="Colour">
      Colour ${t(null,"Automatic")} ${ct.map(e=>t(e,e))}
    </div>`}edit(t){let e=t.id===this.me.member_id,s=()=>this.act("save_member",{member_id:t.id,name:this.draft.name.trim(),...e?{}:{ha_user_id:this.draft.login},...t.role==="kid"?{color:this.draft.color}:{}},`${this.draft.name.trim()} saved`).then(a=>a&&(this.open=null)),o=()=>this.act("archive_member",{member_id:t.id},`${t.name} removed. Their history is kept`).then(a=>a&&(this.open=null));return r`<div class="box">
      ${this.name()} ${t.role==="kid"?this.colors():h}
      ${e?r`<p class="line"><small>Another parent can change which login is yours.</small></p>`:this.login(t)}
      <div class="line">
        <button
          class="solid"
          ?disabled=${!this.draft.name.trim()||this.busy.has("save_member")}
          @click=${s}
        >
          Save
        </button>
        ${e?h:this.sure?r`<span>Remove ${t.name}? This can't be undone.</span>
                  <button @click=${o}>Yes, remove</button>
                  <button @click=${()=>this.sure=!1}>Keep</button>`:r`<button class="plain" @click=${()=>this.sure=!0}>
                  Remove from the family
                </button>`}
      </div>
    </div>`}newMember(t){let e=!!this.draft.name.trim()&&(t==="parent"||P(this.amount,0,999999)),s=()=>this.act("save_member",{name:this.draft.name.trim(),role:t,ha_user_id:this.draft.login,...t==="kid"?{color:this.draft.color,points:this.amount}:{}},`${this.draft.name.trim()} added`).then(o=>o&&(this.adding=null));return r`<div class="box">
      ${this.name()} ${t==="kid"?this.colors():h}
      ${t==="kid"?r`<div class="line">
              Starts with
              ${L("Starting points",this.amount,o=>this.amount=o,0,999999)} points
            </div>`:h}
      ${this.login(null)}
      <div class="line">
        <button class="solid" ?disabled=${!e||this.busy.has("save_member")} @click=${s}>
          Add
        </button>
        <button @click=${()=>this.adding=null}>Cancel</button>
      </div>
      ${t==="kid"?r`<p class="line"><small>Then add them to their chores, under Chores.</small></p>`:h}
    </div>`}daysOff(){let t=this.board.today,e=this.house.holidays.filter(l=>l.last>=t),s=l=>C(l,{weekday:"short",day:"numeric",month:"short"}),{first:o,last:a}=this.off,d=()=>this.act("add_holiday",{first:o,last:a||o},"Enjoy your time off!",{offer:[{label:"Undo",run:l=>{this.act("end_holiday",{holiday_id:l},"Undone")}}]}).then(l=>l&&(this.off={first:"",last:""}));return r`<section aria-labelledby="off">
      <div class="title"><h2 id="off">Days off</h2></div>
      <p>
        For a vacation or a visit to grandma. Repeating chores stop for everyone, nothing counts as
        missed, and one-time chores wait until you're back.
      </p>
      ${e.map(l=>r`<div class="row">
            <p>
              <strong
                >${l.first===l.last?s(l.first):`${s(l.first)} to ${s(l.last)}`}</strong
              >
              ${l.first<=t?"(now)":""}
            </p>
            <button
              @click=${()=>this.act("end_holiday",{holiday_id:l.id},l.first<=t?"Welcome back! Chores are on again":"Days off cancelled")}
            >
              ${l.first<=t?"End now":"Cancel"}
            </button>
          </div>`)}
      <div class="line">
        <label
          >First day
          <input
            type="date"
            min=${t}
            .value=${o}
            @change=${l=>this.off={...this.off,first:T(l)}}
        /></label>
        <label
          >Last day
          <input
            type="date"
            min=${o||t}
            .value=${a}
            @change=${l=>this.off={...this.off,last:T(l)}}
        /></label>
        <button ?disabled=${!o||this.busy.has("add_holiday")} @click=${d}>Add</button>
      </div>
    </section>`}notifications(t){let e=this.house.reminder,s=a=>this.act("set_reminder",{at:a},a?"Reminder saved":"No more daily reminders"),o=t.filter(a=>a.ha_user_id);return r`<section aria-labelledby="notify">
      <div class="title"><h2 id="notify">Notifications</h2></div>
      <p>
        Parents hear when something needs an answer, and can answer from the notification. Kids with
        their own phone get the good news.
      </p>
      ${o.map(a=>this.phones(a))}
      <label class="tick">
        <input
          type="checkbox"
          .checked=${!!e}
          @change=${a=>s(a.target.checked?"17:00":null)}
        />
        Remind everyone once a day what's left
      </label>
      ${e?r`<label
              >At
              <input
                type="time"
                .value=${e}
                @change=${a=>T(a)&&void s(T(a))}
            /></label>`:h}
    </section>`}phones(t){let e=this.house.phones.filter(p=>p.login===t.ha_user_id),o=[[null,e.length>1?"all their phones":"on"],...e.length>1?e.map(p=>[p.id,p.name]):[],["off","off"]],a=o.some(([p])=>p===t.notify)?t.notify:null,d=p=>this.act("save_member",{member_id:t.id,notify:p},`${t.name}: saved`),l=()=>this.act("test_phones",{member_id:t.id},"Sent. If it doesn't arrive, check that the app may show notifications");return r`<div class="row">
      <p>
        <strong>${t.name}</strong>
        <small
          >${e.length?e.map(p=>p.name).join(", "):`No phone yet. Sign in to the Home Assistant app on it as ${this.house.logins.find(p=>p.id===t.ha_user_id)?.name??t.name}, and allow notifications.`}</small
        >
      </p>
      ${e.length?r`<div class="btns">
              ${_(`Notifications for ${t.name}`,a,o,d)}
              <button
                aria-label="Send ${t.name} a test"
                ?disabled=${a==="off"||this.busy.has("test_phones")}
                @click=${l}
              >
                Send a test
              </button>
            </div>`:h}
    </div>`}screens(){let t=new Set(this.house.members.filter(o=>!o.archived).map(o=>o.ha_user_id)),e=this.house.logins.filter(o=>!t.has(o.id)),s=(o,a)=>{let d=this.house.screens.filter(l=>l!==o);this.act("set_screens",{ha_user_ids:a?[...d,o]:d},a?"That login now shows the wall":"That login no longer shows the wall")};return r`<section aria-labelledby="walls">
      <div class="title">
        <h2 id="walls">Shared screens</h2>
        <button @click=${()=>y(this,"wall")}>See the wall</button>
      </div>
      <p>
        A login that shows everyone's chores, like the one on the wall. It can mark things done for
        any kid, but can't approve or change anything.
      </p>
      ${e.map(o=>r`<label class="tick">
            <input
              type="checkbox"
              .checked=${this.house.screens.includes(o.id)}
              @change=${a=>s(o.id,a.target.checked)}
            />
            ${o.name??"(no name)"}
          </label>`)}
    </section>`}};w.styles=[R,tt,M`
      .kid {
        border-top: 8px solid var(--c, var(--line));
        margin-bottom: 14px;
      }
      .kid > .row {
        border-top: 0;
      }
      .row strong {
        font-size: 1.1em;
      }
      .box {
        background: var(--tint, light-dark(#f5f3f7, #24252b));
        border-radius: 16px;
        padding: 14px 16px;
        margin-bottom: 14px;
      }
      .box > .line:first-child {
        margin-top: 0;
      }
      .box li {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding: 8px 0;
        border-bottom: 1px solid var(--line);
      }
      .box li span:last-child {
        white-space: nowrap;
      }
      .swatch:not(:nth-of-type(1)) {
        background: var(--c);
        color: var(--ct);
        border-color: transparent;
        width: 46px;
        padding: 0;
      }
      .swatch[aria-pressed="true"]:not(:nth-of-type(1)) {
        outline: 3px solid var(--ink);
        outline-offset: 2px;
      }
    `],c([b({attribute:!1})],w.prototype,"board",2),c([b({attribute:!1})],w.prototype,"house",2),c([b({attribute:!1})],w.prototype,"me",2),c([b({attribute:!1})],w.prototype,"act",2),c([b({attribute:!1})],w.prototype,"read",2),c([b({attribute:!1})],w.prototype,"busy",2),c([g()],w.prototype,"open",2),c([g()],w.prototype,"adding",2),c([g()],w.prototype,"draft",2),c([g()],w.prototype,"amount",2),c([g()],w.prototype,"reason",2),c([g()],w.prototype,"entries",2),c([g()],w.prototype,"more",2),c([g()],w.prototype,"sure",2),c([g()],w.prototype,"off",2),w=c([D("chorecontrol-family")],w);var we="chorecontrol-screens",xe=new URL(import.meta.url).searchParams.get("v"),Tt=class{constructor(i,t){this.connection=i;this.changed=t;this.attempt=0;this.wait=1e3;this.connect=async()=>{let i=++this.attempt;clearTimeout(this.retry),this.stop?.().catch(()=>{}),this.stop=void 0;try{let t=await this.connection.subscribeMessage(e=>i===this.attempt&&this.receive(e),{type:"chorecontrol/subscribe"},{resubscribe:!1});i!==this.attempt?t().catch(()=>{}):this.stop=t}catch(t){if(i!==this.attempt)return;let e=t?.code==="not_allowed";this.changed(e?"stranger":"offline"),this.again(e?3e4:void 0)}};this.lost=()=>this.changed("offline");this.check=async()=>{if(document.hidden)return;let i=new Promise((t,e)=>setTimeout(e,1e4));try{await Promise.race([this.connection.ping(),i])}catch{this.lost(),this.connection.reconnect(!0)}};i.addEventListener("ready",this.connect),i.addEventListener("disconnected",this.lost),this.checking=window.setInterval(this.check,3e4),this.connect()}close(){this.attempt++,clearTimeout(this.retry),clearInterval(this.checking),this.connection.removeEventListener("ready",this.connect),this.connection.removeEventListener("disconnected",this.lost),this.stop?.().catch(()=>{})}again(i){clearTimeout(this.retry),this.retry=window.setTimeout(this.connect,i??this.wait),i||(this.wait=Math.min(this.wait*2,15e3))}receive(i){if(i.stopped){this.changed("offline"),this.again();return}if(this.wait=1e3,xe&&i.screens!==xe&&sessionStorage.getItem(we)!==i.screens){sessionStorage.setItem(we,i.screens),location.reload();return}if(!i.me){this.changed("stranger");return}this.changed(i.online?"online":"offline",i)}};var ke={id:null,name:"",description:"",icon:null,cost:20,cooldown_days:0,max_per_kid:null,max_total:null,needs_approval:!0},Fe=[{name:"Ice cream",icon:"mdi:ice-cream",cost:30},{name:"Pick the movie",icon:"mdi:movie-open",cost:30,cooldown_days:7},{name:"30 minutes of screen time",icon:"mdi:television",cost:20,cooldown_days:1},{name:"Stay up 30 minutes late",icon:"mdi:weather-night",cost:40,cooldown_days:7},{name:"Choose dinner",icon:"mdi:pizza",cost:40,cooldown_days:7},{name:"$5",icon:"mdi:cash",cost:100},{name:"A day out of your choice",icon:"mdi:star",cost:300}],O=class extends k{constructor(){super(...arguments);this.open="";this.draft=null;this.tried=!1}willUpdate(t){if(!t.has("open"))return;this.tried=!1;let e=this.house.rewards.find(s=>String(s.id)===this.open);this.draft=e?{...e}:this.open==="new"?{...ke}:null}set(t){this.draft={...this.draft,...t}}limits(t){return[t.cooldown_days?`each kid once every ${A(t.cooldown_days)}`:"",t.max_per_kid?`${t.max_per_kid} per kid`:"",t.max_total?`${t.max_total} in all`:"",t.needs_approval?"":"no need to ask"].filter(Boolean)}render(){return r`<div class="page">${this.draft?this.form(this.draft):this.all()}</div>`}all(){let t=(o,a)=>o.cost-a.cost||o.name.localeCompare(a.name),e=this.house.rewards.filter(o=>!o.archived).sort(t),s=this.house.rewards.filter(o=>o.archived).sort(t);return r`<div class="title">
        <h2>Rewards</h2>
        <button class="solid" @click=${()=>y(this,"rewards/new")}>New reward</button>
      </div>
      ${e.length?e.map(o=>this.row(o)):r`<p class="empty">
              No rewards yet. They're what the points are for, so a few small ones and one big one
              is a good start.
            </p>`}
      ${s.length?r`<details>
              <summary>Deleted (${s.length})</summary>
              ${s.map(o=>r`<div class="row">
                    <p><strong>${o.name}</strong></p>
                    <button
                      aria-label="Bring back ${o.name}"
                      @click=${()=>this.act("archive_reward",{reward_id:o.id,archived:!1},`${o.name} is back`)}
                    >
                      Bring back
                    </button>
                  </div>`)}
            </details>`:h}`}row(t){let e=()=>this.act("archive_reward",{reward_id:t.id},`${t.name} deleted`,{offer:[{label:"Undo",run:()=>{this.act("archive_reward",{reward_id:t.id,archived:!1},"Undone")}}]});return r`<div class="row">
      <p>
        <strong>${t.icon?r`<ha-icon .icon=${t.icon}></ha-icon>`:h}${t.name}</strong>
        <small>${[x(t.cost),...this.limits(t)].join(" \xB7 ")}</small>
      </p>
      <div class="btns">
        <button aria-label="Edit ${t.name}" @click=${()=>y(this,`rewards/${t.id}`)}>
          Edit
        </button>
        <button aria-label="Delete ${t.name}" @click=${e}>Delete</button>
      </div>
    </div>`}problem(t){return t.name.trim()?P(t.cost,0,9999)?"":"The cost can be 0 to 9999.":"Give it a name to save it."}form(t){let e=o=>`${o}`,s=[1,2,3,5,10].map(o=>[o,`${o}`]);return r`<div class="title">
        <h2>${t.id?"Edit reward":"New reward"}</h2>
        <button @click=${()=>y(this,"rewards",!0)}>Cancel</button>
      </div>
      <form
        novalidate
        @submit=${o=>{o.preventDefault(),this.save()}}
      >
        <div>
          ${t.id?h:r`<fieldset>
                  <legend>Start from</legend>
                  <div class="btns">
                    ${Fe.map(o=>r`<button
                          type="button"
                          @click=${()=>this.draft={...ke,...o}}
                        >
                          <ha-icon .icon=${o.icon}></ha-icon>${o.name}
                        </button>`)}
                  </div>
                </fieldset>`}
          <fieldset>
            <label class="label" for="name">What</label>
            <input
              id="name"
              class="wide"
              maxlength="60"
              autocomplete="off"
              placeholder="Ice cream"
              .value=${t.name}
              @input=${o=>this.set({name:T(o)})}
            />
          </fieldset>
          <fieldset>
            <legend>Costs</legend>
            <div class="btns">
              ${[20,50,100].map(o=>r`<button
                    type="button"
                    aria-pressed=${t.cost===o}
                    @click=${()=>this.set({cost:o})}
                  >
                    ${o}
                  </button>`)}
              ${L("Cost",t.cost,o=>this.set({cost:o}),0,9999)} points
            </div>
          </fieldset>
          <details>
            <summary>
              More options
              <small>${this.limits(t).join(" \xB7 ")||"no limits \xB7 a parent says yes"}</small>
            </summary>
            <div class="line">
              A parent says yes first
              ${_("A parent says yes first",t.needs_approval,[[!0,"yes"],[!1,"no, they can just have it"]],o=>this.set({needs_approval:o}))}
            </div>
            <div class="line">
              Each kid can have it
              ${_("How often",t.cooldown_days,[[0,"as often as they like"],[1,"once a day"],[7,"once a week"],[14,"once every 2 weeks"],[30,"once every 30 days"]],o=>this.set({cooldown_days:o}),o=>`once every ${A(o)}`)}
            </div>
            <div class="line">
              Most per kid, ever
              ${_("Most per kid",t.max_per_kid,[[null,"no limit"],...s],o=>this.set({max_per_kid:o}),e)}
            </div>
            <div class="line">
              Most in all
              ${_("Most in all",t.max_total,[[null,"no limit"],...s],o=>this.set({max_total:o}),e)}
            </div>
            <div class="line">
              <label class="label" for="about">Notes for the kids</label>
              <textarea
                id="about"
                rows="2"
                maxlength="300"
                .value=${t.description}
                @input=${o=>this.set({description:T(o)})}
              ></textarea>
            </div>
            <p class="label line">Picture</p>
            ${Et(t.icon,o=>this.set({icon:o}))}
          </details>
        </div>
        <aside aria-label="What this will be">
          <h3>${t.name.trim()||"This reward"}</h3>
          <p>
            ${[P(t.cost,0,9999)?x(t.cost):"",...this.limits(t)].filter(Boolean).join(" \xB7 ")}
          </p>
          ${t.id?r`<p><small>Anything already asked for keeps its old price.</small></p>`:h}
          <button ?disabled=${this.busy.has("save_reward")}>
            ${t.id?"Save changes":"Save reward"}
          </button>
          <p role="alert"><small>${this.tried?this.problem(t):""}</small></p>
        </aside>
      </form>`}async save(){let t=this.draft;if(this.tried=!0,this.problem(t))return;await this.act("save_reward",{...t.id?{reward_id:t.id}:{},name:t.name.trim(),description:t.description.trim(),icon:t.icon,cost:t.cost,cooldown_days:t.cooldown_days,max_per_kid:t.max_per_kid,max_total:t.max_total,needs_approval:t.needs_approval},t.id?`${t.name.trim()} saved`:`${t.name.trim()} added`,t.id?void 0:{offer:[{label:"Add another",run:()=>y(this,"rewards/new")}]})&&y(this,"rewards",!0)}};O.styles=[R,tt],c([b({attribute:!1})],O.prototype,"house",2),c([b({attribute:!1})],O.prototype,"act",2),c([b({attribute:!1})],O.prototype,"busy",2),c([b()],O.prototype,"open",2),c([g()],O.prototype,"draft",2),c([g()],O.prototype,"tried",2),O=c([D("chorecontrol-rewards")],O);var Ge=["Nearly, have another look","One bit was missed","Please put things away too"],Yt=n=>`${n.turn_id}/${n.done_on}/${n.kids.join()}`,Ze=["Great job!","Thank you!"],H=class extends k{constructor(){super(...arguments);this.redoing=null;this.opened="";this.doers={}}render(){let t=this.board.chores_to_check??[],e=this.board.rewards_to_ok??[];return r`<div class="page">
      ${t.length||e.length?r`<div class="waits">
              ${t.length?this.toCheck(t):h}
              ${e.length?this.toOk(e):h}
            </div>`:this.empty&&!this.board.holiday?r`<div class="calm btns">
                <p>Nothing to do yet.</p>
                <button class="first" @click=${()=>y(this,"chores/new")}>Add a chore</button>
              </div>`:r`<p class="calm">Nothing is waiting for you.</p>`}
      ${this.board.holiday?r`<p class="calm">It's a day off. Regular chores are paused.</p>`:h}
      <div class="duo">
        ${N(this.board.kids,s=>s.id,s=>this.kid(s))}
        ${this.grabs()} ${this.soon()}
      </div>
      <div class="btns foot">
        <button @click=${()=>y(this,"chores/new")}>New chore</button>
        <button @click=${()=>y(this,"wall")}>See the wall</button>
      </div>
    </div>`}toCheck(t){let e=()=>this.act("approve",{turn_ids:t.map(s=>s.turn_id)},`${t.length} chores approved`);return r`<section class="wait" aria-labelledby="check">
      <header>
        <h2 id="check">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="M7.5 12.5l3 3 6-6.5" /></svg
          >Chores to check (${t.length})
        </h2>
        ${t.length>1?r`<button ?disabled=${this.busy.has("approve")} @click=${e}>
                Approve all chores
              </button>`:h}
      </header>
      ${N(t,s=>s.turn_id,s=>this.check(s))}
    </section>`}check(t){let e=this.doers[Yt(t)]??t.kids,s=t.done_on?et(this.board.today,t.done_on):0,o=s===0?"today":s===-1?"yesterday":C(t.done_on,{weekday:"short",day:"numeric",month:"short"}),a=t.who==="together",d=this.board.kids.filter(l=>[...t.kids,...t.could_join].includes(l.id));return r`<div class="row">
      <p>
        <strong>${j(this.board,t.kids)}: ${t.name}</strong>
        <small>${x(t.points)}${a?" each":""} · done ${o}</small>
      </p>
      ${a&&d.length>1?r`<div class="who" role="group" aria-label="Who helped with ${t.name}">
              <small>Who helped?</small>
              ${d.map(l=>r`<button
                    aria-pressed=${e.includes(l.id)}
                    @click=${()=>this.toggle(t,e,l.id)}
                  >
                    ${e.includes(l.id)?"\u2713 ":""}${l.name}
                  </button>`)}
            </div>`:h}
      ${this.redoing===t.turn_id?this.notes(t):this.answer(t,e)}
    </div>`}toggle(t,e,s){let o=e.includes(s)?e.filter(a=>a!==s):[...e,s];o.length&&(this.doers={...this.doers,[Yt(t)]:o})}answer(t,e){let s=`${t.name}, ${j(this.board,t.kids)}`;return r`<div class="btns">
      <button aria-label="Redo ${s}" @click=${()=>this.ask(t.turn_id)}>Redo</button>
      <button
        class="solid"
        aria-label="Approve ${s}"
        ?disabled=${this.busy.has("approve")}
        @click=${()=>this.approve(t,e)}
      >
        Approve
      </button>
    </div>`}async ask(t){this.redoing=t,await this.updateComplete,this.renderRoot.querySelector(".notes button")?.focus()}approve(t,e){let s=t.who==="together"&&this.doers[Yt(t)];this.act("approve",{turn_ids:[t.turn_id],...s?{kids:e}:{}},`Approved. Say something to ${j(this.board,e)}?`,{offer:Ze.map(o=>({label:o,run:()=>{this.act("thank",{turn_id:t.turn_id,words:o},"It will show on the wall")}}))})}notes(t){let e=s=>{this.redoing=null,this.act("redo",{turn_id:t.turn_id,note:s.trim()},"Sent back, still worth full points")};return r`<form
      class="notes"
      @submit=${s=>{s.preventDefault(),e(new FormData(s.target).get("note"))}}
    >
      ${Ge.map(s=>r`<button type="button" @click=${()=>e(s)}>${s}</button>`)}
      <input
        name="note"
        maxlength="200"
        aria-label="Your own note"
        placeholder="Or your own words"
      />
      <button class="solid">Send back</button>
      <button type="button" class="plain" @click=${()=>this.redoing=null}>Cancel</button>
    </form>`}toOk(t){let e=t.map(s=>s.redemption_id);return r`<section class="wait gift" aria-labelledby="ok">
      <header>
        <h2 id="ok">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C9 8 6.5 6.5 7 4.5S11 3 12 8c1-5 4.5-5.5 5-3.5S15 8 12 8"
            /></svg
          >Rewards to OK (${t.length})
        </h2>
        ${t.length>1?r`<button
                ?disabled=${this.busy.has("approve_rewards")}
                @click=${()=>this.act("approve_rewards",{redemption_ids:e},`${t.length} rewards approved`)}
              >
                Approve all rewards
              </button>`:h}
      </header>
      ${N(t,s=>s.redemption_id,s=>{let o=it(this.board,s.kid_id);return r`<div class="row">
            <p>
              <strong>${o}: ${s.name}</strong>
              <small>Spends ${x(s.cost)}, ${s.left} left after</small>
            </p>
            <div class="btns">
              <button
                aria-label="Not now: ${s.name}, ${o}"
                ?disabled=${this.busy.has("decline_reward")}
                @click=${()=>this.act("decline_reward",{redemption_id:s.redemption_id},`${x(s.cost)} given back to ${o}`)}
              >
                Not now
              </button>
              <button
                class="solid"
                aria-label="Approve ${s.name}, ${o}"
                ?disabled=${this.busy.has("approve_rewards")}
                @click=${()=>this.act("approve_rewards",{redemption_ids:[s.redemption_id]},`${s.name} approved for ${o}`)}
              >
                Approve
              </button>
            </div>
          </div>`})}
    </section>`}kid(t){return r`<section class="kid ${J(this.board,t)}" aria-label=${t.name}>
      <div class="top">
        <h2>${t.name}</h2>
        <strong>${x(t.points)}</strong>
      </div>
      <small>
        ${t.total?`${t.finished} of ${t.total} done today`:"Nothing due today"}${t.goal?` \xB7 saving for ${t.goal.name}`:""}
      </small>
      <ul>
        ${t.todo.map(e=>this.item(e,t))}
        ${t.done.map(e=>r`<li>
              <span>✓ ${e.name}</span>
              <span>${e.state==="waiting"?"waiting for you":"approved"}</span>
            </li>`)}
        ${[...t.early,...t.bonus].map(e=>this.item(e,t,e.bonus?", optional":", can do early"))}
      </ul>
    </section>`}item(t,e,s=""){let o=[t.chore_id,t.period,t.slot,e?.id].join("/"),a=this.opened===o;return r`<li class="item">
      <button class="what" aria-expanded=${a} @click=${()=>this.opened=a?"":o}>
        <span>${t.name}</span>
        <span class=${t.timing==="late"?"late":""}
          >${Ct(t,this.board.today,!0)}${s}</span
        >
      </button>
      ${a?this.choices(t,e):h}
    </li>`}choices(t,e){let{chore_id:s,period:o,slot:a}=t,d={chore_id:s,period:o,slot:a},l=t.doers.length>0,p=this.board.kids.filter(m=>t.kids.includes(m.id)),$=m=>{let f=j(this.board,m),v=m.length>1?" each":"";return this.act("done",{...d,kids:m},t.needs_approval?St(f,t.points,v):`Nice one, ${f}! +${t.points}${v}`)},u=["turns","anyone"].includes(t.who)&&!l;return r`<div class="choices">
      <div class="btns">
        ${e?r`<button @click=${()=>$(l?t.doers:[e.id])}>
                ${j(this.board,l?t.doers:[e.id])} did it
              </button>`:t.who==="together"?r`<button @click=${()=>y(this,"wall")}>Say who did it, on the wall</button>`:p.map(m=>r`<button @click=${()=>$([m.id])}>${m.name} did it</button>`)}
      </div>
      ${u?r`<div class="btns">
              ${p.filter(m=>m.id!==e?.id).map(m=>r`<button
                      @click=${()=>this.act("hand_over",{...d,kid:m.id},`${t.name} is ${m.name}'s this time`)}
                    >
                      Give to ${m.name}
                    </button>`)}
            </div>`:h}
      <div class="btns">
        <button
          @click=${()=>this.act("skip",d,`${t.name} skipped this time. Nobody loses points`)}
        >
          Skip this time
        </button>
        <button @click=${()=>y(this,`chores/${s}`)}>Edit chore</button>
      </div>
    </div>`}get empty(){let{kids:t,up_for_grabs:e,coming_up:s=[],chores_to_check:o=[]}=this.board,a=d=>d.todo.length+d.early.length+d.bonus.length+d.done.length>0;return!t.some(a)&&!e.length&&!s.length&&!o.length}grabs(){let t=this.board.up_for_grabs;return r`<section class="kid sun" aria-label="Up for grabs">
      <h2>Up for grabs</h2>
      <ul>
        ${t.length?t.map(e=>this.item(e,null)):r`<li>Nothing right now</li>`}
      </ul>
    </section>`}soon(){let{coming_up:t=[],slipped:e=[],today:s}=this.board,o=[...new Set(t.map(d=>d.due))],a=d=>d.who==="anyone"?"":` (${j(this.board,d.kids)})`;return r`<section class="kid line" aria-label="Coming up">
      <h2>Coming up</h2>
      <ul>
        ${o.length?o.map(d=>r`<li>
                    <span
                      >${et(s,d)===1?"Tomorrow":C(d,{weekday:"long"})}</span
                    >
                    <span
                      >${t.filter(l=>l.due===d).map(l=>l.name+a(l)).join(", ")}</span
                    >
                  </li>`):r`<li>Only the daily chores</li>`}
      </ul>
      ${e.length?r`<p class="slipped">
              <small>
                Didn't happen:
                ${e.map(d=>d.name+(d.kid_id?` (${it(this.board,d.kid_id)})`:"")).join(", ")}.
                No points lost, and the kids don't see this.
              </small>
            </p>`:h}
    </section>`}};H.styles=[R,M`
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
      .kid li.item {
        display: block;
        padding: 0;
      }
      .what {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        width: 100%;
        min-height: 44px;
        padding: 4px 0;
        border: 0;
        border-radius: 6px;
        background: none;
        font-weight: 400;
        text-align: left;
        overflow-wrap: anywhere;
      }
      .what:hover span:first-child {
        text-decoration: underline;
        text-underline-offset: 3px;
      }
      .choices {
        display: grid;
        gap: 8px;
        padding: 2px 0 14px;
      }
      .kid li span:first-child {
        min-width: max-content;
      }
      .kid li.item span:first-child {
        min-width: 0;
      }
      .foot {
        margin-top: 28px;
      }
      .first {
        background: var(--sun);
        color: #1d1b22;
        border-color: var(--sun);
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
    `],c([b({attribute:!1})],H.prototype,"board",2),c([b({attribute:!1})],H.prototype,"act",2),c([b({attribute:!1})],H.prototype,"busy",2),c([g()],H.prototype,"redoing",2),c([g()],H.prototype,"opened",2),c([g()],H.prototype,"doers",2),H=c([D("chorecontrol-today")],H);var Je=(n,i)=>n.chore_id===i.chore_id&&n.period===i.period&&n.slot===i.slot,st=n=>`${n.chore_id}/${n.period}/${n.slot}`,Qe=n=>r`<svg viewBox="0 0 24 24" class=${n?"on":""}>
    <path d="M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z" />
  </svg>`,U=class extends k{constructor(){super(...arguments);this.tab="chores";this.picked={}}rest(){this.picked={}}done(t,e,s=e){let o=j(this.board,s),a=s.length>1?" each":"",{chore_id:d,period:l,slot:p}=t;this.act("done",{chore_id:d,period:l,slot:p,kids:e},`Nice one, ${o}! +${t.points}${a}`,{then:()=>{let $=this.me.role==="parent"&&t.needs_approval,u=this.board.kids.flatMap(f=>f.done).find(f=>Je(f,t));return this.board.kids.filter(f=>s.includes(f.id)&&f.total>0&&!f.todo.length&&!t.bonus).length&&t.timing!=="early"&&this.celebrate(),$?St(o,t.points,a):!u||u.state!=="waiting"?null:`Nice one, ${o}! +${t.points}${a} once a parent has seen it`}}).then($=>{$&&(this.picked={...this.picked,[st(t)]:[]})})}celebrate(){this.dispatchEvent(new CustomEvent("celebrate",{bubbles:!0,composed:!0}))}pick(t,e){let s=this.picked[st(t)]??[],o=s.includes(e)?s.filter(a=>a!==e):[...s,e];this.picked={...this.picked,[st(t)]:o}}render(){let e=this.me.role==="kid"?this.board.kids.filter(o=>o.id===this.me.member_id):this.board.kids,s=this.tab==="chores";return r`<div class="frame">
      <div class="cols" style="--n:${e.length+(s?1:0)}">
        ${N(e,o=>o.id,o=>r`<section class="col ${J(this.board,o)}" aria-label=${o.name}>
              ${this.head(o)}
              <div class="list">${s?this.chores(o):this.rewards(o)}</div>
            </section>`)}
        ${s?this.grabs(e):h}
      </div>
    </div>`}head(t){let{goal:e}=t,s=e?e.cost-t.points:0,o=t.on_the_way?`${t.on_the_way} more on the way`:"";return r`<div class="head">
      <div class="top">
        <h2>${t.name}</h2>
        <b>${t.points}<small> ${t.points===1?"point":"points"}</small></b>
      </div>
      ${t.total?r`<div
              class="stars"
              role="img"
              aria-label="${t.finished} of ${t.total} done today"
            >
              ${Array.from({length:t.total},(a,d)=>Qe(d<t.finished))}
            </div>`:h}
      ${e?r`<div class="meter">
                <i style="width:${Math.min(100,t.points/Math.max(1,e.cost)*100)}%"></i>
              </div>
              <small>
                ${s>0?`${s} to go for ${e.name}`:`You can get ${e.name}!`}${o?` \xB7 ${o}`:""}
              </small>`:o?r`<small>${o}</small>`:this.board.rewards.length&&this.tab==="chores"?r`<small>Pick something to save for in Rewards</small>`:h}
    </div>`}chores(t){let e=(o,a)=>a.length?r`<h3>${o}</h3>
            ${N(a,st,d=>this.item(d,t))}`:h,s=this.board.holiday?"Day off!":t.finished?"All done for today!":"Nothing to do today";return r`
      ${t.thanks.slice(-2).map(o=>r`<p class="praise"><strong>${o.words}</strong> for: ${o.name}</p>`)}
      ${t.todo.length?e("To do",t.todo):r`<h3 class="rest">${s}</h3>`}
      ${e("Can do early",t.early)} ${e("If you'd like to",t.bonus)}
      ${t.done.length?r`<h3>Done</h3>
              ${N(t.done,o=>o.turn_id,o=>r`<div class="item ok">
                    <p><strong>✓ ${o.name}</strong></p>
                    <span
                      >${o.state==="waiting"?"a parent will check":`+${o.points}`}</span
                    >
                  </div>`)}`:h}
    `}about(t,e=""){let s=Ct(t,this.board.today);return r`<p>
      <strong
        >${t.icon?r`<ha-icon .icon=${t.icon}></ha-icon>`:h}${t.name}</strong
      >
      <small>${x(t.points)}${e}${s?` \xB7 ${s}`:""}</small>
      ${t.description?r`<small>${t.description}</small>`:h}
    </p>`}item(t,e){let s=t.doers.length?t.doers:[e.id],o=this.me.role==="kid"?[e.id]:s;return r`<div class="item">
      ${this.about(t)}
      <button
        ?disabled=${this.busy.has("done")}
        aria-label="${t.name}: done by ${e.name}"
        @click=${()=>this.done(t,o,s)}
      >
        Done
      </button>
      ${t.timing==="redo"?r`<p class="almost">Almost there! ${t.note??"Have another look."}</p>`:h}
    </div>`}grabs(t){let e=a=>t.filter(d=>a.includes(d.id)),s=this.board.up_for_grabs.filter(a=>e(a.kids).length),o=this.board.can_join.map(a=>({turn:a,left:e(a.could_join)})).filter(({left:a})=>a.length);return r`<section class="col sun" aria-label="Up for grabs">
      <div class="head">
        <h2>Up for grabs</h2>
        <p>
          Anyone can do these.${this.me.role==="kid"?"":" Click your name when it's done."}
        </p>
      </div>
      <div class="list">
        ${s.length||o.length?h:r`<h3 class="rest">Nothing right now</h3>`}
        ${N(s,st,a=>this.grab(a,e(a.kids)))}
        ${o.length?r`<h3>Did you help too?</h3>
                ${o.map(({turn:a,left:d})=>r`<div class="item">
                      <p>
                        <strong>${a.name}</strong>
                        <small>done by ${j(this.board,a.kids)}</small>
                      </p>
                      <div class="names">
                        ${d.map(l=>this.name(l,`${a.name}: ${l.name} helped`,()=>this.join(a,l)))}
                      </div>
                    </div>`)}`:h}
      </div>
    </section>`}join(t,e){let{chore_id:s,period:o,slot:a}=t;this.act("done",{chore_id:s,period:o,slot:a,kids:[e.id]},`Thanks for helping, ${e.name}! +${t.points} once a parent has seen it`)}name(t,e,s,o){return r`<button
      class="pick ${J(this.board,t)}"
      ?disabled=${this.busy.has("done")}
      aria-label=${e}
      aria-pressed=${o??h}
      @click=${s}
    >
      ${o?"\u2713 ":""}${this.me.role==="kid"?"I did it":t.name}
    </button>`}grab(t,e){let s=t.who==="together"&&this.me.role!=="kid",o=this.picked[st(t)]??[];return r`<div class="item">
      ${this.about(t,t.who==="together"?" each, do it together":"")}
      <div class="names">
        ${e.map(a=>s?this.name(a,`${t.name}: ${a.name}`,()=>this.pick(t,a.id),o.includes(a.id)):this.name(a,`${t.name}: ${a.name} did it`,()=>this.done(t,[a.id])))}
        ${s&&o.length?r`<button
                class="now"
                ?disabled=${this.busy.has("done")}
                @click=${()=>this.done(t,o)}
              >
                Done${o.length>1?" together":""}
              </button>`:h}
      </div>
    </div>`}rewards(t){return this.board.rewards.length?N(this.board.rewards,e=>e.id,e=>{let{state:s,why:o}=t.rewards[e.id],a=t.goal?.id===e.id,d=u=>`${e.name}: ${u}, ${t.name}`,l=s==="ready"?r`<button
                ?disabled=${this.busy.has("ask")}
                aria-label=${d("get this")}
                @click=${()=>this.ask(e.id,e.name,e.cost,t)}
              >
                Get this
              </button>`:s==="asked"?r`<span>Asked a parent</span>`:a?r`<span>Saving for this</span>`:s==="short"?r`<button
                      class="pick"
                      ?disabled=${this.busy.has("set_goal")}
                      aria-label=${d("save for this")}
                      @click=${()=>this.act("set_goal",{kid:t.id,reward_id:e.id},`${t.name} is saving for ${e.name}`)}
                    >
                      Save for this
                    </button>`:h,p=e.cost-t.points,$=s==="short"?`${p} to go`:["gone","resting"].includes(s)?o:"";return r`<div class="item ${s==="ready"?"ready":""}">
          <p>
            <strong
              >${e.icon?r`<ha-icon .icon=${e.icon}></ha-icon>`:h}${e.name}</strong
            >
            <small>${x(e.cost)}${$?` \xB7 ${$}`:""}</small>
            ${e.description?r`<small>${e.description}</small>`:h}
          </p>
          ${l}
        </div>`}):r`<h3 class="rest">No rewards yet</h3>`}ask(t,e,s,o){this.act("ask",{reward_id:t,kid:o.id},`${e} for ${it(this.board,o.id)}!`,{then:()=>this.board.kids.find(d=>d.id===o.id)?.rewards[t]?.state==="asked"?`You earned it, ${o.name}! ${x(s)} set aside until a parent says yes`:null})}};U.styles=[R,M`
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
    `],c([b({attribute:!1})],U.prototype,"board",2),c([b({attribute:!1})],U.prototype,"me",2),c([b({attribute:!1})],U.prototype,"act",2),c([b({attribute:!1})],U.prototype,"busy",2),c([b()],U.prototype,"tab",2),c([g()],U.prototype,"picked",2),U=c([D("chorecontrol-wall")],U);var Xe=["today","chores","rewards","family","wall","wall-rewards"],ti=["chores","rewards","family"],ei=12e3,ii=9e4;(async()=>{let n=new URL("lexend.woff2",import.meta.url).href,i=new FontFace("ChoreControl",`url("${n}")`,{weight:"100 900"});document.fonts.add(await i.load())})().catch(()=>{});var S=class extends k{constructor(){super(...arguments);this.narrow=!1;this.status="starting";this.board=null;this.me=null;this.house=null;this.busy=new Set;this.toast=null;this.party=0;this.dark=!1;this.noSidebar=!1;this.asking=0;this.awake=()=>{clearTimeout(this.idle),this.idle=window.setTimeout(()=>{this.me?.role==="screen"&&(this.view!=="chores"&&this.go("chores",!0),this.renderRoot.querySelector("chorecontrol-wall")?.rest(),this.scrollTo({top:0}))},ii)};this.read=(t,e={})=>this._hass.connection.sendMessagePromise({type:`chorecontrol/${t}`,...e});this.act=async(t,e,s,o)=>{if(this.busy.has(t))return!1;this.busy=new Set([...this.busy,t]);try{let a=await this.read(t,e);return this.setup&&await this.fetch(),await this.updateComplete,this.tell({words:o?.then?.()??s,undo:typeof a=="object"?a?.action:void 0,offer:o?.offer?.map(({label:d,run:l})=>({label:d,run:()=>l(a)}))}),!0}catch(a){let l=typeof a?.code=="string"&&"message"in a;return this.tell({words:l?a.message:"That didn't go through. Check it, and try again."}),!1}finally{this.busy=new Set([...this.busy].filter(a=>a!==t))}};this.fade=()=>{clearTimeout(this.hide),this.hide=window.setTimeout(()=>this.toast=null,ei)};this.celebrate=()=>{this.party++}}set hass(t){let e=t.connection!==this._hass?.connection;this._hass=t,this.dark=!!t.themes?.darkMode,this.noSidebar=t.dockedSidebar==="always_hidden",e&&this.isConnected&&this.listen()}connectedCallback(){super.connectedCallback(),this._hass&&this.listen(),this.addEventListener("pointerdown",this.awake),this.addEventListener("keydown",this.awake),this.awake()}disconnectedCallback(){super.disconnectedCallback(),this.live?.close(),this.live=void 0,clearTimeout(this.hide),clearTimeout(this.idle),this.removeEventListener("pointerdown",this.awake),this.removeEventListener("keydown",this.awake)}listen(){this.live?.close(),this.live=new Tt(this._hass.connection,(t,e)=>{this.status=t,e?.board&&(this.board=e.board,this.me=e.me,this.setup&&this.fetch()),t==="stranger"&&(this.board=this.me=null)})}get view(){let t=this.path[0];return this.me?.role==="parent"?Xe.includes(t)?t:"today":t==="rewards"?"rewards":"chores"}get path(){return(this.route?.path??"").split("/").filter(Boolean)}get setup(){return this.me?.role==="parent"&&ti.includes(this.view)}go(t,e=this.me?.role!=="parent"){let s=`${this.route?.prefix??"/chorecontrol"}/${t}`;e?history.replaceState(null,"",s):history.pushState(null,"",s),window.dispatchEvent(new CustomEvent("location-changed",{detail:{replace:e}})),this.scrollTo({top:0})}willUpdate(t){t.has("route")&&this.setup&&!this.house&&this.fetch()}async fetch(){let t=++this.asking;try{let e=await this.read("household");t===this.asking&&(this.house=e)}catch{}}tell(t){this.toast=t,this.fade()}undo(t){this.act("undo",{action_id:t},"Undone").then(e=>{e&&this.tell({words:"Undone"})})}render(){return r`<div
      class="all"
      style="color-scheme:${this.dark?"dark":"light"}"
      @go=${t=>this.go(t.detail.path,t.detail.replace)}
    >
      ${this.header()} ${this.body()}
      ${this.party&&!matchMedia("(prefers-reduced-motion: reduce)").matches?r`<div class="party p${this.party%2}" aria-hidden="true">
              ${Array.from({length:14},(t,e)=>r`<i style="--i:${e}">★</i>`)}
            </div>`:h}
      <div
        class="toast"
        role="status"
        @pointerenter=${()=>clearTimeout(this.hide)}
        @pointerleave=${this.fade}
      >
        ${this.toast?r`<div>
                <span>${this.toast.words}</span>
                ${this.toast.offer?.map(({label:t,run:e})=>r`<button @click=${e}>${t}</button>`)}
                ${this.toast.undo?r`<button class="undo" @click=${()=>this.undo(this.toast.undo)}>
                        Undo
                      </button>`:h}
              </div>`:h}
      </div>
    </div>`}header(){let t=this.me?.role==="parent",e=(this.board?.chores_to_check?.length??0)+(this.board?.rewards_to_ok?.length??0),s=this.view==="wall"||this.view==="wall-rewards",o=(a,d)=>r`<button
        aria-current=${this.view===a?"page":h}
        @click=${()=>this.go(a)}
      >
        ${d}
      </button>`;return r`<header>
      ${this.narrow||this.noSidebar?r`<button
              class="menu"
              aria-label="Menu"
              @click=${()=>this.dispatchEvent(new CustomEvent("hass-toggle-menu",{bubbles:!0,composed:!0}))}
            >
              <svg viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18" /></svg>
            </button>`:h}
      <h1>
        ${this.board?C(this.board.today,{weekday:"long",day:"numeric",month:"long"}):"Chores"}
      </h1>
      ${this.board?r`<nav aria-label="Screens">
              ${t?o("today",e?`Today (${e})`:"Today"):h}
              ${s?[o("wall","Wall"),o("wall-rewards","Wall rewards")]:[o("chores","Chores"),o("rewards","Rewards")]}
              ${t&&!s?o("family","Family"):h}
            </nav>`:h}
      ${this.status==="offline"?r`<p class="lost" role="alert">
              Not connected. Trying again…${this.board?" This may be out of date.":""}
            </p>`:h}
    </header>`}body(){if(this.status==="stranger")return r`<div class="note">
        <h2>This login isn't in the family yet</h2>
        <p>
          Ask a parent to open <b>Settings &gt; Devices &amp; services &gt; ChoreControl</b> and add
          it, as a person or as a shared screen. This page will notice.
        </p>
      </div>`;let{board:t,me:e}=this;if(!t||!e)return r`<div class="note"><p>One moment…</p></div>`;if(this.setup)return r`<main ?inert=${this.status!=="online"}>${this.manage(t,e)}</main>`;let s=this.view==="today"?r`<chorecontrol-today
            .board=${t}
            .act=${this.act}
            .busy=${this.busy}
          ></chorecontrol-today>`:r`<chorecontrol-wall
            .board=${t}
            .me=${e}
            .act=${this.act}
            .busy=${this.busy}
            .tab=${this.view.endsWith("rewards")?"rewards":"chores"}
            @celebrate=${this.celebrate}
          ></chorecontrol-wall>`;return r`<main ?inert=${this.status!=="online"}>${s}</main>`}manage(t,e){let{house:s,act:o,read:a,busy:d}=this;if(!s)return r`<div class="note"><p>One moment…</p></div>`;let l=this.path[1]??"";return this.view==="chores"?r`<chorecontrol-chores
        .board=${t}
        .house=${s}
        .act=${o}
        .read=${a}
        .busy=${d}
        .open=${l}
      ></chorecontrol-chores>`:this.view==="rewards"?r`<chorecontrol-rewards
        .house=${s}
        .act=${o}
        .busy=${d}
        .open=${l}
      ></chorecontrol-rewards>`:r`<chorecontrol-family
      .board=${t}
      .house=${s}
      .me=${e}
      .act=${o}
      .read=${a}
      .busy=${d}
    ></chorecontrol-family>`}};S.styles=[R,M`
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
      @media (max-width: 480px) {
        nav {
          flex: 1 1 100%;
        }
        nav button {
          flex: 1 1 auto;
          padding: 6px 4px;
          font-size: 15px;
        }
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
    `],c([b({type:Boolean})],S.prototype,"narrow",2),c([b({attribute:!1})],S.prototype,"route",2),c([g()],S.prototype,"status",2),c([g()],S.prototype,"board",2),c([g()],S.prototype,"me",2),c([g()],S.prototype,"house",2),c([g()],S.prototype,"busy",2),c([g()],S.prototype,"toast",2),c([g()],S.prototype,"party",2),c([g()],S.prototype,"dark",2),c([g()],S.prototype,"noSidebar",2),S=c([D("chorecontrol-panel")],S);export{S as Panel};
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
