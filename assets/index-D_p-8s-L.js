(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))i(s);new MutationObserver(s=>{for(const r of s)if(r.type==="childList")for(const a of r.addedNodes)a.tagName==="LINK"&&a.rel==="modulepreload"&&i(a)}).observe(document,{childList:!0,subtree:!0});function n(s){const r={};return s.integrity&&(r.integrity=s.integrity),s.referrerPolicy&&(r.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?r.credentials="include":s.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function i(s){if(s.ep)return;s.ep=!0;const r=n(s);fetch(s.href,r)}})();const vg=.35,Di=.35,xg=.6,Xo=300,Rh=2400,Sg=1500,Ch=.01,Lh=.16,Ph=.012,Dh=.12,Uh=4,Mg=110,Eg=220,yg=329.6276,Tg=55,Ag=[{baseFreq:Mg,level:.09,lfoRate:.058,transpose:!1},{baseFreq:Eg,level:.055,lfoRate:.061,transpose:!1},{baseFreq:yg,level:.04,lfoRate:.066,transpose:!0}];function br(e,t,n){return Number.isFinite(e)?Math.min(n,Math.max(t,e)):t}function ia(e){return br(e,0,1)}function bg(e){const t=e.sampleRate,n=Math.floor(t*4),i=Math.floor(t*.25),s=new Float32Array(n+i);let r=0,a=0,o=0,c=0;for(let f=0;f<s.length;f++){const m=Math.random()*2-1;r=.99765*r+m*.099046,a=.963*a+m*.2965164,o=.57*o+m*1.0526913;const g=r+a+o+m*.1848;s[f]=g;const _=Math.abs(g);_>c&&(c=_)}const l=c>0?.8/c:1,h=e.createBuffer(1,n,t),d=h.getChannelData(0);for(let f=0;f<n;f++)if(f<i){const m=f/i;d[f]=(s[f]*m+s[n+f]*(1-m))*l}else d[f]=s[f]*l;return h}class wg{ctx=null;master=null;lowpass=null;sub=null;noise=null;voices=[];volume=.25;muted=!1;enabled=!0;disposed=!1;params={openness:.5,speed:0,activity:0,breath:.5,modeIndex:0};async init(){if(!this.disposed){if(!this.ctx)try{this.build()}catch{return}await this.resume()}}resume(){const t=this.ctx;return!t||this.disposed||t.state==="running"?Promise.resolve():t.resume().catch(()=>{})}setVolume(t){this.volume=br(t,0,vg),this.applyGain()}setMuted(t){this.muted=t,this.applyGain()}toggleMuted(){return this.setMuted(!this.muted),this.muted}setEnabled(t){this.enabled=t,this.applyGain()}update(t){this.disposed||(this.params={openness:ia(t.openness),speed:ia(t.speed),activity:ia(t.activity),breath:ia(t.breath),modeIndex:Number.isFinite(t.modeIndex)?Math.round(t.modeIndex):0},this.applyParams())}dispose(){if(this.disposed)return;this.disposed=!0;const t=this.ctx,n=this.master;if(!t||!n){this.teardown();return}const i=t.currentTime;n.gain.cancelScheduledValues(i),n.gain.setTargetAtTime(0,i,Di),window.setTimeout(()=>this.teardown(),2e3)}build(){const t=new AudioContext({latencyHint:"playback"});this.ctx=t;const n=t.createGain();n.gain.value=0;const i=t.createDynamicsCompressor();i.threshold.value=-18,i.knee.value=10,i.ratio.value=4,i.attack.value=.02,i.release.value=.25;const s=t.createBiquadFilter();s.type="lowpass",s.frequency.value=this.cutoff(),s.Q.value=.7,s.connect(n),n.connect(i),i.connect(t.destination),this.master=n,this.lowpass=s,this.voices=Ag.map(h=>{const d=t.createOscillator();d.type="sine",d.frequency.value=h.transpose?h.baseFreq*Math.pow(2,this.semitones()/12):h.baseFreq;const f=t.createGain();f.gain.value=h.level;const m=t.createOscillator();m.type="sine",m.frequency.value=h.lfoRate;const g=t.createGain();return g.gain.value=Uh,m.connect(g),g.connect(d.detune),d.connect(f),f.connect(s),d.start(),m.start(),{osc:d,lfo:m,depth:g,baseFreq:h.baseFreq,lfoRate:h.lfoRate,transpose:h.transpose}});const r=t.createOscillator();r.type="sine",r.frequency.value=Tg;const a=t.createGain();a.gain.value=Ph+Dh*this.params.breath,r.connect(a),a.connect(s),r.start(),this.sub={osc:r,gain:a};const o=t.createBufferSource();o.buffer=bg(t),o.loop=!0;const c=t.createBiquadFilter();c.type="bandpass",c.frequency.value=this.bandCenter(Math.pow(2,this.semitones()/12)),c.Q.value=.8;const l=t.createGain();l.gain.value=Ch+Lh*this.params.activity,o.connect(c),c.connect(l),l.connect(s),o.start(),this.noise={source:o,bandpass:c,gain:l},this.applyParams(),this.applyGain()}semitones(){return br((this.params.modeIndex-1)*5,-5,5)}cutoff(){const{openness:t,breath:n}=this.params,i=Xo*Math.pow(Rh/Xo,t),s=.92+.16*n;return br(i*s,Xo,Rh)}bandCenter(t){return br(Sg*t*(.85+.35*this.params.activity),300,5e3)}applyParams(){const t=this.ctx,n=this.lowpass,i=this.sub,s=this.noise;if(!t||!n||!i||!s)return;const r=t.currentTime,a=this.params,o=Math.pow(2,this.semitones()/12);n.frequency.setTargetAtTime(this.cutoff(),r,Di),s.gain.gain.setTargetAtTime(Ch+Lh*a.activity,r,Di),s.bandpass.frequency.setTargetAtTime(this.bandCenter(o),r,Di),i.gain.gain.setTargetAtTime(Ph+Dh*a.breath,r,Di);const c=Uh*(1+.75*a.activity),l=.85+.5*a.speed;for(const h of this.voices)h.depth.gain.setTargetAtTime(c,r,Di),h.lfo.frequency.setTargetAtTime(h.lfoRate*l,r,Di),h.transpose&&h.osc.frequency.setTargetAtTime(h.baseFreq*o,r,xg)}applyGain(){const t=this.ctx,n=this.master;if(!t||!n)return;const i=this.enabled&&!this.muted?this.volume:0;n.gain.setTargetAtTime(i,t.currentTime,Di)}teardown(){const t=this.ctx;if(t){try{for(const n of this.voices)n.osc.stop(),n.lfo.stop();this.sub?.osc.stop(),this.noise?.source.stop()}catch{}this.master?.disconnect(),this.voices=[],this.sub=null,this.noise=null,this.master=null,this.lowpass=null,this.ctx=null,t.close().catch(()=>{})}}}const Rg=Math.PI*2,Ih=(e,t)=>1/(1+1/(Rg*e)/t);class Gn{minCutoff;beta;dCutoff;value=0;slope=0;raw=0;primed=!1;constructor(t={}){this.minCutoff=t.minCutoff??1.2,this.beta=t.beta??.35,this.dCutoff=t.dCutoff??1}filter(t,n){const i=n>0?n:.016666666666666666;if(!this.primed)return this.value=t,this.raw=t,this.slope=0,this.primed=!0,t;const s=(t-this.raw)/i;this.raw=t;const r=Ih(this.dCutoff,i);this.slope+=r*(s-this.slope);const a=this.minCutoff+this.beta*Math.abs(this.slope),o=Ih(a,i);return this.value+=o*(t-this.value),this.value}reset(t){if(this.slope=0,t===void 0){this.value=0,this.raw=0,this.primed=!1;return}this.value=t,this.raw=t,this.primed=!0}}const sa=21,ra=[0,5,9,13,17],Nh=0,Fh=9,Oh=4,Bh=8,Oc=[8,12,16,20],is=Oc.length,kh=Math.PI*2,Cg=.55,Lg=1.15,Pg=.15,Dg=.85,Ug=.35,Ig=1.7,Ng=.45,Fg=.85,Og=3.6,Bg=2.7,zh=2.2,Gh=.07,kg=.26,zg=16/9,Gg=.6,Hg=1.4,Hh=4.5,Vg=.05,Wg=.03,Xg=.35,qg=.6,Yg=.12,jg=.15,Kg=.1,ti=(e,t,n)=>e<t?t:e>n?n:e,xr=(e,t,n)=>{const i=ti((n-e)/(t-e),0,1);return i*i*(3-2*i)};class $g{sensitivity=1;sample={detected:!1,x:0,y:0,z:0,vx:0,vy:0,vz:0,speed:0,openness:.5,pinch:.5,spread:.5,stillness:1,handedness:"Unknown"};landmarkFilters=[];opennessFilter=new Gn({minCutoff:1.8,beta:.4});pinchFilter=new Gn({minCutoff:1.8,beta:.4});spreadFilter=new Gn({minCutoff:1.4,beta:.4});scaleFilter=new Gn({minCutoff:1,beta:.2});points=new Float64Array(sa*3);tipAngles=new Float64Array(is);prevX=0;prevY=0;prevZ=0;primed=!1;vx=0;vy=0;vz=0;stillness=1;constructor(t={}){t.sensitivity!==void 0&&this.setSensitivity(t.sensitivity);for(let n=0;n<sa*3;n++)this.landmarkFilters.push(new Gn({minCutoff:1.4,beta:.5}))}setSensitivity(t){this.sensitivity=ti(t,.5,2)}update(t,n,i){const s=n>0?Math.min(n,Kg):.016666666666666666,r=t&&t.length>0?t[0]:null;if(r===null||r.length<sa)return this.release(s);const a=!this.sample.detected,o=this.points;for(let et=0;et<sa;et++){const st=r[et],ut=et*3,At=this.landmarkFilters[ut],_t=this.landmarkFilters[ut+1],Lt=this.landmarkFilters[ut+2];a?(At.reset(st.x),_t.reset(st.y),Lt.reset(st.z),o[ut]=st.x,o[ut+1]=st.y,o[ut+2]=st.z):(o[ut]=At.filter(st.x,s),o[ut+1]=_t.filter(st.y,s),o[ut+2]=Lt.filter(st.z,s))}let c=0,l=0;for(let et=0;et<ra.length;et++){const st=ra[et]*3;c+=o[st],l+=o[st+1]}c/=ra.length,l/=ra.length;const h=o[Nh*3],d=o[Nh*3+1],f=o[Fh*3],m=o[Fh*3+1],g=Math.hypot(f-h,m-d);if(!(g>=1e-4))return this.release(s);a&&this.scaleFilter.reset(g);const _=this.scaleFilter.filter(g,s);let p=0;for(let et=0;et<is;et++){const st=Oc[et]*3;p+=Math.hypot(o[st]-c,o[st+1]-l)/g}const u=p/is,A=xr(Cg,Lg,u*this.sensitivity),E=this.opennessFilter.filter(A,s),T=o[Oh*3],L=o[Oh*3+1],w=o[Bh*3],b=o[Bh*3+1],Y=xr(Pg,Dg,Math.hypot(w-T,b-L)/g),x=this.pinchFilter.filter(Y,s),y=this.tipAngles;for(let et=0;et<is;et++){const st=Oc[et]*3;y[et]=Math.atan2(o[st+1]-l,o[st]-c)}for(let et=1;et<is;et++){const st=y[et];let ut=et-1;for(;ut>=0&&y[ut]>st;)y[ut+1]=y[ut],ut--;y[ut+1]=st}let I=kh-(y[is-1]-y[0]);for(let et=1;et<is;et++){const st=y[et]-y[et-1];st>I&&(I=st)}const z=kh-I,j=xr(Ug,Ig,z)*xr(Ng,Fg,u),R=this.spreadFilter.filter(j,s),D=i>0&&Number.isFinite(i)?ti(i/zg,Gg,Hg):1,k=(.5-c)*2*Og*D,W=(.5-l)*2*Bg,G=ti((_-Gh)/(kg-Gh),0,1),X=zh-2*zh*G,q=this.primed?(k-this.prevX)/s:0,$=this.primed?(W-this.prevY)/s:0,it=this.primed?(X-this.prevZ)/s:0,H=1-Math.exp(-s/Vg);this.vx+=H*(q-this.vx),this.vy+=H*($-this.vy),this.vz+=H*(it-this.vz),this.prevX=k,this.prevY=W,this.prevZ=X,this.primed=!0;const K=ti(Math.hypot(this.vx,this.vy,this.vz)/Hh,0,1);this.smoothStillness(K,s);const Q=this.sample;return Q.detected=!0,Q.x=k,Q.y=W,Q.z=X,Q.vx=this.vx,Q.vy=this.vy,Q.vz=this.vz,Q.speed=K,Q.openness=ti(E,0,1),Q.pinch=ti(x,0,1),Q.spread=ti(R,0,1),Q.stillness=this.stillness,Q.handedness="Unknown",Q}release(t){const n=this.sample;n.detected=!1;const i=1-Math.exp(-t/jg);this.vx-=this.vx*i,this.vy-=this.vy*i,this.vz-=this.vz*i,n.vx=this.vx,n.vy=this.vy,n.vz=this.vz;const s=ti(Math.hypot(this.vx,this.vy,this.vz)/Hh,0,1);return n.speed=s,this.smoothStillness(s,t),n.stillness=this.stillness,this.primed=!1,n}smoothStillness(t,n){const i=1-xr(Wg,Xg,t),s=i>this.stillness?qg:Yg;this.stillness+=(i-this.stillness)*(1-Math.exp(-n/s)),this.stillness=ti(this.stillness,0,1)}}var Gr=typeof self<"u"?self:{};function Rf(e){t:{for(var t=["CLOSURE_FLAGS"],n=Gr,i=0;i<t.length;i++)if((n=n[t[i]])==null){t=null;break t}t=n}return(e=t&&t[e])!=null&&e}function ss(){throw Error("Invalid UTF8")}function Vh(e,t){return t=String.fromCharCode.apply(null,t),e==null?t:e+t}let aa,qo;const Zg=typeof TextDecoder<"u";let Jg;const Qg=typeof TextEncoder<"u";function Cf(e){if(Qg)e=(Jg||=new TextEncoder).encode(e);else{let n=0;const i=new Uint8Array(3*e.length);for(let s=0;s<e.length;s++){var t=e.charCodeAt(s);if(128>t)i[n++]=t;else{if(2048>t)i[n++]=t>>6|192;else{if(55296<=t&&57343>=t){if(56319>=t&&s<e.length){const r=e.charCodeAt(++s);if(56320<=r&&57343>=r){t=1024*(t-55296)+r-56320+65536,i[n++]=t>>18|240,i[n++]=t>>12&63|128,i[n++]=t>>6&63|128,i[n++]=63&t|128;continue}s--}t=65533}i[n++]=t>>12|224,i[n++]=t>>6&63|128}i[n++]=63&t|128}}e=n===i.length?i:i.subarray(0,n)}return e}var Fr,Lf=Rf(610401301),t0=Rf(188588736);const Wh=Gr.navigator;function Bc(e){return!!Lf&&!!Fr&&Fr.brands.some(({brand:t})=>t&&t.indexOf(e)!=-1)}function Rn(e){var t;return(t=Gr.navigator)&&(t=t.userAgent)||(t=""),t.indexOf(e)!=-1}function zi(){return!!Lf&&!!Fr&&0<Fr.brands.length}function Yo(){return zi()?Bc("Chromium"):(Rn("Chrome")||Rn("CriOS"))&&!(!zi()&&Rn("Edge"))||Rn("Silk")}function _l(e){return _l[" "](e),e}Fr=Wh&&Wh.userAgentData||null,_l[" "]=function(){};var e0=!zi()&&(Rn("Trident")||Rn("MSIE"));!Rn("Android")||Yo(),Yo(),Rn("Safari")&&(Yo()||!zi()&&Rn("Coast")||!zi()&&Rn("Opera")||!zi()&&Rn("Edge")||(zi()?Bc("Microsoft Edge"):Rn("Edg/"))||zi()&&Bc("Opera"));var Pf={},wr=null;function n0(e){var t=e.length,n=3*t/4;n%3?n=Math.floor(n):"=.".indexOf(e[t-1])!=-1&&(n="=.".indexOf(e[t-2])!=-1?n-2:n-1);var i=new Uint8Array(n),s=0;return function(r,a){function o(m){for(;c<r.length;){var g=r.charAt(c++),_=wr[g];if(_!=null)return _;if(!/^[\s\xa0]*$/.test(g))throw Error("Unknown base64 encoding at char: "+g)}return m}Df();for(var c=0;;){var l=o(-1),h=o(0),d=o(64),f=o(64);if(f===64&&l===-1)break;a(l<<2|h>>4),d!=64&&(a(h<<4&240|d>>2),f!=64&&a(d<<6&192|f))}}(e,function(r){i[s++]=r}),s!==n?i.subarray(0,s):i}function Df(){if(!wr){wr={};for(var e="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789".split(""),t=["+/=","+/","-_=","-_.","-_"],n=0;5>n;n++){var i=e.concat(t[n].split(""));Pf[n]=i;for(var s=0;s<i.length;s++){var r=i[s];wr[r]===void 0&&(wr[r]=s)}}}}var Uf=typeof Uint8Array<"u",If=!e0&&typeof btoa=="function";function Xh(e){if(!If){var t;t===void 0&&(t=0),Df(),t=Pf[t];var n=Array(Math.floor(e.length/3)),i=t[64]||"";let c=0,l=0;for(;c<e.length-2;c+=3){var s=e[c],r=e[c+1],a=e[c+2],o=t[s>>2];s=t[(3&s)<<4|r>>4],r=t[(15&r)<<2|a>>6],a=t[63&a],n[l++]=o+s+r+a}switch(o=0,a=i,e.length-c){case 2:a=t[(15&(o=e[c+1]))<<2]||i;case 1:e=e[c],n[l]=t[e>>2]+t[(3&e)<<4|o>>4]+a+i}return n.join("")}for(t="",n=0,i=e.length-10240;n<i;)t+=String.fromCharCode.apply(null,e.subarray(n,n+=10240));return t+=String.fromCharCode.apply(null,n?e.subarray(n):e),btoa(t)}const qh=/[-_.]/g,i0={"-":"+",_:"/",".":"="};function s0(e){return i0[e]||""}function Nf(e){if(!If)return n0(e);qh.test(e)&&(e=e.replace(qh,s0)),e=atob(e);const t=new Uint8Array(e.length);for(let n=0;n<e.length;n++)t[n]=e.charCodeAt(n);return t}function Hr(e){return Uf&&e!=null&&e instanceof Uint8Array}let r0;function uo(){return r0||=new Uint8Array(0)}var $s={};let a0;function Ff(e){if(e!==$s)throw Error("illegal external caller")}function Ts(){return a0||=new Ai(null,$s)}function vl(e){Ff($s);var t=e.g;return(t=t==null||Hr(t)?t:typeof t=="string"?Nf(t):null)==null?t:e.g=t}var Ai=class{constructor(e,t){if(Ff(t),this.g=e,e!=null&&e.length===0)throw Error("ByteString should be constructed with non-empty values")}h(){const e=vl(this);return e?new Uint8Array(e):uo()}};function Of(e,t){return Error(`Invalid wire type: ${e} (at position ${t})`)}function xl(){return Error("Failed to read varint, encoding is invalid.")}function Bf(e,t){return Error(`Tried to read past the end of the data ${t} > ${e}`)}function Sl(e){if(typeof e=="string")return{buffer:Nf(e),P:!1};if(Array.isArray(e))return{buffer:new Uint8Array(e),P:!1};if(e.constructor===Uint8Array)return{buffer:e,P:!1};if(e.constructor===ArrayBuffer)return{buffer:new Uint8Array(e),P:!1};if(e.constructor===Ai)return{buffer:vl(e)||uo(),P:!0};if(e instanceof Uint8Array)return{buffer:new Uint8Array(e.buffer,e.byteOffset,e.byteLength),P:!1};throw Error("Type not convertible to a Uint8Array, expected a Uint8Array, an ArrayBuffer, a base64 encoded string, a ByteString or an Array of numbers")}function Ml(){return typeof BigInt=="function"}const o0=typeof Uint8Array.prototype.slice=="function";let kf,he=0,Ce=0;function ms(e){const t=0>e;let n=(e=Math.abs(e))>>>0;if(e=Math.floor((e-n)/4294967296),t){const[i,s]=Tl(n,e);e=s,n=i}he=n>>>0,Ce=e>>>0}function El(e){const t=kf||=new DataView(new ArrayBuffer(8));t.setFloat32(0,+e,!0),Ce=0,he=t.getUint32(0,!0)}function kc(e,t){return 4294967296*t+(e>>>0)}function yl(e,t){const n=2147483648&t;return n&&(t=~t>>>0,(e=1+~e>>>0)==0&&(t=t+1>>>0)),e=kc(e,t),n?-e:e}function ja(e,t){if(e>>>=0,2097151>=(t>>>=0))var n=""+(4294967296*t+e);else Ml()?n=""+(BigInt(t)<<BigInt(32)|BigInt(e)):(e=(16777215&e)+6777216*(n=16777215&(e>>>24|t<<8))+6710656*(t=t>>16&65535),n+=8147497*t,t*=2,1e7<=e&&(n+=Math.floor(e/1e7),e%=1e7),1e7<=n&&(t+=Math.floor(n/1e7),n%=1e7),n=t+Yh(n)+Yh(e));return n}function Yh(e){return e=String(e),"0000000".slice(e.length)+e}function zf(){var e=he,t=Ce;if(2147483648&t)if(Ml())e=""+(BigInt(0|t)<<BigInt(32)|BigInt(e>>>0));else{const[n,i]=Tl(e,t);e="-"+ja(n,i)}else e=ja(e,t);return e}function fo(e){if(16>e.length)ms(Number(e));else if(Ml())e=BigInt(e),he=Number(e&BigInt(4294967295))>>>0,Ce=Number(e>>BigInt(32)&BigInt(4294967295));else{const t=+(e[0]==="-");Ce=he=0;const n=e.length;for(let i=t,s=(n-t)%6+t;s<=n;i=s,s+=6){const r=Number(e.slice(i,s));Ce*=1e6,he=1e6*he+r,4294967296<=he&&(Ce+=Math.trunc(he/4294967296),Ce>>>=0,he>>>=0)}if(t){const[i,s]=Tl(he,Ce);he=i,Ce=s}}}function Tl(e,t){return t=~t,e?e=1+~e:t+=1,[e,t]}function Al(e,t){let n,i=0,s=0,r=0;const a=e.h;let o=e.g;do n=a[o++],i|=(127&n)<<r,r+=7;while(32>r&&128&n);for(32<r&&(s|=(127&n)>>4),r=3;32>r&&128&n;r+=7)n=a[o++],s|=(127&n)<<r;if(gs(e,o),128>n)return t(i>>>0,s>>>0);throw xl()}function bl(e){let t=0,n=e.g;const i=n+10,s=e.h;for(;n<i;){const r=s[n++];if(t|=r,(128&r)==0)return gs(e,n),!!(127&t)}throw xl()}function Yi(e){const t=e.h;let n=e.g,i=t[n++],s=127&i;if(128&i&&(i=t[n++],s|=(127&i)<<7,128&i&&(i=t[n++],s|=(127&i)<<14,128&i&&(i=t[n++],s|=(127&i)<<21,128&i&&(i=t[n++],s|=i<<28,128&i&&128&t[n++]&&128&t[n++]&&128&t[n++]&&128&t[n++]&&128&t[n++])))))throw xl();return gs(e,n),s}function ji(e){return Yi(e)>>>0}function zc(e){var t=e.h;const n=e.g,i=t[n],s=t[n+1],r=t[n+2];return t=t[n+3],gs(e,e.g+4),(i<<0|s<<8|r<<16|t<<24)>>>0}function Gc(e){var t=zc(e);e=2*(t>>31)+1;const n=t>>>23&255;return t&=8388607,n==255?t?NaN:1/0*e:n==0?e*Math.pow(2,-149)*t:e*Math.pow(2,n-150)*(t+Math.pow(2,23))}function c0(e){return Yi(e)}function jo(e,t,{ca:n=!1}={}){e.ca=n,t&&(t=Sl(t),e.h=t.buffer,e.m=t.P,e.j=0,e.l=e.h.length,e.g=e.j)}function gs(e,t){if(e.g=t,t>e.l)throw Bf(e.l,t)}function Gf(e,t){if(0>t)throw Error(`Tried to read a negative byte length: ${t}`);const n=e.g,i=n+t;if(i>e.l)throw Bf(t,e.l-n);return e.g=i,n}function Hf(e,t){if(t==0)return Ts();var n=Gf(e,t);return e.ca&&e.m?n=e.h.subarray(n,n+t):(e=e.h,n=n===(t=n+t)?uo():o0?e.slice(n,t):new Uint8Array(e.subarray(n,t))),n.length==0?Ts():new Ai(n,$s)}var jh=[];function Vf(e){var t=e.g;if(t.g==t.l)return!1;e.l=e.g.g;var n=ji(e.g);if(t=n>>>3,!(0<=(n&=7)&&5>=n))throw Of(n,e.l);if(1>t)throw Error(`Invalid field number: ${t} (at position ${e.l})`);return e.m=t,e.h=n,!0}function ka(e){switch(e.h){case 0:e.h!=0?ka(e):bl(e.g);break;case 1:gs(e=e.g,e.g+8);break;case 2:if(e.h!=2)ka(e);else{var t=ji(e.g);gs(e=e.g,e.g+t)}break;case 5:gs(e=e.g,e.g+4);break;case 3:for(t=e.m;;){if(!Vf(e))throw Error("Unmatched start-group tag: stream EOF");if(e.h==4){if(e.m!=t)throw Error("Unmatched end-group tag");break}ka(e)}break;default:throw Of(e.h,e.l)}}function Vr(e,t,n){const i=e.g.l,s=ji(e.g),r=e.g.g+s;let a=r-i;if(0>=a&&(e.g.l=r,n(t,e,void 0,void 0,void 0),a=r-e.g.g),a)throw Error(`Message parsing ended unexpectedly. Expected to read ${s} bytes, instead read ${s-a} bytes, either the data ended unexpectedly or the message misreported its own length`);return e.g.g=r,e.g.l=i,t}function wl(e){var t=ji(e.g),n=Gf(e=e.g,t);if(e=e.h,Zg){var i,s=e;(i=qo)||(i=qo=new TextDecoder("utf-8",{fatal:!0})),t=n+t,s=n===0&&t===s.length?s:s.subarray(n,t);try{var r=i.decode(s)}catch(o){if(aa===void 0){try{i.decode(new Uint8Array([128]))}catch{}try{i.decode(new Uint8Array([97])),aa=!0}catch{aa=!1}}throw!aa&&(qo=void 0),o}}else{t=(r=n)+t,n=[];let o,c=null;for(;r<t;){var a=e[r++];128>a?n.push(a):224>a?r>=t?ss():(o=e[r++],194>a||(192&o)!=128?(r--,ss()):n.push((31&a)<<6|63&o)):240>a?r>=t-1?ss():(o=e[r++],(192&o)!=128||a===224&&160>o||a===237&&160<=o||(192&(i=e[r++]))!=128?(r--,ss()):n.push((15&a)<<12|(63&o)<<6|63&i)):244>=a?r>=t-2?ss():(o=e[r++],(192&o)!=128||o-144+(a<<28)>>30||(192&(i=e[r++]))!=128||(192&(s=e[r++]))!=128?(r--,ss()):(a=(7&a)<<18|(63&o)<<12|(63&i)<<6|63&s,a-=65536,n.push(55296+(a>>10&1023),56320+(1023&a)))):ss(),8192<=n.length&&(c=Vh(c,n),n.length=0)}r=Vh(c,n)}return r}function Wf(e){const t=ji(e.g);return Hf(e.g,t)}function po(e,t,n){var i=ji(e.g);for(i=e.g.g+i;e.g.g<i;)n.push(t(e.g))}var oa=[];function Kh(e){return e?/^\d+$/.test(e)?(fo(e),new $h(he,Ce)):null:l0||=new $h(0,0)}var $h=class{constructor(e,t){this.h=e>>>0,this.g=t>>>0}};let l0;function Zh(e){return e?/^-?\d+$/.test(e)?(fo(e),new Jh(he,Ce)):null:h0||=new Jh(0,0)}var Jh=class{constructor(e,t){this.h=e>>>0,this.g=t>>>0}};let h0;function Ka(e,t,n){for(;0<n||127<t;)e.g.push(127&t|128),t=(t>>>7|n<<25)>>>0,n>>>=7;e.g.push(t)}function Wr(e,t){for(;127<t;)e.g.push(127&t|128),t>>>=7;e.g.push(t)}function mo(e,t){if(0<=t)Wr(e,t);else{for(let n=0;9>n;n++)e.g.push(127&t|128),t>>=7;e.g.push(1)}}function Or(e,t){e.g.push(t>>>0&255),e.g.push(t>>>8&255),e.g.push(t>>>16&255),e.g.push(t>>>24&255)}function Zs(e,t){t.length!==0&&(e.l.push(t),e.h+=t.length)}function In(e,t,n){Wr(e.g,8*t+n)}function Rl(e,t){return In(e,t,2),t=e.g.end(),Zs(e,t),t.push(e.h),t}function Cl(e,t){var n=t.pop();for(n=e.h+e.g.length()-n;127<n;)t.push(127&n|128),n>>>=7,e.h++;t.push(n),e.h++}function go(e,t,n){In(e,t,2),Wr(e.g,n.length),Zs(e,e.g.end()),Zs(e,n)}function Hc(e,t,n,i){n!=null&&(t=Rl(e,t),i(n,e),Cl(e,t))}class lr{constructor(t,n,i,s){this.g=t,this.h=n,this.l=i,this.pa=s}}function vn(e){return Array.prototype.slice.call(e)}function Ll(e){return typeof Symbol=="function"&&typeof Symbol()=="symbol"?Symbol():e}var si=Ll(),Qh=Ll("0di"),Ko=Ll("2ex"),Pl=si?(e,t)=>{e[si]|=t}:(e,t)=>{e.g!==void 0?e.g|=t:Object.defineProperties(e,{g:{value:t,configurable:!0,writable:!0,enumerable:!1}})},$a=si?(e,t)=>{e[si]&=~t}:(e,t)=>{e.g!==void 0&&(e.g&=~t)};function qe(e,t,n){return n?e|t:e&~t}var Ee=si?e=>0|e[si]:e=>0|e.g,Kt=si?e=>e[si]:e=>e.g,Me=si?(e,t)=>(e[si]=t,e):(e,t)=>(e.g!==void 0?e.g=t:Object.defineProperties(e,{g:{value:t,configurable:!0,writable:!0,enumerable:!1}}),e);function hr(e){return Pl(e,34),e}function u0(e,t){Me(t,-14591&(0|e))}function Vc(e,t){Me(t,-14557&(34|e))}function Xf(e){return(e=e>>14&1023)===0?536870912:e}var Dl,Xr={},qf={};function tu(e){return!(!e||typeof e!="object"||e.Ja!==qf)}function Ul(e){return e!==null&&typeof e=="object"&&!Array.isArray(e)&&e.constructor===Object}function Il(e,t,n){if(e!=null){if(typeof e=="string")e=e?new Ai(e,$s):Ts();else if(e.constructor!==Ai)if(Hr(e))e=e.length?new Ai(n?e:new Uint8Array(e),$s):Ts();else{if(!t)throw Error();e=void 0}}return e}function Za(e,t,n){if(!Array.isArray(e)||e.length)return!1;const i=Ee(e);return!!(1&i)||!(!t||!(Array.isArray(t)?t.includes(n):t.has(n)))&&(Me(e,1|i),!0)}const eu=[];function ci(e){if(2&e)throw Error()}Me(eu,55),Dl=Object.freeze(eu);class Ja{constructor(t,n,i){this.l=0,this.g=t,this.h=n,this.m=i}next(){if(this.l<this.g.length){const t=this.g[this.l++];return{done:!1,value:this.h?this.h.call(this.m,t):t}}return{done:!0,value:void 0}}[Symbol.iterator](){return new Ja(this.g,this.h,this.m)}}let Vi,d0,f0;function Yf(e,t){(t=Vi?t[Vi]:void 0)&&(e[Vi]=vn(t))}function jf(e,t){e.__closure__error__context__984382||(e.__closure__error__context__984382={}),e.__closure__error__context__984382.severity=t}function p0(){const e=Error();jf(e,"incident"),function(t){Gr.setTimeout(()=>{throw t},0)}(e)}function Wc(e){return jf(e=Error(e),"warning"),e}function Qi(e){return e==null||typeof e=="number"?e:e==="NaN"||e==="Infinity"||e==="-Infinity"?Number(e):void 0}function Kf(e){return e==null||typeof e=="boolean"?e:typeof e=="number"?!!e:void 0}Object.freeze(new class{}),Object.freeze(new class{});const m0=/^-?([1-9][0-9]*|0)(\.[0-9]+)?$/;function _o(e){const t=typeof e;return t==="number"?Number.isFinite(e):t==="string"&&m0.test(e)}function ur(e){if(e==null)return e;if(typeof e=="string"){if(!e)return;e=+e}return typeof e=="number"&&Number.isFinite(e)?0|e:void 0}function g0(e){if(e==null)return e;if(typeof e=="string"){if(!e)return;e=+e}return typeof e=="number"&&Number.isFinite(e)?e>>>0:void 0}function nu(e){return e[0]!=="-"&&(20>e.length||e.length===20&&184467>Number(e.substring(0,6)))}function $f(e){return e[0]==="-"?20>e.length||e.length===20&&-922337<Number(e.substring(0,7)):19>e.length||e.length===19&&922337>Number(e.substring(0,6))}function Nl(e){return e=Math.trunc(e),Number.isSafeInteger(e)||(ms(e),e=yl(he,Ce)),e}function Fl(e){var t=Math.trunc(Number(e));return Number.isSafeInteger(t)?String(t):((t=e.indexOf("."))!==-1&&(e=e.substring(0,t)),$f(e)||(fo(e),e=zf()),e)}function Qa(e){return e==null?e:_o(e)?typeof e=="number"?Nl(e):Fl(e):void 0}function qr(e){if(typeof e!="string")throw Error();return e}function dr(e){if(e!=null&&typeof e!="string")throw Error();return e}function _s(e){return e==null||typeof e=="string"?e:void 0}function Ol(e,t,n,i){if(e!=null&&typeof e=="object"&&e.X===Xr)return e;if(!Array.isArray(e))return n?2&i?(e=t[Qh])?t=e:(hr((e=new t).s),t=t[Qh]=e):t=new t:t=void 0,t;let s=n=Ee(e);return s===0&&(s|=32&i),s|=2&i,s!==n&&Me(e,s),new t(e)}function _0(e,t,n){if(t){var i=!!i;if(!_o(t=e))throw Wc("int64");typeof t=="string"?i=Fl(t):i?(i=Math.trunc(t),Number.isSafeInteger(i)?i=String(i):$f(t=String(i))?i=t:(ms(i),i=zf())):i=Nl(t)}else i=Qa(e);return typeof(n=(e=i)==null?n?0:void 0:e)=="string"&&(i=+n,Number.isSafeInteger(i))?i:n}let to,Bl,v0;function eo(e){switch(typeof e){case"boolean":return Bl||=[0,void 0,!0];case"number":return 0<e?void 0:e===0?v0||=[0,void 0]:[-e,void 0];case"string":return[0,e];case"object":return e}}function vs(e,t){return Zf(e,t[0],t[1])}function Zf(e,t,n){if(e==null&&(e=to),to=void 0,e==null){var i=96;n?(e=[n],i|=512):e=[],t&&(i=-16760833&i|(1023&t)<<14)}else{if(!Array.isArray(e))throw Error("narr");if(2048&(i=Ee(e)))throw Error("farr");if(64&i)return e;if(i|=64,n&&(i|=512,n!==e[0]))throw Error("mid");t:{const s=(n=e).length;if(s){const r=s-1;if(Ul(n[r])){if(1024<=(t=r-(+!!(512&(i|=256))-1)))throw Error("pvtlmt");i=-16760833&i|(1023&t)<<14;break t}}if(t){if(1024<(t=Math.max(t,s-(+!!(512&i)-1))))throw Error("spvt");i=-16760833&i|(1023&t)<<14}}}return Me(e,i),e}const x0={};let S0=function(){try{return _l(new class extends Map{constructor(){super()}}),!1}catch{return!0}}();class $o{constructor(){this.g=new Map}get(t){return this.g.get(t)}set(t,n){return this.g.set(t,n),this.size=this.g.size,this}delete(t){return t=this.g.delete(t),this.size=this.g.size,t}clear(){this.g.clear(),this.size=this.g.size}has(t){return this.g.has(t)}entries(){return this.g.entries()}keys(){return this.g.keys()}values(){return this.g.values()}forEach(t,n){return this.g.forEach(t,n)}[Symbol.iterator](){return this.entries()}}const M0=S0?(Object.setPrototypeOf($o.prototype,Map.prototype),Object.defineProperties($o.prototype,{size:{value:0,configurable:!0,enumerable:!0,writable:!0}}),$o):class extends Map{constructor(){super()}};function iu(e){return e}function Zo(e){if(2&e.N)throw Error("Cannot mutate an immutable Map")}var Un=class extends M0{constructor(e,t,n=iu,i=iu){super();let s=Ee(e);s|=64,Me(e,s),this.N=s,this.U=t,this.S=n,this.Z=this.U?E0:i;for(let r=0;r<e.length;r++){const a=e[r],o=n(a[0],!1,!0);let c=a[1];t?c===void 0&&(c=null):c=i(a[1],!1,!0,void 0,void 0,s),super.set(o,c)}}oa(e=su){if(this.size!==0)return this.Y(e)}Y(e=su){const t=[],n=super.entries();for(var i;!(i=n.next()).done;)(i=i.value)[0]=e(i[0]),i[1]=e(i[1]),t.push(i);return t}clear(){Zo(this),super.clear()}delete(e){return Zo(this),super.delete(this.S(e,!0,!1))}entries(){var e=this.na();return new Ja(e,y0,this)}keys(){return this.Ia()}values(){var e=this.na();return new Ja(e,Un.prototype.get,this)}forEach(e,t){super.forEach((n,i)=>{e.call(t,this.get(i),i,this)})}set(e,t){return Zo(this),(e=this.S(e,!0,!1))==null?this:t==null?(super.delete(e),this):super.set(e,this.Z(t,!0,!0,this.U,!1,this.N))}Oa(e){const t=this.S(e[0],!1,!0);e=e[1],e=this.U?e===void 0?null:e:this.Z(e,!1,!0,void 0,!1,this.N),super.set(t,e)}has(e){return super.has(this.S(e,!1,!1))}get(e){e=this.S(e,!1,!1);const t=super.get(e);if(t!==void 0){var n=this.U;return n?((n=this.Z(t,!1,!0,n,this.ta,this.N))!==t&&super.set(e,n),n):t}}na(){return Array.from(super.keys())}Ia(){return super.keys()}[Symbol.iterator](){return this.entries()}};function E0(e,t,n,i,s,r){return e=Ol(e,i,n,r),s&&(e=xo(e)),e}function su(e){return e}function y0(e){return[e,this.get(e)]}let T0;function ru(){return T0||=new Un(hr([]),void 0,void 0,void 0,x0)}function kl(e,t,n,i,s){if(e!=null){if(Array.isArray(e))e=Za(e,void 0,0)?void 0:s&&2&Ee(e)?e:vo(e,t,n,i!==void 0,s);else if(Ul(e)){const r={};for(let a in e)r[a]=kl(e[a],t,n,i,s);e=r}else e=t(e,i);return e}}function vo(e,t,n,i,s){const r=i||n?Ee(e):0;i=i?!!(32&r):void 0;const a=vn(e);for(let o=0;o<a.length;o++)a[o]=kl(a[o],t,n,i,s);return n&&(Yf(a,e),n(r,a)),a}function A0(e){return kl(e,zl,void 0,void 0,!1)}function zl(e){return e.X===Xr?e.toJSON():e instanceof Un?e.oa(A0):function(t){switch(typeof t){case"number":return isFinite(t)?t:String(t);case"boolean":return t?1:0;case"object":if(t)if(Array.isArray(t)){if(Za(t,void 0,0))return}else{if(Hr(t))return Xh(t);if(t instanceof Ai){const n=t.g;return n==null?"":typeof n=="string"?n:t.g=Xh(n)}if(t instanceof Un)return t.oa()}}return t}(e)}function Xc(e,t,n=Vc){if(e!=null){if(Uf&&e instanceof Uint8Array)return t?e:new Uint8Array(e);if(Array.isArray(e)){var i=Ee(e);return 2&i||(t&&=i===0||!!(32&i)&&!(64&i||!(16&i)),e=t?Me(e,-12293&(34|i)):vo(e,Xc,4&i?Vc:n,!0,!0)),e}return e.X===Xr?(n=e.s,e=2&(i=Kt(n))?e:Gl(e,n,i,!0)):e instanceof Un&&!(2&e.N)&&(n=hr(e.Y(Xc)),e=new Un(n,e.U,e.S,e.Z)),e}}function Gl(e,t,n,i){return e=e.constructor,to=t=Jf(t,n,i),t=new e(t),to=void 0,t}function Jf(e,t,n){const i=n||2&t?Vc:u0,s=!!(32&t);return e=function(r,a,o){const c=vn(r);var l=c.length;const h=256&a?c[l-1]:void 0;for(l+=h?-1:0,a=512&a?1:0;a<l;a++)c[a]=o(c[a]);if(h){a=c[a]={};for(const d in h)a[d]=o(h[d])}return Yf(c,r),c}(e,t,r=>Xc(r,s,i)),Pl(e,32|(n?2:0)),e}function xo(e){const t=e.s,n=Kt(t);return 2&n?Gl(e,t,n,!1):e}function Qf(e,t,n,i){return!(4&t)||n!=null}function Ki(e,t){return li(e=e.s,Kt(e),t)}function au(e,t,n,i){if(!(0>(t=i+(+!!(512&t)-1))||t>=e.length||t>=n))return e[t]}function li(e,t,n,i){if(n===-1)return null;const s=Xf(t);if(!(n>=s)){var r=e.length;return i&&256&t&&(i=e[r-1][n])!=null?(au(e,t,s,n)&&Ko!=null&&(4<=(t=(e=f0??={})[Ko]||0)||(e[Ko]=t+1,p0())),i):au(e,t,s,n)}return 256&t?e[e.length-1][n]:void 0}function oe(e,t,n,i){const s=e.s;let r=Kt(s);return ci(r),ue(s,r,t,n,i),e}function ue(e,t,n,i,s){const r=Xf(t);if(n>=r||s){let a=t;if(256&t)s=e[e.length-1];else{if(i==null)return a;s=e[r+(+!!(512&t)-1)]={},a|=256}return s[n]=i,n<r&&(e[n+(+!!(512&t)-1)]=void 0),a!==t&&Me(e,a),a}return e[n+(+!!(512&t)-1)]=i,256&t&&n in(e=e[e.length-1])&&delete e[n],t}function fr(e,t,n,i,s){var r=2&t;let a=li(e,t,n,s);Array.isArray(a)||(a=Dl);const o=!(2&i);i=!(1&i);const c=!!(32&t);let l=Ee(a);return l!==0||!c||r||o?1&l||(l|=1,Me(a,l)):(l|=33,Me(a,l)),r?(e=!1,2&l||(hr(a),e=!!(4&l)),(i||e)&&Object.freeze(a)):(r=!!(2&l)||!!(2048&l),i&&r?(a=vn(a),i=1,c&&!o&&(i|=32),Me(a,i),ue(e,t,n,a,s)):o&&32&l&&!r&&$a(a,32)),a}function za(e,t){e=e.s;let n=Kt(e);const i=li(e,n,t),s=Qi(i);return s!=null&&s!==i&&ue(e,n,t,s),s}function tp(e){e=e.s;let t=Kt(e);const n=li(e,t,1),i=Il(n,!0,!!(34&t));return i!=null&&i!==n&&ue(e,t,1,i),i}function Xs(e,t,n){const i=e.s;let s=Kt(i);const r=2&s?1:2;let a=ep(i,s,t);var o=Ee(a);if(Qf(e,o,void 0)){(4&o||Object.isFrozen(a))&&(a=vn(a),o=As(o,s),s=ue(i,s,t,a));let c=e=0;for(;e<a.length;e++){const l=n(a[e]);l!=null&&(a[c++]=l)}c<e&&(a.length=c),o=qe(o=np(o,s),20,!0),o=qe(o,4096,!1),o=qe(o,8192,!1),Me(a,o),2&o&&Object.freeze(a)}return Lr(o)||(n=o,(o=(e=r===1||r===4&&!!(32&o))?qe(o,2,!0):Js(o,s,!1))!==n&&Me(a,o),e&&Object.freeze(a)),r===2&&Lr(o)&&(a=vn(a),o=Js(o=As(o,s),s,!1),Me(a,o),ue(i,s,t,a)),a}function ep(e,t,n){return e=li(e,t,n),Array.isArray(e)?e:Dl}function np(e,t){return e===0&&(e=As(e,t)),qe(e,1,!0)}function Lr(e){return!!(2&e)&&!!(4&e)||!!(2048&e)}function ip(e){e=vn(e);for(let t=0;t<e.length;t++){const n=e[t]=vn(e[t]);Array.isArray(n[1])&&(n[1]=hr(n[1]))}return e}function no(e,t,n){{const o=e.s;let c=Kt(o);if(ci(c),n==null)ue(o,c,t);else{var i,s=Ee(n),r=s,a=!!(2&s)||Object.isFrozen(n);if((i=!a)&&(i=!1),Qf(e,s))for(s=21,a&&(n=vn(n),r=0,s=Js(s=As(s,c),c,!0)),e=0;e<n.length;e++)n[e]=qr(n[e]);i&&(n=vn(n),r=0,s=Js(s=As(s,c),c,!0)),s!==r&&Me(n,s),ue(o,c,t,n)}}}function qc(e,t,n,i){e=e.s;let s=Kt(e);ci(s),ue(e,s,t,(i==="0"?Number(n)===0:n===i)?void 0:n)}function Yr(e,t,n,i){const s=Kt(e);ci(s),e=fr(e,s,t,2),i=n(i,!!(4&(t=Ee(e)))&&!!(4096&t)),e.push(i)}function b0(e){return e}function Jo(e,t){return Hl(e=e.s,Kt(e),Gp)===t?t:-1}function Hl(e,t,n){let i=0;for(let s=0;s<n.length;s++){const r=n[s];li(e,t,r)!=null&&(i!==0&&(t=ue(e,t,i)),i=r)}return i}function Vl(e,t,n,i){let s=Kt(e);ci(s);const r=li(e,s,n,i);let a;if(r!=null&&r.X===Xr)return(t=xo(r))!==r&&ue(e,s,n,t,i),t.s;if(Array.isArray(r)){const o=Ee(r);a=2&o?Jf(r,o,!1):r,a=vs(a,t)}else a=vs(void 0,t);return a!==r&&ue(e,s,n,a,i),a}function sp(e,t,n,i){e=e.s;let s=Kt(e);const r=li(e,s,n,i);return(t=Ol(r,t,!1,s))!==r&&t!=null&&ue(e,s,n,t,i),t}function Yt(e,t,n,i=!1){if((t=sp(e,t,n,i))==null)return t;e=e.s;let s=Kt(e);if(!(2&s)){const r=xo(t);r!==t&&ue(e,s,n,t=r,i)}return t}function rp(e,t,n,i,s,r){var a=2,o=!!(2&t);a=o?1:a,s=!!s,r&&=!o,o=ep(e,t,i);var c=Ee(o);const l=!!(4&c);if(!l){var h=o,d=t;const f=!!(2&(c=np(c,t)));f&&(d=qe(d,2,!0));let m=!f,g=!0,_=0,p=0;for(;_<h.length;_++){const u=Ol(h[_],n,!1,d);if(u instanceof n){if(!f){const A=!!(2&Ee(u.s));m&&=!A,g&&=A}h[p++]=u}}p<_&&(h.length=p),c=qe(c,4,!0),c=qe(c,16,g),c=qe(c,8,m),Me(h,c),f&&Object.freeze(h)}if(r&&!(8&c||!o.length&&(a===1||a===4&&32&c))){for(Lr(c)&&(o=vn(o),c=As(c,t),t=ue(e,t,i,o)),n=o,r=c,h=0;h<n.length;h++)(c=n[h])!==(d=xo(c))&&(n[h]=d);r=qe(r,8,!0),r=qe(r,16,!n.length),Me(n,r),c=r}return Lr(c)||(n=c,(c=(r=a===1||a===4&&!!(32&c))?qe(c,!o.length||16&c&&(!l||32&c)?2:2048,!0):Js(c,t,s))!==n&&Me(o,c),r&&Object.freeze(o)),a===2&&Lr(c)&&(o=vn(o),c=Js(c=As(c,t),t,s),Me(o,c),ue(e,t,i,o)),o}function Ri(e,t,n){e=e.s;const i=Kt(e);return rp(e,i,t,n,!1,!(2&i))}function yt(e,t,n,i,s){return i==null&&(i=void 0),oe(e,n,i,s)}function Pr(e,t,n,i){i==null&&(i=void 0),e=e.s;let s=Kt(e);ci(s),(n=Hl(e,s,n))&&n!==t&&i!=null&&(s=ue(e,s,n)),ue(e,s,t,i)}function As(e,t){return e=qe(e,2,!!(2&t)),e=qe(e,32,!0),qe(e,2048,!1)}function Js(e,t,n){return 32&t&&n||(e=qe(e,32,!1)),e}function io(e,t,n,i){e=e.s;const s=Kt(e);ci(s),t=rp(e,s,n,t,!0),n=i??new n,t.push(n),2&Ee(n.s)?$a(t,8):$a(t,16)}function Dn(e,t){return ur(Ki(e,t))}function Xn(e,t){return e??t}function Ae(e,t){return Xn(za(e,t),0)}function ri(e,t){return Xn(_s(Ki(e,t)),"")}function Br(e,t,n){if(n!=null&&typeof n!="boolean")throw e=typeof n,Error(`Expected boolean but got ${e!="object"?e:n?Array.isArray(n)?"array":e:"null"}: ${n}`);oe(e,t,n)}function ai(e,t,n){if(n!=null){if(typeof n!="number"||!Number.isFinite(n))throw Wc("int32");n|=0}oe(e,t,n)}function vt(e,t,n){if(n!=null&&typeof n!="number")throw Error(`Value of float/double field must be a number, found ${typeof n}: ${n}`);oe(e,t,n)}function qn(e,t,n){t.g?t.m(e,t.g,t.h,n,!0):t.m(e,t.h,n,!0)}Un.prototype.toJSON=void 0,Un.prototype.Ja=qf;var gt=class{constructor(e,t){this.s=Zf(e,t)}toJSON(){return ap(this,vo(this.s,zl,void 0,void 0,!1),!0)}l(){var e=D_;return e.g?e.l(this,e.g,e.h,!0):e.l(this,e.h,e.defaultValue,!0)}clone(){const e=this.s;return Gl(this,e,Kt(e),!1)}P(){return!!(2&Ee(this.s))}};function ap(e,t,n){var i=t0?void 0:e.constructor.B;const s=Kt(n?e.s:t);if(!(e=t.length))return t;let r,a;if(Ul(n=t[e-1])){t:{var o=n;let h={},d=!1;for(var c in o){let f=o[c];if(Array.isArray(f)){let m=f;(Za(f,i,+c)||tu(f)&&f.size===0)&&(f=null),f!=m&&(d=!0)}f!=null?h[c]=f:d=!0}if(d){for(var l in h){o=h;break t}o=null}}o!=n&&(r=!0),e--}for(c=+!!(512&s)-1;0<e&&(n=t[l=e-1],l-=c,n==null||Za(n,i,l)||tu(n)&&n.size===0);e--)a=!0;return(r||a)&&(t=Array.prototype.slice.call(t,0,e),o&&t.push(o)),t}function op(e){return Array.isArray(e)?e[0]instanceof lr?e:[O0,e]:[e,void 0]}function pr(e,t){if(Array.isArray(t)){var n=Ee(t);if(4&n)return t;for(var i=0,s=0;i<t.length;i++){const r=e(t[i]);r!=null&&(t[s++]=r)}return s<i&&(t.length=s),Me(t,-12289&(5|n)),2&n&&Object.freeze(t),t}}gt.prototype.X=Xr,gt.prototype.toString=function(){return ap(this,this.s,!1).toString()};const ou=Symbol();function Wl(e){let t=e[ou];if(!t){const n=lp(e),i=ql(e),s=i.l;t=s?(r,a)=>s(r,a,i):(r,a)=>{for(;Vf(a)&&a.h!=4;){var o=a.m,c=i[o];if(!c){var l=i.ea;l&&(l=l[o])&&(c=i[o]=w0(l))}c&&c(a,r,o)||(o=(c=a).l,ka(c),c.ia?c=void 0:(l=c.g.g-o,c.g.g=o,c=Hf(c.g,l)),o=r,c&&(Vi||=Symbol(),(l=o[Vi])?l.push(c):o[Vi]=[c]))}n===cp||n===Ga||n.j||(r[d0||=Symbol()]=n)},e[ou]=t}return t}function w0(e){const t=(e=op(e))[0].g;if(e=e[1]){const n=Wl(e),i=ql(e).T;return(s,r,a)=>t(s,r,a,i,n)}return t}class Qo{}let cp,Ga;const Dr=Symbol();function R0(e,t,n){const i=n[1];let s;if(i){const r=i[Dr];s=r?r.T:eo(i[0]),e[t]=r??i}s&&s===Bl?(e.g||(e.g=new Set)).add(t):n[0]&&(e.h||(e.h=new Set)).add(t)}function cu(e,t){return[e.l,!t||0<t[0]?void 0:t]}function lp(e){var t=e[Dr];if(t)return t;if(!(t=Xl(e,e[Dr]=new Qo,cu,cu,R0)).ea&&!t.h&&!t.g){let n=!0;for(let i in t)isNaN(i)||(n=!1);n?(eo(e[0])===Bl?Ga?t=Ga:((t=new Qo).T=eo(!0),t=Ga=t):t=cp||=new Qo,t=e[Dr]=t):t.j=!0}return t}function C0(e,t,n){e[t]=n}function Xl(e,t,n,i,s=C0){t.T=eo(e[0]);let r=0;var a=e[++r];a&&a.constructor===Object&&(t.ea=a,typeof(a=e[++r])=="function"&&(t.l=a,t.m=e[++r],a=e[++r]));const o={};for(;Array.isArray(a)&&typeof a[0]=="number"&&0<a[0];){for(var c=0;c<a.length;c++)o[a[c]]=a;a=e[++r]}for(c=1;a!==void 0;){let d;typeof a=="number"&&(c+=a,a=e[++r]);var l=void 0;if(a instanceof lr?d=a:(d=B0,r--),d.pa){a=e[++r],l=e;var h=r;typeof a=="function"&&(a=a(),l[h]=a),l=a}for(h=c+1,typeof(a=e[++r])=="number"&&0>a&&(h-=a,a=e[++r]);c<h;c++){const f=o[c];s(t,c,l?i(d,l,f):n(d,f))}}return t}const lu=Symbol();function hp(e){let t=e[lu];if(!t){const n=So(e);t=(i,s)=>dp(i,s,n),e[lu]=t}return t}const Yc=Symbol();function L0(e){return e.h}function P0(e,t){let n,i;const s=e.h;return(r,a,o)=>s(r,a,o,i||=So(t).T,n||=hp(t))}function So(e){let t=e[Yc];return t||(t=Xl(e,e[Yc]={},L0,P0),up(e),t)}const jc=Symbol();function D0(e,t){const n=e.g;return t?(i,s,r)=>n(i,s,r,t):n}function U0(e,t,n){const i=e.g;let s,r;return(a,o,c)=>i(a,o,c,r||=ql(t).T,s||=Wl(t),n)}function ql(e){let t=e[jc];return t||(lp(e),t=Xl(e,e[jc]={},D0,U0),up(e),t)}function up(e){jc in e&&Dr in e&&Yc in e&&(e.length=0)}function hu(e,t){var n=e[t];if(n)return n;if((n=e.ea)&&(n=n[t])){var i=(n=op(n))[0].h;if(n=n[1]){const s=hp(n),r=So(n).T;n=(n=e.m)?n(r,s):(a,o,c)=>i(a,o,c,r,s)}else n=i;return e[t]=n}}function dp(e,t,n){for(var i=Kt(e),s=+!!(512&i)-1,r=e.length,a=512&i?1:0,o=r+(256&i?-1:0);a<o;a++){const c=e[a];if(c==null)continue;const l=a-s,h=hu(n,l);h&&h(t,c,l)}if(256&i){i=e[r-1];for(let c in i)s=+c,Number.isNaN(s)||(r=i[c])!=null&&(o=hu(n,s))&&o(t,r,s)}if(e=Vi?e[Vi]:void 0)for(Zs(t,t.g.end()),n=0;n<e.length;n++)Zs(t,vl(e[n])||uo())}function ln(e,t){return new lr(e,t,!1,!1)}function mr(e,t){return new lr(e,t,!0,!1)}function Mo(e,t){return new lr(e,t,!1,!0)}function hn(e,t,n){ue(e,Kt(e),t,n)}var I0=Mo(function(e,t,n,i,s){return e.h===2&&(e=Vr(e,vs([void 0,void 0],i),s),ci(i=Kt(t)),(s=li(t,i,n))instanceof Un?2&s.N?((s=s.Y()).push(e),ue(t,i,n,s)):s.Oa(e):Array.isArray(s)?(2&Ee(s)&&ue(t,i,n,s=ip(s)),s.push(e)):ue(t,i,n,[e]),!0)},function(e,t,n,i,s){if(t instanceof Un)t.forEach((r,a)=>{Hc(e,n,vs([a,r],i),s)});else if(Array.isArray(t))for(let r=0;r<t.length;r++){const a=t[r];Array.isArray(a)&&Hc(e,n,vs(a,i),s)}});function fp(e,t,n){t:if(t!=null){if(_o(t)){if(typeof t=="string"){t=Fl(t);break t}if(typeof t=="number"){t=Nl(t);break t}}t=void 0}t!=null&&(typeof t=="string"&&Zh(t),t!=null&&(In(e,n,0),typeof t=="number"?(e=e.g,ms(t),Ka(e,he,Ce)):(n=Zh(t),Ka(e.g,n.h,n.g))))}function pp(e,t,n){(t=ur(t))!=null&&t!=null&&(In(e,n,0),mo(e.g,t))}function mp(e,t,n){(t=Kf(t))!=null&&(In(e,n,0),e.g.g.push(t?1:0))}function gp(e,t,n){(t=_s(t))!=null&&go(e,n,Cf(t))}function Eo(e,t,n,i,s){Hc(e,n,t instanceof gt?t.s:Array.isArray(t)?vs(t,i):void 0,s)}function _p(e,t,n){(t=t==null||typeof t=="string"||Hr(t)||t instanceof Ai?t:void 0)!=null&&go(e,n,Sl(t).buffer)}function vp(e,t,n){return(e.h===5||e.h===2)&&(t=fr(t,Kt(t),n,2,!1),e.h==2?po(e,Gc,t):t.push(Gc(e.g)),!0)}var Le,bi=ln(function(e,t,n){if(e.h!==1)return!1;var i=e.g;e=zc(i);const s=zc(i);i=2*(s>>31)+1;const r=s>>>20&2047;return e=4294967296*(1048575&s)+e,hn(t,n,r==2047?e?NaN:1/0*i:r==0?i*Math.pow(2,-1074)*e:i*Math.pow(2,r-1075)*(e+4503599627370496)),!0},function(e,t,n){(t=Qi(t))!=null&&(In(e,n,1),e=e.g,(n=kf||=new DataView(new ArrayBuffer(8))).setFloat64(0,+t,!0),he=n.getUint32(0,!0),Ce=n.getUint32(4,!0),Or(e,he),Or(e,Ce))}),Pe=ln(function(e,t,n){return e.h===5&&(hn(t,n,Gc(e.g)),!0)},function(e,t,n){(t=Qi(t))!=null&&(In(e,n,5),e=e.g,El(t),Or(e,he))}),N0=mr(vp,function(e,t,n){if((t=pr(Qi,t))!=null)for(let a=0;a<t.length;a++){var i=e,s=n,r=t[a];r!=null&&(In(i,s,5),i=i.g,El(r),Or(i,he))}}),Yl=mr(vp,function(e,t,n){if((t=pr(Qi,t))!=null&&t.length){In(e,n,2),Wr(e.g,4*t.length);for(let i=0;i<t.length;i++)n=e.g,El(t[i]),Or(n,he)}}),$i=ln(function(e,t,n){return e.h===0&&(hn(t,n,Al(e.g,yl)),!0)},fp),tc=ln(function(e,t,n){return e.h===0&&(hn(t,n,(e=Al(e.g,yl))===0?void 0:e),!0)},fp),F0=ln(function(e,t,n){return e.h===0&&(hn(t,n,Al(e.g,kc)),!0)},function(e,t,n){t:if(t!=null){if(_o(t)){if(typeof t=="string"){var i=Math.trunc(Number(t));Number.isSafeInteger(i)&&0<=i?t=String(i):((i=t.indexOf("."))!==-1&&(t=t.substring(0,i)),nu(t)||(fo(t),t=ja(he,Ce)));break t}if(typeof t=="number"){t=0<=(t=Math.trunc(t))&&Number.isSafeInteger(t)?t:function(s){if(0>s){ms(s);const r=ja(he,Ce);return s=Number(r),Number.isSafeInteger(s)?s:r}return nu(String(s))?s:(ms(s),kc(he,Ce))}(t);break t}}t=void 0}t!=null&&(typeof t=="string"&&Kh(t),t!=null&&(In(e,n,0),typeof t=="number"?(e=e.g,ms(t),Ka(e,he,Ce)):(n=Kh(t),Ka(e.g,n.h,n.g))))}),ye=ln(function(e,t,n){return e.h===0&&(hn(t,n,Yi(e.g)),!0)},pp),yo=mr(function(e,t,n){return(e.h===0||e.h===2)&&(t=fr(t,Kt(t),n,2,!1),e.h==2?po(e,Yi,t):t.push(Yi(e.g)),!0)},function(e,t,n){if((t=pr(ur,t))!=null&&t.length){n=Rl(e,n);for(let i=0;i<t.length;i++)mo(e.g,t[i]);Cl(e,n)}}),Qs=ln(function(e,t,n){return e.h===0&&(hn(t,n,(e=Yi(e.g))===0?void 0:e),!0)},pp),be=ln(function(e,t,n){return e.h===0&&(hn(t,n,bl(e.g)),!0)},mp),Ur=ln(function(e,t,n){return e.h===0&&(hn(t,n,(e=bl(e.g))===!1?void 0:e),!0)},mp),Ye=mr(function(e,t,n){return e.h===2&&(Yr(t,n,b0,e=wl(e)),!0)},function(e,t,n){if((t=pr(_s,t))!=null)for(let a=0;a<t.length;a++){var i=e,s=n,r=t[a];r!=null&&go(i,s,Cf(r))}}),Zi=ln(function(e,t,n){return e.h===2&&(hn(t,n,(e=wl(e))===""?void 0:e),!0)},gp),ee=ln(function(e,t,n){return e.h===2&&(hn(t,n,wl(e)),!0)},gp),O0=Mo(function(e,t,n,i,s){return e.h===2&&(Vr(e,Vl(t,i,n,!0),s),!0)},Eo),B0=Mo(function(e,t,n,i,s){return e.h===2&&(Vr(e,Vl(t,i,n),s),!0)},Eo);Le=new lr(function(e,t,n,i,s){if(e.h!==2)return!1;i=vs(void 0,i);let r=Kt(t);ci(r);let a=fr(t,r,n,3);return r=Kt(t),4&Ee(a)&&(a=vn(a),Me(a,-2079&(1|Ee(a))),ue(t,r,n,a)),a.push(i),Vr(e,i,s),!0},function(e,t,n,i,s){if(Array.isArray(t))for(let r=0;r<t.length;r++)Eo(e,t[r],n,i,s)},!0,!0);var ie=Mo(function(e,t,n,i,s,r){if(e.h!==2)return!1;let a=Kt(t);return ci(a),(r=Hl(t,a,r))&&n!==r&&ue(t,a,r),Vr(e,t=Vl(t,i,n),s),!0},Eo),xp=ln(function(e,t,n){return e.h===2&&(hn(t,n,Wf(e)),!0)},_p),k0=mr(function(e,t,n){return(e.h===0||e.h===2)&&(t=fr(t,Kt(t),n,2,!1),e.h==2?po(e,ji,t):t.push(ji(e.g)),!0)},function(e,t,n){if((t=pr(g0,t))!=null)for(let a=0;a<t.length;a++){var i=e,s=n,r=t[a];r!=null&&(In(i,s,0),Wr(i.g,r))}}),oi=ln(function(e,t,n){return e.h===0&&(hn(t,n,Yi(e.g)),!0)},function(e,t,n){(t=ur(t))!=null&&(t=parseInt(t,10),In(e,n,0),mo(e.g,t))}),z0=mr(function(e,t,n){return(e.h===0||e.h===2)&&(t=fr(t,Kt(t),n,2,!1),e.h==2?po(e,c0,t):t.push(Yi(e.g)),!0)},function(e,t,n){if((t=pr(ur,t))!=null&&t.length){n=Rl(e,n);for(let i=0;i<t.length;i++)mo(e.g,t[i]);Cl(e,n)}});class G0{constructor(t,n){this.h=t,this.g=n,this.l=Yt,this.m=yt,this.defaultValue=void 0}}function Yn(e,t){return new G0(e,t)}function ts(e,t){return(n,i)=>{if(oa.length){const r=oa.pop();r.o(i),jo(r.g,n,i),n=r}else n=new class{constructor(r,a){if(jh.length){const o=jh.pop();jo(o,r,a),r=o}else r=new class{constructor(o,c){this.h=null,this.m=!1,this.g=this.l=this.j=0,jo(this,o,c)}clear(){this.h=null,this.m=!1,this.g=this.l=this.j=0,this.ca=!1}}(r,a);this.g=r,this.l=this.g.g,this.h=this.m=-1,this.o(a)}o({ia:r=!1}={}){this.ia=r}}(n,i);try{const r=new e,a=r.s;Wl(t)(a,n);var s=r}finally{n.g.clear(),n.m=-1,n.h=-1,100>oa.length&&oa.push(n)}return s}}function To(e){return function(){const t=new class{constructor(){this.l=[],this.h=0,this.g=new class{constructor(){this.g=[]}length(){return this.g.length}end(){const a=this.g;return this.g=[],a}}}};dp(this.s,t,So(e)),Zs(t,t.g.end());const n=new Uint8Array(t.h),i=t.l,s=i.length;let r=0;for(let a=0;a<s;a++){const o=i[a];n.set(o,r),r+=o.length}return t.l=[n],n}}var uu=class extends gt{constructor(e){super(e)}},Sp=[0,Zi,ln(function(e,t,n){return e.h===2&&(hn(t,n,(e=Wf(e))===Ts()?void 0:e),!0)},function(e,t,n){if(t!=null){if(t instanceof gt){const i=t.Qa;return void(i&&(t=i(t),t!=null&&go(e,n,Sl(t).buffer)))}if(Array.isArray(t))return}_p(e,t,n)})],H0=[0,ee],Mp=[0,ye,oi,be,-1,yo,oi,-1],V0=[0,be,-1],Ep=class extends gt{constructor(){super()}};Ep.B=[6];var yp=[0,be,ee,be,oi,-1,z0,ee,-1,V0,oi],Tp=[0,ee,-2],du=class extends gt{constructor(){super()}},Ap=[0],bp=[0,ye,be,-4],xn=class extends gt{constructor(e){super(e,2)}},me={},W0=[-2,me,be];me[336783863]=[0,ee,be,-1,ye,[0,[1,2,3,4,5,6],ie,Ap,ie,yp,ie,Tp,ie,bp,ie,Mp,ie,[0,ee]],H0,be,[0,[1,3],[2,4],ie,[0,yo],-1,ie,[0,Ye],-1,Le,[0,ee,-1]],ee];var X0=[0,Zi,Ur],wp=[0,tc,-1,Ur,-3,tc,yo,Zi,Qs,tc,-1,Ur,Qs,Ur,-2,Zi],jr=[-1,{}],Rp=[0,ee,1,jr],Cp=[0,ee,Ye,jr];function Sn(e,t){qc(e,2,dr(t),"")}function ce(e,t){Yr(e.s,3,qr,t)}function qt(e,t){Yr(e.s,4,qr,t)}var je=class extends gt{constructor(e){super(e,500)}o(e){return yt(this,0,7,e)}};je.B=[3,4,5,6,8,13,17,1005];var q0=[-500,Zi,-1,Ye,-3,W0,Le,Sp,Qs,-1,Rp,Cp,Le,X0,Zi,wp,Qs,Ye,987,Ye],Y0=[0,Zi,-1,jr],j0=[-500,ee,-1,[-1,{}],998,ee],K0=[-500,ee,Ye,-1,[-2,{},be],997,Ye,-1],$0=[-500,ee,Ye,jr,998,Ye];function Mn(e,t){io(e,1,je,t)}function de(e,t){Yr(e.s,10,qr,t)}function jt(e,t){Yr(e.s,15,qr,t)}var tn=class extends gt{constructor(e){super(e,500)}o(e){return yt(this,0,1001,e)}};tn.B=[1,6,7,9,10,15,16,17,14,1002];var Lp=[-500,Le,q0,4,Le,j0,Le,K0,Qs,Le,$0,Ye,Qs,Rp,Cp,Le,Y0,Ye,-2,wp,Zi,-1,Ur,979,jr,Le,Sp],Z0=ts(tn,Lp);tn.prototype.g=To(Lp);var J0=[0,Le,[0,ye,-2]],Q0=class extends gt{constructor(e){super(e)}},t_=[0,ye,Pe,ee,-1],jl=class extends gt{constructor(e){super(e)}g(){return Ri(this,Q0,1)}};jl.B=[1];var Pp=[0,Le,t_],Ao=ts(jl,Pp),e_=[0,ye,Pe],n_=[0,ye,-1,J0],i_=class extends gt{constructor(e){super(e)}},s_=[0,ye,-3],r_=[0,Pe,-3],a_=class extends gt{constructor(e){super(e)}},o_=[0,Pe,-1,ee,Pe],Ha=class extends gt{constructor(e){super(e)}h(){return Yt(this,i_,2)}g(){return Ri(this,a_,5)}};Ha.B=[5];var c_=[0,oi,s_,r_,n_,Le,o_],Dp=class extends gt{constructor(e){super(e)}};Dp.B=[1,2,3,8,9];var Up=ts(Dp,[0,Ye,yo,Yl,c_,ee,-1,$i,Le,e_,Ye,$i]),Ip=class extends gt{constructor(e){super(e)}},l_=[0,Pe,-4],Np=class extends gt{constructor(e){super(e)}};Np.B=[1];var js=ts(Np,[0,Le,l_]),Fp=class extends gt{constructor(e){super(e)}},h_=[0,Pe,-4],Op=class extends gt{constructor(e){super(e)}};Op.B=[1];var Kr=ts(Op,[0,Le,h_]),Bp=class extends gt{constructor(e){super(e)}};Bp.B=[3];var u_=[0,ye,-1,Yl,oi],kp=class extends gt{constructor(){super()}};kp.prototype.g=To([0,Pe,-4,$i]);var d_=class extends gt{constructor(e){super(e)}},f_=[0,1,ye,ee,Pp],zp=class extends gt{constructor(e){super(e)}};zp.B=[1];var p_=ts(zp,[0,Le,f_,$i]),Kc=class extends gt{constructor(e){super(e)}};Kc.B=[1];var m_=class extends gt{constructor(e){super(e)}qa(){const e=tp(this);return e??Ts()}},g_=class extends gt{constructor(e){super(e)}},Gp=[1,2],__=[0,Gp,ie,[0,Yl],ie,[0,xp],ye,ee],Hp=class extends gt{constructor(e){super(e)}};Hp.B=[1];var v_=ts(Hp,[0,Le,__,$i]),bo=class extends gt{constructor(e){super(e)}};bo.B=[4,5];var Vp=[0,ee,ye,Pe,Ye,-1],fu=class extends gt{constructor(e){super(e)}},x_=[0,be,-1],pu=class extends gt{constructor(e){super(e)}},Va=[1,2,3,4,5],so=class extends gt{constructor(e){super(e)}g(){return tp(this)!=null}h(){return _s(Ki(this,2))!=null}},Wp=[0,xp,ee,[0,ye,$i,-1],[0,F0,$i]],ge=class extends gt{constructor(e){super(e)}g(){return Kf(Ki(this,2))??!1}},we=[0,Wp,be,[0,Va,ie,bp,ie,yp,ie,Mp,ie,Ap,ie,Tp],oi],wo=class extends gt{constructor(e){super(e)}},Kl=[0,we,Pe,-1,ye],S_=Yn(502141897,wo);me[502141897]=Kl;var Xp=[0,Wp];me[512499200]=Xp;var qp=[0,Xp];me[515723506]=qp;var M_=ts(class extends gt{constructor(e){super(e)}},[0,[0,oi,-1,N0,k0],u_]),Yp=[0,we];me[508981768]=Yp;var jp=class extends gt{constructor(e){super(e)}},$l=[0,we,Pe,Yp,be],Kp=class extends gt{constructor(e){super(e)}},$p=[0,we,Kl,$l,Pe,qp];me[508968149]=$l;var E_=Yn(508968150,Kp);me[508968150]=$p;var Zp=class extends gt{constructor(e){super(e)}},y_=Yn(513916220,Zp);me[513916220]=[0,we,$p,ye];var ws=class extends gt{constructor(e){super(e)}h(){return Yt(this,bo,2)}g(){oe(this,2)}},Jp=[0,we,Vp];me[478825465]=Jp;var Qp=[0,we];me[478825422]=Qp;var T_=class extends gt{constructor(e){super(e)}},tm=[0,we,Qp,Jp,-1],em=class extends gt{constructor(e){super(e)}},nm=[0,we,Pe,ye],Zl=class extends gt{constructor(e){super(e)}},Jl=[0,we,Pe],Ql=class extends gt{constructor(e){super(e)}},im=[0,we,nm,Jl,Pe],sm=class extends gt{constructor(e){super(e)}},A_=[0,we,im,tm];me[463370452]=tm,me[464864288]=nm,me[474472470]=Jl;var b_=Yn(462713202,Ql);me[462713202]=im;var w_=Yn(479097054,sm);me[479097054]=A_;var R_=class extends gt{constructor(e){super(e)}},C_=[0,we],rm=class extends gt{constructor(e){super(e)}},th=[0,we,Pe,-1,ye];me[514774813]=th;var am=class extends gt{constructor(e){super(e)}},eh=[0,we,Pe,be];me[518928384]=eh;var om=class extends gt{constructor(){super()}};om.prototype.g=To([0,we,Jl,C_,Kl,$l,th,eh]);var cm=class extends gt{constructor(e){super(e)}},L_=Yn(456383383,cm);me[456383383]=[0,we,Vp];var lm=class extends gt{constructor(e){super(e)}},P_=Yn(476348187,lm);me[476348187]=[0,we,x_];var hm=class extends gt{constructor(e){super(e)}},um=[0,oi,-1],$c=class extends gt{constructor(e){super(e)}};$c.B=[3];var D_=Yn(458105876,class extends gt{constructor(e){super(e)}g(){var e=this.s;const t=Kt(e);var n=2&t;return e=function(i,s,r){var a=$c;const o=2&s;let c=!1;if(r==null){if(o)return ru();r=[]}else if(r.constructor===Un){if(!(2&r.N)||o)return r;r=r.Y()}else Array.isArray(r)?c=!!(2&Ee(r)):r=[];if(o){if(!r.length)return ru();c||(c=!0,hr(r))}else c&&(c=!1,r=ip(r));return c||(64&Ee(r)?$a(r,32):32&s&&Pl(r,32)),ue(i,s,2,a=new Un(r,a,_0,void 0),!1),a}(e,t,li(e,t,2)),e==null||!n&&$c&&(e.ta=!0),n=e}});me[458105876]=[0,um,I0,[!0,$i,[0,ee,-1,Ye]]];var nh=class extends gt{constructor(e){super(e)}},dm=Yn(458105758,nh);me[458105758]=[0,we,ee,um];var ih=class extends gt{constructor(e){super(e)}};ih.B=[5,6];var U_=Yn(443442058,ih);me[443442058]=[0,we,ee,ye,Pe,Ye,-1];var fm=class extends gt{constructor(e){super(e)}},I_=Yn(516587230,fm);function Zc(e,t){return t=t?t.clone():new bo,e.displayNamesLocale!==void 0?oe(t,1,dr(e.displayNamesLocale)):e.displayNamesLocale===void 0&&oe(t,1),e.maxResults!==void 0?ai(t,2,e.maxResults):"maxResults"in e&&oe(t,2),e.scoreThreshold!==void 0?vt(t,3,e.scoreThreshold):"scoreThreshold"in e&&oe(t,3),e.categoryAllowlist!==void 0?no(t,4,e.categoryAllowlist):"categoryAllowlist"in e&&oe(t,4),e.categoryDenylist!==void 0?no(t,5,e.categoryDenylist):"categoryDenylist"in e&&oe(t,5),t}function sh(e,t=-1,n=""){return{categories:e.map(i=>({index:Xn(Dn(i,1),0)??-1,score:Ae(i,2)??0,categoryName:ri(i,3)??"",displayName:ri(i,4)??""})),headIndex:t,headName:n}}function pm(e){var t=Xs(e,3,Qi),n=Xs(e,2,ur),i=Xs(e,1,_s),s=Xs(e,9,_s);const r={categories:[],keypoints:[]};for(let a=0;a<t.length;a++)r.categories.push({score:t[a],index:n[a]??-1,categoryName:i[a]??"",displayName:s[a]??""});if((t=Yt(e,Ha,4)?.h())&&(r.boundingBox={originX:Dn(t,1)??0,originY:Dn(t,2)??0,width:Dn(t,3)??0,height:Dn(t,4)??0,angle:0}),Yt(e,Ha,4)?.g().length)for(const a of Yt(e,Ha,4).g())r.keypoints.push({x:za(a,1)??0,y:za(a,2)??0,score:za(a,4)??0,label:_s(Ki(a,3))??""});return r}function Ro(e){const t=[];for(const n of Ri(e,Fp,1))t.push({x:Ae(n,1)??0,y:Ae(n,2)??0,z:Ae(n,3)??0,visibility:Ae(n,4)??0});return t}function Ir(e){const t=[];for(const n of Ri(e,Ip,1))t.push({x:Ae(n,1)??0,y:Ae(n,2)??0,z:Ae(n,3)??0,visibility:Ae(n,4)??0});return t}function mu(e){return Array.from(e,t=>127<t?t-256:t)}function gu(e,t){if(e.length!==t.length)throw Error(`Cannot compute cosine similarity between embeddings of different sizes (${e.length} vs. ${t.length}).`);let n=0,i=0,s=0;for(let r=0;r<e.length;r++)n+=e[r]*t[r],i+=e[r]*e[r],s+=t[r]*t[r];if(0>=i||0>=s)throw Error("Cannot compute cosine similarity on embedding with 0 norm.");return n/Math.sqrt(i*s)}let ca;me[516587230]=[0,we,th,eh,Pe];const N_=new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]);async function mm(){if(ca===void 0)try{await WebAssembly.instantiate(N_),ca=!0}catch{ca=!1}return ca}async function Sr(e,t=""){const n=await mm()?"wasm_internal":"wasm_nosimd_internal";return{wasmLoaderPath:`${t}/${e}_${n}.js`,wasmBinaryPath:`${t}/${e}_${n}.wasm`}}var hs=class{};function gm(){var e=navigator;return typeof OffscreenCanvas<"u"&&(!function(t=navigator){return(t=t.userAgent).includes("Safari")&&!t.includes("Chrome")}(e)||!!((e=e.userAgent.match(/Version\/([\d]+).*Safari/))&&1<=e.length&&17<=Number(e[1])))}async function _u(e){if(typeof importScripts!="function"){const t=document.createElement("script");return t.src=e.toString(),t.crossOrigin="anonymous",new Promise((n,i)=>{t.addEventListener("load",()=>{n()},!1),t.addEventListener("error",s=>{i(s)},!1),document.body.appendChild(t)})}importScripts(e.toString())}function _m(e){return e.videoWidth!==void 0?[e.videoWidth,e.videoHeight]:e.naturalWidth!==void 0?[e.naturalWidth,e.naturalHeight]:e.displayWidth!==void 0?[e.displayWidth,e.displayHeight]:[e.width,e.height]}function xt(e,t,n){e.m||console.error("No wasm multistream support detected: ensure dependency inclusion of :gl_graph_runner_internal_multi_input target"),n(t=e.i.stringToNewUTF8(t)),e.i._free(t)}function vu(e,t,n){if(!e.i.canvas)throw Error("No OpenGL canvas configured.");if(n?e.i._bindTextureToStream(n):e.i._bindTextureToCanvas(),!(n=e.i.canvas.getContext("webgl2")||e.i.canvas.getContext("webgl")))throw Error("Failed to obtain WebGL context from the provided canvas. `getContext()` should only be invoked with `webgl` or `webgl2`.");e.i.gpuOriginForWebTexturesIsBottomLeft&&n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,!0),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,n.RGBA,n.UNSIGNED_BYTE,t),e.i.gpuOriginForWebTexturesIsBottomLeft&&n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,!1);const[i,s]=_m(t);return!e.l||i===e.i.canvas.width&&s===e.i.canvas.height||(e.i.canvas.width=i,e.i.canvas.height=s),[i,s]}function xu(e,t,n){e.m||console.error("No wasm multistream support detected: ensure dependency inclusion of :gl_graph_runner_internal_multi_input target");const i=new Uint32Array(t.length);for(let s=0;s<t.length;s++)i[s]=e.i.stringToNewUTF8(t[s]);t=e.i._malloc(4*i.length),e.i.HEAPU32.set(i,t>>2),n(t);for(const s of i)e.i._free(s);e.i._free(t)}function $n(e,t,n){e.i.simpleListeners=e.i.simpleListeners||{},e.i.simpleListeners[t]=n}function Ui(e,t,n){let i=[];e.i.simpleListeners=e.i.simpleListeners||{},e.i.simpleListeners[t]=(s,r,a)=>{r?(n(i,a),i=[]):i.push(s)}}hs.forVisionTasks=function(e){return Sr("vision",e)},hs.forTextTasks=function(e){return Sr("text",e)},hs.forGenAiExperimentalTasks=function(e){return Sr("genai_experimental",e)},hs.forGenAiTasks=function(e){return Sr("genai",e)},hs.forAudioTasks=function(e){return Sr("audio",e)},hs.isSimdSupported=function(){return mm()};async function F_(e,t,n,i){return e=await(async(s,r,a,o,c)=>{if(r&&await _u(r),!self.ModuleFactory||a&&(await _u(a),!self.ModuleFactory))throw Error("ModuleFactory not set.");return self.Module&&c&&((r=self.Module).locateFile=c.locateFile,c.mainScriptUrlOrBlob&&(r.mainScriptUrlOrBlob=c.mainScriptUrlOrBlob)),c=await self.ModuleFactory(self.Module||c),self.ModuleFactory=self.Module=void 0,new s(c,o)})(e,n.wasmLoaderPath,n.assetLoaderPath,t,{locateFile:s=>s.endsWith(".wasm")?n.wasmBinaryPath.toString():n.assetBinaryPath&&s.endsWith(".data")?n.assetBinaryPath.toString():s}),await e.o(i),e}function ec(e,t){const n=Yt(e.baseOptions,so,1)||new so;typeof t=="string"?(oe(n,2,dr(t)),oe(n,1)):t instanceof Uint8Array&&(oe(n,1,Il(t,!1,!1)),oe(n,2)),yt(e.baseOptions,0,1,n)}function Su(e){try{const t=e.K.length;if(t===1)throw Error(e.K[0].message);if(1<t)throw Error("Encountered multiple errors: "+e.K.map(n=>n.message).join(", "))}finally{e.K=[]}}function ft(e,t){e.J=Math.max(e.J,t)}function Co(e,t){e.C=new je,Sn(e.C,"PassThroughCalculator"),ce(e.C,"free_memory"),qt(e.C,"free_memory_unused_out"),de(t,"free_memory"),Mn(t,e.C)}function tr(e,t){ce(e.C,t),qt(e.C,t+"_unused_out")}function Lo(e){e.g.addBoolToStream(!0,"free_memory",e.J)}var Wa=class{constructor(e){this.g=e,this.K=[],this.J=0,this.g.setAutoRenderToScreen(!1)}l(e,t=!0){if(t){const n=e.baseOptions||{};if(e.baseOptions?.modelAssetBuffer&&e.baseOptions?.modelAssetPath)throw Error("Cannot set both baseOptions.modelAssetPath and baseOptions.modelAssetBuffer");if(!(Yt(this.baseOptions,so,1)?.g()||Yt(this.baseOptions,so,1)?.h()||e.baseOptions?.modelAssetBuffer||e.baseOptions?.modelAssetPath))throw Error("Either baseOptions.modelAssetPath or baseOptions.modelAssetBuffer must be set");if(function(i,s){let r=Yt(i.baseOptions,pu,3);if(!r){var a=r=new pu,o=new du;Pr(a,4,Va,o)}"delegate"in s&&(s.delegate==="GPU"?(s=r,a=new Ep,Pr(s,2,Va,a)):(s=r,a=new du,Pr(s,4,Va,a))),yt(i.baseOptions,0,3,r)}(this,n),n.modelAssetPath)return fetch(n.modelAssetPath.toString()).then(i=>{if(i.ok)return i.arrayBuffer();throw Error(`Failed to fetch model: ${n.modelAssetPath} (${i.status})`)}).then(i=>{try{this.g.i.FS_unlink("/model.dat")}catch{}this.g.i.FS_createDataFile("/","model.dat",new Uint8Array(i),!0,!1,!1),ec(this,"/model.dat"),this.m(),this.L()});if(n.modelAssetBuffer instanceof Uint8Array)ec(this,n.modelAssetBuffer);else if(n.modelAssetBuffer)return async function(i){const s=[];for(var r=0;;){const{done:a,value:o}=await i.read();if(a)break;s.push(o),r+=o.length}if(s.length===0)return new Uint8Array(0);if(s.length===1)return s[0];i=new Uint8Array(r),r=0;for(const a of s)i.set(a,r),r+=a.length;return i}(n.modelAssetBuffer).then(i=>{ec(this,i),this.m(),this.L()})}return this.m(),this.L(),Promise.resolve()}L(){}fa(){let e;if(this.g.fa(t=>{e=Z0(t)}),!e)throw Error("Failed to retrieve CalculatorGraphConfig");return e}setGraph(e,t){this.g.attachErrorListener((n,i)=>{this.K.push(Error(i))}),this.g.Ma(),this.g.setGraph(e,t),this.C=void 0,Su(this)}finishProcessing(){this.g.finishProcessing(),Su(this)}close(){this.C=void 0,this.g.closeGraph()}};function wi(e,t){if(!e)throw Error(`Unable to obtain required WebGL resource: ${t}`);return e}Wa.prototype.close=Wa.prototype.close,function(e,t){e=e.split(".");var n,i=Gr;for((e[0]in i)||i.execScript===void 0||i.execScript("var "+e[0]);e.length&&(n=e.shift());)e.length||t===void 0?i=i[n]&&i[n]!==Object.prototype[n]?i[n]:i[n]={}:i[n]=t}("TaskRunner",Wa);class O_{constructor(t,n,i,s){this.g=t,this.h=n,this.m=i,this.l=s}bind(){this.g.bindVertexArray(this.h)}close(){this.g.deleteVertexArray(this.h),this.g.deleteBuffer(this.m),this.g.deleteBuffer(this.l)}}function Mu(e,t,n){const i=e.g;if(n=wi(i.createShader(n),"Failed to create WebGL shader"),i.shaderSource(n,t),i.compileShader(n),!i.getShaderParameter(n,i.COMPILE_STATUS))throw Error(`Could not compile WebGL shader: ${i.getShaderInfoLog(n)}`);return i.attachShader(e.h,n),n}function Eu(e,t){const n=e.g,i=wi(n.createVertexArray(),"Failed to create vertex array");n.bindVertexArray(i);const s=wi(n.createBuffer(),"Failed to create buffer");n.bindBuffer(n.ARRAY_BUFFER,s),n.enableVertexAttribArray(e.K),n.vertexAttribPointer(e.K,2,n.FLOAT,!1,0,0),n.bufferData(n.ARRAY_BUFFER,new Float32Array([-1,-1,-1,1,1,1,1,-1]),n.STATIC_DRAW);const r=wi(n.createBuffer(),"Failed to create buffer");return n.bindBuffer(n.ARRAY_BUFFER,r),n.enableVertexAttribArray(e.J),n.vertexAttribPointer(e.J,2,n.FLOAT,!1,0,0),n.bufferData(n.ARRAY_BUFFER,new Float32Array(t?[0,1,0,0,1,0,1,1]:[0,0,0,1,1,1,1,0]),n.STATIC_DRAW),n.bindBuffer(n.ARRAY_BUFFER,null),n.bindVertexArray(null),new O_(n,i,s,r)}function rh(e,t){if(e.g){if(t!==e.g)throw Error("Cannot change GL context once initialized")}else e.g=t}function ah(e,t,n,i){return rh(e,t),e.h||(e.m(),e.D()),n?(e.v||(e.v=Eu(e,!0)),n=e.v):(e.A||(e.A=Eu(e,!1)),n=e.A),t.useProgram(e.h),n.bind(),e.l(),e=i(),n.g.bindVertexArray(null),e}function Po(e,t,n){return rh(e,t),e=wi(t.createTexture(),"Failed to create texture"),t.bindTexture(t.TEXTURE_2D,e),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,n??t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,n??t.LINEAR),t.bindTexture(t.TEXTURE_2D,null),e}function Do(e,t,n){rh(e,t),e.u||(e.u=wi(t.createFramebuffer(),"Failed to create framebuffe.")),t.bindFramebuffer(t.FRAMEBUFFER,e.u),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,n,0)}function oh(e){e.g?.bindFramebuffer(e.g.FRAMEBUFFER,null)}var ch=class{H(){return`
  precision mediump float;
  varying vec2 vTex;
  uniform sampler2D inputTexture;
  void main() {
    gl_FragColor = texture2D(inputTexture, vTex);
  }
 `}m(){const e=this.g;if(this.h=wi(e.createProgram(),"Failed to create WebGL program"),this.ba=Mu(this,`
  attribute vec2 aVertex;
  attribute vec2 aTex;
  varying vec2 vTex;
  void main(void) {
    gl_Position = vec4(aVertex, 0.0, 1.0);
    vTex = aTex;
  }`,e.VERTEX_SHADER),this.aa=Mu(this,this.H(),e.FRAGMENT_SHADER),e.linkProgram(this.h),!e.getProgramParameter(this.h,e.LINK_STATUS))throw Error(`Error during program linking: ${e.getProgramInfoLog(this.h)}`);this.K=e.getAttribLocation(this.h,"aVertex"),this.J=e.getAttribLocation(this.h,"aTex")}D(){}l(){}close(){if(this.h){const e=this.g;e.deleteProgram(this.h),e.deleteShader(this.ba),e.deleteShader(this.aa)}this.u&&this.g.deleteFramebuffer(this.u),this.A&&this.A.close(),this.v&&this.v.close()}};function Mi(e,t){switch(t){case 0:return e.g.find(n=>n instanceof Uint8Array);case 1:return e.g.find(n=>n instanceof Float32Array);case 2:return e.g.find(n=>typeof WebGLTexture<"u"&&n instanceof WebGLTexture);default:throw Error(`Type is not supported: ${t}`)}}function Jc(e){var t=Mi(e,1);if(!t){if(t=Mi(e,0))t=new Float32Array(t).map(i=>i/255);else{t=new Float32Array(e.width*e.height);const i=er(e);var n=lh(e);if(Do(n,i,vm(e)),"iPad Simulator;iPhone Simulator;iPod Simulator;iPad;iPhone;iPod".split(";").includes(navigator.platform)||navigator.userAgent.includes("Mac")&&"ontouchend"in self.document){n=new Float32Array(e.width*e.height*4),i.readPixels(0,0,e.width,e.height,i.RGBA,i.FLOAT,n);for(let s=0,r=0;s<t.length;++s,r+=4)t[s]=n[r]}else i.readPixels(0,0,e.width,e.height,i.RED,i.FLOAT,t)}e.g.push(t)}return t}function vm(e){let t=Mi(e,2);if(!t){const n=er(e);t=Sm(e);const i=Jc(e),s=xm(e);n.texImage2D(n.TEXTURE_2D,0,s,e.width,e.height,0,n.RED,n.FLOAT,i),Qc(e)}return t}function er(e){if(!e.canvas)throw Error("Conversion to different image formats require that a canvas is passed when initializing the image.");return e.h||(e.h=wi(e.canvas.getContext("webgl2"),"You cannot use a canvas that is already bound to a different type of rendering context.")),e.h}function xm(e){if(e=er(e),!la)if(e.getExtension("EXT_color_buffer_float")&&e.getExtension("OES_texture_float_linear")&&e.getExtension("EXT_float_blend"))la=e.R32F;else{if(!e.getExtension("EXT_color_buffer_half_float"))throw Error("GPU does not fully support 4-channel float32 or float16 formats");la=e.R16F}return la}function lh(e){return e.l||(e.l=new ch),e.l}function Sm(e){const t=er(e);t.viewport(0,0,e.width,e.height),t.activeTexture(t.TEXTURE0);let n=Mi(e,2);return n||(n=Po(lh(e),t,e.m?t.LINEAR:t.NEAREST),e.g.push(n),e.j=!0),t.bindTexture(t.TEXTURE_2D,n),n}function Qc(e){e.h.bindTexture(e.h.TEXTURE_2D,null)}var la,Oe=class{constructor(e,t,n,i,s,r,a){this.g=e,this.m=t,this.j=n,this.canvas=i,this.l=s,this.width=r,this.height=a,this.j&&--yu===0&&console.error("You seem to be creating MPMask instances without invoking .close(). This leaks resources.")}Ha(){return!!Mi(this,0)}la(){return!!Mi(this,1)}R(){return!!Mi(this,2)}ka(){return(t=Mi(e=this,0))||(t=Jc(e),t=new Uint8Array(t.map(n=>255*n)),e.g.push(t)),t;var e,t}ja(){return Jc(this)}O(){return vm(this)}clone(){const e=[];for(const t of this.g){let n;if(t instanceof Uint8Array)n=new Uint8Array(t);else if(t instanceof Float32Array)n=new Float32Array(t);else{if(!(t instanceof WebGLTexture))throw Error(`Type is not supported: ${t}`);{const i=er(this),s=lh(this);i.activeTexture(i.TEXTURE1),n=Po(s,i,this.m?i.LINEAR:i.NEAREST),i.bindTexture(i.TEXTURE_2D,n);const r=xm(this);i.texImage2D(i.TEXTURE_2D,0,r,this.width,this.height,0,i.RED,i.FLOAT,null),i.bindTexture(i.TEXTURE_2D,null),Do(s,i,n),ah(s,i,!1,()=>{Sm(this),i.clearColor(0,0,0,0),i.clear(i.COLOR_BUFFER_BIT),i.drawArrays(i.TRIANGLE_FAN,0,4),Qc(this)}),oh(s),Qc(this)}}e.push(n)}return new Oe(e,this.m,this.R(),this.canvas,this.l,this.width,this.height)}close(){this.j&&er(this).deleteTexture(Mi(this,2)),yu=-1}};Oe.prototype.close=Oe.prototype.close,Oe.prototype.clone=Oe.prototype.clone,Oe.prototype.getAsWebGLTexture=Oe.prototype.O,Oe.prototype.getAsFloat32Array=Oe.prototype.ja,Oe.prototype.getAsUint8Array=Oe.prototype.ka,Oe.prototype.hasWebGLTexture=Oe.prototype.R,Oe.prototype.hasFloat32Array=Oe.prototype.la,Oe.prototype.hasUint8Array=Oe.prototype.Ha;var yu=250;function ni(e,t){switch(t){case 0:return e.g.find(n=>n instanceof ImageData);case 1:return e.g.find(n=>typeof ImageBitmap<"u"&&n instanceof ImageBitmap);case 2:return e.g.find(n=>typeof WebGLTexture<"u"&&n instanceof WebGLTexture);default:throw Error(`Type is not supported: ${t}`)}}function Mm(e){var t=ni(e,0);if(!t){t=nr(e);const n=Uo(e),i=new Uint8Array(e.width*e.height*4);Do(n,t,Xa(e)),t.readPixels(0,0,e.width,e.height,t.RGBA,t.UNSIGNED_BYTE,i),oh(n),t=new ImageData(new Uint8ClampedArray(i.buffer),e.width,e.height),e.g.push(t)}return t}function Xa(e){let t=ni(e,2);if(!t){const n=nr(e);t=qa(e);const i=ni(e,1)||Mm(e);n.texImage2D(n.TEXTURE_2D,0,n.RGBA,n.RGBA,n.UNSIGNED_BYTE,i),Rr(e)}return t}function nr(e){if(!e.canvas)throw Error("Conversion to different image formats require that a canvas is passed when iniitializing the image.");return e.h||(e.h=wi(e.canvas.getContext("webgl2"),"You cannot use a canvas that is already bound to a different type of rendering context.")),e.h}function Uo(e){return e.l||(e.l=new ch),e.l}function qa(e){const t=nr(e);t.viewport(0,0,e.width,e.height),t.activeTexture(t.TEXTURE0);let n=ni(e,2);return n||(n=Po(Uo(e),t),e.g.push(n),e.m=!0),t.bindTexture(t.TEXTURE_2D,n),n}function Rr(e){e.h.bindTexture(e.h.TEXTURE_2D,null)}function Tu(e){const t=nr(e);return ah(Uo(e),t,!0,()=>function(n,i){const s=n.canvas;if(s.width===n.width&&s.height===n.height)return i();const r=s.width,a=s.height;return s.width=n.width,s.height=n.height,n=i(),s.width=r,s.height=a,n}(e,()=>{if(t.bindFramebuffer(t.FRAMEBUFFER,null),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),t.drawArrays(t.TRIANGLE_FAN,0,4),!(e.canvas instanceof OffscreenCanvas))throw Error("Conversion to ImageBitmap requires that the MediaPipe Tasks is initialized with an OffscreenCanvas");return e.canvas.transferToImageBitmap()}))}var Be=class{constructor(e,t,n,i,s,r,a){this.g=e,this.j=t,this.m=n,this.canvas=i,this.l=s,this.width=r,this.height=a,(this.j||this.m)&&--Au===0&&console.error("You seem to be creating MPImage instances without invoking .close(). This leaks resources.")}Ga(){return!!ni(this,0)}ma(){return!!ni(this,1)}R(){return!!ni(this,2)}Ea(){return Mm(this)}Da(){var e=ni(this,1);return e||(Xa(this),qa(this),e=Tu(this),Rr(this),this.g.push(e),this.j=!0),e}O(){return Xa(this)}clone(){const e=[];for(const t of this.g){let n;if(t instanceof ImageData)n=new ImageData(t.data,this.width,this.height);else if(t instanceof WebGLTexture){const i=nr(this),s=Uo(this);i.activeTexture(i.TEXTURE1),n=Po(s,i),i.bindTexture(i.TEXTURE_2D,n),i.texImage2D(i.TEXTURE_2D,0,i.RGBA,this.width,this.height,0,i.RGBA,i.UNSIGNED_BYTE,null),i.bindTexture(i.TEXTURE_2D,null),Do(s,i,n),ah(s,i,!1,()=>{qa(this),i.clearColor(0,0,0,0),i.clear(i.COLOR_BUFFER_BIT),i.drawArrays(i.TRIANGLE_FAN,0,4),Rr(this)}),oh(s),Rr(this)}else{if(!(t instanceof ImageBitmap))throw Error(`Type is not supported: ${t}`);Xa(this),qa(this),n=Tu(this),Rr(this)}e.push(n)}return new Be(e,this.ma(),this.R(),this.canvas,this.l,this.width,this.height)}close(){this.j&&ni(this,1).close(),this.m&&nr(this).deleteTexture(ni(this,2)),Au=-1}};Be.prototype.close=Be.prototype.close,Be.prototype.clone=Be.prototype.clone,Be.prototype.getAsWebGLTexture=Be.prototype.O,Be.prototype.getAsImageBitmap=Be.prototype.Da,Be.prototype.getAsImageData=Be.prototype.Ea,Be.prototype.hasWebGLTexture=Be.prototype.R,Be.prototype.hasImageBitmap=Be.prototype.ma,Be.prototype.hasImageData=Be.prototype.Ga;var Au=250;function jn(...e){return e.map(([t,n])=>({start:t,end:n}))}const B_=function(e){return class extends e{Ma(){this.i._registerModelResourcesGraphService()}}}((bu=class{constructor(e,t){this.l=!0,this.i=e,this.g=null,this.h=0,this.m=typeof this.i._addIntToInputStream=="function",t!==void 0?this.i.canvas=t:gm()?this.i.canvas=new OffscreenCanvas(1,1):(console.warn("OffscreenCanvas not supported and GraphRunner constructor glCanvas parameter is undefined. Creating backup canvas."),this.i.canvas=document.createElement("canvas"))}async initializeGraph(e){const t=await(await fetch(e)).arrayBuffer();e=!(e.endsWith(".pbtxt")||e.endsWith(".textproto")),this.setGraph(new Uint8Array(t),e)}setGraphFromString(e){this.setGraph(new TextEncoder().encode(e),!1)}setGraph(e,t){const n=e.length,i=this.i._malloc(n);this.i.HEAPU8.set(e,i),t?this.i._changeBinaryGraph(n,i):this.i._changeTextGraph(n,i),this.i._free(i)}configureAudio(e,t,n,i,s){this.i._configureAudio||console.warn('Attempting to use configureAudio without support for input audio. Is build dep ":gl_graph_runner_audio" missing?'),xt(this,i||"input_audio",r=>{xt(this,s=s||"audio_header",a=>{this.i._configureAudio(r,a,e,t,n)})})}setAutoResizeCanvas(e){this.l=e}setAutoRenderToScreen(e){this.i._setAutoRenderToScreen(e)}setGpuBufferVerticalFlip(e){this.i.gpuOriginForWebTexturesIsBottomLeft=e}fa(e){$n(this,"__graph_config__",t=>{e(t)}),xt(this,"__graph_config__",t=>{this.i._getGraphConfig(t,void 0)}),delete this.i.simpleListeners.__graph_config__}attachErrorListener(e){this.i.errorListener=e}attachEmptyPacketListener(e,t){this.i.emptyPacketListeners=this.i.emptyPacketListeners||{},this.i.emptyPacketListeners[e]=t}addAudioToStream(e,t,n){this.addAudioToStreamWithShape(e,0,0,t,n)}addAudioToStreamWithShape(e,t,n,i,s){const r=4*e.length;this.h!==r&&(this.g&&this.i._free(this.g),this.g=this.i._malloc(r),this.h=r),this.i.HEAPF32.set(e,this.g/4),xt(this,i,a=>{this.i._addAudioToInputStream(this.g,t,n,a,s)})}addGpuBufferToStream(e,t,n){xt(this,t,i=>{const[s,r]=vu(this,e,i);this.i._addBoundTextureToStream(i,s,r,n)})}addBoolToStream(e,t,n){xt(this,t,i=>{this.i._addBoolToInputStream(e,i,n)})}addDoubleToStream(e,t,n){xt(this,t,i=>{this.i._addDoubleToInputStream(e,i,n)})}addFloatToStream(e,t,n){xt(this,t,i=>{this.i._addFloatToInputStream(e,i,n)})}addIntToStream(e,t,n){xt(this,t,i=>{this.i._addIntToInputStream(e,i,n)})}addUintToStream(e,t,n){xt(this,t,i=>{this.i._addUintToInputStream(e,i,n)})}addStringToStream(e,t,n){xt(this,t,i=>{xt(this,e,s=>{this.i._addStringToInputStream(s,i,n)})})}addStringRecordToStream(e,t,n){xt(this,t,i=>{xu(this,Object.keys(e),s=>{xu(this,Object.values(e),r=>{this.i._addFlatHashMapToInputStream(s,r,Object.keys(e).length,i,n)})})})}addProtoToStream(e,t,n,i){xt(this,n,s=>{xt(this,t,r=>{const a=this.i._malloc(e.length);this.i.HEAPU8.set(e,a),this.i._addProtoToInputStream(a,e.length,r,s,i),this.i._free(a)})})}addEmptyPacketToStream(e,t){xt(this,e,n=>{this.i._addEmptyPacketToInputStream(n,t)})}addBoolVectorToStream(e,t,n){xt(this,t,i=>{const s=this.i._allocateBoolVector(e.length);if(!s)throw Error("Unable to allocate new bool vector on heap.");for(const r of e)this.i._addBoolVectorEntry(s,r);this.i._addBoolVectorToInputStream(s,i,n)})}addDoubleVectorToStream(e,t,n){xt(this,t,i=>{const s=this.i._allocateDoubleVector(e.length);if(!s)throw Error("Unable to allocate new double vector on heap.");for(const r of e)this.i._addDoubleVectorEntry(s,r);this.i._addDoubleVectorToInputStream(s,i,n)})}addFloatVectorToStream(e,t,n){xt(this,t,i=>{const s=this.i._allocateFloatVector(e.length);if(!s)throw Error("Unable to allocate new float vector on heap.");for(const r of e)this.i._addFloatVectorEntry(s,r);this.i._addFloatVectorToInputStream(s,i,n)})}addIntVectorToStream(e,t,n){xt(this,t,i=>{const s=this.i._allocateIntVector(e.length);if(!s)throw Error("Unable to allocate new int vector on heap.");for(const r of e)this.i._addIntVectorEntry(s,r);this.i._addIntVectorToInputStream(s,i,n)})}addUintVectorToStream(e,t,n){xt(this,t,i=>{const s=this.i._allocateUintVector(e.length);if(!s)throw Error("Unable to allocate new unsigned int vector on heap.");for(const r of e)this.i._addUintVectorEntry(s,r);this.i._addUintVectorToInputStream(s,i,n)})}addStringVectorToStream(e,t,n){xt(this,t,i=>{const s=this.i._allocateStringVector(e.length);if(!s)throw Error("Unable to allocate new string vector on heap.");for(const r of e)xt(this,r,a=>{this.i._addStringVectorEntry(s,a)});this.i._addStringVectorToInputStream(s,i,n)})}addBoolToInputSidePacket(e,t){xt(this,t,n=>{this.i._addBoolToInputSidePacket(e,n)})}addDoubleToInputSidePacket(e,t){xt(this,t,n=>{this.i._addDoubleToInputSidePacket(e,n)})}addFloatToInputSidePacket(e,t){xt(this,t,n=>{this.i._addFloatToInputSidePacket(e,n)})}addIntToInputSidePacket(e,t){xt(this,t,n=>{this.i._addIntToInputSidePacket(e,n)})}addUintToInputSidePacket(e,t){xt(this,t,n=>{this.i._addUintToInputSidePacket(e,n)})}addStringToInputSidePacket(e,t){xt(this,t,n=>{xt(this,e,i=>{this.i._addStringToInputSidePacket(i,n)})})}addProtoToInputSidePacket(e,t,n){xt(this,n,i=>{xt(this,t,s=>{const r=this.i._malloc(e.length);this.i.HEAPU8.set(e,r),this.i._addProtoToInputSidePacket(r,e.length,s,i),this.i._free(r)})})}addBoolVectorToInputSidePacket(e,t){xt(this,t,n=>{const i=this.i._allocateBoolVector(e.length);if(!i)throw Error("Unable to allocate new bool vector on heap.");for(const s of e)this.i._addBoolVectorEntry(i,s);this.i._addBoolVectorToInputSidePacket(i,n)})}addDoubleVectorToInputSidePacket(e,t){xt(this,t,n=>{const i=this.i._allocateDoubleVector(e.length);if(!i)throw Error("Unable to allocate new double vector on heap.");for(const s of e)this.i._addDoubleVectorEntry(i,s);this.i._addDoubleVectorToInputSidePacket(i,n)})}addFloatVectorToInputSidePacket(e,t){xt(this,t,n=>{const i=this.i._allocateFloatVector(e.length);if(!i)throw Error("Unable to allocate new float vector on heap.");for(const s of e)this.i._addFloatVectorEntry(i,s);this.i._addFloatVectorToInputSidePacket(i,n)})}addIntVectorToInputSidePacket(e,t){xt(this,t,n=>{const i=this.i._allocateIntVector(e.length);if(!i)throw Error("Unable to allocate new int vector on heap.");for(const s of e)this.i._addIntVectorEntry(i,s);this.i._addIntVectorToInputSidePacket(i,n)})}addUintVectorToInputSidePacket(e,t){xt(this,t,n=>{const i=this.i._allocateUintVector(e.length);if(!i)throw Error("Unable to allocate new unsigned int vector on heap.");for(const s of e)this.i._addUintVectorEntry(i,s);this.i._addUintVectorToInputSidePacket(i,n)})}addStringVectorToInputSidePacket(e,t){xt(this,t,n=>{const i=this.i._allocateStringVector(e.length);if(!i)throw Error("Unable to allocate new string vector on heap.");for(const s of e)xt(this,s,r=>{this.i._addStringVectorEntry(i,r)});this.i._addStringVectorToInputSidePacket(i,n)})}attachBoolListener(e,t){$n(this,e,t),xt(this,e,n=>{this.i._attachBoolListener(n)})}attachBoolVectorListener(e,t){Ui(this,e,t),xt(this,e,n=>{this.i._attachBoolVectorListener(n)})}attachIntListener(e,t){$n(this,e,t),xt(this,e,n=>{this.i._attachIntListener(n)})}attachIntVectorListener(e,t){Ui(this,e,t),xt(this,e,n=>{this.i._attachIntVectorListener(n)})}attachUintListener(e,t){$n(this,e,t),xt(this,e,n=>{this.i._attachUintListener(n)})}attachUintVectorListener(e,t){Ui(this,e,t),xt(this,e,n=>{this.i._attachUintVectorListener(n)})}attachDoubleListener(e,t){$n(this,e,t),xt(this,e,n=>{this.i._attachDoubleListener(n)})}attachDoubleVectorListener(e,t){Ui(this,e,t),xt(this,e,n=>{this.i._attachDoubleVectorListener(n)})}attachFloatListener(e,t){$n(this,e,t),xt(this,e,n=>{this.i._attachFloatListener(n)})}attachFloatVectorListener(e,t){Ui(this,e,t),xt(this,e,n=>{this.i._attachFloatVectorListener(n)})}attachStringListener(e,t){$n(this,e,t),xt(this,e,n=>{this.i._attachStringListener(n)})}attachStringVectorListener(e,t){Ui(this,e,t),xt(this,e,n=>{this.i._attachStringVectorListener(n)})}attachProtoListener(e,t,n){$n(this,e,t),xt(this,e,i=>{this.i._attachProtoListener(i,n||!1)})}attachProtoVectorListener(e,t,n){Ui(this,e,t),xt(this,e,i=>{this.i._attachProtoVectorListener(i,n||!1)})}attachAudioListener(e,t,n){this.i._attachAudioListener||console.warn('Attempting to use attachAudioListener without support for output audio. Is build dep ":gl_graph_runner_audio_out" missing?'),$n(this,e,(i,s)=>{i=new Float32Array(i.buffer,i.byteOffset,i.length/4),t(i,s)}),xt(this,e,i=>{this.i._attachAudioListener(i,n||!1)})}finishProcessing(){this.i._waitUntilIdle()}closeGraph(){this.i._closeGraph(),this.i.simpleListeners=void 0,this.i.emptyPacketListeners=void 0}},class extends bu{get ha(){return this.i}sa(e,t,n){xt(this,t,i=>{const[s,r]=vu(this,e,i);this.ha._addBoundTextureAsImageToStream(i,s,r,n)})}W(e,t){$n(this,e,t),xt(this,e,n=>{this.ha._attachImageListener(n)})}da(e,t){Ui(this,e,t),xt(this,e,n=>{this.ha._attachImageVectorListener(n)})}}));var bu,Nn=class extends B_{};async function Xt(e,t,n){return async function(i,s,r,a){return F_(i,s,r,a)}(e,n.canvas??(gm()?void 0:document.createElement("canvas")),t,n)}function Em(e,t,n,i){if(e.V){const r=new kp;if(n?.regionOfInterest){if(!e.ra)throw Error("This task doesn't support region-of-interest.");var s=n.regionOfInterest;if(s.left>=s.right||s.top>=s.bottom)throw Error("Expected RectF with left < right and top < bottom.");if(0>s.left||0>s.top||1<s.right||1<s.bottom)throw Error("Expected RectF values to be in [0,1].");vt(r,1,(s.left+s.right)/2),vt(r,2,(s.top+s.bottom)/2),vt(r,4,s.right-s.left),vt(r,3,s.bottom-s.top)}else vt(r,1,.5),vt(r,2,.5),vt(r,4,1),vt(r,3,1);if(n?.rotationDegrees){if(n?.rotationDegrees%90!=0)throw Error("Expected rotation to be a multiple of 90°.");if(vt(r,5,-Math.PI*n.rotationDegrees/180),n?.rotationDegrees%180!=0){const[a,o]=_m(t);n=Ae(r,3)*o/a,s=Ae(r,4)*a/o,vt(r,4,n),vt(r,3,s)}}e.g.addProtoToStream(r.g(),"mediapipe.NormalizedRect",e.V,i)}e.g.sa(t,e.ba,i??performance.now()),e.finishProcessing()}function Fn(e,t,n){if(e.baseOptions?.g())throw Error("Task is not initialized with image mode. 'runningMode' must be set to 'IMAGE'.");Em(e,t,n,e.J+1)}function hi(e,t,n,i){if(!e.baseOptions?.g())throw Error("Task is not initialized with video mode. 'runningMode' must be set to 'VIDEO'.");Em(e,t,n,i)}function ir(e,t,n,i){var s=t.data;const r=t.width,a=r*(t=t.height);if((s instanceof Uint8Array||s instanceof Float32Array)&&s.length!==a)throw Error("Unsupported channel count: "+s.length/a);return e=new Oe([s],n,!1,e.g.i.canvas,e.M,r,t),i?e.clone():e}var cn=class extends Wa{constructor(e,t,n,i){super(e),this.g=e,this.ba=t,this.V=n,this.ra=i,this.M=new ch}l(e,t=!0){if("runningMode"in e&&Br(this.baseOptions,2,!!e.runningMode&&e.runningMode!=="IMAGE"),e.canvas!==void 0&&this.g.i.canvas!==e.canvas)throw Error("You must create a new task to reset the canvas.");return super.l(e,t)}close(){this.M.close(),super.close()}};cn.prototype.close=cn.prototype.close;var yn=class extends cn{constructor(e,t){super(new Nn(e,t),"image_in","norm_rect_in",!1),this.j={detections:[]},yt(e=this.h=new wo,0,1,t=new ge),vt(this.h,2,.5),vt(this.h,3,.3)}get baseOptions(){return Yt(this.h,ge,1)}set baseOptions(e){yt(this.h,0,1,e)}o(e){return"minDetectionConfidence"in e&&vt(this.h,2,e.minDetectionConfidence??.5),"minSuppressionThreshold"in e&&vt(this.h,3,e.minSuppressionThreshold??.3),this.l(e)}F(e,t){return this.j={detections:[]},Fn(this,e,t),this.j}G(e,t,n){return this.j={detections:[]},hi(this,e,n,t),this.j}m(){var e=new tn;de(e,"image_in"),de(e,"norm_rect_in"),jt(e,"detections");const t=new xn;qn(t,S_,this.h);const n=new je;Sn(n,"mediapipe.tasks.vision.face_detector.FaceDetectorGraph"),ce(n,"IMAGE:image_in"),ce(n,"NORM_RECT:norm_rect_in"),qt(n,"DETECTIONS:detections"),n.o(t),Mn(e,n),this.g.attachProtoVectorListener("detections",(i,s)=>{for(const r of i)i=Up(r),this.j.detections.push(pm(i));ft(this,s)}),this.g.attachEmptyPacketListener("detections",i=>{ft(this,i)}),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};yn.prototype.detectForVideo=yn.prototype.G,yn.prototype.detect=yn.prototype.F,yn.prototype.setOptions=yn.prototype.o,yn.createFromModelPath=async function(e,t){return Xt(yn,e,{baseOptions:{modelAssetPath:t}})},yn.createFromModelBuffer=function(e,t){return Xt(yn,e,{baseOptions:{modelAssetBuffer:t}})},yn.createFromOptions=function(e,t){return Xt(yn,e,t)};var hh=jn([61,146],[146,91],[91,181],[181,84],[84,17],[17,314],[314,405],[405,321],[321,375],[375,291],[61,185],[185,40],[40,39],[39,37],[37,0],[0,267],[267,269],[269,270],[270,409],[409,291],[78,95],[95,88],[88,178],[178,87],[87,14],[14,317],[317,402],[402,318],[318,324],[324,308],[78,191],[191,80],[80,81],[81,82],[82,13],[13,312],[312,311],[311,310],[310,415],[415,308]),uh=jn([263,249],[249,390],[390,373],[373,374],[374,380],[380,381],[381,382],[382,362],[263,466],[466,388],[388,387],[387,386],[386,385],[385,384],[384,398],[398,362]),dh=jn([276,283],[283,282],[282,295],[295,285],[300,293],[293,334],[334,296],[296,336]),ym=jn([474,475],[475,476],[476,477],[477,474]),fh=jn([33,7],[7,163],[163,144],[144,145],[145,153],[153,154],[154,155],[155,133],[33,246],[246,161],[161,160],[160,159],[159,158],[158,157],[157,173],[173,133]),ph=jn([46,53],[53,52],[52,65],[65,55],[70,63],[63,105],[105,66],[66,107]),Tm=jn([469,470],[470,471],[471,472],[472,469]),mh=jn([10,338],[338,297],[297,332],[332,284],[284,251],[251,389],[389,356],[356,454],[454,323],[323,361],[361,288],[288,397],[397,365],[365,379],[379,378],[378,400],[400,377],[377,152],[152,148],[148,176],[176,149],[149,150],[150,136],[136,172],[172,58],[58,132],[132,93],[93,234],[234,127],[127,162],[162,21],[21,54],[54,103],[103,67],[67,109],[109,10]),Am=[...hh,...uh,...dh,...fh,...ph,...mh],bm=jn([127,34],[34,139],[139,127],[11,0],[0,37],[37,11],[232,231],[231,120],[120,232],[72,37],[37,39],[39,72],[128,121],[121,47],[47,128],[232,121],[121,128],[128,232],[104,69],[69,67],[67,104],[175,171],[171,148],[148,175],[118,50],[50,101],[101,118],[73,39],[39,40],[40,73],[9,151],[151,108],[108,9],[48,115],[115,131],[131,48],[194,204],[204,211],[211,194],[74,40],[40,185],[185,74],[80,42],[42,183],[183,80],[40,92],[92,186],[186,40],[230,229],[229,118],[118,230],[202,212],[212,214],[214,202],[83,18],[18,17],[17,83],[76,61],[61,146],[146,76],[160,29],[29,30],[30,160],[56,157],[157,173],[173,56],[106,204],[204,194],[194,106],[135,214],[214,192],[192,135],[203,165],[165,98],[98,203],[21,71],[71,68],[68,21],[51,45],[45,4],[4,51],[144,24],[24,23],[23,144],[77,146],[146,91],[91,77],[205,50],[50,187],[187,205],[201,200],[200,18],[18,201],[91,106],[106,182],[182,91],[90,91],[91,181],[181,90],[85,84],[84,17],[17,85],[206,203],[203,36],[36,206],[148,171],[171,140],[140,148],[92,40],[40,39],[39,92],[193,189],[189,244],[244,193],[159,158],[158,28],[28,159],[247,246],[246,161],[161,247],[236,3],[3,196],[196,236],[54,68],[68,104],[104,54],[193,168],[168,8],[8,193],[117,228],[228,31],[31,117],[189,193],[193,55],[55,189],[98,97],[97,99],[99,98],[126,47],[47,100],[100,126],[166,79],[79,218],[218,166],[155,154],[154,26],[26,155],[209,49],[49,131],[131,209],[135,136],[136,150],[150,135],[47,126],[126,217],[217,47],[223,52],[52,53],[53,223],[45,51],[51,134],[134,45],[211,170],[170,140],[140,211],[67,69],[69,108],[108,67],[43,106],[106,91],[91,43],[230,119],[119,120],[120,230],[226,130],[130,247],[247,226],[63,53],[53,52],[52,63],[238,20],[20,242],[242,238],[46,70],[70,156],[156,46],[78,62],[62,96],[96,78],[46,53],[53,63],[63,46],[143,34],[34,227],[227,143],[123,117],[117,111],[111,123],[44,125],[125,19],[19,44],[236,134],[134,51],[51,236],[216,206],[206,205],[205,216],[154,153],[153,22],[22,154],[39,37],[37,167],[167,39],[200,201],[201,208],[208,200],[36,142],[142,100],[100,36],[57,212],[212,202],[202,57],[20,60],[60,99],[99,20],[28,158],[158,157],[157,28],[35,226],[226,113],[113,35],[160,159],[159,27],[27,160],[204,202],[202,210],[210,204],[113,225],[225,46],[46,113],[43,202],[202,204],[204,43],[62,76],[76,77],[77,62],[137,123],[123,116],[116,137],[41,38],[38,72],[72,41],[203,129],[129,142],[142,203],[64,98],[98,240],[240,64],[49,102],[102,64],[64,49],[41,73],[73,74],[74,41],[212,216],[216,207],[207,212],[42,74],[74,184],[184,42],[169,170],[170,211],[211,169],[170,149],[149,176],[176,170],[105,66],[66,69],[69,105],[122,6],[6,168],[168,122],[123,147],[147,187],[187,123],[96,77],[77,90],[90,96],[65,55],[55,107],[107,65],[89,90],[90,180],[180,89],[101,100],[100,120],[120,101],[63,105],[105,104],[104,63],[93,137],[137,227],[227,93],[15,86],[86,85],[85,15],[129,102],[102,49],[49,129],[14,87],[87,86],[86,14],[55,8],[8,9],[9,55],[100,47],[47,121],[121,100],[145,23],[23,22],[22,145],[88,89],[89,179],[179,88],[6,122],[122,196],[196,6],[88,95],[95,96],[96,88],[138,172],[172,136],[136,138],[215,58],[58,172],[172,215],[115,48],[48,219],[219,115],[42,80],[80,81],[81,42],[195,3],[3,51],[51,195],[43,146],[146,61],[61,43],[171,175],[175,199],[199,171],[81,82],[82,38],[38,81],[53,46],[46,225],[225,53],[144,163],[163,110],[110,144],[52,65],[65,66],[66,52],[229,228],[228,117],[117,229],[34,127],[127,234],[234,34],[107,108],[108,69],[69,107],[109,108],[108,151],[151,109],[48,64],[64,235],[235,48],[62,78],[78,191],[191,62],[129,209],[209,126],[126,129],[111,35],[35,143],[143,111],[117,123],[123,50],[50,117],[222,65],[65,52],[52,222],[19,125],[125,141],[141,19],[221,55],[55,65],[65,221],[3,195],[195,197],[197,3],[25,7],[7,33],[33,25],[220,237],[237,44],[44,220],[70,71],[71,139],[139,70],[122,193],[193,245],[245,122],[247,130],[130,33],[33,247],[71,21],[21,162],[162,71],[170,169],[169,150],[150,170],[188,174],[174,196],[196,188],[216,186],[186,92],[92,216],[2,97],[97,167],[167,2],[141,125],[125,241],[241,141],[164,167],[167,37],[37,164],[72,38],[38,12],[12,72],[38,82],[82,13],[13,38],[63,68],[68,71],[71,63],[226,35],[35,111],[111,226],[101,50],[50,205],[205,101],[206,92],[92,165],[165,206],[209,198],[198,217],[217,209],[165,167],[167,97],[97,165],[220,115],[115,218],[218,220],[133,112],[112,243],[243,133],[239,238],[238,241],[241,239],[214,135],[135,169],[169,214],[190,173],[173,133],[133,190],[171,208],[208,32],[32,171],[125,44],[44,237],[237,125],[86,87],[87,178],[178,86],[85,86],[86,179],[179,85],[84,85],[85,180],[180,84],[83,84],[84,181],[181,83],[201,83],[83,182],[182,201],[137,93],[93,132],[132,137],[76,62],[62,183],[183,76],[61,76],[76,184],[184,61],[57,61],[61,185],[185,57],[212,57],[57,186],[186,212],[214,207],[207,187],[187,214],[34,143],[143,156],[156,34],[79,239],[239,237],[237,79],[123,137],[137,177],[177,123],[44,1],[1,4],[4,44],[201,194],[194,32],[32,201],[64,102],[102,129],[129,64],[213,215],[215,138],[138,213],[59,166],[166,219],[219,59],[242,99],[99,97],[97,242],[2,94],[94,141],[141,2],[75,59],[59,235],[235,75],[24,110],[110,228],[228,24],[25,130],[130,226],[226,25],[23,24],[24,229],[229,23],[22,23],[23,230],[230,22],[26,22],[22,231],[231,26],[112,26],[26,232],[232,112],[189,190],[190,243],[243,189],[221,56],[56,190],[190,221],[28,56],[56,221],[221,28],[27,28],[28,222],[222,27],[29,27],[27,223],[223,29],[30,29],[29,224],[224,30],[247,30],[30,225],[225,247],[238,79],[79,20],[20,238],[166,59],[59,75],[75,166],[60,75],[75,240],[240,60],[147,177],[177,215],[215,147],[20,79],[79,166],[166,20],[187,147],[147,213],[213,187],[112,233],[233,244],[244,112],[233,128],[128,245],[245,233],[128,114],[114,188],[188,128],[114,217],[217,174],[174,114],[131,115],[115,220],[220,131],[217,198],[198,236],[236,217],[198,131],[131,134],[134,198],[177,132],[132,58],[58,177],[143,35],[35,124],[124,143],[110,163],[163,7],[7,110],[228,110],[110,25],[25,228],[356,389],[389,368],[368,356],[11,302],[302,267],[267,11],[452,350],[350,349],[349,452],[302,303],[303,269],[269,302],[357,343],[343,277],[277,357],[452,453],[453,357],[357,452],[333,332],[332,297],[297,333],[175,152],[152,377],[377,175],[347,348],[348,330],[330,347],[303,304],[304,270],[270,303],[9,336],[336,337],[337,9],[278,279],[279,360],[360,278],[418,262],[262,431],[431,418],[304,408],[408,409],[409,304],[310,415],[415,407],[407,310],[270,409],[409,410],[410,270],[450,348],[348,347],[347,450],[422,430],[430,434],[434,422],[313,314],[314,17],[17,313],[306,307],[307,375],[375,306],[387,388],[388,260],[260,387],[286,414],[414,398],[398,286],[335,406],[406,418],[418,335],[364,367],[367,416],[416,364],[423,358],[358,327],[327,423],[251,284],[284,298],[298,251],[281,5],[5,4],[4,281],[373,374],[374,253],[253,373],[307,320],[320,321],[321,307],[425,427],[427,411],[411,425],[421,313],[313,18],[18,421],[321,405],[405,406],[406,321],[320,404],[404,405],[405,320],[315,16],[16,17],[17,315],[426,425],[425,266],[266,426],[377,400],[400,369],[369,377],[322,391],[391,269],[269,322],[417,465],[465,464],[464,417],[386,257],[257,258],[258,386],[466,260],[260,388],[388,466],[456,399],[399,419],[419,456],[284,332],[332,333],[333,284],[417,285],[285,8],[8,417],[346,340],[340,261],[261,346],[413,441],[441,285],[285,413],[327,460],[460,328],[328,327],[355,371],[371,329],[329,355],[392,439],[439,438],[438,392],[382,341],[341,256],[256,382],[429,420],[420,360],[360,429],[364,394],[394,379],[379,364],[277,343],[343,437],[437,277],[443,444],[444,283],[283,443],[275,440],[440,363],[363,275],[431,262],[262,369],[369,431],[297,338],[338,337],[337,297],[273,375],[375,321],[321,273],[450,451],[451,349],[349,450],[446,342],[342,467],[467,446],[293,334],[334,282],[282,293],[458,461],[461,462],[462,458],[276,353],[353,383],[383,276],[308,324],[324,325],[325,308],[276,300],[300,293],[293,276],[372,345],[345,447],[447,372],[352,345],[345,340],[340,352],[274,1],[1,19],[19,274],[456,248],[248,281],[281,456],[436,427],[427,425],[425,436],[381,256],[256,252],[252,381],[269,391],[391,393],[393,269],[200,199],[199,428],[428,200],[266,330],[330,329],[329,266],[287,273],[273,422],[422,287],[250,462],[462,328],[328,250],[258,286],[286,384],[384,258],[265,353],[353,342],[342,265],[387,259],[259,257],[257,387],[424,431],[431,430],[430,424],[342,353],[353,276],[276,342],[273,335],[335,424],[424,273],[292,325],[325,307],[307,292],[366,447],[447,345],[345,366],[271,303],[303,302],[302,271],[423,266],[266,371],[371,423],[294,455],[455,460],[460,294],[279,278],[278,294],[294,279],[271,272],[272,304],[304,271],[432,434],[434,427],[427,432],[272,407],[407,408],[408,272],[394,430],[430,431],[431,394],[395,369],[369,400],[400,395],[334,333],[333,299],[299,334],[351,417],[417,168],[168,351],[352,280],[280,411],[411,352],[325,319],[319,320],[320,325],[295,296],[296,336],[336,295],[319,403],[403,404],[404,319],[330,348],[348,349],[349,330],[293,298],[298,333],[333,293],[323,454],[454,447],[447,323],[15,16],[16,315],[315,15],[358,429],[429,279],[279,358],[14,15],[15,316],[316,14],[285,336],[336,9],[9,285],[329,349],[349,350],[350,329],[374,380],[380,252],[252,374],[318,402],[402,403],[403,318],[6,197],[197,419],[419,6],[318,319],[319,325],[325,318],[367,364],[364,365],[365,367],[435,367],[367,397],[397,435],[344,438],[438,439],[439,344],[272,271],[271,311],[311,272],[195,5],[5,281],[281,195],[273,287],[287,291],[291,273],[396,428],[428,199],[199,396],[311,271],[271,268],[268,311],[283,444],[444,445],[445,283],[373,254],[254,339],[339,373],[282,334],[334,296],[296,282],[449,347],[347,346],[346,449],[264,447],[447,454],[454,264],[336,296],[296,299],[299,336],[338,10],[10,151],[151,338],[278,439],[439,455],[455,278],[292,407],[407,415],[415,292],[358,371],[371,355],[355,358],[340,345],[345,372],[372,340],[346,347],[347,280],[280,346],[442,443],[443,282],[282,442],[19,94],[94,370],[370,19],[441,442],[442,295],[295,441],[248,419],[419,197],[197,248],[263,255],[255,359],[359,263],[440,275],[275,274],[274,440],[300,383],[383,368],[368,300],[351,412],[412,465],[465,351],[263,467],[467,466],[466,263],[301,368],[368,389],[389,301],[395,378],[378,379],[379,395],[412,351],[351,419],[419,412],[436,426],[426,322],[322,436],[2,164],[164,393],[393,2],[370,462],[462,461],[461,370],[164,0],[0,267],[267,164],[302,11],[11,12],[12,302],[268,12],[12,13],[13,268],[293,300],[300,301],[301,293],[446,261],[261,340],[340,446],[330,266],[266,425],[425,330],[426,423],[423,391],[391,426],[429,355],[355,437],[437,429],[391,327],[327,326],[326,391],[440,457],[457,438],[438,440],[341,382],[382,362],[362,341],[459,457],[457,461],[461,459],[434,430],[430,394],[394,434],[414,463],[463,362],[362,414],[396,369],[369,262],[262,396],[354,461],[461,457],[457,354],[316,403],[403,402],[402,316],[315,404],[404,403],[403,315],[314,405],[405,404],[404,314],[313,406],[406,405],[405,313],[421,418],[418,406],[406,421],[366,401],[401,361],[361,366],[306,408],[408,407],[407,306],[291,409],[409,408],[408,291],[287,410],[410,409],[409,287],[432,436],[436,410],[410,432],[434,416],[416,411],[411,434],[264,368],[368,383],[383,264],[309,438],[438,457],[457,309],[352,376],[376,401],[401,352],[274,275],[275,4],[4,274],[421,428],[428,262],[262,421],[294,327],[327,358],[358,294],[433,416],[416,367],[367,433],[289,455],[455,439],[439,289],[462,370],[370,326],[326,462],[2,326],[326,370],[370,2],[305,460],[460,455],[455,305],[254,449],[449,448],[448,254],[255,261],[261,446],[446,255],[253,450],[450,449],[449,253],[252,451],[451,450],[450,252],[256,452],[452,451],[451,256],[341,453],[453,452],[452,341],[413,464],[464,463],[463,413],[441,413],[413,414],[414,441],[258,442],[442,441],[441,258],[257,443],[443,442],[442,257],[259,444],[444,443],[443,259],[260,445],[445,444],[444,260],[467,342],[342,445],[445,467],[459,458],[458,250],[250,459],[289,392],[392,290],[290,289],[290,328],[328,460],[460,290],[376,433],[433,435],[435,376],[250,290],[290,392],[392,250],[411,416],[416,433],[433,411],[341,463],[463,464],[464,341],[453,464],[464,465],[465,453],[357,465],[465,412],[412,357],[343,412],[412,399],[399,343],[360,363],[363,440],[440,360],[437,399],[399,456],[456,437],[420,456],[456,363],[363,420],[401,435],[435,288],[288,401],[372,383],[383,353],[353,372],[339,255],[255,249],[249,339],[448,261],[261,255],[255,448],[133,243],[243,190],[190,133],[133,155],[155,112],[112,133],[33,246],[246,247],[247,33],[33,130],[130,25],[25,33],[398,384],[384,286],[286,398],[362,398],[398,414],[414,362],[362,463],[463,341],[341,362],[263,359],[359,467],[467,263],[263,249],[249,255],[255,263],[466,467],[467,260],[260,466],[75,60],[60,166],[166,75],[238,239],[239,79],[79,238],[162,127],[127,139],[139,162],[72,11],[11,37],[37,72],[121,232],[232,120],[120,121],[73,72],[72,39],[39,73],[114,128],[128,47],[47,114],[233,232],[232,128],[128,233],[103,104],[104,67],[67,103],[152,175],[175,148],[148,152],[119,118],[118,101],[101,119],[74,73],[73,40],[40,74],[107,9],[9,108],[108,107],[49,48],[48,131],[131,49],[32,194],[194,211],[211,32],[184,74],[74,185],[185,184],[191,80],[80,183],[183,191],[185,40],[40,186],[186,185],[119,230],[230,118],[118,119],[210,202],[202,214],[214,210],[84,83],[83,17],[17,84],[77,76],[76,146],[146,77],[161,160],[160,30],[30,161],[190,56],[56,173],[173,190],[182,106],[106,194],[194,182],[138,135],[135,192],[192,138],[129,203],[203,98],[98,129],[54,21],[21,68],[68,54],[5,51],[51,4],[4,5],[145,144],[144,23],[23,145],[90,77],[77,91],[91,90],[207,205],[205,187],[187,207],[83,201],[201,18],[18,83],[181,91],[91,182],[182,181],[180,90],[90,181],[181,180],[16,85],[85,17],[17,16],[205,206],[206,36],[36,205],[176,148],[148,140],[140,176],[165,92],[92,39],[39,165],[245,193],[193,244],[244,245],[27,159],[159,28],[28,27],[30,247],[247,161],[161,30],[174,236],[236,196],[196,174],[103,54],[54,104],[104,103],[55,193],[193,8],[8,55],[111,117],[117,31],[31,111],[221,189],[189,55],[55,221],[240,98],[98,99],[99,240],[142,126],[126,100],[100,142],[219,166],[166,218],[218,219],[112,155],[155,26],[26,112],[198,209],[209,131],[131,198],[169,135],[135,150],[150,169],[114,47],[47,217],[217,114],[224,223],[223,53],[53,224],[220,45],[45,134],[134,220],[32,211],[211,140],[140,32],[109,67],[67,108],[108,109],[146,43],[43,91],[91,146],[231,230],[230,120],[120,231],[113,226],[226,247],[247,113],[105,63],[63,52],[52,105],[241,238],[238,242],[242,241],[124,46],[46,156],[156,124],[95,78],[78,96],[96,95],[70,46],[46,63],[63,70],[116,143],[143,227],[227,116],[116,123],[123,111],[111,116],[1,44],[44,19],[19,1],[3,236],[236,51],[51,3],[207,216],[216,205],[205,207],[26,154],[154,22],[22,26],[165,39],[39,167],[167,165],[199,200],[200,208],[208,199],[101,36],[36,100],[100,101],[43,57],[57,202],[202,43],[242,20],[20,99],[99,242],[56,28],[28,157],[157,56],[124,35],[35,113],[113,124],[29,160],[160,27],[27,29],[211,204],[204,210],[210,211],[124,113],[113,46],[46,124],[106,43],[43,204],[204,106],[96,62],[62,77],[77,96],[227,137],[137,116],[116,227],[73,41],[41,72],[72,73],[36,203],[203,142],[142,36],[235,64],[64,240],[240,235],[48,49],[49,64],[64,48],[42,41],[41,74],[74,42],[214,212],[212,207],[207,214],[183,42],[42,184],[184,183],[210,169],[169,211],[211,210],[140,170],[170,176],[176,140],[104,105],[105,69],[69,104],[193,122],[122,168],[168,193],[50,123],[123,187],[187,50],[89,96],[96,90],[90,89],[66,65],[65,107],[107,66],[179,89],[89,180],[180,179],[119,101],[101,120],[120,119],[68,63],[63,104],[104,68],[234,93],[93,227],[227,234],[16,15],[15,85],[85,16],[209,129],[129,49],[49,209],[15,14],[14,86],[86,15],[107,55],[55,9],[9,107],[120,100],[100,121],[121,120],[153,145],[145,22],[22,153],[178,88],[88,179],[179,178],[197,6],[6,196],[196,197],[89,88],[88,96],[96,89],[135,138],[138,136],[136,135],[138,215],[215,172],[172,138],[218,115],[115,219],[219,218],[41,42],[42,81],[81,41],[5,195],[195,51],[51,5],[57,43],[43,61],[61,57],[208,171],[171,199],[199,208],[41,81],[81,38],[38,41],[224,53],[53,225],[225,224],[24,144],[144,110],[110,24],[105,52],[52,66],[66,105],[118,229],[229,117],[117,118],[227,34],[34,234],[234,227],[66,107],[107,69],[69,66],[10,109],[109,151],[151,10],[219,48],[48,235],[235,219],[183,62],[62,191],[191,183],[142,129],[129,126],[126,142],[116,111],[111,143],[143,116],[118,117],[117,50],[50,118],[223,222],[222,52],[52,223],[94,19],[19,141],[141,94],[222,221],[221,65],[65,222],[196,3],[3,197],[197,196],[45,220],[220,44],[44,45],[156,70],[70,139],[139,156],[188,122],[122,245],[245,188],[139,71],[71,162],[162,139],[149,170],[170,150],[150,149],[122,188],[188,196],[196,122],[206,216],[216,92],[92,206],[164,2],[2,167],[167,164],[242,141],[141,241],[241,242],[0,164],[164,37],[37,0],[11,72],[72,12],[12,11],[12,38],[38,13],[13,12],[70,63],[63,71],[71,70],[31,226],[226,111],[111,31],[36,101],[101,205],[205,36],[203,206],[206,165],[165,203],[126,209],[209,217],[217,126],[98,165],[165,97],[97,98],[237,220],[220,218],[218,237],[237,239],[239,241],[241,237],[210,214],[214,169],[169,210],[140,171],[171,32],[32,140],[241,125],[125,237],[237,241],[179,86],[86,178],[178,179],[180,85],[85,179],[179,180],[181,84],[84,180],[180,181],[182,83],[83,181],[181,182],[194,201],[201,182],[182,194],[177,137],[137,132],[132,177],[184,76],[76,183],[183,184],[185,61],[61,184],[184,185],[186,57],[57,185],[185,186],[216,212],[212,186],[186,216],[192,214],[214,187],[187,192],[139,34],[34,156],[156,139],[218,79],[79,237],[237,218],[147,123],[123,177],[177,147],[45,44],[44,4],[4,45],[208,201],[201,32],[32,208],[98,64],[64,129],[129,98],[192,213],[213,138],[138,192],[235,59],[59,219],[219,235],[141,242],[242,97],[97,141],[97,2],[2,141],[141,97],[240,75],[75,235],[235,240],[229,24],[24,228],[228,229],[31,25],[25,226],[226,31],[230,23],[23,229],[229,230],[231,22],[22,230],[230,231],[232,26],[26,231],[231,232],[233,112],[112,232],[232,233],[244,189],[189,243],[243,244],[189,221],[221,190],[190,189],[222,28],[28,221],[221,222],[223,27],[27,222],[222,223],[224,29],[29,223],[223,224],[225,30],[30,224],[224,225],[113,247],[247,225],[225,113],[99,60],[60,240],[240,99],[213,147],[147,215],[215,213],[60,20],[20,166],[166,60],[192,187],[187,213],[213,192],[243,112],[112,244],[244,243],[244,233],[233,245],[245,244],[245,128],[128,188],[188,245],[188,114],[114,174],[174,188],[134,131],[131,220],[220,134],[174,217],[217,236],[236,174],[236,198],[198,134],[134,236],[215,177],[177,58],[58,215],[156,143],[143,124],[124,156],[25,110],[110,7],[7,25],[31,228],[228,25],[25,31],[264,356],[356,368],[368,264],[0,11],[11,267],[267,0],[451,452],[452,349],[349,451],[267,302],[302,269],[269,267],[350,357],[357,277],[277,350],[350,452],[452,357],[357,350],[299,333],[333,297],[297,299],[396,175],[175,377],[377,396],[280,347],[347,330],[330,280],[269,303],[303,270],[270,269],[151,9],[9,337],[337,151],[344,278],[278,360],[360,344],[424,418],[418,431],[431,424],[270,304],[304,409],[409,270],[272,310],[310,407],[407,272],[322,270],[270,410],[410,322],[449,450],[450,347],[347,449],[432,422],[422,434],[434,432],[18,313],[313,17],[17,18],[291,306],[306,375],[375,291],[259,387],[387,260],[260,259],[424,335],[335,418],[418,424],[434,364],[364,416],[416,434],[391,423],[423,327],[327,391],[301,251],[251,298],[298,301],[275,281],[281,4],[4,275],[254,373],[373,253],[253,254],[375,307],[307,321],[321,375],[280,425],[425,411],[411,280],[200,421],[421,18],[18,200],[335,321],[321,406],[406,335],[321,320],[320,405],[405,321],[314,315],[315,17],[17,314],[423,426],[426,266],[266,423],[396,377],[377,369],[369,396],[270,322],[322,269],[269,270],[413,417],[417,464],[464,413],[385,386],[386,258],[258,385],[248,456],[456,419],[419,248],[298,284],[284,333],[333,298],[168,417],[417,8],[8,168],[448,346],[346,261],[261,448],[417,413],[413,285],[285,417],[326,327],[327,328],[328,326],[277,355],[355,329],[329,277],[309,392],[392,438],[438,309],[381,382],[382,256],[256,381],[279,429],[429,360],[360,279],[365,364],[364,379],[379,365],[355,277],[277,437],[437,355],[282,443],[443,283],[283,282],[281,275],[275,363],[363,281],[395,431],[431,369],[369,395],[299,297],[297,337],[337,299],[335,273],[273,321],[321,335],[348,450],[450,349],[349,348],[359,446],[446,467],[467,359],[283,293],[293,282],[282,283],[250,458],[458,462],[462,250],[300,276],[276,383],[383,300],[292,308],[308,325],[325,292],[283,276],[276,293],[293,283],[264,372],[372,447],[447,264],[346,352],[352,340],[340,346],[354,274],[274,19],[19,354],[363,456],[456,281],[281,363],[426,436],[436,425],[425,426],[380,381],[381,252],[252,380],[267,269],[269,393],[393,267],[421,200],[200,428],[428,421],[371,266],[266,329],[329,371],[432,287],[287,422],[422,432],[290,250],[250,328],[328,290],[385,258],[258,384],[384,385],[446,265],[265,342],[342,446],[386,387],[387,257],[257,386],[422,424],[424,430],[430,422],[445,342],[342,276],[276,445],[422,273],[273,424],[424,422],[306,292],[292,307],[307,306],[352,366],[366,345],[345,352],[268,271],[271,302],[302,268],[358,423],[423,371],[371,358],[327,294],[294,460],[460,327],[331,279],[279,294],[294,331],[303,271],[271,304],[304,303],[436,432],[432,427],[427,436],[304,272],[272,408],[408,304],[395,394],[394,431],[431,395],[378,395],[395,400],[400,378],[296,334],[334,299],[299,296],[6,351],[351,168],[168,6],[376,352],[352,411],[411,376],[307,325],[325,320],[320,307],[285,295],[295,336],[336,285],[320,319],[319,404],[404,320],[329,330],[330,349],[349,329],[334,293],[293,333],[333,334],[366,323],[323,447],[447,366],[316,15],[15,315],[315,316],[331,358],[358,279],[279,331],[317,14],[14,316],[316,317],[8,285],[285,9],[9,8],[277,329],[329,350],[350,277],[253,374],[374,252],[252,253],[319,318],[318,403],[403,319],[351,6],[6,419],[419,351],[324,318],[318,325],[325,324],[397,367],[367,365],[365,397],[288,435],[435,397],[397,288],[278,344],[344,439],[439,278],[310,272],[272,311],[311,310],[248,195],[195,281],[281,248],[375,273],[273,291],[291,375],[175,396],[396,199],[199,175],[312,311],[311,268],[268,312],[276,283],[283,445],[445,276],[390,373],[373,339],[339,390],[295,282],[282,296],[296,295],[448,449],[449,346],[346,448],[356,264],[264,454],[454,356],[337,336],[336,299],[299,337],[337,338],[338,151],[151,337],[294,278],[278,455],[455,294],[308,292],[292,415],[415,308],[429,358],[358,355],[355,429],[265,340],[340,372],[372,265],[352,346],[346,280],[280,352],[295,442],[442,282],[282,295],[354,19],[19,370],[370,354],[285,441],[441,295],[295,285],[195,248],[248,197],[197,195],[457,440],[440,274],[274,457],[301,300],[300,368],[368,301],[417,351],[351,465],[465,417],[251,301],[301,389],[389,251],[394,395],[395,379],[379,394],[399,412],[412,419],[419,399],[410,436],[436,322],[322,410],[326,2],[2,393],[393,326],[354,370],[370,461],[461,354],[393,164],[164,267],[267,393],[268,302],[302,12],[12,268],[312,268],[268,13],[13,312],[298,293],[293,301],[301,298],[265,446],[446,340],[340,265],[280,330],[330,425],[425,280],[322,426],[426,391],[391,322],[420,429],[429,437],[437,420],[393,391],[391,326],[326,393],[344,440],[440,438],[438,344],[458,459],[459,461],[461,458],[364,434],[434,394],[394,364],[428,396],[396,262],[262,428],[274,354],[354,457],[457,274],[317,316],[316,402],[402,317],[316,315],[315,403],[403,316],[315,314],[314,404],[404,315],[314,313],[313,405],[405,314],[313,421],[421,406],[406,313],[323,366],[366,361],[361,323],[292,306],[306,407],[407,292],[306,291],[291,408],[408,306],[291,287],[287,409],[409,291],[287,432],[432,410],[410,287],[427,434],[434,411],[411,427],[372,264],[264,383],[383,372],[459,309],[309,457],[457,459],[366,352],[352,401],[401,366],[1,274],[274,4],[4,1],[418,421],[421,262],[262,418],[331,294],[294,358],[358,331],[435,433],[433,367],[367,435],[392,289],[289,439],[439,392],[328,462],[462,326],[326,328],[94,2],[2,370],[370,94],[289,305],[305,455],[455,289],[339,254],[254,448],[448,339],[359,255],[255,446],[446,359],[254,253],[253,449],[449,254],[253,252],[252,450],[450,253],[252,256],[256,451],[451,252],[256,341],[341,452],[452,256],[414,413],[413,463],[463,414],[286,441],[441,414],[414,286],[286,258],[258,441],[441,286],[258,257],[257,442],[442,258],[257,259],[259,443],[443,257],[259,260],[260,444],[444,259],[260,467],[467,445],[445,260],[309,459],[459,250],[250,309],[305,289],[289,290],[290,305],[305,290],[290,460],[460,305],[401,376],[376,435],[435,401],[309,250],[250,392],[392,309],[376,411],[411,433],[433,376],[453,341],[341,464],[464,453],[357,453],[453,465],[465,357],[343,357],[357,412],[412,343],[437,343],[343,399],[399,437],[344,360],[360,440],[440,344],[420,437],[437,456],[456,420],[360,420],[420,363],[363,360],[361,401],[401,288],[288,361],[265,372],[372,353],[353,265],[390,339],[339,249],[249,390],[339,448],[448,255],[255,339]);function wu(e){e.u={faceLandmarks:[],faceBlendshapes:[],facialTransformationMatrixes:[]}}var Se=class extends cn{constructor(e,t){super(new Nn(e,t),"image_in","norm_rect",!1),this.u={faceLandmarks:[],faceBlendshapes:[],facialTransformationMatrixes:[]},this.outputFacialTransformationMatrixes=this.outputFaceBlendshapes=!1,yt(e=this.h=new Kp,0,1,t=new ge),this.H=new jp,yt(this.h,0,3,this.H),this.j=new wo,yt(this.h,0,2,this.j),ai(this.j,4,1),vt(this.j,2,.5),vt(this.H,2,.5),vt(this.h,4,.5)}get baseOptions(){return Yt(this.h,ge,1)}set baseOptions(e){yt(this.h,0,1,e)}o(e){return"numFaces"in e&&ai(this.j,4,e.numFaces??1),"minFaceDetectionConfidence"in e&&vt(this.j,2,e.minFaceDetectionConfidence??.5),"minTrackingConfidence"in e&&vt(this.h,4,e.minTrackingConfidence??.5),"minFacePresenceConfidence"in e&&vt(this.H,2,e.minFacePresenceConfidence??.5),"outputFaceBlendshapes"in e&&(this.outputFaceBlendshapes=!!e.outputFaceBlendshapes),"outputFacialTransformationMatrixes"in e&&(this.outputFacialTransformationMatrixes=!!e.outputFacialTransformationMatrixes),this.l(e)}F(e,t){return wu(this),Fn(this,e,t),this.u}G(e,t,n){return wu(this),hi(this,e,n,t),this.u}m(){var e=new tn;de(e,"image_in"),de(e,"norm_rect"),jt(e,"face_landmarks");const t=new xn;qn(t,E_,this.h);const n=new je;Sn(n,"mediapipe.tasks.vision.face_landmarker.FaceLandmarkerGraph"),ce(n,"IMAGE:image_in"),ce(n,"NORM_RECT:norm_rect"),qt(n,"NORM_LANDMARKS:face_landmarks"),n.o(t),Mn(e,n),this.g.attachProtoVectorListener("face_landmarks",(i,s)=>{for(const r of i)i=Kr(r),this.u.faceLandmarks.push(Ro(i));ft(this,s)}),this.g.attachEmptyPacketListener("face_landmarks",i=>{ft(this,i)}),this.outputFaceBlendshapes&&(jt(e,"blendshapes"),qt(n,"BLENDSHAPES:blendshapes"),this.g.attachProtoVectorListener("blendshapes",(i,s)=>{if(this.outputFaceBlendshapes)for(const r of i)i=Ao(r),this.u.faceBlendshapes.push(sh(i.g()??[]));ft(this,s)}),this.g.attachEmptyPacketListener("blendshapes",i=>{ft(this,i)})),this.outputFacialTransformationMatrixes&&(jt(e,"face_geometry"),qt(n,"FACE_GEOMETRY:face_geometry"),this.g.attachProtoVectorListener("face_geometry",(i,s)=>{if(this.outputFacialTransformationMatrixes)for(const r of i)(i=Yt(M_(r),Bp,2))&&this.u.facialTransformationMatrixes.push({rows:Xn(Dn(i,1),0)??0,columns:Xn(Dn(i,2),0)??0,data:Xs(i,3,Qi).slice()??[]});ft(this,s)}),this.g.attachEmptyPacketListener("face_geometry",i=>{ft(this,i)})),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};Se.prototype.detectForVideo=Se.prototype.G,Se.prototype.detect=Se.prototype.F,Se.prototype.setOptions=Se.prototype.o,Se.createFromModelPath=function(e,t){return Xt(Se,e,{baseOptions:{modelAssetPath:t}})},Se.createFromModelBuffer=function(e,t){return Xt(Se,e,{baseOptions:{modelAssetBuffer:t}})},Se.createFromOptions=function(e,t){return Xt(Se,e,t)},Se.FACE_LANDMARKS_LIPS=hh,Se.FACE_LANDMARKS_LEFT_EYE=uh,Se.FACE_LANDMARKS_LEFT_EYEBROW=dh,Se.FACE_LANDMARKS_LEFT_IRIS=ym,Se.FACE_LANDMARKS_RIGHT_EYE=fh,Se.FACE_LANDMARKS_RIGHT_EYEBROW=ph,Se.FACE_LANDMARKS_RIGHT_IRIS=Tm,Se.FACE_LANDMARKS_FACE_OVAL=mh,Se.FACE_LANDMARKS_CONTOURS=Am,Se.FACE_LANDMARKS_TESSELATION=bm;var Zn=class extends cn{constructor(e,t){super(new Nn(e,t),"image_in","norm_rect",!0),yt(e=this.j=new Zp,0,1,t=new ge)}get baseOptions(){return Yt(this.j,ge,1)}set baseOptions(e){yt(this.j,0,1,e)}o(e){return super.l(e)}Pa(e,t,n){const i=typeof t!="function"?t:{};if(this.h=typeof t=="function"?t:n,Fn(this,e,i??{}),!this.h)return this.u}m(){var e=new tn;de(e,"image_in"),de(e,"norm_rect"),jt(e,"stylized_image");const t=new xn;qn(t,y_,this.j);const n=new je;Sn(n,"mediapipe.tasks.vision.face_stylizer.FaceStylizerGraph"),ce(n,"IMAGE:image_in"),ce(n,"NORM_RECT:norm_rect"),qt(n,"STYLIZED_IMAGE:stylized_image"),n.o(t),Mn(e,n),this.g.W("stylized_image",(i,s)=>{var r=!this.h,a=i.data,o=i.width;const c=o*(i=i.height);if(a instanceof Uint8Array)if(a.length===3*c){const l=new Uint8ClampedArray(4*c);for(let h=0;h<c;++h)l[4*h]=a[3*h],l[4*h+1]=a[3*h+1],l[4*h+2]=a[3*h+2],l[4*h+3]=255;a=new ImageData(l,o,i)}else{if(a.length!==4*c)throw Error("Unsupported channel count: "+a.length/c);a=new ImageData(new Uint8ClampedArray(a.buffer,a.byteOffset,a.length),o,i)}else if(!(a instanceof WebGLTexture))throw Error(`Unsupported format: ${a.constructor.name}`);o=new Be([a],!1,!1,this.g.i.canvas,this.M,o,i),this.u=r=r?o.clone():o,this.h&&this.h(r),ft(this,s)}),this.g.attachEmptyPacketListener("stylized_image",i=>{this.u=null,this.h&&this.h(null),ft(this,i)}),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};Zn.prototype.stylize=Zn.prototype.Pa,Zn.prototype.setOptions=Zn.prototype.o,Zn.createFromModelPath=function(e,t){return Xt(Zn,e,{baseOptions:{modelAssetPath:t}})},Zn.createFromModelBuffer=function(e,t){return Xt(Zn,e,{baseOptions:{modelAssetBuffer:t}})},Zn.createFromOptions=function(e,t){return Xt(Zn,e,t)};var gh=jn([0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]);function Ru(e){e.gestures=[],e.landmarks=[],e.worldLandmarks=[],e.handedness=[]}function Cu(e){return e.gestures.length===0?{gestures:[],landmarks:[],worldLandmarks:[],handedness:[],handednesses:[]}:{gestures:e.gestures,landmarks:e.landmarks,worldLandmarks:e.worldLandmarks,handedness:e.handedness,handednesses:e.handedness}}function Lu(e,t=!0){const n=[];for(const s of e){var i=Ao(s);e=[];for(const r of i.g())i=t&&Dn(r,1)!=null?Xn(Dn(r,1),0):-1,e.push({score:Ae(r,2)??0,index:i,categoryName:ri(r,3)??"",displayName:ri(r,4)??""});n.push(e)}return n}var dn=class extends cn{constructor(e,t){super(new Nn(e,t),"image_in","norm_rect",!1),this.gestures=[],this.landmarks=[],this.worldLandmarks=[],this.handedness=[],yt(e=this.v=new sm,0,1,t=new ge),this.A=new Ql,yt(this.v,0,2,this.A),this.u=new Zl,yt(this.A,0,3,this.u),this.h=new em,yt(this.A,0,2,this.h),this.j=new T_,yt(this.v,0,3,this.j),vt(this.h,2,.5),vt(this.A,4,.5),vt(this.u,2,.5)}get baseOptions(){return Yt(this.v,ge,1)}set baseOptions(e){yt(this.v,0,1,e)}o(e){if(ai(this.h,3,e.numHands??1),"minHandDetectionConfidence"in e&&vt(this.h,2,e.minHandDetectionConfidence??.5),"minTrackingConfidence"in e&&vt(this.A,4,e.minTrackingConfidence??.5),"minHandPresenceConfidence"in e&&vt(this.u,2,e.minHandPresenceConfidence??.5),e.cannedGesturesClassifierOptions){var t=new ws,n=t,i=Zc(e.cannedGesturesClassifierOptions,Yt(this.j,ws,3)?.h());yt(n,0,2,i),yt(this.j,0,3,t)}else e.cannedGesturesClassifierOptions===void 0&&Yt(this.j,ws,3)?.g();return e.customGesturesClassifierOptions?(yt(n=t=new ws,0,2,i=Zc(e.customGesturesClassifierOptions,Yt(this.j,ws,4)?.h())),yt(this.j,0,4,t)):e.customGesturesClassifierOptions===void 0&&Yt(this.j,ws,4)?.g(),this.l(e)}Ka(e,t){return Ru(this),Fn(this,e,t),Cu(this)}La(e,t,n){return Ru(this),hi(this,e,n,t),Cu(this)}m(){var e=new tn;de(e,"image_in"),de(e,"norm_rect"),jt(e,"hand_gestures"),jt(e,"hand_landmarks"),jt(e,"world_hand_landmarks"),jt(e,"handedness");const t=new xn;qn(t,w_,this.v);const n=new je;Sn(n,"mediapipe.tasks.vision.gesture_recognizer.GestureRecognizerGraph"),ce(n,"IMAGE:image_in"),ce(n,"NORM_RECT:norm_rect"),qt(n,"HAND_GESTURES:hand_gestures"),qt(n,"LANDMARKS:hand_landmarks"),qt(n,"WORLD_LANDMARKS:world_hand_landmarks"),qt(n,"HANDEDNESS:handedness"),n.o(t),Mn(e,n),this.g.attachProtoVectorListener("hand_landmarks",(i,s)=>{for(const r of i){i=Kr(r);const a=[];for(const o of Ri(i,Fp,1))a.push({x:Ae(o,1)??0,y:Ae(o,2)??0,z:Ae(o,3)??0,visibility:Ae(o,4)??0});this.landmarks.push(a)}ft(this,s)}),this.g.attachEmptyPacketListener("hand_landmarks",i=>{ft(this,i)}),this.g.attachProtoVectorListener("world_hand_landmarks",(i,s)=>{for(const r of i){i=js(r);const a=[];for(const o of Ri(i,Ip,1))a.push({x:Ae(o,1)??0,y:Ae(o,2)??0,z:Ae(o,3)??0,visibility:Ae(o,4)??0});this.worldLandmarks.push(a)}ft(this,s)}),this.g.attachEmptyPacketListener("world_hand_landmarks",i=>{ft(this,i)}),this.g.attachProtoVectorListener("hand_gestures",(i,s)=>{this.gestures.push(...Lu(i,!1)),ft(this,s)}),this.g.attachEmptyPacketListener("hand_gestures",i=>{ft(this,i)}),this.g.attachProtoVectorListener("handedness",(i,s)=>{this.handedness.push(...Lu(i)),ft(this,s)}),this.g.attachEmptyPacketListener("handedness",i=>{ft(this,i)}),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};function Pu(e){return{landmarks:e.landmarks,worldLandmarks:e.worldLandmarks,handednesses:e.handedness,handedness:e.handedness}}dn.prototype.recognizeForVideo=dn.prototype.La,dn.prototype.recognize=dn.prototype.Ka,dn.prototype.setOptions=dn.prototype.o,dn.createFromModelPath=function(e,t){return Xt(dn,e,{baseOptions:{modelAssetPath:t}})},dn.createFromModelBuffer=function(e,t){return Xt(dn,e,{baseOptions:{modelAssetBuffer:t}})},dn.createFromOptions=function(e,t){return Xt(dn,e,t)},dn.HAND_CONNECTIONS=gh;var Ze=class extends cn{constructor(e,t){super(new Nn(e,t),"image_in","norm_rect",!1),this.landmarks=[],this.worldLandmarks=[],this.handedness=[],yt(e=this.j=new Ql,0,1,t=new ge),this.u=new Zl,yt(this.j,0,3,this.u),this.h=new em,yt(this.j,0,2,this.h),ai(this.h,3,1),vt(this.h,2,.5),vt(this.u,2,.5),vt(this.j,4,.5)}get baseOptions(){return Yt(this.j,ge,1)}set baseOptions(e){yt(this.j,0,1,e)}o(e){return"numHands"in e&&ai(this.h,3,e.numHands??1),"minHandDetectionConfidence"in e&&vt(this.h,2,e.minHandDetectionConfidence??.5),"minTrackingConfidence"in e&&vt(this.j,4,e.minTrackingConfidence??.5),"minHandPresenceConfidence"in e&&vt(this.u,2,e.minHandPresenceConfidence??.5),this.l(e)}F(e,t){return this.landmarks=[],this.worldLandmarks=[],this.handedness=[],Fn(this,e,t),Pu(this)}G(e,t,n){return this.landmarks=[],this.worldLandmarks=[],this.handedness=[],hi(this,e,n,t),Pu(this)}m(){var e=new tn;de(e,"image_in"),de(e,"norm_rect"),jt(e,"hand_landmarks"),jt(e,"world_hand_landmarks"),jt(e,"handedness");const t=new xn;qn(t,b_,this.j);const n=new je;Sn(n,"mediapipe.tasks.vision.hand_landmarker.HandLandmarkerGraph"),ce(n,"IMAGE:image_in"),ce(n,"NORM_RECT:norm_rect"),qt(n,"LANDMARKS:hand_landmarks"),qt(n,"WORLD_LANDMARKS:world_hand_landmarks"),qt(n,"HANDEDNESS:handedness"),n.o(t),Mn(e,n),this.g.attachProtoVectorListener("hand_landmarks",(i,s)=>{for(const r of i)i=Kr(r),this.landmarks.push(Ro(i));ft(this,s)}),this.g.attachEmptyPacketListener("hand_landmarks",i=>{ft(this,i)}),this.g.attachProtoVectorListener("world_hand_landmarks",(i,s)=>{for(const r of i)i=js(r),this.worldLandmarks.push(Ir(i));ft(this,s)}),this.g.attachEmptyPacketListener("world_hand_landmarks",i=>{ft(this,i)}),this.g.attachProtoVectorListener("handedness",(i,s)=>{var r=this.handedness,a=r.push;const o=[];for(const c of i){i=Ao(c);const l=[];for(const h of i.g())l.push({score:Ae(h,2)??0,index:Xn(Dn(h,1),0)??-1,categoryName:ri(h,3)??"",displayName:ri(h,4)??""});o.push(l)}a.call(r,...o),ft(this,s)}),this.g.attachEmptyPacketListener("handedness",i=>{ft(this,i)}),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};Ze.prototype.detectForVideo=Ze.prototype.G,Ze.prototype.detect=Ze.prototype.F,Ze.prototype.setOptions=Ze.prototype.o,Ze.createFromModelPath=function(e,t){return Xt(Ze,e,{baseOptions:{modelAssetPath:t}})},Ze.createFromModelBuffer=function(e,t){return Xt(Ze,e,{baseOptions:{modelAssetBuffer:t}})},Ze.createFromOptions=function(e,t){return Xt(Ze,e,t)},Ze.HAND_CONNECTIONS=gh;var wm=jn([0,1],[1,2],[2,3],[3,7],[0,4],[4,5],[5,6],[6,8],[9,10],[11,12],[11,13],[13,15],[15,17],[15,19],[15,21],[17,19],[12,14],[14,16],[16,18],[16,20],[16,22],[18,20],[11,23],[12,24],[23,24],[23,25],[24,26],[25,27],[26,28],[27,29],[28,30],[29,31],[30,32],[27,31],[28,32]);function Du(e){e.h={faceLandmarks:[],faceBlendshapes:[],poseLandmarks:[],poseWorldLandmarks:[],poseSegmentationMasks:[],leftHandLandmarks:[],leftHandWorldLandmarks:[],rightHandLandmarks:[],rightHandWorldLandmarks:[]}}function Uu(e){try{if(!e.I)return e.h;e.I(e.h)}finally{Lo(e)}}function ha(e,t){e=Kr(e),t.push(Ro(e))}var pe=class extends cn{constructor(e,t){super(new Nn(e,t),"input_frames_image",null,!1),this.h={faceLandmarks:[],faceBlendshapes:[],poseLandmarks:[],poseWorldLandmarks:[],poseSegmentationMasks:[],leftHandLandmarks:[],leftHandWorldLandmarks:[],rightHandLandmarks:[],rightHandWorldLandmarks:[]},this.outputPoseSegmentationMasks=this.outputFaceBlendshapes=!1,yt(e=this.A=new om,0,1,t=new ge),this.u=new Zl,yt(this.A,0,2,this.u),this.aa=new R_,yt(this.A,0,3,this.aa),this.j=new wo,yt(this.A,0,4,this.j),this.H=new jp,yt(this.A,0,5,this.H),this.v=new rm,yt(this.A,0,6,this.v),this.D=new am,yt(this.A,0,7,this.D),vt(this.j,2,.5),vt(this.j,3,.3),vt(this.H,2,.5),vt(this.v,2,.5),vt(this.v,3,.3),vt(this.D,2,.5),vt(this.u,2,.5)}get baseOptions(){return Yt(this.A,ge,1)}set baseOptions(e){yt(this.A,0,1,e)}o(e){return"minFaceDetectionConfidence"in e&&vt(this.j,2,e.minFaceDetectionConfidence??.5),"minFaceSuppressionThreshold"in e&&vt(this.j,3,e.minFaceSuppressionThreshold??.3),"minFacePresenceConfidence"in e&&vt(this.H,2,e.minFacePresenceConfidence??.5),"outputFaceBlendshapes"in e&&(this.outputFaceBlendshapes=!!e.outputFaceBlendshapes),"minPoseDetectionConfidence"in e&&vt(this.v,2,e.minPoseDetectionConfidence??.5),"minPoseSuppressionThreshold"in e&&vt(this.v,3,e.minPoseSuppressionThreshold??.3),"minPosePresenceConfidence"in e&&vt(this.D,2,e.minPosePresenceConfidence??.5),"outputPoseSegmentationMasks"in e&&(this.outputPoseSegmentationMasks=!!e.outputPoseSegmentationMasks),"minHandLandmarksConfidence"in e&&vt(this.u,2,e.minHandLandmarksConfidence??.5),this.l(e)}F(e,t,n){const i=typeof t!="function"?t:{};return this.I=typeof t=="function"?t:n,Du(this),Fn(this,e,i),Uu(this)}G(e,t,n,i){const s=typeof n!="function"?n:{};return this.I=typeof n=="function"?n:i,Du(this),hi(this,e,s,t),Uu(this)}m(){var e=new tn;de(e,"input_frames_image"),jt(e,"pose_landmarks"),jt(e,"pose_world_landmarks"),jt(e,"face_landmarks"),jt(e,"left_hand_landmarks"),jt(e,"left_hand_world_landmarks"),jt(e,"right_hand_landmarks"),jt(e,"right_hand_world_landmarks");const t=new xn,n=new uu;qc(n,1,dr("type.googleapis.com/mediapipe.tasks.vision.holistic_landmarker.proto.HolisticLandmarkerGraphOptions"),""),function(s,r){if(r!=null)if(Array.isArray(r))oe(s,2,vo(r,zl,void 0,void 0,!1));else{if(!(typeof r=="string"||r instanceof Ai||Hr(r)))throw Error("invalid value in Any.value field: "+r+" expected a ByteString, a base64 encoded string, a Uint8Array or a jspb array");qc(s,2,Il(r,!1,!1),Ts())}}(n,this.A.g());const i=new je;Sn(i,"mediapipe.tasks.vision.holistic_landmarker.HolisticLandmarkerGraph"),io(i,8,uu,n),ce(i,"IMAGE:input_frames_image"),qt(i,"POSE_LANDMARKS:pose_landmarks"),qt(i,"POSE_WORLD_LANDMARKS:pose_world_landmarks"),qt(i,"FACE_LANDMARKS:face_landmarks"),qt(i,"LEFT_HAND_LANDMARKS:left_hand_landmarks"),qt(i,"LEFT_HAND_WORLD_LANDMARKS:left_hand_world_landmarks"),qt(i,"RIGHT_HAND_LANDMARKS:right_hand_landmarks"),qt(i,"RIGHT_HAND_WORLD_LANDMARKS:right_hand_world_landmarks"),i.o(t),Mn(e,i),Co(this,e),this.g.attachProtoListener("pose_landmarks",(s,r)=>{ha(s,this.h.poseLandmarks),ft(this,r)}),this.g.attachEmptyPacketListener("pose_landmarks",s=>{ft(this,s)}),this.g.attachProtoListener("pose_world_landmarks",(s,r)=>{var a=this.h.poseWorldLandmarks;s=js(s),a.push(Ir(s)),ft(this,r)}),this.g.attachEmptyPacketListener("pose_world_landmarks",s=>{ft(this,s)}),this.outputPoseSegmentationMasks&&(qt(i,"POSE_SEGMENTATION_MASK:pose_segmentation_mask"),tr(this,"pose_segmentation_mask"),this.g.W("pose_segmentation_mask",(s,r)=>{this.h.poseSegmentationMasks=[ir(this,s,!0,!this.I)],ft(this,r)}),this.g.attachEmptyPacketListener("pose_segmentation_mask",s=>{this.h.poseSegmentationMasks=[],ft(this,s)})),this.g.attachProtoListener("face_landmarks",(s,r)=>{ha(s,this.h.faceLandmarks),ft(this,r)}),this.g.attachEmptyPacketListener("face_landmarks",s=>{ft(this,s)}),this.outputFaceBlendshapes&&(jt(e,"extra_blendshapes"),qt(i,"FACE_BLENDSHAPES:extra_blendshapes"),this.g.attachProtoListener("extra_blendshapes",(s,r)=>{var a=this.h.faceBlendshapes;this.outputFaceBlendshapes&&(s=Ao(s),a.push(sh(s.g()??[]))),ft(this,r)}),this.g.attachEmptyPacketListener("extra_blendshapes",s=>{ft(this,s)})),this.g.attachProtoListener("left_hand_landmarks",(s,r)=>{ha(s,this.h.leftHandLandmarks),ft(this,r)}),this.g.attachEmptyPacketListener("left_hand_landmarks",s=>{ft(this,s)}),this.g.attachProtoListener("left_hand_world_landmarks",(s,r)=>{var a=this.h.leftHandWorldLandmarks;s=js(s),a.push(Ir(s)),ft(this,r)}),this.g.attachEmptyPacketListener("left_hand_world_landmarks",s=>{ft(this,s)}),this.g.attachProtoListener("right_hand_landmarks",(s,r)=>{ha(s,this.h.rightHandLandmarks),ft(this,r)}),this.g.attachEmptyPacketListener("right_hand_landmarks",s=>{ft(this,s)}),this.g.attachProtoListener("right_hand_world_landmarks",(s,r)=>{var a=this.h.rightHandWorldLandmarks;s=js(s),a.push(Ir(s)),ft(this,r)}),this.g.attachEmptyPacketListener("right_hand_world_landmarks",s=>{ft(this,s)}),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};pe.prototype.detectForVideo=pe.prototype.G,pe.prototype.detect=pe.prototype.F,pe.prototype.setOptions=pe.prototype.o,pe.createFromModelPath=function(e,t){return Xt(pe,e,{baseOptions:{modelAssetPath:t}})},pe.createFromModelBuffer=function(e,t){return Xt(pe,e,{baseOptions:{modelAssetBuffer:t}})},pe.createFromOptions=function(e,t){return Xt(pe,e,t)},pe.HAND_CONNECTIONS=gh,pe.POSE_CONNECTIONS=wm,pe.FACE_LANDMARKS_LIPS=hh,pe.FACE_LANDMARKS_LEFT_EYE=uh,pe.FACE_LANDMARKS_LEFT_EYEBROW=dh,pe.FACE_LANDMARKS_LEFT_IRIS=ym,pe.FACE_LANDMARKS_RIGHT_EYE=fh,pe.FACE_LANDMARKS_RIGHT_EYEBROW=ph,pe.FACE_LANDMARKS_RIGHT_IRIS=Tm,pe.FACE_LANDMARKS_FACE_OVAL=mh,pe.FACE_LANDMARKS_CONTOURS=Am,pe.FACE_LANDMARKS_TESSELATION=bm;var Tn=class extends cn{constructor(e,t){super(new Nn(e,t),"input_image","norm_rect",!0),this.j={classifications:[]},yt(e=this.h=new cm,0,1,t=new ge)}get baseOptions(){return Yt(this.h,ge,1)}set baseOptions(e){yt(this.h,0,1,e)}o(e){return yt(this.h,0,2,Zc(e,Yt(this.h,bo,2))),this.l(e)}ua(e,t){return this.j={classifications:[]},Fn(this,e,t),this.j}va(e,t,n){return this.j={classifications:[]},hi(this,e,n,t),this.j}m(){var e=new tn;de(e,"input_image"),de(e,"norm_rect"),jt(e,"classifications");const t=new xn;qn(t,L_,this.h);const n=new je;Sn(n,"mediapipe.tasks.vision.image_classifier.ImageClassifierGraph"),ce(n,"IMAGE:input_image"),ce(n,"NORM_RECT:norm_rect"),qt(n,"CLASSIFICATIONS:classifications"),n.o(t),Mn(e,n),this.g.attachProtoListener("classifications",(i,s)=>{this.j=function(r){const a={classifications:Ri(r,d_,1).map(o=>sh(Yt(o,jl,4)?.g()??[],Xn(Dn(o,2),0),ri(o,3)))};return Qa(Ki(r,2))!=null&&(a.timestampMs=Xn(Qa(Ki(r,2)),0)),a}(p_(i)),ft(this,s)}),this.g.attachEmptyPacketListener("classifications",i=>{ft(this,i)}),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};Tn.prototype.classifyForVideo=Tn.prototype.va,Tn.prototype.classify=Tn.prototype.ua,Tn.prototype.setOptions=Tn.prototype.o,Tn.createFromModelPath=function(e,t){return Xt(Tn,e,{baseOptions:{modelAssetPath:t}})},Tn.createFromModelBuffer=function(e,t){return Xt(Tn,e,{baseOptions:{modelAssetBuffer:t}})},Tn.createFromOptions=function(e,t){return Xt(Tn,e,t)};var fn=class extends cn{constructor(e,t){super(new Nn(e,t),"image_in","norm_rect",!0),this.h=new lm,this.embeddings={embeddings:[]},yt(e=this.h,0,1,t=new ge)}get baseOptions(){return Yt(this.h,ge,1)}set baseOptions(e){yt(this.h,0,1,e)}o(e){var t=this.h,n=Yt(this.h,fu,2);return n=n?n.clone():new fu,e.l2Normalize!==void 0?Br(n,1,e.l2Normalize):"l2Normalize"in e&&oe(n,1),e.quantize!==void 0?Br(n,2,e.quantize):"quantize"in e&&oe(n,2),yt(t,0,2,n),this.l(e)}Ba(e,t){return Fn(this,e,t),this.embeddings}Ca(e,t,n){return hi(this,e,n,t),this.embeddings}m(){var e=new tn;de(e,"image_in"),de(e,"norm_rect"),jt(e,"embeddings_out");const t=new xn;qn(t,P_,this.h);const n=new je;Sn(n,"mediapipe.tasks.vision.image_embedder.ImageEmbedderGraph"),ce(n,"IMAGE:image_in"),ce(n,"NORM_RECT:norm_rect"),qt(n,"EMBEDDINGS:embeddings_out"),n.o(t),Mn(e,n),this.g.attachProtoListener("embeddings_out",(i,s)=>{i=v_(i),this.embeddings=function(r){return{embeddings:Ri(r,g_,1).map(a=>{const o={headIndex:Xn(Dn(a,3),0)??-1,headName:ri(a,4)??""};if(sp(a,Kc,Jo(a,1))!==void 0)a=Xs(a=Yt(a,Kc,Jo(a,1)),1,Qi),o.floatEmbedding=a.slice();else{const c=new Uint8Array(0);o.quantizedEmbedding=Yt(a,m_,Jo(a,2))?.qa()?.h()??c}return o}),timestampMs:Xn(Qa(Ki(r,2)),0)}}(i),ft(this,s)}),this.g.attachEmptyPacketListener("embeddings_out",i=>{ft(this,i)}),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};fn.cosineSimilarity=function(e,t){if(e.floatEmbedding&&t.floatEmbedding)e=gu(e.floatEmbedding,t.floatEmbedding);else{if(!e.quantizedEmbedding||!t.quantizedEmbedding)throw Error("Cannot compute cosine similarity between quantized and float embeddings.");e=gu(mu(e.quantizedEmbedding),mu(t.quantizedEmbedding))}return e},fn.prototype.embedForVideo=fn.prototype.Ca,fn.prototype.embed=fn.prototype.Ba,fn.prototype.setOptions=fn.prototype.o,fn.createFromModelPath=function(e,t){return Xt(fn,e,{baseOptions:{modelAssetPath:t}})},fn.createFromModelBuffer=function(e,t){return Xt(fn,e,{baseOptions:{modelAssetBuffer:t}})},fn.createFromOptions=function(e,t){return Xt(fn,e,t)};var tl=class{constructor(e,t,n){this.confidenceMasks=e,this.categoryMask=t,this.qualityScores=n}close(){this.confidenceMasks?.forEach(e=>{e.close()}),this.categoryMask?.close()}};function Iu(e){e.categoryMask=void 0,e.confidenceMasks=void 0,e.qualityScores=void 0}function Nu(e){try{const t=new tl(e.confidenceMasks,e.categoryMask,e.qualityScores);if(!e.j)return t;e.j(t)}finally{Lo(e)}}tl.prototype.close=tl.prototype.close;var en=class extends cn{constructor(e,t){super(new Nn(e,t),"image_in","norm_rect",!1),this.u=[],this.outputCategoryMask=!1,this.outputConfidenceMasks=!0,this.h=new nh,this.v=new hm,yt(this.h,0,3,this.v),yt(e=this.h,0,1,t=new ge)}get baseOptions(){return Yt(this.h,ge,1)}set baseOptions(e){yt(this.h,0,1,e)}o(e){return e.displayNamesLocale!==void 0?oe(this.h,2,dr(e.displayNamesLocale)):"displayNamesLocale"in e&&oe(this.h,2),"outputCategoryMask"in e&&(this.outputCategoryMask=e.outputCategoryMask??!1),"outputConfidenceMasks"in e&&(this.outputConfidenceMasks=e.outputConfidenceMasks??!0),super.l(e)}L(){(function(e){const t=Ri(e.fa(),je,1).filter(n=>ri(n,1).includes("mediapipe.tasks.TensorsToSegmentationCalculator"));if(e.u=[],1<t.length)throw Error("The graph has more than one mediapipe.tasks.TensorsToSegmentationCalculator.");t.length===1&&(Yt(t[0],xn,7)?.l()?.g()??new Map).forEach((n,i)=>{e.u[Number(i)]=ri(n,1)})})(this)}ga(e,t,n){const i=typeof t!="function"?t:{};return this.j=typeof t=="function"?t:n,Iu(this),Fn(this,e,i),Nu(this)}Na(e,t,n,i){const s=typeof n!="function"?n:{};return this.j=typeof n=="function"?n:i,Iu(this),hi(this,e,s,t),Nu(this)}Fa(){return this.u}m(){var e=new tn;de(e,"image_in"),de(e,"norm_rect");const t=new xn;qn(t,dm,this.h);const n=new je;Sn(n,"mediapipe.tasks.vision.image_segmenter.ImageSegmenterGraph"),ce(n,"IMAGE:image_in"),ce(n,"NORM_RECT:norm_rect"),n.o(t),Mn(e,n),Co(this,e),this.outputConfidenceMasks&&(jt(e,"confidence_masks"),qt(n,"CONFIDENCE_MASKS:confidence_masks"),tr(this,"confidence_masks"),this.g.da("confidence_masks",(i,s)=>{this.confidenceMasks=i.map(r=>ir(this,r,!0,!this.j)),ft(this,s)}),this.g.attachEmptyPacketListener("confidence_masks",i=>{this.confidenceMasks=[],ft(this,i)})),this.outputCategoryMask&&(jt(e,"category_mask"),qt(n,"CATEGORY_MASK:category_mask"),tr(this,"category_mask"),this.g.W("category_mask",(i,s)=>{this.categoryMask=ir(this,i,!1,!this.j),ft(this,s)}),this.g.attachEmptyPacketListener("category_mask",i=>{this.categoryMask=void 0,ft(this,i)})),jt(e,"quality_scores"),qt(n,"QUALITY_SCORES:quality_scores"),this.g.attachFloatVectorListener("quality_scores",(i,s)=>{this.qualityScores=i,ft(this,s)}),this.g.attachEmptyPacketListener("quality_scores",i=>{this.categoryMask=void 0,ft(this,i)}),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};en.prototype.getLabels=en.prototype.Fa,en.prototype.segmentForVideo=en.prototype.Na,en.prototype.segment=en.prototype.ga,en.prototype.setOptions=en.prototype.o,en.createFromModelPath=function(e,t){return Xt(en,e,{baseOptions:{modelAssetPath:t}})},en.createFromModelBuffer=function(e,t){return Xt(en,e,{baseOptions:{modelAssetBuffer:t}})},en.createFromOptions=function(e,t){return Xt(en,e,t)};var el=class{constructor(e,t,n){this.confidenceMasks=e,this.categoryMask=t,this.qualityScores=n}close(){this.confidenceMasks?.forEach(e=>{e.close()}),this.categoryMask?.close()}};el.prototype.close=el.prototype.close;var k_=class extends gt{constructor(e){super(e)}},sr=[0,ye,-2],z_=[0,bi,-3,be],Io=[0,bi,-3,be,bi,-1],Rm=[0,Io],G_=[0,Rm,sr],H_=[0,Io,sr],Cm=[0,Io,ye,-1],V_=[0,Cm,sr],W_=[0,bi,-3,be,sr,-1],X_=[0,bi,-3,be,oi],nc=class extends gt{constructor(e){super(e)}},Fu=[0,bi,-1,be],Lm=class extends gt{constructor(){super()}};Lm.B=[1];var Ou=class extends gt{constructor(e){super(e)}},nl=[1,2,3,4,5,6,7,8,9,10,14,15],q_=[0,nl,ie,Io,ie,H_,ie,Rm,ie,G_,ie,Fu,ie,X_,ie,z_,ie,[0,ee,bi,-2,be,ye,be,-1,2,bi,sr],ie,Cm,ie,V_,bi,sr,ee,ie,W_,ie,[0,Le,Fu]],Y_=[0,ee,ye,-1,be],il=class extends gt{constructor(){super()}};il.B=[1],il.prototype.g=To([0,Le,q_,ee,Y_]);var Jn=class extends cn{constructor(e,t){super(new Nn(e,t),"image_in","norm_rect_in",!1),this.outputCategoryMask=!1,this.outputConfidenceMasks=!0,this.h=new nh,this.v=new hm,yt(this.h,0,3,this.v),yt(e=this.h,0,1,t=new ge)}get baseOptions(){return Yt(this.h,ge,1)}set baseOptions(e){yt(this.h,0,1,e)}o(e){return"outputCategoryMask"in e&&(this.outputCategoryMask=e.outputCategoryMask??!1),"outputConfidenceMasks"in e&&(this.outputConfidenceMasks=e.outputConfidenceMasks??!0),super.l(e)}ga(e,t,n,i){const s=typeof n!="function"?n:{};this.j=typeof n=="function"?n:i,this.qualityScores=this.categoryMask=this.confidenceMasks=void 0,n=this.J+1,i=new il;const r=new Ou;var a=new k_;if(ai(a,1,255),yt(r,0,12,a),t.keypoint&&t.scribble)throw Error("Cannot provide both keypoint and scribble.");if(t.keypoint){var o=new nc;Br(o,3,!0),vt(o,1,t.keypoint.x),vt(o,2,t.keypoint.y),Pr(r,5,nl,o)}else{if(!t.scribble)throw Error("Must provide either a keypoint or a scribble.");for(o of(a=new Lm,t.scribble))Br(t=new nc,3,!0),vt(t,1,o.x),vt(t,2,o.y),io(a,1,nc,t);Pr(r,15,nl,a)}io(i,1,Ou,r),this.g.addProtoToStream(i.g(),"drishti.RenderData","roi_in",n),Fn(this,e,s);t:{try{const l=new el(this.confidenceMasks,this.categoryMask,this.qualityScores);if(!this.j){var c=l;break t}this.j(l)}finally{Lo(this)}c=void 0}return c}m(){var e=new tn;de(e,"image_in"),de(e,"roi_in"),de(e,"norm_rect_in");const t=new xn;qn(t,dm,this.h);const n=new je;Sn(n,"mediapipe.tasks.vision.interactive_segmenter.InteractiveSegmenterGraph"),ce(n,"IMAGE:image_in"),ce(n,"ROI:roi_in"),ce(n,"NORM_RECT:norm_rect_in"),n.o(t),Mn(e,n),Co(this,e),this.outputConfidenceMasks&&(jt(e,"confidence_masks"),qt(n,"CONFIDENCE_MASKS:confidence_masks"),tr(this,"confidence_masks"),this.g.da("confidence_masks",(i,s)=>{this.confidenceMasks=i.map(r=>ir(this,r,!0,!this.j)),ft(this,s)}),this.g.attachEmptyPacketListener("confidence_masks",i=>{this.confidenceMasks=[],ft(this,i)})),this.outputCategoryMask&&(jt(e,"category_mask"),qt(n,"CATEGORY_MASK:category_mask"),tr(this,"category_mask"),this.g.W("category_mask",(i,s)=>{this.categoryMask=ir(this,i,!1,!this.j),ft(this,s)}),this.g.attachEmptyPacketListener("category_mask",i=>{this.categoryMask=void 0,ft(this,i)})),jt(e,"quality_scores"),qt(n,"QUALITY_SCORES:quality_scores"),this.g.attachFloatVectorListener("quality_scores",(i,s)=>{this.qualityScores=i,ft(this,s)}),this.g.attachEmptyPacketListener("quality_scores",i=>{this.categoryMask=void 0,ft(this,i)}),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};Jn.prototype.segment=Jn.prototype.ga,Jn.prototype.setOptions=Jn.prototype.o,Jn.createFromModelPath=function(e,t){return Xt(Jn,e,{baseOptions:{modelAssetPath:t}})},Jn.createFromModelBuffer=function(e,t){return Xt(Jn,e,{baseOptions:{modelAssetBuffer:t}})},Jn.createFromOptions=function(e,t){return Xt(Jn,e,t)};var An=class extends cn{constructor(e,t){super(new Nn(e,t),"input_frame_gpu","norm_rect",!1),this.j={detections:[]},yt(e=this.h=new ih,0,1,t=new ge)}get baseOptions(){return Yt(this.h,ge,1)}set baseOptions(e){yt(this.h,0,1,e)}o(e){return e.displayNamesLocale!==void 0?oe(this.h,2,dr(e.displayNamesLocale)):"displayNamesLocale"in e&&oe(this.h,2),e.maxResults!==void 0?ai(this.h,3,e.maxResults):"maxResults"in e&&oe(this.h,3),e.scoreThreshold!==void 0?vt(this.h,4,e.scoreThreshold):"scoreThreshold"in e&&oe(this.h,4),e.categoryAllowlist!==void 0?no(this.h,5,e.categoryAllowlist):"categoryAllowlist"in e&&oe(this.h,5),e.categoryDenylist!==void 0?no(this.h,6,e.categoryDenylist):"categoryDenylist"in e&&oe(this.h,6),this.l(e)}F(e,t){return this.j={detections:[]},Fn(this,e,t),this.j}G(e,t,n){return this.j={detections:[]},hi(this,e,n,t),this.j}m(){var e=new tn;de(e,"input_frame_gpu"),de(e,"norm_rect"),jt(e,"detections");const t=new xn;qn(t,U_,this.h);const n=new je;Sn(n,"mediapipe.tasks.vision.ObjectDetectorGraph"),ce(n,"IMAGE:input_frame_gpu"),ce(n,"NORM_RECT:norm_rect"),qt(n,"DETECTIONS:detections"),n.o(t),Mn(e,n),this.g.attachProtoVectorListener("detections",(i,s)=>{for(const r of i)i=Up(r),this.j.detections.push(pm(i));ft(this,s)}),this.g.attachEmptyPacketListener("detections",i=>{ft(this,i)}),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};An.prototype.detectForVideo=An.prototype.G,An.prototype.detect=An.prototype.F,An.prototype.setOptions=An.prototype.o,An.createFromModelPath=async function(e,t){return Xt(An,e,{baseOptions:{modelAssetPath:t}})},An.createFromModelBuffer=function(e,t){return Xt(An,e,{baseOptions:{modelAssetBuffer:t}})},An.createFromOptions=function(e,t){return Xt(An,e,t)};var sl=class{constructor(e,t,n){this.landmarks=e,this.worldLandmarks=t,this.segmentationMasks=n}close(){this.segmentationMasks?.forEach(e=>{e.close()})}};function Bu(e){e.landmarks=[],e.worldLandmarks=[],e.segmentationMasks=void 0}function ku(e){try{const t=new sl(e.landmarks,e.worldLandmarks,e.segmentationMasks);if(!e.j)return t;e.j(t)}finally{Lo(e)}}sl.prototype.close=sl.prototype.close;var pn=class extends cn{constructor(e,t){super(new Nn(e,t),"image_in","norm_rect",!1),this.landmarks=[],this.worldLandmarks=[],this.outputSegmentationMasks=!1,yt(e=this.h=new fm,0,1,t=new ge),this.D=new am,yt(this.h,0,3,this.D),this.v=new rm,yt(this.h,0,2,this.v),ai(this.v,4,1),vt(this.v,2,.5),vt(this.D,2,.5),vt(this.h,4,.5)}get baseOptions(){return Yt(this.h,ge,1)}set baseOptions(e){yt(this.h,0,1,e)}o(e){return"numPoses"in e&&ai(this.v,4,e.numPoses??1),"minPoseDetectionConfidence"in e&&vt(this.v,2,e.minPoseDetectionConfidence??.5),"minTrackingConfidence"in e&&vt(this.h,4,e.minTrackingConfidence??.5),"minPosePresenceConfidence"in e&&vt(this.D,2,e.minPosePresenceConfidence??.5),"outputSegmentationMasks"in e&&(this.outputSegmentationMasks=e.outputSegmentationMasks??!1),this.l(e)}F(e,t,n){const i=typeof t!="function"?t:{};return this.j=typeof t=="function"?t:n,Bu(this),Fn(this,e,i),ku(this)}G(e,t,n,i){const s=typeof n!="function"?n:{};return this.j=typeof n=="function"?n:i,Bu(this),hi(this,e,s,t),ku(this)}m(){var e=new tn;de(e,"image_in"),de(e,"norm_rect"),jt(e,"normalized_landmarks"),jt(e,"world_landmarks"),jt(e,"segmentation_masks");const t=new xn;qn(t,I_,this.h);const n=new je;Sn(n,"mediapipe.tasks.vision.pose_landmarker.PoseLandmarkerGraph"),ce(n,"IMAGE:image_in"),ce(n,"NORM_RECT:norm_rect"),qt(n,"NORM_LANDMARKS:normalized_landmarks"),qt(n,"WORLD_LANDMARKS:world_landmarks"),n.o(t),Mn(e,n),Co(this,e),this.g.attachProtoVectorListener("normalized_landmarks",(i,s)=>{this.landmarks=[];for(const r of i)i=Kr(r),this.landmarks.push(Ro(i));ft(this,s)}),this.g.attachEmptyPacketListener("normalized_landmarks",i=>{this.landmarks=[],ft(this,i)}),this.g.attachProtoVectorListener("world_landmarks",(i,s)=>{this.worldLandmarks=[];for(const r of i)i=js(r),this.worldLandmarks.push(Ir(i));ft(this,s)}),this.g.attachEmptyPacketListener("world_landmarks",i=>{this.worldLandmarks=[],ft(this,i)}),this.outputSegmentationMasks&&(qt(n,"SEGMENTATION_MASK:segmentation_masks"),tr(this,"segmentation_masks"),this.g.da("segmentation_masks",(i,s)=>{this.segmentationMasks=i.map(r=>ir(this,r,!0,!this.j)),ft(this,s)}),this.g.attachEmptyPacketListener("segmentation_masks",i=>{this.segmentationMasks=[],ft(this,i)})),e=e.g(),this.setGraph(new Uint8Array(e),!0)}};pn.prototype.detectForVideo=pn.prototype.G,pn.prototype.detect=pn.prototype.F,pn.prototype.setOptions=pn.prototype.o,pn.createFromModelPath=function(e,t){return Xt(pn,e,{baseOptions:{modelAssetPath:t}})},pn.createFromModelBuffer=function(e,t){return Xt(pn,e,{baseOptions:{modelAssetBuffer:t}})},pn.createFromOptions=function(e,t){return Xt(pn,e,t)},pn.POSE_CONNECTIONS=wm;const j_="./mediapipe",K_="https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm",$_="https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",Z_="vision_wasm_internal.wasm",J_="hand_landmarker.task",Q_=2500,t1=1e3/30,e1=.1,n1=1e3,zu=e=>new URL(e,document.baseURI).href;class i1{status={state:"idle",message:"inativo",fps:0,hands:0};onStatusChange;landmarks=null;video;landmarker=null;stream=null;disposed=!1;failed=!1;lastDetectMs=Number.NEGATIVE_INFINITY;lastVideoTime=-1;lastTimestamp=0;lastEmitMs=0;constructor(t){this.video=t}async init(t=j_){if(this.disposed)throw new Error("HandTracker já foi descartado");if(!this.landmarker){this.setStatus("loading","carregando modelo de mão…");try{const[n,i]=await Promise.all([this.resolveWasmBase(t),this.resolveModel(t)]),s=await hs.forVisionTasks(n);this.landmarker=await this.createLandmarker(s,i),this.failed=!1,this.setStatus("ready","modelo pronto")}catch(n){throw this.setStatus("error","não foi possível carregar o rastreamento de mão"),n}}}async start(){if(this.disposed)throw new Error("HandTracker já foi descartado");if(!this.landmarker)throw new Error("chame init() antes de start()");if(this.stream)return;if(!navigator.mediaDevices||typeof navigator.mediaDevices.getUserMedia!="function")throw this.setStatus("error","câmera exige https ou localhost"),new Error("getUserMedia indisponível neste contexto");this.setStatus("loading","pedindo acesso à câmera…");let t;try{t=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},facingMode:"user"},audio:!1})}catch(n){const i=n instanceof Error?n.name:"",s=i==="NotAllowedError"||i==="SecurityError";throw this.setStatus(s?"denied":"error",s?"acesso à câmera negado":"câmera indisponível"),n}this.stream=t,this.video.srcObject=t,this.video.muted=!0;try{await this.video.play()}catch{}this.lastVideoTime=-1,this.lastDetectMs=Number.NEGATIVE_INFINITY,this.lastTimestamp=Math.max(this.lastTimestamp,Math.round(performance.now())),this.setStatus("ready","rastreando")}stop(){this.releaseStream(),this.landmarks=null,this.disposed||this.setStatus("stopped","câmera parada")}detect(t){const n=this.landmarker;if(!n||this.disposed||this.failed||!this.stream||this.video.readyState<2||t-this.lastDetectMs<t1)return;const i=this.video.currentTime;if(i===this.lastVideoTime)return;this.lastVideoTime=i;const s=Math.max(Math.round(t),this.lastTimestamp+1);this.lastTimestamp=s;let r;try{r=n.detectForVideo(this.video,s)}catch{this.failed=!0,this.landmarks=null,this.status.hands=0,this.setStatus("error","falha no rastreamento de mão");return}const a=t-this.lastDetectMs;this.lastDetectMs=t;const o=r.landmarks&&r.landmarks.length>0?r.landmarks:null;this.landmarks=o;const c=o?o.length:0,l=c!==this.status.hands;if(this.status.hands=c,Number.isFinite(a)&&a>0){const h=1e3/a;this.status.fps=this.status.fps>0?this.status.fps+e1*(h-this.status.fps):h}(l||t-this.lastEmitMs>=n1)&&this.emitStatus(t)}dispose(){if(this.disposed)return;this.disposed=!0,this.releaseStream();const t=this.landmarker;if(this.landmarker=null,t)try{t.close()}catch{}this.landmarks=null,this.status.fps=0,this.status.hands=0,this.setStatus("stopped","rastreamento encerrado")}async createLandmarker(t,n){const i=s=>({baseOptions:{modelAssetPath:n,delegate:s},runningMode:"VIDEO",numHands:2,minHandDetectionConfidence:.5,minHandPresenceConfidence:.5,minTrackingConfidence:.5});try{return await Ze.createFromOptions(t,i("GPU"))}catch{return await Ze.createFromOptions(t,i("CPU"))}}async resolveWasmBase(t){const n=zu(`${t}/wasm`);return await this.probe(`${n}/${Z_}`)?n:K_}async resolveModel(t){const n=zu(`${t}/${J_}`);return await this.probe(n)?n:$_}async probe(t){const n=new AbortController,i=setTimeout(()=>n.abort(),Q_);try{return(await fetch(t,{method:"HEAD",signal:n.signal,cache:"no-store"})).ok}catch{return!1}finally{clearTimeout(i)}}releaseStream(){const t=this.stream;if(this.stream=null,t)for(const n of t.getTracks())n.stop();this.video.srcObject&&(this.video.srcObject=null)}setStatus(t,n){this.status.state=t,this.status.message=n,this.emitStatus()}emitStatus(t){t!==void 0&&(this.lastEmitMs=t);const n=this.onStatusChange;n&&n({...this.status})}}const s1=3.6,r1=2.7,Gu=2.2,a1=16/9,o1=.6,c1=1.4,ua=.92,l1=.1,h1=.35,u1=4.5,d1=.05,f1=.03,p1=.35,m1=.6,g1=.12,_1=.1,ei=(e,t,n)=>e<t?t:e>n?n:e,v1=(e,t,n)=>{const i=ei((n-e)/(t-e),0,1);return i*i*(3-2*i)};class x1{target;sample={detected:!0,x:0,y:0,z:0,vx:0,vy:0,vz:0,speed:0,openness:ua,pinch:ua,spread:ua,stillness:1,handedness:"Unknown"};filterX=new Gn({minCutoff:1.4,beta:.5});filterY=new Gn({minCutoff:1.4,beta:.5});filterZ=new Gn({minCutoff:1.2,beta:.3});filterOpenness=new Gn({minCutoff:1.8,beta:.4});filterPinch=new Gn({minCutoff:1.8,beta:.4});filterSpread=new Gn({minCutoff:1.4,beta:.4});bounds={left:0,top:0,width:1,height:1};attached=!1;pressed=!1;pointerX=.5;pointerY=.5;zTarget=0;prevX=0;prevY=0;prevZ=0;primed=!1;vx=0;vy=0;vz=0;stillness=1;constructor(t){this.target=t}attach(){this.attached||(this.attached=!0,this.measure(),this.target.addEventListener("pointermove",this.onPointerMove),this.target.addEventListener("pointerdown",this.onPointerDown),this.target.addEventListener("wheel",this.onWheel,{passive:!0}),window.addEventListener("pointerup",this.onPointerUp),window.addEventListener("pointercancel",this.onPointerUp),window.addEventListener("blur",this.onRelease),window.addEventListener("resize",this.measure))}detach(){this.attached&&(this.attached=!1,this.pressed=!1,this.target.removeEventListener("pointermove",this.onPointerMove),this.target.removeEventListener("pointerdown",this.onPointerDown),this.target.removeEventListener("wheel",this.onWheel),window.removeEventListener("pointerup",this.onPointerUp),window.removeEventListener("pointercancel",this.onPointerUp),window.removeEventListener("blur",this.onRelease),window.removeEventListener("resize",this.measure))}update(t){const n=t>0?Math.min(t,_1):.016666666666666666,i=this.bounds.height>0?this.bounds.width/this.bounds.height:1,s=ei(i/a1,o1,c1),r=(this.pointerX-.5)*2*s1*s,a=(.5-this.pointerY)*2*r1,o=this.zTarget,c=1-Math.exp(-n/d1),l=this.primed?(r-this.prevX)/n:0,h=this.primed?(a-this.prevY)/n:0,d=this.primed?(o-this.prevZ)/n:0;this.vx+=c*(l-this.vx),this.vy+=c*(h-this.vy),this.vz+=c*(d-this.vz),this.prevX=r,this.prevY=a,this.prevZ=o,this.primed=!0;const f=ei(Math.hypot(this.vx,this.vy,this.vz)/u1,0,1),m=1-v1(f1,p1,f),g=m>this.stillness?m1:g1;this.stillness+=(m-this.stillness)*(1-Math.exp(-n/g)),this.stillness=ei(this.stillness,0,1);const _=this.pressed?l1:ua,p=this.filterOpenness.filter(_,n),u=this.sample;return u.detected=!0,u.x=this.filterX.filter(r,n),u.y=this.filterY.filter(a,n),u.z=this.filterZ.filter(o,n),u.vx=this.vx,u.vy=this.vy,u.vz=this.vz,u.speed=f,u.openness=ei(p,0,1),u.pinch=ei(this.filterPinch.filter(_,n),0,1),u.spread=ei(this.filterSpread.filter(_*.9,n),0,1),u.stillness=this.stillness,u.handedness="Unknown",u}measure=()=>{const t=this.target.getBoundingClientRect();this.bounds.left=t.left,this.bounds.top=t.top,this.bounds.width=t.width>0?t.width:1,this.bounds.height=t.height>0?t.height:1};onPointerMove=t=>{const{left:n,top:i,width:s,height:r}=this.bounds;this.pointerX=ei((t.clientX-n)/s,0,1),this.pointerY=ei((t.clientY-i)/r,0,1)};onPointerDown=t=>{t.button===0&&(this.pressed=!0)};onPointerUp=t=>{t.button===0&&(this.pressed=!1)};onRelease=()=>{this.pressed=!1};onWheel=t=>{const n=t.deltaY>0?1:t.deltaY<0?-1:0;this.zTarget=ei(this.zTarget+n*h1,-Gu,Gu)}}/**
 * @license
 * Copyright 2010-2023 Three.js Authors
 * SPDX-License-Identifier: MIT
 */const _h="160",S1=0,Hu=1,M1=2,Pm=1,E1=2,xi=3,Ji=0,an=1,Ei=2,Wi=0,xs=1,rl=2,Vu=3,Wu=4,y1=5,fs=100,T1=101,A1=102,Xu=103,qu=104,b1=200,w1=201,R1=202,C1=203,al=204,ol=205,L1=206,P1=207,D1=208,U1=209,I1=210,N1=211,F1=212,O1=213,B1=214,k1=0,z1=1,G1=2,ro=3,H1=4,V1=5,W1=6,X1=7,Dm=0,q1=1,Y1=2,Xi=0,j1=1,K1=2,$1=3,Z1=4,J1=5,Q1=6,Um=300,rr=301,ar=302,cl=303,ll=304,No=306,hl=1e3,Vn=1001,ul=1002,Qe=1003,Yu=1004,ic=1005,Cn=1006,t2=1007,kr=1008,qi=1009,e2=1010,n2=1011,vh=1012,Im=1013,Gi=1014,Hi=1015,zr=1016,Nm=1017,Fm=1018,Ss=1020,i2=1021,Wn=1023,s2=1024,r2=1025,Ms=1026,or=1027,a2=1028,Om=1029,o2=1030,Bm=1031,km=1033,sc=33776,rc=33777,ac=33778,oc=33779,ju=35840,Ku=35841,$u=35842,Zu=35843,zm=36196,Ju=37492,Qu=37496,td=37808,ed=37809,nd=37810,id=37811,sd=37812,rd=37813,ad=37814,od=37815,cd=37816,ld=37817,hd=37818,ud=37819,dd=37820,fd=37821,cc=36492,pd=36494,md=36495,c2=36283,gd=36284,_d=36285,vd=36286,Gm=3e3,Es=3001,l2=3200,h2=3201,u2=0,d2=1,Pn="",Ge="srgb",Ci="srgb-linear",xh="display-p3",Fo="display-p3-linear",ao="linear",le="srgb",oo="rec709",co="p3",Rs=7680,xd=519,f2=512,p2=513,m2=514,Hm=515,g2=516,_2=517,v2=518,x2=519,Sd=35044,lc=35048,Md="300 es",dl=1035,yi=2e3,lo=2001;class gr{addEventListener(t,n){this._listeners===void 0&&(this._listeners={});const i=this._listeners;i[t]===void 0&&(i[t]=[]),i[t].indexOf(n)===-1&&i[t].push(n)}hasEventListener(t,n){if(this._listeners===void 0)return!1;const i=this._listeners;return i[t]!==void 0&&i[t].indexOf(n)!==-1}removeEventListener(t,n){if(this._listeners===void 0)return;const s=this._listeners[t];if(s!==void 0){const r=s.indexOf(n);r!==-1&&s.splice(r,1)}}dispatchEvent(t){if(this._listeners===void 0)return;const i=this._listeners[t.type];if(i!==void 0){t.target=this;const s=i.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,t);t.target=null}}}const We=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],hc=Math.PI/180,fl=180/Math.PI;function $r(){const e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(We[e&255]+We[e>>8&255]+We[e>>16&255]+We[e>>24&255]+"-"+We[t&255]+We[t>>8&255]+"-"+We[t>>16&15|64]+We[t>>24&255]+"-"+We[n&63|128]+We[n>>8&255]+"-"+We[n>>16&255]+We[n>>24&255]+We[i&255]+We[i>>8&255]+We[i>>16&255]+We[i>>24&255]).toLowerCase()}function sn(e,t,n){return Math.max(t,Math.min(n,e))}function S2(e,t){return(e%t+t)%t}function uc(e,t,n){return(1-n)*e+n*t}function Ed(e){return(e&e-1)===0&&e!==0}function pl(e){return Math.pow(2,Math.floor(Math.log(e)/Math.LN2))}function Mr(e,t){switch(t.constructor){case Float32Array:return e;case Uint32Array:return e/4294967295;case Uint16Array:return e/65535;case Uint8Array:return e/255;case Int32Array:return Math.max(e/2147483647,-1);case Int16Array:return Math.max(e/32767,-1);case Int8Array:return Math.max(e/127,-1);default:throw new Error("Invalid component type.")}}function nn(e,t){switch(t.constructor){case Float32Array:return e;case Uint32Array:return Math.round(e*4294967295);case Uint16Array:return Math.round(e*65535);case Uint8Array:return Math.round(e*255);case Int32Array:return Math.round(e*2147483647);case Int16Array:return Math.round(e*32767);case Int8Array:return Math.round(e*127);default:throw new Error("Invalid component type.")}}class ne{constructor(t=0,n=0){ne.prototype.isVector2=!0,this.x=t,this.y=n}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,n){return this.x=t,this.y=n,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,n){switch(t){case 0:this.x=n;break;case 1:this.y=n;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,n){return this.x=t.x+n.x,this.y=t.y+n.y,this}addScaledVector(t,n){return this.x+=t.x*n,this.y+=t.y*n,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,n){return this.x=t.x-n.x,this.y=t.y-n.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){const n=this.x,i=this.y,s=t.elements;return this.x=s[0]*n+s[3]*i+s[6],this.y=s[1]*n+s[4]*i+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,n){return this.x=Math.max(t.x,Math.min(n.x,this.x)),this.y=Math.max(t.y,Math.min(n.y,this.y)),this}clampScalar(t,n){return this.x=Math.max(t,Math.min(n,this.x)),this.y=Math.max(t,Math.min(n,this.y)),this}clampLength(t,n){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(n,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){const n=Math.sqrt(this.lengthSq()*t.lengthSq());if(n===0)return Math.PI/2;const i=this.dot(t)/n;return Math.acos(sn(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const n=this.x-t.x,i=this.y-t.y;return n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,n){return this.x+=(t.x-this.x)*n,this.y+=(t.y-this.y)*n,this}lerpVectors(t,n,i){return this.x=t.x+(n.x-t.x)*i,this.y=t.y+(n.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,n=0){return this.x=t[n],this.y=t[n+1],this}toArray(t=[],n=0){return t[n]=this.x,t[n+1]=this.y,t}fromBufferAttribute(t,n){return this.x=t.getX(n),this.y=t.getY(n),this}rotateAround(t,n){const i=Math.cos(n),s=Math.sin(n),r=this.x-t.x,a=this.y-t.y;return this.x=r*i-a*s+t.x,this.y=r*s+a*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class Vt{constructor(t,n,i,s,r,a,o,c,l){Vt.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,n,i,s,r,a,o,c,l)}set(t,n,i,s,r,a,o,c,l){const h=this.elements;return h[0]=t,h[1]=s,h[2]=o,h[3]=n,h[4]=r,h[5]=c,h[6]=i,h[7]=a,h[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){const n=this.elements,i=t.elements;return n[0]=i[0],n[1]=i[1],n[2]=i[2],n[3]=i[3],n[4]=i[4],n[5]=i[5],n[6]=i[6],n[7]=i[7],n[8]=i[8],this}extractBasis(t,n,i){return t.setFromMatrix3Column(this,0),n.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){const n=t.elements;return this.set(n[0],n[4],n[8],n[1],n[5],n[9],n[2],n[6],n[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,n){const i=t.elements,s=n.elements,r=this.elements,a=i[0],o=i[3],c=i[6],l=i[1],h=i[4],d=i[7],f=i[2],m=i[5],g=i[8],_=s[0],p=s[3],u=s[6],A=s[1],E=s[4],T=s[7],L=s[2],w=s[5],b=s[8];return r[0]=a*_+o*A+c*L,r[3]=a*p+o*E+c*w,r[6]=a*u+o*T+c*b,r[1]=l*_+h*A+d*L,r[4]=l*p+h*E+d*w,r[7]=l*u+h*T+d*b,r[2]=f*_+m*A+g*L,r[5]=f*p+m*E+g*w,r[8]=f*u+m*T+g*b,this}multiplyScalar(t){const n=this.elements;return n[0]*=t,n[3]*=t,n[6]*=t,n[1]*=t,n[4]*=t,n[7]*=t,n[2]*=t,n[5]*=t,n[8]*=t,this}determinant(){const t=this.elements,n=t[0],i=t[1],s=t[2],r=t[3],a=t[4],o=t[5],c=t[6],l=t[7],h=t[8];return n*a*h-n*o*l-i*r*h+i*o*c+s*r*l-s*a*c}invert(){const t=this.elements,n=t[0],i=t[1],s=t[2],r=t[3],a=t[4],o=t[5],c=t[6],l=t[7],h=t[8],d=h*a-o*l,f=o*c-h*r,m=l*r-a*c,g=n*d+i*f+s*m;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);const _=1/g;return t[0]=d*_,t[1]=(s*l-h*i)*_,t[2]=(o*i-s*a)*_,t[3]=f*_,t[4]=(h*n-s*c)*_,t[5]=(s*r-o*n)*_,t[6]=m*_,t[7]=(i*c-l*n)*_,t[8]=(a*n-i*r)*_,this}transpose(){let t;const n=this.elements;return t=n[1],n[1]=n[3],n[3]=t,t=n[2],n[2]=n[6],n[6]=t,t=n[5],n[5]=n[7],n[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){const n=this.elements;return t[0]=n[0],t[1]=n[3],t[2]=n[6],t[3]=n[1],t[4]=n[4],t[5]=n[7],t[6]=n[2],t[7]=n[5],t[8]=n[8],this}setUvTransform(t,n,i,s,r,a,o){const c=Math.cos(r),l=Math.sin(r);return this.set(i*c,i*l,-i*(c*a+l*o)+a+t,-s*l,s*c,-s*(-l*a+c*o)+o+n,0,0,1),this}scale(t,n){return this.premultiply(dc.makeScale(t,n)),this}rotate(t){return this.premultiply(dc.makeRotation(-t)),this}translate(t,n){return this.premultiply(dc.makeTranslation(t,n)),this}makeTranslation(t,n){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,n,0,0,1),this}makeRotation(t){const n=Math.cos(t),i=Math.sin(t);return this.set(n,-i,0,i,n,0,0,0,1),this}makeScale(t,n){return this.set(t,0,0,0,n,0,0,0,1),this}equals(t){const n=this.elements,i=t.elements;for(let s=0;s<9;s++)if(n[s]!==i[s])return!1;return!0}fromArray(t,n=0){for(let i=0;i<9;i++)this.elements[i]=t[i+n];return this}toArray(t=[],n=0){const i=this.elements;return t[n]=i[0],t[n+1]=i[1],t[n+2]=i[2],t[n+3]=i[3],t[n+4]=i[4],t[n+5]=i[5],t[n+6]=i[6],t[n+7]=i[7],t[n+8]=i[8],t}clone(){return new this.constructor().fromArray(this.elements)}}const dc=new Vt;function Vm(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function ho(e){return document.createElementNS("http://www.w3.org/1999/xhtml",e)}function M2(){const e=ho("canvas");return e.style.display="block",e}const yd={};function Nr(e){e in yd||(yd[e]=!0,console.warn(e))}const Td=new Vt().set(.8224621,.177538,0,.0331941,.9668058,0,.0170827,.0723974,.9105199),Ad=new Vt().set(1.2249401,-.2249404,0,-.0420569,1.0420571,0,-.0196376,-.0786361,1.0982735),da={[Ci]:{transfer:ao,primaries:oo,toReference:e=>e,fromReference:e=>e},[Ge]:{transfer:le,primaries:oo,toReference:e=>e.convertSRGBToLinear(),fromReference:e=>e.convertLinearToSRGB()},[Fo]:{transfer:ao,primaries:co,toReference:e=>e.applyMatrix3(Ad),fromReference:e=>e.applyMatrix3(Td)},[xh]:{transfer:le,primaries:co,toReference:e=>e.convertSRGBToLinear().applyMatrix3(Ad),fromReference:e=>e.applyMatrix3(Td).convertLinearToSRGB()}},E2=new Set([Ci,Fo]),te={enabled:!0,_workingColorSpace:Ci,get workingColorSpace(){return this._workingColorSpace},set workingColorSpace(e){if(!E2.has(e))throw new Error(`Unsupported working color space, "${e}".`);this._workingColorSpace=e},convert:function(e,t,n){if(this.enabled===!1||t===n||!t||!n)return e;const i=da[t].toReference,s=da[n].fromReference;return s(i(e))},fromWorkingColorSpace:function(e,t){return this.convert(e,this._workingColorSpace,t)},toWorkingColorSpace:function(e,t){return this.convert(e,t,this._workingColorSpace)},getPrimaries:function(e){return da[e].primaries},getTransfer:function(e){return e===Pn?ao:da[e].transfer}};function Ks(e){return e<.04045?e*.0773993808:Math.pow(e*.9478672986+.0521327014,2.4)}function fc(e){return e<.0031308?e*12.92:1.055*Math.pow(e,.41666)-.055}let Cs;class Wm{static getDataURL(t){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{Cs===void 0&&(Cs=ho("canvas")),Cs.width=t.width,Cs.height=t.height;const i=Cs.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=Cs}return n.width>2048||n.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",t),n.toDataURL("image/jpeg",.6)):n.toDataURL("image/png")}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){const n=ho("canvas");n.width=t.width,n.height=t.height;const i=n.getContext("2d");i.drawImage(t,0,0,t.width,t.height);const s=i.getImageData(0,0,t.width,t.height),r=s.data;for(let a=0;a<r.length;a++)r[a]=Ks(r[a]/255)*255;return i.putImageData(s,0,0),n}else if(t.data){const n=t.data.slice(0);for(let i=0;i<n.length;i++)n instanceof Uint8Array||n instanceof Uint8ClampedArray?n[i]=Math.floor(Ks(n[i]/255)*255):n[i]=Ks(n[i]);return{data:n,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}}let y2=0;class Xm{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:y2++}),this.uuid=$r(),this.data=t,this.version=0}set needsUpdate(t){t===!0&&this.version++}toJSON(t){const n=t===void 0||typeof t=="string";if(!n&&t.images[this.uuid]!==void 0)return t.images[this.uuid];const i={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let a=0,o=s.length;a<o;a++)s[a].isDataTexture?r.push(pc(s[a].image)):r.push(pc(s[a]))}else r=pc(s);i.url=r}return n||(t.images[this.uuid]=i),i}}function pc(e){return typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap?Wm.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}let T2=0;class _n extends gr{constructor(t=_n.DEFAULT_IMAGE,n=_n.DEFAULT_MAPPING,i=Vn,s=Vn,r=Cn,a=kr,o=Wn,c=qi,l=_n.DEFAULT_ANISOTROPY,h=Pn){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:T2++}),this.uuid=$r(),this.name="",this.source=new Xm(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=i,this.wrapT=s,this.magFilter=r,this.minFilter=a,this.anisotropy=l,this.format=o,this.internalFormat=null,this.type=c,this.offset=new ne(0,0),this.repeat=new ne(1,1),this.center=new ne(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Vt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,typeof h=="string"?this.colorSpace=h:(Nr("THREE.Texture: Property .encoding has been replaced by .colorSpace."),this.colorSpace=h===Es?Ge:Pn),this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.needsPMREMUpdate=!1}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}toJSON(t){const n=t===void 0||typeof t=="string";if(!n&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];const i={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),n||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Um)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case hl:t.x=t.x-Math.floor(t.x);break;case Vn:t.x=t.x<0?0:1;break;case ul:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case hl:t.y=t.y-Math.floor(t.y);break;case Vn:t.y=t.y<0?0:1;break;case ul:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}get encoding(){return Nr("THREE.Texture: Property .encoding has been replaced by .colorSpace."),this.colorSpace===Ge?Es:Gm}set encoding(t){Nr("THREE.Texture: Property .encoding has been replaced by .colorSpace."),this.colorSpace=t===Es?Ge:Pn}}_n.DEFAULT_IMAGE=null;_n.DEFAULT_MAPPING=Um;_n.DEFAULT_ANISOTROPY=1;class He{constructor(t=0,n=0,i=0,s=1){He.prototype.isVector4=!0,this.x=t,this.y=n,this.z=i,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,n,i,s){return this.x=t,this.y=n,this.z=i,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,n){switch(t){case 0:this.x=n;break;case 1:this.y=n;break;case 2:this.z=n;break;case 3:this.w=n;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,n){return this.x=t.x+n.x,this.y=t.y+n.y,this.z=t.z+n.z,this.w=t.w+n.w,this}addScaledVector(t,n){return this.x+=t.x*n,this.y+=t.y*n,this.z+=t.z*n,this.w+=t.w*n,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,n){return this.x=t.x-n.x,this.y=t.y-n.y,this.z=t.z-n.z,this.w=t.w-n.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){const n=this.x,i=this.y,s=this.z,r=this.w,a=t.elements;return this.x=a[0]*n+a[4]*i+a[8]*s+a[12]*r,this.y=a[1]*n+a[5]*i+a[9]*s+a[13]*r,this.z=a[2]*n+a[6]*i+a[10]*s+a[14]*r,this.w=a[3]*n+a[7]*i+a[11]*s+a[15]*r,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);const n=Math.sqrt(1-t.w*t.w);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/n,this.y=t.y/n,this.z=t.z/n),this}setAxisAngleFromRotationMatrix(t){let n,i,s,r;const c=t.elements,l=c[0],h=c[4],d=c[8],f=c[1],m=c[5],g=c[9],_=c[2],p=c[6],u=c[10];if(Math.abs(h-f)<.01&&Math.abs(d-_)<.01&&Math.abs(g-p)<.01){if(Math.abs(h+f)<.1&&Math.abs(d+_)<.1&&Math.abs(g+p)<.1&&Math.abs(l+m+u-3)<.1)return this.set(1,0,0,0),this;n=Math.PI;const E=(l+1)/2,T=(m+1)/2,L=(u+1)/2,w=(h+f)/4,b=(d+_)/4,Y=(g+p)/4;return E>T&&E>L?E<.01?(i=0,s=.707106781,r=.707106781):(i=Math.sqrt(E),s=w/i,r=b/i):T>L?T<.01?(i=.707106781,s=0,r=.707106781):(s=Math.sqrt(T),i=w/s,r=Y/s):L<.01?(i=.707106781,s=.707106781,r=0):(r=Math.sqrt(L),i=b/r,s=Y/r),this.set(i,s,r,n),this}let A=Math.sqrt((p-g)*(p-g)+(d-_)*(d-_)+(f-h)*(f-h));return Math.abs(A)<.001&&(A=1),this.x=(p-g)/A,this.y=(d-_)/A,this.z=(f-h)/A,this.w=Math.acos((l+m+u-1)/2),this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,n){return this.x=Math.max(t.x,Math.min(n.x,this.x)),this.y=Math.max(t.y,Math.min(n.y,this.y)),this.z=Math.max(t.z,Math.min(n.z,this.z)),this.w=Math.max(t.w,Math.min(n.w,this.w)),this}clampScalar(t,n){return this.x=Math.max(t,Math.min(n,this.x)),this.y=Math.max(t,Math.min(n,this.y)),this.z=Math.max(t,Math.min(n,this.z)),this.w=Math.max(t,Math.min(n,this.w)),this}clampLength(t,n){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(n,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,n){return this.x+=(t.x-this.x)*n,this.y+=(t.y-this.y)*n,this.z+=(t.z-this.z)*n,this.w+=(t.w-this.w)*n,this}lerpVectors(t,n,i){return this.x=t.x+(n.x-t.x)*i,this.y=t.y+(n.y-t.y)*i,this.z=t.z+(n.z-t.z)*i,this.w=t.w+(n.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,n=0){return this.x=t[n],this.y=t[n+1],this.z=t[n+2],this.w=t[n+3],this}toArray(t=[],n=0){return t[n]=this.x,t[n+1]=this.y,t[n+2]=this.z,t[n+3]=this.w,t}fromBufferAttribute(t,n){return this.x=t.getX(n),this.y=t.getY(n),this.z=t.getZ(n),this.w=t.getW(n),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class A2 extends gr{constructor(t=1,n=1,i={}){super(),this.isRenderTarget=!0,this.width=t,this.height=n,this.depth=1,this.scissor=new He(0,0,t,n),this.scissorTest=!1,this.viewport=new He(0,0,t,n);const s={width:t,height:n,depth:1};i.encoding!==void 0&&(Nr("THREE.WebGLRenderTarget: option.encoding has been replaced by option.colorSpace."),i.colorSpace=i.encoding===Es?Ge:Pn),i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Cn,depthBuffer:!0,stencilBuffer:!1,depthTexture:null,samples:0},i),this.texture=new _n(s,i.mapping,i.wrapS,i.wrapT,i.magFilter,i.minFilter,i.format,i.type,i.anisotropy,i.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.flipY=!1,this.texture.generateMipmaps=i.generateMipmaps,this.texture.internalFormat=i.internalFormat,this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.depthTexture=i.depthTexture,this.samples=i.samples}setSize(t,n,i=1){(this.width!==t||this.height!==n||this.depth!==i)&&(this.width=t,this.height=n,this.depth=i,this.texture.image.width=t,this.texture.image.height=n,this.texture.image.depth=i,this.dispose()),this.viewport.set(0,0,t,n),this.scissor.set(0,0,t,n)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.texture=t.texture.clone(),this.texture.isRenderTargetTexture=!0;const n=Object.assign({},t.texture.image);return this.texture.source=new Xm(n),this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class bs extends A2{constructor(t=1,n=1,i={}){super(t,n,i),this.isWebGLRenderTarget=!0}}class qm extends _n{constructor(t=null,n=1,i=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:n,height:i,depth:s},this.magFilter=Qe,this.minFilter=Qe,this.wrapR=Vn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class b2 extends _n{constructor(t=null,n=1,i=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:n,height:i,depth:s},this.magFilter=Qe,this.minFilter=Qe,this.wrapR=Vn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class Zr{constructor(t=0,n=0,i=0,s=1){this.isQuaternion=!0,this._x=t,this._y=n,this._z=i,this._w=s}static slerpFlat(t,n,i,s,r,a,o){let c=i[s+0],l=i[s+1],h=i[s+2],d=i[s+3];const f=r[a+0],m=r[a+1],g=r[a+2],_=r[a+3];if(o===0){t[n+0]=c,t[n+1]=l,t[n+2]=h,t[n+3]=d;return}if(o===1){t[n+0]=f,t[n+1]=m,t[n+2]=g,t[n+3]=_;return}if(d!==_||c!==f||l!==m||h!==g){let p=1-o;const u=c*f+l*m+h*g+d*_,A=u>=0?1:-1,E=1-u*u;if(E>Number.EPSILON){const L=Math.sqrt(E),w=Math.atan2(L,u*A);p=Math.sin(p*w)/L,o=Math.sin(o*w)/L}const T=o*A;if(c=c*p+f*T,l=l*p+m*T,h=h*p+g*T,d=d*p+_*T,p===1-o){const L=1/Math.sqrt(c*c+l*l+h*h+d*d);c*=L,l*=L,h*=L,d*=L}}t[n]=c,t[n+1]=l,t[n+2]=h,t[n+3]=d}static multiplyQuaternionsFlat(t,n,i,s,r,a){const o=i[s],c=i[s+1],l=i[s+2],h=i[s+3],d=r[a],f=r[a+1],m=r[a+2],g=r[a+3];return t[n]=o*g+h*d+c*m-l*f,t[n+1]=c*g+h*f+l*d-o*m,t[n+2]=l*g+h*m+o*f-c*d,t[n+3]=h*g-o*d-c*f-l*m,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,n,i,s){return this._x=t,this._y=n,this._z=i,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,n=!0){const i=t._x,s=t._y,r=t._z,a=t._order,o=Math.cos,c=Math.sin,l=o(i/2),h=o(s/2),d=o(r/2),f=c(i/2),m=c(s/2),g=c(r/2);switch(a){case"XYZ":this._x=f*h*d+l*m*g,this._y=l*m*d-f*h*g,this._z=l*h*g+f*m*d,this._w=l*h*d-f*m*g;break;case"YXZ":this._x=f*h*d+l*m*g,this._y=l*m*d-f*h*g,this._z=l*h*g-f*m*d,this._w=l*h*d+f*m*g;break;case"ZXY":this._x=f*h*d-l*m*g,this._y=l*m*d+f*h*g,this._z=l*h*g+f*m*d,this._w=l*h*d-f*m*g;break;case"ZYX":this._x=f*h*d-l*m*g,this._y=l*m*d+f*h*g,this._z=l*h*g-f*m*d,this._w=l*h*d+f*m*g;break;case"YZX":this._x=f*h*d+l*m*g,this._y=l*m*d+f*h*g,this._z=l*h*g-f*m*d,this._w=l*h*d-f*m*g;break;case"XZY":this._x=f*h*d-l*m*g,this._y=l*m*d-f*h*g,this._z=l*h*g+f*m*d,this._w=l*h*d+f*m*g;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+a)}return n===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,n){const i=n/2,s=Math.sin(i);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){const n=t.elements,i=n[0],s=n[4],r=n[8],a=n[1],o=n[5],c=n[9],l=n[2],h=n[6],d=n[10],f=i+o+d;if(f>0){const m=.5/Math.sqrt(f+1);this._w=.25/m,this._x=(h-c)*m,this._y=(r-l)*m,this._z=(a-s)*m}else if(i>o&&i>d){const m=2*Math.sqrt(1+i-o-d);this._w=(h-c)/m,this._x=.25*m,this._y=(s+a)/m,this._z=(r+l)/m}else if(o>d){const m=2*Math.sqrt(1+o-i-d);this._w=(r-l)/m,this._x=(s+a)/m,this._y=.25*m,this._z=(c+h)/m}else{const m=2*Math.sqrt(1+d-i-o);this._w=(a-s)/m,this._x=(r+l)/m,this._y=(c+h)/m,this._z=.25*m}return this._onChangeCallback(),this}setFromUnitVectors(t,n){let i=t.dot(n)+1;return i<Number.EPSILON?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*n.z-t.z*n.y,this._y=t.z*n.x-t.x*n.z,this._z=t.x*n.y-t.y*n.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(sn(this.dot(t),-1,1)))}rotateTowards(t,n){const i=this.angleTo(t);if(i===0)return this;const s=Math.min(1,n/i);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,n){const i=t._x,s=t._y,r=t._z,a=t._w,o=n._x,c=n._y,l=n._z,h=n._w;return this._x=i*h+a*o+s*l-r*c,this._y=s*h+a*c+r*o-i*l,this._z=r*h+a*l+i*c-s*o,this._w=a*h-i*o-s*c-r*l,this._onChangeCallback(),this}slerp(t,n){if(n===0)return this;if(n===1)return this.copy(t);const i=this._x,s=this._y,r=this._z,a=this._w;let o=a*t._w+i*t._x+s*t._y+r*t._z;if(o<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,o=-o):this.copy(t),o>=1)return this._w=a,this._x=i,this._y=s,this._z=r,this;const c=1-o*o;if(c<=Number.EPSILON){const m=1-n;return this._w=m*a+n*this._w,this._x=m*i+n*this._x,this._y=m*s+n*this._y,this._z=m*r+n*this._z,this.normalize(),this}const l=Math.sqrt(c),h=Math.atan2(l,o),d=Math.sin((1-n)*h)/l,f=Math.sin(n*h)/l;return this._w=a*d+this._w*f,this._x=i*d+this._x*f,this._y=s*d+this._y*f,this._z=r*d+this._z*f,this._onChangeCallback(),this}slerpQuaternions(t,n,i){return this.copy(t).slerp(n,i)}random(){const t=Math.random(),n=Math.sqrt(1-t),i=Math.sqrt(t),s=2*Math.PI*Math.random(),r=2*Math.PI*Math.random();return this.set(n*Math.cos(s),i*Math.sin(r),i*Math.cos(r),n*Math.sin(s))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,n=0){return this._x=t[n],this._y=t[n+1],this._z=t[n+2],this._w=t[n+3],this._onChangeCallback(),this}toArray(t=[],n=0){return t[n]=this._x,t[n+1]=this._y,t[n+2]=this._z,t[n+3]=this._w,t}fromBufferAttribute(t,n){return this._x=t.getX(n),this._y=t.getY(n),this._z=t.getZ(n),this._w=t.getW(n),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class N{constructor(t=0,n=0,i=0){N.prototype.isVector3=!0,this.x=t,this.y=n,this.z=i}set(t,n,i){return i===void 0&&(i=this.z),this.x=t,this.y=n,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,n){switch(t){case 0:this.x=n;break;case 1:this.y=n;break;case 2:this.z=n;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,n){return this.x=t.x+n.x,this.y=t.y+n.y,this.z=t.z+n.z,this}addScaledVector(t,n){return this.x+=t.x*n,this.y+=t.y*n,this.z+=t.z*n,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,n){return this.x=t.x-n.x,this.y=t.y-n.y,this.z=t.z-n.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,n){return this.x=t.x*n.x,this.y=t.y*n.y,this.z=t.z*n.z,this}applyEuler(t){return this.applyQuaternion(bd.setFromEuler(t))}applyAxisAngle(t,n){return this.applyQuaternion(bd.setFromAxisAngle(t,n))}applyMatrix3(t){const n=this.x,i=this.y,s=this.z,r=t.elements;return this.x=r[0]*n+r[3]*i+r[6]*s,this.y=r[1]*n+r[4]*i+r[7]*s,this.z=r[2]*n+r[5]*i+r[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){const n=this.x,i=this.y,s=this.z,r=t.elements,a=1/(r[3]*n+r[7]*i+r[11]*s+r[15]);return this.x=(r[0]*n+r[4]*i+r[8]*s+r[12])*a,this.y=(r[1]*n+r[5]*i+r[9]*s+r[13])*a,this.z=(r[2]*n+r[6]*i+r[10]*s+r[14])*a,this}applyQuaternion(t){const n=this.x,i=this.y,s=this.z,r=t.x,a=t.y,o=t.z,c=t.w,l=2*(a*s-o*i),h=2*(o*n-r*s),d=2*(r*i-a*n);return this.x=n+c*l+a*d-o*h,this.y=i+c*h+o*l-r*d,this.z=s+c*d+r*h-a*l,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){const n=this.x,i=this.y,s=this.z,r=t.elements;return this.x=r[0]*n+r[4]*i+r[8]*s,this.y=r[1]*n+r[5]*i+r[9]*s,this.z=r[2]*n+r[6]*i+r[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,n){return this.x=Math.max(t.x,Math.min(n.x,this.x)),this.y=Math.max(t.y,Math.min(n.y,this.y)),this.z=Math.max(t.z,Math.min(n.z,this.z)),this}clampScalar(t,n){return this.x=Math.max(t,Math.min(n,this.x)),this.y=Math.max(t,Math.min(n,this.y)),this.z=Math.max(t,Math.min(n,this.z)),this}clampLength(t,n){const i=this.length();return this.divideScalar(i||1).multiplyScalar(Math.max(t,Math.min(n,i)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,n){return this.x+=(t.x-this.x)*n,this.y+=(t.y-this.y)*n,this.z+=(t.z-this.z)*n,this}lerpVectors(t,n,i){return this.x=t.x+(n.x-t.x)*i,this.y=t.y+(n.y-t.y)*i,this.z=t.z+(n.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,n){const i=t.x,s=t.y,r=t.z,a=n.x,o=n.y,c=n.z;return this.x=s*c-r*o,this.y=r*a-i*c,this.z=i*o-s*a,this}projectOnVector(t){const n=t.lengthSq();if(n===0)return this.set(0,0,0);const i=t.dot(this)/n;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return mc.copy(this).projectOnVector(t),this.sub(mc)}reflect(t){return this.sub(mc.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){const n=Math.sqrt(this.lengthSq()*t.lengthSq());if(n===0)return Math.PI/2;const i=this.dot(t)/n;return Math.acos(sn(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){const n=this.x-t.x,i=this.y-t.y,s=this.z-t.z;return n*n+i*i+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,n,i){const s=Math.sin(n)*t;return this.x=s*Math.sin(i),this.y=Math.cos(n)*t,this.z=s*Math.cos(i),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,n,i){return this.x=t*Math.sin(n),this.y=i,this.z=t*Math.cos(n),this}setFromMatrixPosition(t){const n=t.elements;return this.x=n[12],this.y=n[13],this.z=n[14],this}setFromMatrixScale(t){const n=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=n,this.y=i,this.z=s,this}setFromMatrixColumn(t,n){return this.fromArray(t.elements,n*4)}setFromMatrix3Column(t,n){return this.fromArray(t.elements,n*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,n=0){return this.x=t[n],this.y=t[n+1],this.z=t[n+2],this}toArray(t=[],n=0){return t[n]=this.x,t[n+1]=this.y,t[n+2]=this.z,t}fromBufferAttribute(t,n){return this.x=t.getX(n),this.y=t.getY(n),this.z=t.getZ(n),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const t=(Math.random()-.5)*2,n=Math.random()*Math.PI*2,i=Math.sqrt(1-t**2);return this.x=i*Math.cos(n),this.y=i*Math.sin(n),this.z=t,this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const mc=new N,bd=new Zr;class Jr{constructor(t=new N(1/0,1/0,1/0),n=new N(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=n}set(t,n){return this.min.copy(t),this.max.copy(n),this}setFromArray(t){this.makeEmpty();for(let n=0,i=t.length;n<i;n+=3)this.expandByPoint(On.fromArray(t,n));return this}setFromBufferAttribute(t){this.makeEmpty();for(let n=0,i=t.count;n<i;n++)this.expandByPoint(On.fromBufferAttribute(t,n));return this}setFromPoints(t){this.makeEmpty();for(let n=0,i=t.length;n<i;n++)this.expandByPoint(t[n]);return this}setFromCenterAndSize(t,n){const i=On.copy(n).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}setFromObject(t,n=!1){return this.makeEmpty(),this.expandByObject(t,n)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,n=!1){t.updateWorldMatrix(!1,!1);const i=t.geometry;if(i!==void 0){const r=i.getAttribute("position");if(n===!0&&r!==void 0&&t.isInstancedMesh!==!0)for(let a=0,o=r.count;a<o;a++)t.isMesh===!0?t.getVertexPosition(a,On):On.fromBufferAttribute(r,a),On.applyMatrix4(t.matrixWorld),this.expandByPoint(On);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),fa.copy(t.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),fa.copy(i.boundingBox)),fa.applyMatrix4(t.matrixWorld),this.union(fa)}const s=t.children;for(let r=0,a=s.length;r<a;r++)this.expandByObject(s[r],n);return this}containsPoint(t){return!(t.x<this.min.x||t.x>this.max.x||t.y<this.min.y||t.y>this.max.y||t.z<this.min.z||t.z>this.max.z)}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,n){return n.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return!(t.max.x<this.min.x||t.min.x>this.max.x||t.max.y<this.min.y||t.min.y>this.max.y||t.max.z<this.min.z||t.min.z>this.max.z)}intersectsSphere(t){return this.clampPoint(t.center,On),On.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let n,i;return t.normal.x>0?(n=t.normal.x*this.min.x,i=t.normal.x*this.max.x):(n=t.normal.x*this.max.x,i=t.normal.x*this.min.x),t.normal.y>0?(n+=t.normal.y*this.min.y,i+=t.normal.y*this.max.y):(n+=t.normal.y*this.max.y,i+=t.normal.y*this.min.y),t.normal.z>0?(n+=t.normal.z*this.min.z,i+=t.normal.z*this.max.z):(n+=t.normal.z*this.max.z,i+=t.normal.z*this.min.z),n<=-t.constant&&i>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Er),pa.subVectors(this.max,Er),Ls.subVectors(t.a,Er),Ps.subVectors(t.b,Er),Ds.subVectors(t.c,Er),Ii.subVectors(Ps,Ls),Ni.subVectors(Ds,Ps),rs.subVectors(Ls,Ds);let n=[0,-Ii.z,Ii.y,0,-Ni.z,Ni.y,0,-rs.z,rs.y,Ii.z,0,-Ii.x,Ni.z,0,-Ni.x,rs.z,0,-rs.x,-Ii.y,Ii.x,0,-Ni.y,Ni.x,0,-rs.y,rs.x,0];return!gc(n,Ls,Ps,Ds,pa)||(n=[1,0,0,0,1,0,0,0,1],!gc(n,Ls,Ps,Ds,pa))?!1:(ma.crossVectors(Ii,Ni),n=[ma.x,ma.y,ma.z],gc(n,Ls,Ps,Ds,pa))}clampPoint(t,n){return n.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,On).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(On).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(di[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),di[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),di[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),di[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),di[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),di[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),di[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),di[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(di),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}}const di=[new N,new N,new N,new N,new N,new N,new N,new N],On=new N,fa=new Jr,Ls=new N,Ps=new N,Ds=new N,Ii=new N,Ni=new N,rs=new N,Er=new N,pa=new N,ma=new N,as=new N;function gc(e,t,n,i,s){for(let r=0,a=e.length-3;r<=a;r+=3){as.fromArray(e,r);const o=s.x*Math.abs(as.x)+s.y*Math.abs(as.y)+s.z*Math.abs(as.z),c=t.dot(as),l=n.dot(as),h=i.dot(as);if(Math.max(-Math.max(c,l,h),Math.min(c,l,h))>o)return!1}return!0}const w2=new Jr,yr=new N,_c=new N;class Oo{constructor(t=new N,n=-1){this.isSphere=!0,this.center=t,this.radius=n}set(t,n){return this.center.copy(t),this.radius=n,this}setFromPoints(t,n){const i=this.center;n!==void 0?i.copy(n):w2.setFromPoints(t).getCenter(i);let s=0;for(let r=0,a=t.length;r<a;r++)s=Math.max(s,i.distanceToSquared(t[r]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){const n=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=n*n}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,n){const i=this.center.distanceToSquared(t);return n.copy(t),i>this.radius*this.radius&&(n.sub(this.center).normalize(),n.multiplyScalar(this.radius).add(this.center)),n}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;yr.subVectors(t,this.center);const n=yr.lengthSq();if(n>this.radius*this.radius){const i=Math.sqrt(n),s=(i-this.radius)*.5;this.center.addScaledVector(yr,s/i),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(_c.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(yr.copy(t.center).add(_c)),this.expandByPoint(yr.copy(t.center).sub(_c))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}}const fi=new N,vc=new N,ga=new N,Fi=new N,xc=new N,_a=new N,Sc=new N;class Ym{constructor(t=new N,n=new N(0,0,-1)){this.origin=t,this.direction=n}set(t,n){return this.origin.copy(t),this.direction.copy(n),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,n){return n.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,fi)),this}closestPointToPoint(t,n){n.subVectors(t,this.origin);const i=n.dot(this.direction);return i<0?n.copy(this.origin):n.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){const n=fi.subVectors(t,this.origin).dot(this.direction);return n<0?this.origin.distanceToSquared(t):(fi.copy(this.origin).addScaledVector(this.direction,n),fi.distanceToSquared(t))}distanceSqToSegment(t,n,i,s){vc.copy(t).add(n).multiplyScalar(.5),ga.copy(n).sub(t).normalize(),Fi.copy(this.origin).sub(vc);const r=t.distanceTo(n)*.5,a=-this.direction.dot(ga),o=Fi.dot(this.direction),c=-Fi.dot(ga),l=Fi.lengthSq(),h=Math.abs(1-a*a);let d,f,m,g;if(h>0)if(d=a*c-o,f=a*o-c,g=r*h,d>=0)if(f>=-g)if(f<=g){const _=1/h;d*=_,f*=_,m=d*(d+a*f+2*o)+f*(a*d+f+2*c)+l}else f=r,d=Math.max(0,-(a*f+o)),m=-d*d+f*(f+2*c)+l;else f=-r,d=Math.max(0,-(a*f+o)),m=-d*d+f*(f+2*c)+l;else f<=-g?(d=Math.max(0,-(-a*r+o)),f=d>0?-r:Math.min(Math.max(-r,-c),r),m=-d*d+f*(f+2*c)+l):f<=g?(d=0,f=Math.min(Math.max(-r,-c),r),m=f*(f+2*c)+l):(d=Math.max(0,-(a*r+o)),f=d>0?r:Math.min(Math.max(-r,-c),r),m=-d*d+f*(f+2*c)+l);else f=a>0?-r:r,d=Math.max(0,-(a*f+o)),m=-d*d+f*(f+2*c)+l;return i&&i.copy(this.origin).addScaledVector(this.direction,d),s&&s.copy(vc).addScaledVector(ga,f),m}intersectSphere(t,n){fi.subVectors(t.center,this.origin);const i=fi.dot(this.direction),s=fi.dot(fi)-i*i,r=t.radius*t.radius;if(s>r)return null;const a=Math.sqrt(r-s),o=i-a,c=i+a;return c<0?null:o<0?this.at(c,n):this.at(o,n)}intersectsSphere(t){return this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){const n=t.normal.dot(this.direction);if(n===0)return t.distanceToPoint(this.origin)===0?0:null;const i=-(this.origin.dot(t.normal)+t.constant)/n;return i>=0?i:null}intersectPlane(t,n){const i=this.distanceToPlane(t);return i===null?null:this.at(i,n)}intersectsPlane(t){const n=t.distanceToPoint(this.origin);return n===0||t.normal.dot(this.direction)*n<0}intersectBox(t,n){let i,s,r,a,o,c;const l=1/this.direction.x,h=1/this.direction.y,d=1/this.direction.z,f=this.origin;return l>=0?(i=(t.min.x-f.x)*l,s=(t.max.x-f.x)*l):(i=(t.max.x-f.x)*l,s=(t.min.x-f.x)*l),h>=0?(r=(t.min.y-f.y)*h,a=(t.max.y-f.y)*h):(r=(t.max.y-f.y)*h,a=(t.min.y-f.y)*h),i>a||r>s||((r>i||isNaN(i))&&(i=r),(a<s||isNaN(s))&&(s=a),d>=0?(o=(t.min.z-f.z)*d,c=(t.max.z-f.z)*d):(o=(t.max.z-f.z)*d,c=(t.min.z-f.z)*d),i>c||o>s)||((o>i||i!==i)&&(i=o),(c<s||s!==s)&&(s=c),s<0)?null:this.at(i>=0?i:s,n)}intersectsBox(t){return this.intersectBox(t,fi)!==null}intersectTriangle(t,n,i,s,r){xc.subVectors(n,t),_a.subVectors(i,t),Sc.crossVectors(xc,_a);let a=this.direction.dot(Sc),o;if(a>0){if(s)return null;o=1}else if(a<0)o=-1,a=-a;else return null;Fi.subVectors(this.origin,t);const c=o*this.direction.dot(_a.crossVectors(Fi,_a));if(c<0)return null;const l=o*this.direction.dot(xc.cross(Fi));if(l<0||c+l>a)return null;const h=-o*Fi.dot(Sc);return h<0?null:this.at(h/a,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class ke{constructor(t,n,i,s,r,a,o,c,l,h,d,f,m,g,_,p){ke.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,n,i,s,r,a,o,c,l,h,d,f,m,g,_,p)}set(t,n,i,s,r,a,o,c,l,h,d,f,m,g,_,p){const u=this.elements;return u[0]=t,u[4]=n,u[8]=i,u[12]=s,u[1]=r,u[5]=a,u[9]=o,u[13]=c,u[2]=l,u[6]=h,u[10]=d,u[14]=f,u[3]=m,u[7]=g,u[11]=_,u[15]=p,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new ke().fromArray(this.elements)}copy(t){const n=this.elements,i=t.elements;return n[0]=i[0],n[1]=i[1],n[2]=i[2],n[3]=i[3],n[4]=i[4],n[5]=i[5],n[6]=i[6],n[7]=i[7],n[8]=i[8],n[9]=i[9],n[10]=i[10],n[11]=i[11],n[12]=i[12],n[13]=i[13],n[14]=i[14],n[15]=i[15],this}copyPosition(t){const n=this.elements,i=t.elements;return n[12]=i[12],n[13]=i[13],n[14]=i[14],this}setFromMatrix3(t){const n=t.elements;return this.set(n[0],n[3],n[6],0,n[1],n[4],n[7],0,n[2],n[5],n[8],0,0,0,0,1),this}extractBasis(t,n,i){return t.setFromMatrixColumn(this,0),n.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this}makeBasis(t,n,i){return this.set(t.x,n.x,i.x,0,t.y,n.y,i.y,0,t.z,n.z,i.z,0,0,0,0,1),this}extractRotation(t){const n=this.elements,i=t.elements,s=1/Us.setFromMatrixColumn(t,0).length(),r=1/Us.setFromMatrixColumn(t,1).length(),a=1/Us.setFromMatrixColumn(t,2).length();return n[0]=i[0]*s,n[1]=i[1]*s,n[2]=i[2]*s,n[3]=0,n[4]=i[4]*r,n[5]=i[5]*r,n[6]=i[6]*r,n[7]=0,n[8]=i[8]*a,n[9]=i[9]*a,n[10]=i[10]*a,n[11]=0,n[12]=0,n[13]=0,n[14]=0,n[15]=1,this}makeRotationFromEuler(t){const n=this.elements,i=t.x,s=t.y,r=t.z,a=Math.cos(i),o=Math.sin(i),c=Math.cos(s),l=Math.sin(s),h=Math.cos(r),d=Math.sin(r);if(t.order==="XYZ"){const f=a*h,m=a*d,g=o*h,_=o*d;n[0]=c*h,n[4]=-c*d,n[8]=l,n[1]=m+g*l,n[5]=f-_*l,n[9]=-o*c,n[2]=_-f*l,n[6]=g+m*l,n[10]=a*c}else if(t.order==="YXZ"){const f=c*h,m=c*d,g=l*h,_=l*d;n[0]=f+_*o,n[4]=g*o-m,n[8]=a*l,n[1]=a*d,n[5]=a*h,n[9]=-o,n[2]=m*o-g,n[6]=_+f*o,n[10]=a*c}else if(t.order==="ZXY"){const f=c*h,m=c*d,g=l*h,_=l*d;n[0]=f-_*o,n[4]=-a*d,n[8]=g+m*o,n[1]=m+g*o,n[5]=a*h,n[9]=_-f*o,n[2]=-a*l,n[6]=o,n[10]=a*c}else if(t.order==="ZYX"){const f=a*h,m=a*d,g=o*h,_=o*d;n[0]=c*h,n[4]=g*l-m,n[8]=f*l+_,n[1]=c*d,n[5]=_*l+f,n[9]=m*l-g,n[2]=-l,n[6]=o*c,n[10]=a*c}else if(t.order==="YZX"){const f=a*c,m=a*l,g=o*c,_=o*l;n[0]=c*h,n[4]=_-f*d,n[8]=g*d+m,n[1]=d,n[5]=a*h,n[9]=-o*h,n[2]=-l*h,n[6]=m*d+g,n[10]=f-_*d}else if(t.order==="XZY"){const f=a*c,m=a*l,g=o*c,_=o*l;n[0]=c*h,n[4]=-d,n[8]=l*h,n[1]=f*d+_,n[5]=a*h,n[9]=m*d-g,n[2]=g*d-m,n[6]=o*h,n[10]=_*d+f}return n[3]=0,n[7]=0,n[11]=0,n[12]=0,n[13]=0,n[14]=0,n[15]=1,this}makeRotationFromQuaternion(t){return this.compose(R2,t,C2)}lookAt(t,n,i){const s=this.elements;return mn.subVectors(t,n),mn.lengthSq()===0&&(mn.z=1),mn.normalize(),Oi.crossVectors(i,mn),Oi.lengthSq()===0&&(Math.abs(i.z)===1?mn.x+=1e-4:mn.z+=1e-4,mn.normalize(),Oi.crossVectors(i,mn)),Oi.normalize(),va.crossVectors(mn,Oi),s[0]=Oi.x,s[4]=va.x,s[8]=mn.x,s[1]=Oi.y,s[5]=va.y,s[9]=mn.y,s[2]=Oi.z,s[6]=va.z,s[10]=mn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,n){const i=t.elements,s=n.elements,r=this.elements,a=i[0],o=i[4],c=i[8],l=i[12],h=i[1],d=i[5],f=i[9],m=i[13],g=i[2],_=i[6],p=i[10],u=i[14],A=i[3],E=i[7],T=i[11],L=i[15],w=s[0],b=s[4],Y=s[8],x=s[12],y=s[1],I=s[5],z=s[9],j=s[13],R=s[2],D=s[6],k=s[10],W=s[14],G=s[3],X=s[7],q=s[11],$=s[15];return r[0]=a*w+o*y+c*R+l*G,r[4]=a*b+o*I+c*D+l*X,r[8]=a*Y+o*z+c*k+l*q,r[12]=a*x+o*j+c*W+l*$,r[1]=h*w+d*y+f*R+m*G,r[5]=h*b+d*I+f*D+m*X,r[9]=h*Y+d*z+f*k+m*q,r[13]=h*x+d*j+f*W+m*$,r[2]=g*w+_*y+p*R+u*G,r[6]=g*b+_*I+p*D+u*X,r[10]=g*Y+_*z+p*k+u*q,r[14]=g*x+_*j+p*W+u*$,r[3]=A*w+E*y+T*R+L*G,r[7]=A*b+E*I+T*D+L*X,r[11]=A*Y+E*z+T*k+L*q,r[15]=A*x+E*j+T*W+L*$,this}multiplyScalar(t){const n=this.elements;return n[0]*=t,n[4]*=t,n[8]*=t,n[12]*=t,n[1]*=t,n[5]*=t,n[9]*=t,n[13]*=t,n[2]*=t,n[6]*=t,n[10]*=t,n[14]*=t,n[3]*=t,n[7]*=t,n[11]*=t,n[15]*=t,this}determinant(){const t=this.elements,n=t[0],i=t[4],s=t[8],r=t[12],a=t[1],o=t[5],c=t[9],l=t[13],h=t[2],d=t[6],f=t[10],m=t[14],g=t[3],_=t[7],p=t[11],u=t[15];return g*(+r*c*d-s*l*d-r*o*f+i*l*f+s*o*m-i*c*m)+_*(+n*c*m-n*l*f+r*a*f-s*a*m+s*l*h-r*c*h)+p*(+n*l*d-n*o*m-r*a*d+i*a*m+r*o*h-i*l*h)+u*(-s*o*h-n*c*d+n*o*f+s*a*d-i*a*f+i*c*h)}transpose(){const t=this.elements;let n;return n=t[1],t[1]=t[4],t[4]=n,n=t[2],t[2]=t[8],t[8]=n,n=t[6],t[6]=t[9],t[9]=n,n=t[3],t[3]=t[12],t[12]=n,n=t[7],t[7]=t[13],t[13]=n,n=t[11],t[11]=t[14],t[14]=n,this}setPosition(t,n,i){const s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=n,s[14]=i),this}invert(){const t=this.elements,n=t[0],i=t[1],s=t[2],r=t[3],a=t[4],o=t[5],c=t[6],l=t[7],h=t[8],d=t[9],f=t[10],m=t[11],g=t[12],_=t[13],p=t[14],u=t[15],A=d*p*l-_*f*l+_*c*m-o*p*m-d*c*u+o*f*u,E=g*f*l-h*p*l-g*c*m+a*p*m+h*c*u-a*f*u,T=h*_*l-g*d*l+g*o*m-a*_*m-h*o*u+a*d*u,L=g*d*c-h*_*c-g*o*f+a*_*f+h*o*p-a*d*p,w=n*A+i*E+s*T+r*L;if(w===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const b=1/w;return t[0]=A*b,t[1]=(_*f*r-d*p*r-_*s*m+i*p*m+d*s*u-i*f*u)*b,t[2]=(o*p*r-_*c*r+_*s*l-i*p*l-o*s*u+i*c*u)*b,t[3]=(d*c*r-o*f*r-d*s*l+i*f*l+o*s*m-i*c*m)*b,t[4]=E*b,t[5]=(h*p*r-g*f*r+g*s*m-n*p*m-h*s*u+n*f*u)*b,t[6]=(g*c*r-a*p*r-g*s*l+n*p*l+a*s*u-n*c*u)*b,t[7]=(a*f*r-h*c*r+h*s*l-n*f*l-a*s*m+n*c*m)*b,t[8]=T*b,t[9]=(g*d*r-h*_*r-g*i*m+n*_*m+h*i*u-n*d*u)*b,t[10]=(a*_*r-g*o*r+g*i*l-n*_*l-a*i*u+n*o*u)*b,t[11]=(h*o*r-a*d*r-h*i*l+n*d*l+a*i*m-n*o*m)*b,t[12]=L*b,t[13]=(h*_*s-g*d*s+g*i*f-n*_*f-h*i*p+n*d*p)*b,t[14]=(g*o*s-a*_*s-g*i*c+n*_*c+a*i*p-n*o*p)*b,t[15]=(a*d*s-h*o*s+h*i*c-n*d*c-a*i*f+n*o*f)*b,this}scale(t){const n=this.elements,i=t.x,s=t.y,r=t.z;return n[0]*=i,n[4]*=s,n[8]*=r,n[1]*=i,n[5]*=s,n[9]*=r,n[2]*=i,n[6]*=s,n[10]*=r,n[3]*=i,n[7]*=s,n[11]*=r,this}getMaxScaleOnAxis(){const t=this.elements,n=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(n,i,s))}makeTranslation(t,n,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,n,0,0,1,i,0,0,0,1),this}makeRotationX(t){const n=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,n,-i,0,0,i,n,0,0,0,0,1),this}makeRotationY(t){const n=Math.cos(t),i=Math.sin(t);return this.set(n,0,i,0,0,1,0,0,-i,0,n,0,0,0,0,1),this}makeRotationZ(t){const n=Math.cos(t),i=Math.sin(t);return this.set(n,-i,0,0,i,n,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,n){const i=Math.cos(n),s=Math.sin(n),r=1-i,a=t.x,o=t.y,c=t.z,l=r*a,h=r*o;return this.set(l*a+i,l*o-s*c,l*c+s*o,0,l*o+s*c,h*o+i,h*c-s*a,0,l*c-s*o,h*c+s*a,r*c*c+i,0,0,0,0,1),this}makeScale(t,n,i){return this.set(t,0,0,0,0,n,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,n,i,s,r,a){return this.set(1,i,r,0,t,1,a,0,n,s,1,0,0,0,0,1),this}compose(t,n,i){const s=this.elements,r=n._x,a=n._y,o=n._z,c=n._w,l=r+r,h=a+a,d=o+o,f=r*l,m=r*h,g=r*d,_=a*h,p=a*d,u=o*d,A=c*l,E=c*h,T=c*d,L=i.x,w=i.y,b=i.z;return s[0]=(1-(_+u))*L,s[1]=(m+T)*L,s[2]=(g-E)*L,s[3]=0,s[4]=(m-T)*w,s[5]=(1-(f+u))*w,s[6]=(p+A)*w,s[7]=0,s[8]=(g+E)*b,s[9]=(p-A)*b,s[10]=(1-(f+_))*b,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,n,i){const s=this.elements;let r=Us.set(s[0],s[1],s[2]).length();const a=Us.set(s[4],s[5],s[6]).length(),o=Us.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),t.x=s[12],t.y=s[13],t.z=s[14],Bn.copy(this);const l=1/r,h=1/a,d=1/o;return Bn.elements[0]*=l,Bn.elements[1]*=l,Bn.elements[2]*=l,Bn.elements[4]*=h,Bn.elements[5]*=h,Bn.elements[6]*=h,Bn.elements[8]*=d,Bn.elements[9]*=d,Bn.elements[10]*=d,n.setFromRotationMatrix(Bn),i.x=r,i.y=a,i.z=o,this}makePerspective(t,n,i,s,r,a,o=yi){const c=this.elements,l=2*r/(n-t),h=2*r/(i-s),d=(n+t)/(n-t),f=(i+s)/(i-s);let m,g;if(o===yi)m=-(a+r)/(a-r),g=-2*a*r/(a-r);else if(o===lo)m=-a/(a-r),g=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=h,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=m,c[14]=g,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(t,n,i,s,r,a,o=yi){const c=this.elements,l=1/(n-t),h=1/(i-s),d=1/(a-r),f=(n+t)*l,m=(i+s)*h;let g,_;if(o===yi)g=(a+r)*d,_=-2*d;else if(o===lo)g=r*d,_=-1*d;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return c[0]=2*l,c[4]=0,c[8]=0,c[12]=-f,c[1]=0,c[5]=2*h,c[9]=0,c[13]=-m,c[2]=0,c[6]=0,c[10]=_,c[14]=-g,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(t){const n=this.elements,i=t.elements;for(let s=0;s<16;s++)if(n[s]!==i[s])return!1;return!0}fromArray(t,n=0){for(let i=0;i<16;i++)this.elements[i]=t[i+n];return this}toArray(t=[],n=0){const i=this.elements;return t[n]=i[0],t[n+1]=i[1],t[n+2]=i[2],t[n+3]=i[3],t[n+4]=i[4],t[n+5]=i[5],t[n+6]=i[6],t[n+7]=i[7],t[n+8]=i[8],t[n+9]=i[9],t[n+10]=i[10],t[n+11]=i[11],t[n+12]=i[12],t[n+13]=i[13],t[n+14]=i[14],t[n+15]=i[15],t}}const Us=new N,Bn=new ke,R2=new N(0,0,0),C2=new N(1,1,1),Oi=new N,va=new N,mn=new N,wd=new ke,Rd=new Zr;class Bo{constructor(t=0,n=0,i=0,s=Bo.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=i,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,n,i,s=this._order){return this._x=t,this._y=n,this._z=i,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,n=this._order,i=!0){const s=t.elements,r=s[0],a=s[4],o=s[8],c=s[1],l=s[5],h=s[9],d=s[2],f=s[6],m=s[10];switch(n){case"XYZ":this._y=Math.asin(sn(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,m),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(f,l),this._z=0);break;case"YXZ":this._x=Math.asin(-sn(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,m),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-d,r),this._z=0);break;case"ZXY":this._x=Math.asin(sn(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-d,m),this._z=Math.atan2(-a,l)):(this._y=0,this._z=Math.atan2(c,r));break;case"ZYX":this._y=Math.asin(-sn(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(f,m),this._z=Math.atan2(c,r)):(this._x=0,this._z=Math.atan2(-a,l));break;case"YZX":this._z=Math.asin(sn(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,l),this._y=Math.atan2(-d,r)):(this._x=0,this._y=Math.atan2(o,m));break;case"XZY":this._z=Math.asin(-sn(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(f,l),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-h,m),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+n)}return this._order=n,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,n,i){return wd.makeRotationFromQuaternion(t),this.setFromRotationMatrix(wd,n,i)}setFromVector3(t,n=this._order){return this.set(t.x,t.y,t.z,n)}reorder(t){return Rd.setFromEuler(this),this.setFromQuaternion(Rd,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],n=0){return t[n]=this._x,t[n+1]=this._y,t[n+2]=this._z,t[n+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}Bo.DEFAULT_ORDER="XYZ";class jm{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}}let L2=0;const Cd=new N,Is=new Zr,pi=new ke,xa=new N,Tr=new N,P2=new N,D2=new Zr,Ld=new N(1,0,0),Pd=new N(0,1,0),Dd=new N(0,0,1),U2={type:"added"},I2={type:"removed"};class on extends gr{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:L2++}),this.uuid=$r(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=on.DEFAULT_UP.clone();const t=new N,n=new Bo,i=new Zr,s=new N(1,1,1);function r(){i.setFromEuler(n,!1)}function a(){n.setFromQuaternion(i,void 0,!1)}n._onChange(r),i._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new ke},normalMatrix:{value:new Vt}}),this.matrix=new ke,this.matrixWorld=new ke,this.matrixAutoUpdate=on.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=on.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new jm,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,n){this.quaternion.setFromAxisAngle(t,n)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,n){return Is.setFromAxisAngle(t,n),this.quaternion.multiply(Is),this}rotateOnWorldAxis(t,n){return Is.setFromAxisAngle(t,n),this.quaternion.premultiply(Is),this}rotateX(t){return this.rotateOnAxis(Ld,t)}rotateY(t){return this.rotateOnAxis(Pd,t)}rotateZ(t){return this.rotateOnAxis(Dd,t)}translateOnAxis(t,n){return Cd.copy(t).applyQuaternion(this.quaternion),this.position.add(Cd.multiplyScalar(n)),this}translateX(t){return this.translateOnAxis(Ld,t)}translateY(t){return this.translateOnAxis(Pd,t)}translateZ(t){return this.translateOnAxis(Dd,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(pi.copy(this.matrixWorld).invert())}lookAt(t,n,i){t.isVector3?xa.copy(t):xa.set(t,n,i);const s=this.parent;this.updateWorldMatrix(!0,!1),Tr.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?pi.lookAt(Tr,xa,this.up):pi.lookAt(xa,Tr,this.up),this.quaternion.setFromRotationMatrix(pi),s&&(pi.extractRotation(s.matrixWorld),Is.setFromRotationMatrix(pi),this.quaternion.premultiply(Is.invert()))}add(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.add(arguments[n]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.parent!==null&&t.parent.remove(t),t.parent=this,this.children.push(t),t.dispatchEvent(U2)):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}const n=this.children.indexOf(t);return n!==-1&&(t.parent=null,this.children.splice(n,1),t.dispatchEvent(I2)),this}removeFromParent(){const t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),pi.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),pi.multiply(t.parent.matrixWorld)),t.applyMatrix4(pi),this.add(t),t.updateWorldMatrix(!1,!0),this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,n){if(this[t]===n)return this;for(let i=0,s=this.children.length;i<s;i++){const a=this.children[i].getObjectByProperty(t,n);if(a!==void 0)return a}}getObjectsByProperty(t,n,i=[]){this[t]===n&&i.push(this);const s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].getObjectsByProperty(t,n,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Tr,t,P2),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Tr,D2,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);const n=this.matrixWorld.elements;return t.set(n[8],n[9],n[10]).normalize()}raycast(){}traverse(t){t(this);const n=this.children;for(let i=0,s=n.length;i<s;i++)n[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);const n=this.children;for(let i=0,s=n.length;i<s;i++)n[i].traverseVisible(t)}traverseAncestors(t){const n=this.parent;n!==null&&(t(n),n.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix),this.matrixWorldNeedsUpdate=!1,t=!0);const n=this.children;for(let i=0,s=n.length;i<s;i++){const r=n[i];(r.matrixWorldAutoUpdate===!0||t===!0)&&r.updateMatrixWorld(t)}}updateWorldMatrix(t,n){const i=this.parent;if(t===!0&&i!==null&&i.matrixWorldAutoUpdate===!0&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix),n===!0){const s=this.children;for(let r=0,a=s.length;r<a;r++){const o=s[r];o.matrixWorldAutoUpdate===!0&&o.updateWorldMatrix(!1,!0)}}}toJSON(t){const n=t===void 0||typeof t=="string",i={};n&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});const s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.visibility=this._visibility,s.active=this._active,s.bounds=this._bounds.map(o=>({boxInitialized:o.boxInitialized,boxMin:o.box.min.toArray(),boxMax:o.box.max.toArray(),sphereInitialized:o.sphereInitialized,sphereRadius:o.sphere.radius,sphereCenter:o.sphere.center.toArray()})),s.maxGeometryCount=this._maxGeometryCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.geometryCount=this._geometryCount,s.matricesTexture=this._matricesTexture.toJSON(t),this.boundingSphere!==null&&(s.boundingSphere={center:s.boundingSphere.center.toArray(),radius:s.boundingSphere.radius}),this.boundingBox!==null&&(s.boundingBox={min:s.boundingBox.min.toArray(),max:s.boundingBox.max.toArray()}));function r(o,c){return o[c.uuid]===void 0&&(o[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(t.geometries,this.geometry);const o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){const c=o.shapes;if(Array.isArray(c))for(let l=0,h=c.length;l<h;l++){const d=c[l];r(t.shapes,d)}else r(t.shapes,c)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const o=[];for(let c=0,l=this.material.length;c<l;c++)o.push(r(t.materials,this.material[c]));s.material=o}else s.material=r(t.materials,this.material);if(this.children.length>0){s.children=[];for(let o=0;o<this.children.length;o++)s.children.push(this.children[o].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let o=0;o<this.animations.length;o++){const c=this.animations[o];s.animations.push(r(t.animations,c))}}if(n){const o=a(t.geometries),c=a(t.materials),l=a(t.textures),h=a(t.images),d=a(t.shapes),f=a(t.skeletons),m=a(t.animations),g=a(t.nodes);o.length>0&&(i.geometries=o),c.length>0&&(i.materials=c),l.length>0&&(i.textures=l),h.length>0&&(i.images=h),d.length>0&&(i.shapes=d),f.length>0&&(i.skeletons=f),m.length>0&&(i.animations=m),g.length>0&&(i.nodes=g)}return i.object=s,i;function a(o){const c=[];for(const l in o){const h=o[l];delete h.metadata,c.push(h)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,n=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),n===!0)for(let i=0;i<t.children.length;i++){const s=t.children[i];this.add(s.clone())}return this}}on.DEFAULT_UP=new N(0,1,0);on.DEFAULT_MATRIX_AUTO_UPDATE=!0;on.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;const kn=new N,mi=new N,Mc=new N,gi=new N,Ns=new N,Fs=new N,Ud=new N,Ec=new N,yc=new N,Tc=new N;let Sa=!1;class Hn{constructor(t=new N,n=new N,i=new N){this.a=t,this.b=n,this.c=i}static getNormal(t,n,i,s){s.subVectors(i,n),kn.subVectors(t,n),s.cross(kn);const r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(t,n,i,s,r){kn.subVectors(s,n),mi.subVectors(i,n),Mc.subVectors(t,n);const a=kn.dot(kn),o=kn.dot(mi),c=kn.dot(Mc),l=mi.dot(mi),h=mi.dot(Mc),d=a*l-o*o;if(d===0)return r.set(0,0,0),null;const f=1/d,m=(l*c-o*h)*f,g=(a*h-o*c)*f;return r.set(1-m-g,g,m)}static containsPoint(t,n,i,s){return this.getBarycoord(t,n,i,s,gi)===null?!1:gi.x>=0&&gi.y>=0&&gi.x+gi.y<=1}static getUV(t,n,i,s,r,a,o,c){return Sa===!1&&(console.warn("THREE.Triangle.getUV() has been renamed to THREE.Triangle.getInterpolation()."),Sa=!0),this.getInterpolation(t,n,i,s,r,a,o,c)}static getInterpolation(t,n,i,s,r,a,o,c){return this.getBarycoord(t,n,i,s,gi)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(r,gi.x),c.addScaledVector(a,gi.y),c.addScaledVector(o,gi.z),c)}static isFrontFacing(t,n,i,s){return kn.subVectors(i,n),mi.subVectors(t,n),kn.cross(mi).dot(s)<0}set(t,n,i){return this.a.copy(t),this.b.copy(n),this.c.copy(i),this}setFromPointsAndIndices(t,n,i,s){return this.a.copy(t[n]),this.b.copy(t[i]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,n,i,s){return this.a.fromBufferAttribute(t,n),this.b.fromBufferAttribute(t,i),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return kn.subVectors(this.c,this.b),mi.subVectors(this.a,this.b),kn.cross(mi).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return Hn.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return Hn.getBarycoord(t,this.a,this.b,this.c,n)}getUV(t,n,i,s,r){return Sa===!1&&(console.warn("THREE.Triangle.getUV() has been renamed to THREE.Triangle.getInterpolation()."),Sa=!0),Hn.getInterpolation(t,this.a,this.b,this.c,n,i,s,r)}getInterpolation(t,n,i,s,r){return Hn.getInterpolation(t,this.a,this.b,this.c,n,i,s,r)}containsPoint(t){return Hn.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return Hn.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,n){const i=this.a,s=this.b,r=this.c;let a,o;Ns.subVectors(s,i),Fs.subVectors(r,i),Ec.subVectors(t,i);const c=Ns.dot(Ec),l=Fs.dot(Ec);if(c<=0&&l<=0)return n.copy(i);yc.subVectors(t,s);const h=Ns.dot(yc),d=Fs.dot(yc);if(h>=0&&d<=h)return n.copy(s);const f=c*d-h*l;if(f<=0&&c>=0&&h<=0)return a=c/(c-h),n.copy(i).addScaledVector(Ns,a);Tc.subVectors(t,r);const m=Ns.dot(Tc),g=Fs.dot(Tc);if(g>=0&&m<=g)return n.copy(r);const _=m*l-c*g;if(_<=0&&l>=0&&g<=0)return o=l/(l-g),n.copy(i).addScaledVector(Fs,o);const p=h*g-m*d;if(p<=0&&d-h>=0&&m-g>=0)return Ud.subVectors(r,s),o=(d-h)/(d-h+(m-g)),n.copy(s).addScaledVector(Ud,o);const u=1/(p+_+f);return a=_*u,o=f*u,n.copy(i).addScaledVector(Ns,a).addScaledVector(Fs,o)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}}const Km={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Bi={h:0,s:0,l:0},Ma={h:0,s:0,l:0};function Ac(e,t,n){return n<0&&(n+=1),n>1&&(n-=1),n<1/6?e+(t-e)*6*n:n<1/2?t:n<2/3?e+(t-e)*6*(2/3-n):e}class Jt{constructor(t,n,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,n,i)}set(t,n,i){if(n===void 0&&i===void 0){const s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,n,i);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,n=Ge){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,te.toWorkingColorSpace(this,n),this}setRGB(t,n,i,s=te.workingColorSpace){return this.r=t,this.g=n,this.b=i,te.toWorkingColorSpace(this,s),this}setHSL(t,n,i,s=te.workingColorSpace){if(t=S2(t,1),n=sn(n,0,1),i=sn(i,0,1),n===0)this.r=this.g=this.b=i;else{const r=i<=.5?i*(1+n):i+n-i*n,a=2*i-r;this.r=Ac(a,r,t+1/3),this.g=Ac(a,r,t),this.b=Ac(a,r,t-1/3)}return te.toWorkingColorSpace(this,s),this}setStyle(t,n=Ge){function i(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let r;const a=s[1],o=s[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,n);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,n);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return i(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,n);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){const r=s[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,n);if(a===6)return this.setHex(parseInt(r,16),n);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,n);return this}setColorName(t,n=Ge){const i=Km[t.toLowerCase()];return i!==void 0?this.setHex(i,n):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Ks(t.r),this.g=Ks(t.g),this.b=Ks(t.b),this}copyLinearToSRGB(t){return this.r=fc(t.r),this.g=fc(t.g),this.b=fc(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Ge){return te.fromWorkingColorSpace(Xe.copy(this),t),Math.round(sn(Xe.r*255,0,255))*65536+Math.round(sn(Xe.g*255,0,255))*256+Math.round(sn(Xe.b*255,0,255))}getHexString(t=Ge){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,n=te.workingColorSpace){te.fromWorkingColorSpace(Xe.copy(this),n);const i=Xe.r,s=Xe.g,r=Xe.b,a=Math.max(i,s,r),o=Math.min(i,s,r);let c,l;const h=(o+a)/2;if(o===a)c=0,l=0;else{const d=a-o;switch(l=h<=.5?d/(a+o):d/(2-a-o),a){case i:c=(s-r)/d+(s<r?6:0);break;case s:c=(r-i)/d+2;break;case r:c=(i-s)/d+4;break}c/=6}return t.h=c,t.s=l,t.l=h,t}getRGB(t,n=te.workingColorSpace){return te.fromWorkingColorSpace(Xe.copy(this),n),t.r=Xe.r,t.g=Xe.g,t.b=Xe.b,t}getStyle(t=Ge){te.fromWorkingColorSpace(Xe.copy(this),t);const n=Xe.r,i=Xe.g,s=Xe.b;return t!==Ge?`color(${t} ${n.toFixed(3)} ${i.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(n*255)},${Math.round(i*255)},${Math.round(s*255)})`}offsetHSL(t,n,i){return this.getHSL(Bi),this.setHSL(Bi.h+t,Bi.s+n,Bi.l+i)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,n){return this.r=t.r+n.r,this.g=t.g+n.g,this.b=t.b+n.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,n){return this.r+=(t.r-this.r)*n,this.g+=(t.g-this.g)*n,this.b+=(t.b-this.b)*n,this}lerpColors(t,n,i){return this.r=t.r+(n.r-t.r)*i,this.g=t.g+(n.g-t.g)*i,this.b=t.b+(n.b-t.b)*i,this}lerpHSL(t,n){this.getHSL(Bi),t.getHSL(Ma);const i=uc(Bi.h,Ma.h,n),s=uc(Bi.s,Ma.s,n),r=uc(Bi.l,Ma.l,n);return this.setHSL(i,s,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){const n=this.r,i=this.g,s=this.b,r=t.elements;return this.r=r[0]*n+r[3]*i+r[6]*s,this.g=r[1]*n+r[4]*i+r[7]*s,this.b=r[2]*n+r[5]*i+r[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,n=0){return this.r=t[n],this.g=t[n+1],this.b=t[n+2],this}toArray(t=[],n=0){return t[n]=this.r,t[n+1]=this.g,t[n+2]=this.b,t}fromBufferAttribute(t,n){return this.r=t.getX(n),this.g=t.getY(n),this.b=t.getZ(n),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const Xe=new Jt;Jt.NAMES=Km;let N2=0;class Qr extends gr{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:N2++}),this.uuid=$r(),this.name="",this.type="Material",this.blending=xs,this.side=Ji,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=al,this.blendDst=ol,this.blendEquation=fs,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Jt(0,0,0),this.blendAlpha=0,this.depthFunc=ro,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=xd,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Rs,this.stencilZFail=Rs,this.stencilZPass=Rs,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBuild(){}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(const n in t){const i=t[n];if(i===void 0){console.warn(`THREE.Material: parameter '${n}' has value of undefined.`);continue}const s=this[n];if(s===void 0){console.warn(`THREE.Material: '${n}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(i):s&&s.isVector3&&i&&i.isVector3?s.copy(i):this[n]=i}}toJSON(t){const n=t===void 0||typeof t=="string";n&&(t={textures:{},images:{}});const i={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity&&this.emissiveIntensity!==1&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(i.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(t).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(t).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(t).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(t).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(t).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.shadowSide!==null&&(i.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),this.blending!==xs&&(i.blending=this.blending),this.side!==Ji&&(i.side=this.side),this.vertexColors===!0&&(i.vertexColors=!0),this.opacity<1&&(i.opacity=this.opacity),this.transparent===!0&&(i.transparent=!0),this.blendSrc!==al&&(i.blendSrc=this.blendSrc),this.blendDst!==ol&&(i.blendDst=this.blendDst),this.blendEquation!==fs&&(i.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(i.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(i.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(i.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(i.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(i.blendAlpha=this.blendAlpha),this.depthFunc!==ro&&(i.depthFunc=this.depthFunc),this.depthTest===!1&&(i.depthTest=this.depthTest),this.depthWrite===!1&&(i.depthWrite=this.depthWrite),this.colorWrite===!1&&(i.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(i.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==xd&&(i.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(i.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(i.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Rs&&(i.stencilFail=this.stencilFail),this.stencilZFail!==Rs&&(i.stencilZFail=this.stencilZFail),this.stencilZPass!==Rs&&(i.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(i.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(i.rotation=this.rotation),this.polygonOffset===!0&&(i.polygonOffset=!0),this.polygonOffsetFactor!==0&&(i.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(i.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(i.linewidth=this.linewidth),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.dithering===!0&&(i.dithering=!0),this.alphaTest>0&&(i.alphaTest=this.alphaTest),this.alphaHash===!0&&(i.alphaHash=!0),this.alphaToCoverage===!0&&(i.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(i.premultipliedAlpha=!0),this.forceSinglePass===!0&&(i.forceSinglePass=!0),this.wireframe===!0&&(i.wireframe=!0),this.wireframeLinewidth>1&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(i.flatShading=!0),this.visible===!1&&(i.visible=!1),this.toneMapped===!1&&(i.toneMapped=!1),this.fog===!1&&(i.fog=!1),Object.keys(this.userData).length>0&&(i.userData=this.userData);function s(r){const a=[];for(const o in r){const c=r[o];delete c.metadata,a.push(c)}return a}if(n){const r=s(t.textures),a=s(t.images);r.length>0&&(i.textures=r),a.length>0&&(i.images=a)}return i}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;const n=t.clippingPlanes;let i=null;if(n!==null){const s=n.length;i=new Array(s);for(let r=0;r!==s;++r)i[r]=n[r].clone()}return this.clippingPlanes=i,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}}class $m extends Qr{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Jt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.combine=Dm,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}}const Re=new N,Ea=new ne;class rn{constructor(t,n,i=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=t,this.itemSize=n,this.count=t!==void 0?t.length/n:0,this.normalized=i,this.usage=Sd,this._updateRange={offset:0,count:-1},this.updateRanges=[],this.gpuType=Hi,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}get updateRange(){return console.warn("THREE.BufferAttribute: updateRange() is deprecated and will be removed in r169. Use addUpdateRange() instead."),this._updateRange}setUsage(t){return this.usage=t,this}addUpdateRange(t,n){this.updateRanges.push({start:t,count:n})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,n,i){t*=this.itemSize,i*=n.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[t+s]=n.array[i+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let n=0,i=this.count;n<i;n++)Ea.fromBufferAttribute(this,n),Ea.applyMatrix3(t),this.setXY(n,Ea.x,Ea.y);else if(this.itemSize===3)for(let n=0,i=this.count;n<i;n++)Re.fromBufferAttribute(this,n),Re.applyMatrix3(t),this.setXYZ(n,Re.x,Re.y,Re.z);return this}applyMatrix4(t){for(let n=0,i=this.count;n<i;n++)Re.fromBufferAttribute(this,n),Re.applyMatrix4(t),this.setXYZ(n,Re.x,Re.y,Re.z);return this}applyNormalMatrix(t){for(let n=0,i=this.count;n<i;n++)Re.fromBufferAttribute(this,n),Re.applyNormalMatrix(t),this.setXYZ(n,Re.x,Re.y,Re.z);return this}transformDirection(t){for(let n=0,i=this.count;n<i;n++)Re.fromBufferAttribute(this,n),Re.transformDirection(t),this.setXYZ(n,Re.x,Re.y,Re.z);return this}set(t,n=0){return this.array.set(t,n),this}getComponent(t,n){let i=this.array[t*this.itemSize+n];return this.normalized&&(i=Mr(i,this.array)),i}setComponent(t,n,i){return this.normalized&&(i=nn(i,this.array)),this.array[t*this.itemSize+n]=i,this}getX(t){let n=this.array[t*this.itemSize];return this.normalized&&(n=Mr(n,this.array)),n}setX(t,n){return this.normalized&&(n=nn(n,this.array)),this.array[t*this.itemSize]=n,this}getY(t){let n=this.array[t*this.itemSize+1];return this.normalized&&(n=Mr(n,this.array)),n}setY(t,n){return this.normalized&&(n=nn(n,this.array)),this.array[t*this.itemSize+1]=n,this}getZ(t){let n=this.array[t*this.itemSize+2];return this.normalized&&(n=Mr(n,this.array)),n}setZ(t,n){return this.normalized&&(n=nn(n,this.array)),this.array[t*this.itemSize+2]=n,this}getW(t){let n=this.array[t*this.itemSize+3];return this.normalized&&(n=Mr(n,this.array)),n}setW(t,n){return this.normalized&&(n=nn(n,this.array)),this.array[t*this.itemSize+3]=n,this}setXY(t,n,i){return t*=this.itemSize,this.normalized&&(n=nn(n,this.array),i=nn(i,this.array)),this.array[t+0]=n,this.array[t+1]=i,this}setXYZ(t,n,i,s){return t*=this.itemSize,this.normalized&&(n=nn(n,this.array),i=nn(i,this.array),s=nn(s,this.array)),this.array[t+0]=n,this.array[t+1]=i,this.array[t+2]=s,this}setXYZW(t,n,i,s,r){return t*=this.itemSize,this.normalized&&(n=nn(n,this.array),i=nn(i,this.array),s=nn(s,this.array),r=nn(r,this.array)),this.array[t+0]=n,this.array[t+1]=i,this.array[t+2]=s,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==Sd&&(t.usage=this.usage),t}}class Zm extends rn{constructor(t,n,i){super(new Uint16Array(t),n,i)}}class Jm extends rn{constructor(t,n,i){super(new Uint32Array(t),n,i)}}class ys extends rn{constructor(t,n,i){super(new Float32Array(t),n,i)}}let F2=0;const bn=new ke,bc=new on,Os=new N,gn=new Jr,Ar=new Jr,Fe=new N;class Pi extends gr{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:F2++}),this.uuid=$r(),this.name="",this.type="BufferGeometry",this.index=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Vm(t)?Jm:Zm)(t,1):this.index=t,this}getAttribute(t){return this.attributes[t]}setAttribute(t,n){return this.attributes[t]=n,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,n,i=0){this.groups.push({start:t,count:n,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,n){this.drawRange.start=t,this.drawRange.count=n}applyMatrix4(t){const n=this.attributes.position;n!==void 0&&(n.applyMatrix4(t),n.needsUpdate=!0);const i=this.attributes.normal;if(i!==void 0){const r=new Vt().getNormalMatrix(t);i.applyNormalMatrix(r),i.needsUpdate=!0}const s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return bn.makeRotationFromQuaternion(t),this.applyMatrix4(bn),this}rotateX(t){return bn.makeRotationX(t),this.applyMatrix4(bn),this}rotateY(t){return bn.makeRotationY(t),this.applyMatrix4(bn),this}rotateZ(t){return bn.makeRotationZ(t),this.applyMatrix4(bn),this}translate(t,n,i){return bn.makeTranslation(t,n,i),this.applyMatrix4(bn),this}scale(t,n,i){return bn.makeScale(t,n,i),this.applyMatrix4(bn),this}lookAt(t){return bc.lookAt(t),bc.updateMatrix(),this.applyMatrix4(bc.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Os).negate(),this.translate(Os.x,Os.y,Os.z),this}setFromPoints(t){const n=[];for(let i=0,s=t.length;i<s;i++){const r=t[i];n.push(r.x,r.y,r.z||0)}return this.setAttribute("position",new ys(n,3)),this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Jr);const t=this.attributes.position,n=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error('THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box. Alternatively set "mesh.frustumCulled" to "false".',this),this.boundingBox.set(new N(-1/0,-1/0,-1/0),new N(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),n)for(let i=0,s=n.length;i<s;i++){const r=n[i];gn.setFromBufferAttribute(r),this.morphTargetsRelative?(Fe.addVectors(this.boundingBox.min,gn.min),this.boundingBox.expandByPoint(Fe),Fe.addVectors(this.boundingBox.max,gn.max),this.boundingBox.expandByPoint(Fe)):(this.boundingBox.expandByPoint(gn.min),this.boundingBox.expandByPoint(gn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Oo);const t=this.attributes.position,n=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error('THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere. Alternatively set "mesh.frustumCulled" to "false".',this),this.boundingSphere.set(new N,1/0);return}if(t){const i=this.boundingSphere.center;if(gn.setFromBufferAttribute(t),n)for(let r=0,a=n.length;r<a;r++){const o=n[r];Ar.setFromBufferAttribute(o),this.morphTargetsRelative?(Fe.addVectors(gn.min,Ar.min),gn.expandByPoint(Fe),Fe.addVectors(gn.max,Ar.max),gn.expandByPoint(Fe)):(gn.expandByPoint(Ar.min),gn.expandByPoint(Ar.max))}gn.getCenter(i);let s=0;for(let r=0,a=t.count;r<a;r++)Fe.fromBufferAttribute(t,r),s=Math.max(s,i.distanceToSquared(Fe));if(n)for(let r=0,a=n.length;r<a;r++){const o=n[r],c=this.morphTargetsRelative;for(let l=0,h=o.count;l<h;l++)Fe.fromBufferAttribute(o,l),c&&(Os.fromBufferAttribute(t,l),Fe.add(Os)),s=Math.max(s,i.distanceToSquared(Fe))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const t=this.index,n=this.attributes;if(t===null||n.position===void 0||n.normal===void 0||n.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const i=t.array,s=n.position.array,r=n.normal.array,a=n.uv.array,o=s.length/3;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new rn(new Float32Array(4*o),4));const c=this.getAttribute("tangent").array,l=[],h=[];for(let y=0;y<o;y++)l[y]=new N,h[y]=new N;const d=new N,f=new N,m=new N,g=new ne,_=new ne,p=new ne,u=new N,A=new N;function E(y,I,z){d.fromArray(s,y*3),f.fromArray(s,I*3),m.fromArray(s,z*3),g.fromArray(a,y*2),_.fromArray(a,I*2),p.fromArray(a,z*2),f.sub(d),m.sub(d),_.sub(g),p.sub(g);const j=1/(_.x*p.y-p.x*_.y);isFinite(j)&&(u.copy(f).multiplyScalar(p.y).addScaledVector(m,-_.y).multiplyScalar(j),A.copy(m).multiplyScalar(_.x).addScaledVector(f,-p.x).multiplyScalar(j),l[y].add(u),l[I].add(u),l[z].add(u),h[y].add(A),h[I].add(A),h[z].add(A))}let T=this.groups;T.length===0&&(T=[{start:0,count:i.length}]);for(let y=0,I=T.length;y<I;++y){const z=T[y],j=z.start,R=z.count;for(let D=j,k=j+R;D<k;D+=3)E(i[D+0],i[D+1],i[D+2])}const L=new N,w=new N,b=new N,Y=new N;function x(y){b.fromArray(r,y*3),Y.copy(b);const I=l[y];L.copy(I),L.sub(b.multiplyScalar(b.dot(I))).normalize(),w.crossVectors(Y,I);const j=w.dot(h[y])<0?-1:1;c[y*4]=L.x,c[y*4+1]=L.y,c[y*4+2]=L.z,c[y*4+3]=j}for(let y=0,I=T.length;y<I;++y){const z=T[y],j=z.start,R=z.count;for(let D=j,k=j+R;D<k;D+=3)x(i[D+0]),x(i[D+1]),x(i[D+2])}}computeVertexNormals(){const t=this.index,n=this.getAttribute("position");if(n!==void 0){let i=this.getAttribute("normal");if(i===void 0)i=new rn(new Float32Array(n.count*3),3),this.setAttribute("normal",i);else for(let f=0,m=i.count;f<m;f++)i.setXYZ(f,0,0,0);const s=new N,r=new N,a=new N,o=new N,c=new N,l=new N,h=new N,d=new N;if(t)for(let f=0,m=t.count;f<m;f+=3){const g=t.getX(f+0),_=t.getX(f+1),p=t.getX(f+2);s.fromBufferAttribute(n,g),r.fromBufferAttribute(n,_),a.fromBufferAttribute(n,p),h.subVectors(a,r),d.subVectors(s,r),h.cross(d),o.fromBufferAttribute(i,g),c.fromBufferAttribute(i,_),l.fromBufferAttribute(i,p),o.add(h),c.add(h),l.add(h),i.setXYZ(g,o.x,o.y,o.z),i.setXYZ(_,c.x,c.y,c.z),i.setXYZ(p,l.x,l.y,l.z)}else for(let f=0,m=n.count;f<m;f+=3)s.fromBufferAttribute(n,f+0),r.fromBufferAttribute(n,f+1),a.fromBufferAttribute(n,f+2),h.subVectors(a,r),d.subVectors(s,r),h.cross(d),i.setXYZ(f+0,h.x,h.y,h.z),i.setXYZ(f+1,h.x,h.y,h.z),i.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){const t=this.attributes.normal;for(let n=0,i=t.count;n<i;n++)Fe.fromBufferAttribute(t,n),Fe.normalize(),t.setXYZ(n,Fe.x,Fe.y,Fe.z)}toNonIndexed(){function t(o,c){const l=o.array,h=o.itemSize,d=o.normalized,f=new l.constructor(c.length*h);let m=0,g=0;for(let _=0,p=c.length;_<p;_++){o.isInterleavedBufferAttribute?m=c[_]*o.data.stride+o.offset:m=c[_]*h;for(let u=0;u<h;u++)f[g++]=l[m++]}return new rn(f,h,d)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const n=new Pi,i=this.index.array,s=this.attributes;for(const o in s){const c=s[o],l=t(c,i);n.setAttribute(o,l)}const r=this.morphAttributes;for(const o in r){const c=[],l=r[o];for(let h=0,d=l.length;h<d;h++){const f=l[h],m=t(f,i);c.push(m)}n.morphAttributes[o]=c}n.morphTargetsRelative=this.morphTargetsRelative;const a=this.groups;for(let o=0,c=a.length;o<c;o++){const l=a[o];n.addGroup(l.start,l.count,l.materialIndex)}return n}toJSON(){const t={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){const c=this.parameters;for(const l in c)c[l]!==void 0&&(t[l]=c[l]);return t}t.data={attributes:{}};const n=this.index;n!==null&&(t.data.index={type:n.array.constructor.name,array:Array.prototype.slice.call(n.array)});const i=this.attributes;for(const c in i){const l=i[c];t.data.attributes[c]=l.toJSON(t.data)}const s={};let r=!1;for(const c in this.morphAttributes){const l=this.morphAttributes[c],h=[];for(let d=0,f=l.length;d<f;d++){const m=l[d];h.push(m.toJSON(t.data))}h.length>0&&(s[c]=h,r=!0)}r&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);const a=this.groups;a.length>0&&(t.data.groups=JSON.parse(JSON.stringify(a)));const o=this.boundingSphere;return o!==null&&(t.data.boundingSphere={center:o.center.toArray(),radius:o.radius}),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const n={};this.name=t.name;const i=t.index;i!==null&&this.setIndex(i.clone(n));const s=t.attributes;for(const l in s){const h=s[l];this.setAttribute(l,h.clone(n))}const r=t.morphAttributes;for(const l in r){const h=[],d=r[l];for(let f=0,m=d.length;f<m;f++)h.push(d[f].clone(n));this.morphAttributes[l]=h}this.morphTargetsRelative=t.morphTargetsRelative;const a=t.groups;for(let l=0,h=a.length;l<h;l++){const d=a[l];this.addGroup(d.start,d.count,d.materialIndex)}const o=t.boundingBox;o!==null&&(this.boundingBox=o.clone());const c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}const Id=new ke,os=new Ym,ya=new Oo,Nd=new N,Bs=new N,ks=new N,zs=new N,wc=new N,Ta=new N,Aa=new ne,ba=new ne,wa=new ne,Fd=new N,Od=new N,Bd=new N,Ra=new N,Ca=new N;class Ti extends on{constructor(t=new Pi,n=new $m){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=n,this.updateMorphTargets()}copy(t,n){return super.copy(t,n),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){const n=this.geometry.morphAttributes,i=Object.keys(n);if(i.length>0){const s=n[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){const o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(t,n){const i=this.geometry,s=i.attributes.position,r=i.morphAttributes.position,a=i.morphTargetsRelative;n.fromBufferAttribute(s,t);const o=this.morphTargetInfluences;if(r&&o){Ta.set(0,0,0);for(let c=0,l=r.length;c<l;c++){const h=o[c],d=r[c];h!==0&&(wc.fromBufferAttribute(d,t),a?Ta.addScaledVector(wc,h):Ta.addScaledVector(wc.sub(n),h))}n.add(Ta)}return n}raycast(t,n){const i=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(i.boundingSphere===null&&i.computeBoundingSphere(),ya.copy(i.boundingSphere),ya.applyMatrix4(r),os.copy(t.ray).recast(t.near),!(ya.containsPoint(os.origin)===!1&&(os.intersectSphere(ya,Nd)===null||os.origin.distanceToSquared(Nd)>(t.far-t.near)**2))&&(Id.copy(r).invert(),os.copy(t.ray).applyMatrix4(Id),!(i.boundingBox!==null&&os.intersectsBox(i.boundingBox)===!1)&&this._computeIntersections(t,n,os)))}_computeIntersections(t,n,i){let s;const r=this.geometry,a=this.material,o=r.index,c=r.attributes.position,l=r.attributes.uv,h=r.attributes.uv1,d=r.attributes.normal,f=r.groups,m=r.drawRange;if(o!==null)if(Array.isArray(a))for(let g=0,_=f.length;g<_;g++){const p=f[g],u=a[p.materialIndex],A=Math.max(p.start,m.start),E=Math.min(o.count,Math.min(p.start+p.count,m.start+m.count));for(let T=A,L=E;T<L;T+=3){const w=o.getX(T),b=o.getX(T+1),Y=o.getX(T+2);s=La(this,u,t,i,l,h,d,w,b,Y),s&&(s.faceIndex=Math.floor(T/3),s.face.materialIndex=p.materialIndex,n.push(s))}}else{const g=Math.max(0,m.start),_=Math.min(o.count,m.start+m.count);for(let p=g,u=_;p<u;p+=3){const A=o.getX(p),E=o.getX(p+1),T=o.getX(p+2);s=La(this,a,t,i,l,h,d,A,E,T),s&&(s.faceIndex=Math.floor(p/3),n.push(s))}}else if(c!==void 0)if(Array.isArray(a))for(let g=0,_=f.length;g<_;g++){const p=f[g],u=a[p.materialIndex],A=Math.max(p.start,m.start),E=Math.min(c.count,Math.min(p.start+p.count,m.start+m.count));for(let T=A,L=E;T<L;T+=3){const w=T,b=T+1,Y=T+2;s=La(this,u,t,i,l,h,d,w,b,Y),s&&(s.faceIndex=Math.floor(T/3),s.face.materialIndex=p.materialIndex,n.push(s))}}else{const g=Math.max(0,m.start),_=Math.min(c.count,m.start+m.count);for(let p=g,u=_;p<u;p+=3){const A=p,E=p+1,T=p+2;s=La(this,a,t,i,l,h,d,A,E,T),s&&(s.faceIndex=Math.floor(p/3),n.push(s))}}}}function O2(e,t,n,i,s,r,a,o){let c;if(t.side===an?c=i.intersectTriangle(a,r,s,!0,o):c=i.intersectTriangle(s,r,a,t.side===Ji,o),c===null)return null;Ca.copy(o),Ca.applyMatrix4(e.matrixWorld);const l=n.ray.origin.distanceTo(Ca);return l<n.near||l>n.far?null:{distance:l,point:Ca.clone(),object:e}}function La(e,t,n,i,s,r,a,o,c,l){e.getVertexPosition(o,Bs),e.getVertexPosition(c,ks),e.getVertexPosition(l,zs);const h=O2(e,t,n,i,Bs,ks,zs,Ra);if(h){s&&(Aa.fromBufferAttribute(s,o),ba.fromBufferAttribute(s,c),wa.fromBufferAttribute(s,l),h.uv=Hn.getInterpolation(Ra,Bs,ks,zs,Aa,ba,wa,new ne)),r&&(Aa.fromBufferAttribute(r,o),ba.fromBufferAttribute(r,c),wa.fromBufferAttribute(r,l),h.uv1=Hn.getInterpolation(Ra,Bs,ks,zs,Aa,ba,wa,new ne),h.uv2=h.uv1),a&&(Fd.fromBufferAttribute(a,o),Od.fromBufferAttribute(a,c),Bd.fromBufferAttribute(a,l),h.normal=Hn.getInterpolation(Ra,Bs,ks,zs,Fd,Od,Bd,new N),h.normal.dot(i.direction)>0&&h.normal.multiplyScalar(-1));const d={a:o,b:c,c:l,normal:new N,materialIndex:0};Hn.getNormal(Bs,ks,zs,d.normal),h.face=d}return h}class ta extends Pi{constructor(t=1,n=1,i=1,s=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:n,depth:i,widthSegments:s,heightSegments:r,depthSegments:a};const o=this;s=Math.floor(s),r=Math.floor(r),a=Math.floor(a);const c=[],l=[],h=[],d=[];let f=0,m=0;g("z","y","x",-1,-1,i,n,t,a,r,0),g("z","y","x",1,-1,i,n,-t,a,r,1),g("x","z","y",1,1,t,i,n,s,a,2),g("x","z","y",1,-1,t,i,-n,s,a,3),g("x","y","z",1,-1,t,n,i,s,r,4),g("x","y","z",-1,-1,t,n,-i,s,r,5),this.setIndex(c),this.setAttribute("position",new ys(l,3)),this.setAttribute("normal",new ys(h,3)),this.setAttribute("uv",new ys(d,2));function g(_,p,u,A,E,T,L,w,b,Y,x){const y=T/b,I=L/Y,z=T/2,j=L/2,R=w/2,D=b+1,k=Y+1;let W=0,G=0;const X=new N;for(let q=0;q<k;q++){const $=q*I-j;for(let it=0;it<D;it++){const H=it*y-z;X[_]=H*A,X[p]=$*E,X[u]=R,l.push(X.x,X.y,X.z),X[_]=0,X[p]=0,X[u]=w>0?1:-1,h.push(X.x,X.y,X.z),d.push(it/b),d.push(1-q/Y),W+=1}}for(let q=0;q<Y;q++)for(let $=0;$<b;$++){const it=f+$+D*q,H=f+$+D*(q+1),K=f+($+1)+D*(q+1),Q=f+($+1)+D*q;c.push(it,H,Q),c.push(H,K,Q),G+=6}o.addGroup(m,G,x),m+=G,f+=W}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new ta(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}}function cr(e){const t={};for(const n in e){t[n]={};for(const i in e[n]){const s=e[n][i];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[n][i]=null):t[n][i]=s.clone():Array.isArray(s)?t[n][i]=s.slice():t[n][i]=s}}return t}function Je(e){const t={};for(let n=0;n<e.length;n++){const i=cr(e[n]);for(const s in i)t[s]=i[s]}return t}function B2(e){const t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function Qm(e){return e.getRenderTarget()===null?e.outputColorSpace:te.workingColorSpace}const k2={clone:cr,merge:Je};var z2=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,G2=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class Li extends Qr{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=z2,this.fragmentShader=G2,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={derivatives:!1,fragDepth:!1,drawBuffers:!1,shaderTextureLOD:!1,clipCullDistance:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=cr(t.uniforms),this.uniformsGroups=B2(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){const n=super.toJSON(t);n.glslVersion=this.glslVersion,n.uniforms={};for(const s in this.uniforms){const a=this.uniforms[s].value;a&&a.isTexture?n.uniforms[s]={type:"t",value:a.toJSON(t).uuid}:a&&a.isColor?n.uniforms[s]={type:"c",value:a.getHex()}:a&&a.isVector2?n.uniforms[s]={type:"v2",value:a.toArray()}:a&&a.isVector3?n.uniforms[s]={type:"v3",value:a.toArray()}:a&&a.isVector4?n.uniforms[s]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?n.uniforms[s]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?n.uniforms[s]={type:"m4",value:a.toArray()}:n.uniforms[s]={value:a}}Object.keys(this.defines).length>0&&(n.defines=this.defines),n.vertexShader=this.vertexShader,n.fragmentShader=this.fragmentShader,n.lights=this.lights,n.clipping=this.clipping;const i={};for(const s in this.extensions)this.extensions[s]===!0&&(i[s]=!0);return Object.keys(i).length>0&&(n.extensions=i),n}}class tg extends on{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new ke,this.projectionMatrix=new ke,this.projectionMatrixInverse=new ke,this.coordinateSystem=yi}copy(t,n){return super.copy(t,n),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,n){super.updateWorldMatrix(t,n),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}}class Ln extends tg{constructor(t=50,n=1,i=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=i,this.far=s,this.focus=10,this.aspect=n,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,n){return super.copy(t,n),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){const n=.5*this.getFilmHeight()/t;this.fov=fl*2*Math.atan(n),this.updateProjectionMatrix()}getFocalLength(){const t=Math.tan(hc*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return fl*2*Math.atan(Math.tan(hc*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}setViewOffset(t,n,i,s,r,a){this.aspect=t/n,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=n,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=this.near;let n=t*Math.tan(hc*.5*this.fov)/this.zoom,i=2*n,s=this.aspect*i,r=-.5*s;const a=this.view;if(this.view!==null&&this.view.enabled){const c=a.fullWidth,l=a.fullHeight;r+=a.offsetX*s/c,n-=a.offsetY*i/l,s*=a.width/c,i*=a.height/l}const o=this.filmOffset;o!==0&&(r+=t*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,n,n-i,t,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const n=super.toJSON(t);return n.object.fov=this.fov,n.object.zoom=this.zoom,n.object.near=this.near,n.object.far=this.far,n.object.focus=this.focus,n.object.aspect=this.aspect,this.view!==null&&(n.object.view=Object.assign({},this.view)),n.object.filmGauge=this.filmGauge,n.object.filmOffset=this.filmOffset,n}}const Gs=-90,Hs=1;class H2 extends on{constructor(t,n,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;const s=new Ln(Gs,Hs,t,n);s.layers=this.layers,this.add(s);const r=new Ln(Gs,Hs,t,n);r.layers=this.layers,this.add(r);const a=new Ln(Gs,Hs,t,n);a.layers=this.layers,this.add(a);const o=new Ln(Gs,Hs,t,n);o.layers=this.layers,this.add(o);const c=new Ln(Gs,Hs,t,n);c.layers=this.layers,this.add(c);const l=new Ln(Gs,Hs,t,n);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){const t=this.coordinateSystem,n=this.children.concat(),[i,s,r,a,o,c]=n;for(const l of n)this.remove(l);if(t===yi)i.up.set(0,1,0),i.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(t===lo)i.up.set(0,-1,0),i.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(const l of n)this.add(l),l.updateMatrixWorld()}update(t,n){this.parent===null&&this.updateMatrixWorld();const{renderTarget:i,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());const[r,a,o,c,l,h]=this.children,d=t.getRenderTarget(),f=t.getActiveCubeFace(),m=t.getActiveMipmapLevel(),g=t.xr.enabled;t.xr.enabled=!1;const _=i.texture.generateMipmaps;i.texture.generateMipmaps=!1,t.setRenderTarget(i,0,s),t.render(n,r),t.setRenderTarget(i,1,s),t.render(n,a),t.setRenderTarget(i,2,s),t.render(n,o),t.setRenderTarget(i,3,s),t.render(n,c),t.setRenderTarget(i,4,s),t.render(n,l),i.texture.generateMipmaps=_,t.setRenderTarget(i,5,s),t.render(n,h),t.setRenderTarget(d,f,m),t.xr.enabled=g,i.texture.needsPMREMUpdate=!0}}class eg extends _n{constructor(t,n,i,s,r,a,o,c,l,h){t=t!==void 0?t:[],n=n!==void 0?n:rr,super(t,n,i,s,r,a,o,c,l,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}}class V2 extends bs{constructor(t=1,n={}){super(t,t,n),this.isWebGLCubeRenderTarget=!0;const i={width:t,height:t,depth:1},s=[i,i,i,i,i,i];n.encoding!==void 0&&(Nr("THREE.WebGLCubeRenderTarget: option.encoding has been replaced by option.colorSpace."),n.colorSpace=n.encoding===Es?Ge:Pn),this.texture=new eg(s,n.mapping,n.wrapS,n.wrapT,n.magFilter,n.minFilter,n.format,n.type,n.anisotropy,n.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=n.generateMipmaps!==void 0?n.generateMipmaps:!1,this.texture.minFilter=n.minFilter!==void 0?n.minFilter:Cn}fromEquirectangularTexture(t,n){this.texture.type=n.type,this.texture.colorSpace=n.colorSpace,this.texture.generateMipmaps=n.generateMipmaps,this.texture.minFilter=n.minFilter,this.texture.magFilter=n.magFilter;const i={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new ta(5,5,5),r=new Li({name:"CubemapFromEquirect",uniforms:cr(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:an,blending:Wi});r.uniforms.tEquirect.value=n;const a=new Ti(s,r),o=n.minFilter;return n.minFilter===kr&&(n.minFilter=Cn),new H2(1,10,this).update(t,a),n.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(t,n,i,s){const r=t.getRenderTarget();for(let a=0;a<6;a++)t.setRenderTarget(this,a),t.clear(n,i,s);t.setRenderTarget(r)}}const Rc=new N,W2=new N,X2=new Vt;class us{constructor(t=new N(1,0,0),n=0){this.isPlane=!0,this.normal=t,this.constant=n}set(t,n){return this.normal.copy(t),this.constant=n,this}setComponents(t,n,i,s){return this.normal.set(t,n,i),this.constant=s,this}setFromNormalAndCoplanarPoint(t,n){return this.normal.copy(t),this.constant=-n.dot(this.normal),this}setFromCoplanarPoints(t,n,i){const s=Rc.subVectors(i,n).cross(W2.subVectors(t,n)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){const t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,n){return n.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,n){const i=t.delta(Rc),s=this.normal.dot(i);if(s===0)return this.distanceToPoint(t.start)===0?n.copy(t.start):null;const r=-(t.start.dot(this.normal)+this.constant)/s;return r<0||r>1?null:n.copy(t.start).addScaledVector(i,r)}intersectsLine(t){const n=this.distanceToPoint(t.start),i=this.distanceToPoint(t.end);return n<0&&i>0||i<0&&n>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,n){const i=n||X2.getNormalMatrix(t),s=this.coplanarPoint(Rc).applyMatrix4(t),r=this.normal.applyMatrix3(i).normalize();return this.constant=-s.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}}const cs=new Oo,Pa=new N;class ng{constructor(t=new us,n=new us,i=new us,s=new us,r=new us,a=new us){this.planes=[t,n,i,s,r,a]}set(t,n,i,s,r,a){const o=this.planes;return o[0].copy(t),o[1].copy(n),o[2].copy(i),o[3].copy(s),o[4].copy(r),o[5].copy(a),this}copy(t){const n=this.planes;for(let i=0;i<6;i++)n[i].copy(t.planes[i]);return this}setFromProjectionMatrix(t,n=yi){const i=this.planes,s=t.elements,r=s[0],a=s[1],o=s[2],c=s[3],l=s[4],h=s[5],d=s[6],f=s[7],m=s[8],g=s[9],_=s[10],p=s[11],u=s[12],A=s[13],E=s[14],T=s[15];if(i[0].setComponents(c-r,f-l,p-m,T-u).normalize(),i[1].setComponents(c+r,f+l,p+m,T+u).normalize(),i[2].setComponents(c+a,f+h,p+g,T+A).normalize(),i[3].setComponents(c-a,f-h,p-g,T-A).normalize(),i[4].setComponents(c-o,f-d,p-_,T-E).normalize(),n===yi)i[5].setComponents(c+o,f+d,p+_,T+E).normalize();else if(n===lo)i[5].setComponents(o,d,_,E).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+n);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),cs.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{const n=t.geometry;n.boundingSphere===null&&n.computeBoundingSphere(),cs.copy(n.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(cs)}intersectsSprite(t){return cs.center.set(0,0,0),cs.radius=.7071067811865476,cs.applyMatrix4(t.matrixWorld),this.intersectsSphere(cs)}intersectsSphere(t){const n=this.planes,i=t.center,s=-t.radius;for(let r=0;r<6;r++)if(n[r].distanceToPoint(i)<s)return!1;return!0}intersectsBox(t){const n=this.planes;for(let i=0;i<6;i++){const s=n[i];if(Pa.x=s.normal.x>0?t.max.x:t.min.x,Pa.y=s.normal.y>0?t.max.y:t.min.y,Pa.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(Pa)<0)return!1}return!0}containsPoint(t){const n=this.planes;for(let i=0;i<6;i++)if(n[i].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}function ig(){let e=null,t=!1,n=null,i=null;function s(r,a){n(r,a),i=e.requestAnimationFrame(s)}return{start:function(){t!==!0&&n!==null&&(i=e.requestAnimationFrame(s),t=!0)},stop:function(){e.cancelAnimationFrame(i),t=!1},setAnimationLoop:function(r){n=r},setContext:function(r){e=r}}}function q2(e,t){const n=t.isWebGL2,i=new WeakMap;function s(l,h){const d=l.array,f=l.usage,m=d.byteLength,g=e.createBuffer();e.bindBuffer(h,g),e.bufferData(h,d,f),l.onUploadCallback();let _;if(d instanceof Float32Array)_=e.FLOAT;else if(d instanceof Uint16Array)if(l.isFloat16BufferAttribute)if(n)_=e.HALF_FLOAT;else throw new Error("THREE.WebGLAttributes: Usage of Float16BufferAttribute requires WebGL2.");else _=e.UNSIGNED_SHORT;else if(d instanceof Int16Array)_=e.SHORT;else if(d instanceof Uint32Array)_=e.UNSIGNED_INT;else if(d instanceof Int32Array)_=e.INT;else if(d instanceof Int8Array)_=e.BYTE;else if(d instanceof Uint8Array)_=e.UNSIGNED_BYTE;else if(d instanceof Uint8ClampedArray)_=e.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+d);return{buffer:g,type:_,bytesPerElement:d.BYTES_PER_ELEMENT,version:l.version,size:m}}function r(l,h,d){const f=h.array,m=h._updateRange,g=h.updateRanges;if(e.bindBuffer(d,l),m.count===-1&&g.length===0&&e.bufferSubData(d,0,f),g.length!==0){for(let _=0,p=g.length;_<p;_++){const u=g[_];n?e.bufferSubData(d,u.start*f.BYTES_PER_ELEMENT,f,u.start,u.count):e.bufferSubData(d,u.start*f.BYTES_PER_ELEMENT,f.subarray(u.start,u.start+u.count))}h.clearUpdateRanges()}m.count!==-1&&(n?e.bufferSubData(d,m.offset*f.BYTES_PER_ELEMENT,f,m.offset,m.count):e.bufferSubData(d,m.offset*f.BYTES_PER_ELEMENT,f.subarray(m.offset,m.offset+m.count)),m.count=-1),h.onUploadCallback()}function a(l){return l.isInterleavedBufferAttribute&&(l=l.data),i.get(l)}function o(l){l.isInterleavedBufferAttribute&&(l=l.data);const h=i.get(l);h&&(e.deleteBuffer(h.buffer),i.delete(l))}function c(l,h){if(l.isGLBufferAttribute){const f=i.get(l);(!f||f.version<l.version)&&i.set(l,{buffer:l.buffer,type:l.type,bytesPerElement:l.elementSize,version:l.version});return}l.isInterleavedBufferAttribute&&(l=l.data);const d=i.get(l);if(d===void 0)i.set(l,s(l,h));else if(d.version<l.version){if(d.size!==l.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");r(d.buffer,l,h),d.version=l.version}}return{get:a,remove:o,update:c}}class ko extends Pi{constructor(t=1,n=1,i=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:n,widthSegments:i,heightSegments:s};const r=t/2,a=n/2,o=Math.floor(i),c=Math.floor(s),l=o+1,h=c+1,d=t/o,f=n/c,m=[],g=[],_=[],p=[];for(let u=0;u<h;u++){const A=u*f-a;for(let E=0;E<l;E++){const T=E*d-r;g.push(T,-A,0),_.push(0,0,1),p.push(E/o),p.push(1-u/c)}}for(let u=0;u<c;u++)for(let A=0;A<o;A++){const E=A+l*u,T=A+l*(u+1),L=A+1+l*(u+1),w=A+1+l*u;m.push(E,T,w),m.push(T,L,w)}this.setIndex(m),this.setAttribute("position",new ys(g,3)),this.setAttribute("normal",new ys(_,3)),this.setAttribute("uv",new ys(p,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new ko(t.width,t.height,t.widthSegments,t.heightSegments)}}var Y2=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,j2=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,K2=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,$2=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Z2=`#ifdef USE_ALPHATEST
	if ( diffuseColor.a < alphaTest ) discard;
#endif`,J2=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Q2=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,tv=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,ev=`#ifdef USE_BATCHING
	attribute float batchId;
	uniform highp sampler2D batchingTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,nv=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( batchId );
#endif`,iv=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,sv=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,rv=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,av=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,ov=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,cv=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#pragma unroll_loop_start
	for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
		plane = clippingPlanes[ i ];
		if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
	}
	#pragma unroll_loop_end
	#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
		bool clipped = true;
		#pragma unroll_loop_start
		for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
		}
		#pragma unroll_loop_end
		if ( clipped ) discard;
	#endif
#endif`,lv=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,hv=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,uv=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,dv=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,fv=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,pv=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
	varying vec3 vColor;
#endif`,mv=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif`,gv=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
float luminance( const in vec3 rgb ) {
	const vec3 weights = vec3( 0.2126729, 0.7151522, 0.0721750 );
	return dot( weights, rgb );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,_v=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,vv=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,xv=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Sv=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Mv=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Ev=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,yv="gl_FragColor = linearToOutputTexel( gl_FragColor );",Tv=`
const mat3 LINEAR_SRGB_TO_LINEAR_DISPLAY_P3 = mat3(
	vec3( 0.8224621, 0.177538, 0.0 ),
	vec3( 0.0331941, 0.9668058, 0.0 ),
	vec3( 0.0170827, 0.0723974, 0.9105199 )
);
const mat3 LINEAR_DISPLAY_P3_TO_LINEAR_SRGB = mat3(
	vec3( 1.2249401, - 0.2249404, 0.0 ),
	vec3( - 0.0420569, 1.0420571, 0.0 ),
	vec3( - 0.0196376, - 0.0786361, 1.0982735 )
);
vec4 LinearSRGBToLinearDisplayP3( in vec4 value ) {
	return vec4( value.rgb * LINEAR_SRGB_TO_LINEAR_DISPLAY_P3, value.a );
}
vec4 LinearDisplayP3ToLinearSRGB( in vec4 value ) {
	return vec4( value.rgb * LINEAR_DISPLAY_P3_TO_LINEAR_SRGB, value.a );
}
vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}
vec4 LinearToLinear( in vec4 value ) {
	return value;
}
vec4 LinearTosRGB( in vec4 value ) {
	return sRGBTransferOETF( value );
}`,Av=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,bv=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,wv=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,Rv=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Cv=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,Lv=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Pv=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Dv=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Uv=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Iv=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,Nv=`#ifdef USE_LIGHTMAP
	vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
	vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
	reflectedLight.indirectDiffuse += lightMapIrradiance;
#endif`,Fv=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Ov=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Bv=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,kv=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	#if defined ( LEGACY_LIGHTS )
		if ( cutoffDistance > 0.0 && decayExponent > 0.0 ) {
			return pow( saturate( - lightDistance / cutoffDistance + 1.0 ), decayExponent );
		}
		return 1.0;
	#else
		float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
		if ( cutoffDistance > 0.0 ) {
			distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
		}
		return distanceFalloff;
	#endif
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,zv=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,Gv=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Hv=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Vv=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Wv=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Xv=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,qv=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,Yv=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,jv=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,Kv=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,$v=`#if defined( USE_LOGDEPTHBUF ) && defined( USE_LOGDEPTHBUF_EXT )
	gl_FragDepthEXT = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Zv=`#if defined( USE_LOGDEPTHBUF ) && defined( USE_LOGDEPTHBUF_EXT )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Jv=`#ifdef USE_LOGDEPTHBUF
	#ifdef USE_LOGDEPTHBUF_EXT
		varying float vFragDepth;
		varying float vIsPerspective;
	#else
		uniform float logDepthBufFC;
	#endif
#endif`,Qv=`#ifdef USE_LOGDEPTHBUF
	#ifdef USE_LOGDEPTHBUF_EXT
		vFragDepth = 1.0 + gl_Position.w;
		vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
	#else
		if ( isPerspectiveMatrix( projectionMatrix ) ) {
			gl_Position.z = log2( max( EPSILON, gl_Position.w + 1.0 ) ) * logDepthBufFC - 1.0;
			gl_Position.z *= gl_Position.w;
		}
	#endif
#endif`,t3=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = vec4( mix( pow( sampledDiffuseColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), sampledDiffuseColor.rgb * 0.0773993808, vec3( lessThanEqual( sampledDiffuseColor.rgb, vec3( 0.04045 ) ) ) ), sampledDiffuseColor.w );
	
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,e3=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,n3=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,i3=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,s3=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,r3=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,a3=`#if defined( USE_MORPHCOLORS ) && defined( MORPHTARGETS_TEXTURE )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,o3=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	#ifdef MORPHTARGETS_TEXTURE
		for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
			if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
		}
	#else
		objectNormal += morphNormal0 * morphTargetInfluences[ 0 ];
		objectNormal += morphNormal1 * morphTargetInfluences[ 1 ];
		objectNormal += morphNormal2 * morphTargetInfluences[ 2 ];
		objectNormal += morphNormal3 * morphTargetInfluences[ 3 ];
	#endif
#endif`,c3=`#ifdef USE_MORPHTARGETS
	uniform float morphTargetBaseInfluence;
	#ifdef MORPHTARGETS_TEXTURE
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
		uniform sampler2DArray morphTargetsTexture;
		uniform ivec2 morphTargetsTextureSize;
		vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
			int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
			int y = texelIndex / morphTargetsTextureSize.x;
			int x = texelIndex - y * morphTargetsTextureSize.x;
			ivec3 morphUV = ivec3( x, y, morphTargetIndex );
			return texelFetch( morphTargetsTexture, morphUV, 0 );
		}
	#else
		#ifndef USE_MORPHNORMALS
			uniform float morphTargetInfluences[ 8 ];
		#else
			uniform float morphTargetInfluences[ 4 ];
		#endif
	#endif
#endif`,l3=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	#ifdef MORPHTARGETS_TEXTURE
		for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
			if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
		}
	#else
		transformed += morphTarget0 * morphTargetInfluences[ 0 ];
		transformed += morphTarget1 * morphTargetInfluences[ 1 ];
		transformed += morphTarget2 * morphTargetInfluences[ 2 ];
		transformed += morphTarget3 * morphTargetInfluences[ 3 ];
		#ifndef USE_MORPHNORMALS
			transformed += morphTarget4 * morphTargetInfluences[ 4 ];
			transformed += morphTarget5 * morphTargetInfluences[ 5 ];
			transformed += morphTarget6 * morphTargetInfluences[ 6 ];
			transformed += morphTarget7 * morphTargetInfluences[ 7 ];
		#endif
	#endif
#endif`,h3=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,u3=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,d3=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,f3=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,p3=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,m3=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,g3=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,_3=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,v3=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,x3=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,S3=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,M3=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;
const vec3 PackFactors = vec3( 256. * 256. * 256., 256. * 256., 256. );
const vec4 UnpackFactors = UnpackDownscale / vec4( PackFactors, 1. );
const float ShiftRight8 = 1. / 256.;
vec4 packDepthToRGBA( const in float v ) {
	vec4 r = vec4( fract( v * PackFactors ), v );
	r.yzw -= r.xyz * ShiftRight8;	return r * PackUpscale;
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors );
}
vec2 packDepthToRG( in highp float v ) {
	return packDepthToRGBA( v ).yx;
}
float unpackRGToDepth( const in highp vec2 v ) {
	return unpackRGBAToDepth( vec4( v.xy, 0.0, 0.0 ) );
}
vec4 pack2HalfToRGBA( vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,E3=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,y3=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,T3=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,A3=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,b3=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,w3=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,R3=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		return step( compare, unpackRGBAToDepth( texture2D( depths, uv ) ) );
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow (sampler2D shadow, vec2 uv, float compare ){
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		float hard_shadow = step( compare , distribution.x );
		if (hard_shadow != 1.0 ) {
			float distance = compare - distribution.x ;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return shadow;
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
		vec3 lightToPosition = shadowCoord.xyz;
		float dp = ( length( lightToPosition ) - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );		dp += shadowBias;
		vec3 bd3D = normalize( lightToPosition );
		#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
			vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
			return (
				texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
				texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
				texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
				texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
				texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
				texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
				texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
				texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
				texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
			) * ( 1.0 / 9.0 );
		#else
			return texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
		#endif
	}
#endif`,C3=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,L3=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,P3=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,D3=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,U3=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,I3=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,N3=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,F3=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,O3=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,B3=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,k3=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 OptimizedCineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color *= toneMappingExposure;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	return color;
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,z3=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,G3=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
		vec3 refractedRayExit = position + transmissionRay;
		vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
		vec2 refractionCoords = ndcPos.xy / ndcPos.w;
		refractionCoords += 1.0;
		refractionCoords /= 2.0;
		vec4 transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
		vec3 transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,H3=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,V3=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,W3=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,X3=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const q3=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Y3=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,j3=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,K3=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,$3=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Z3=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,J3=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Q3=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	#include <clipping_planes_fragment>
	vec4 diffuseColor = vec4( 1.0 );
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	float fragCoordZ = 0.5 * vHighPrecisionZW[0] / vHighPrecisionZW[1] + 0.5;
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#endif
}`,tx=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,ex=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	#include <clipping_planes_fragment>
	vec4 diffuseColor = vec4( 1.0 );
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,nx=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,ix=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,sx=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,rx=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,ax=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,ox=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	#include <clipping_planes_fragment>
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,cx=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,lx=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	#include <clipping_planes_fragment>
	vec4 diffuseColor = vec4( diffuse, opacity );
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,hx=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,ux=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	#include <clipping_planes_fragment>
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,dx=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,fx=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), opacity );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,px=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,mx=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	#include <clipping_planes_fragment>
	vec4 diffuseColor = vec4( diffuse, opacity );
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,gx=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,_x=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	#include <clipping_planes_fragment>
	vec4 diffuseColor = vec4( diffuse, opacity );
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,vx=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,xx=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	#include <clipping_planes_fragment>
	vec4 diffuseColor = vec4( diffuse, opacity );
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Sx=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,Mx=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Ex=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,yx=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Tx=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
	vec2 scale;
	scale.x = length( vec3( modelMatrix[ 0 ].x, modelMatrix[ 0 ].y, modelMatrix[ 0 ].z ) );
	scale.y = length( vec3( modelMatrix[ 1 ].x, modelMatrix[ 1 ].y, modelMatrix[ 1 ].z ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Ax=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Bt={alphahash_fragment:Y2,alphahash_pars_fragment:j2,alphamap_fragment:K2,alphamap_pars_fragment:$2,alphatest_fragment:Z2,alphatest_pars_fragment:J2,aomap_fragment:Q2,aomap_pars_fragment:tv,batching_pars_vertex:ev,batching_vertex:nv,begin_vertex:iv,beginnormal_vertex:sv,bsdfs:rv,iridescence_fragment:av,bumpmap_pars_fragment:ov,clipping_planes_fragment:cv,clipping_planes_pars_fragment:lv,clipping_planes_pars_vertex:hv,clipping_planes_vertex:uv,color_fragment:dv,color_pars_fragment:fv,color_pars_vertex:pv,color_vertex:mv,common:gv,cube_uv_reflection_fragment:_v,defaultnormal_vertex:vv,displacementmap_pars_vertex:xv,displacementmap_vertex:Sv,emissivemap_fragment:Mv,emissivemap_pars_fragment:Ev,colorspace_fragment:yv,colorspace_pars_fragment:Tv,envmap_fragment:Av,envmap_common_pars_fragment:bv,envmap_pars_fragment:wv,envmap_pars_vertex:Rv,envmap_physical_pars_fragment:zv,envmap_vertex:Cv,fog_vertex:Lv,fog_pars_vertex:Pv,fog_fragment:Dv,fog_pars_fragment:Uv,gradientmap_pars_fragment:Iv,lightmap_fragment:Nv,lightmap_pars_fragment:Fv,lights_lambert_fragment:Ov,lights_lambert_pars_fragment:Bv,lights_pars_begin:kv,lights_toon_fragment:Gv,lights_toon_pars_fragment:Hv,lights_phong_fragment:Vv,lights_phong_pars_fragment:Wv,lights_physical_fragment:Xv,lights_physical_pars_fragment:qv,lights_fragment_begin:Yv,lights_fragment_maps:jv,lights_fragment_end:Kv,logdepthbuf_fragment:$v,logdepthbuf_pars_fragment:Zv,logdepthbuf_pars_vertex:Jv,logdepthbuf_vertex:Qv,map_fragment:t3,map_pars_fragment:e3,map_particle_fragment:n3,map_particle_pars_fragment:i3,metalnessmap_fragment:s3,metalnessmap_pars_fragment:r3,morphcolor_vertex:a3,morphnormal_vertex:o3,morphtarget_pars_vertex:c3,morphtarget_vertex:l3,normal_fragment_begin:h3,normal_fragment_maps:u3,normal_pars_fragment:d3,normal_pars_vertex:f3,normal_vertex:p3,normalmap_pars_fragment:m3,clearcoat_normal_fragment_begin:g3,clearcoat_normal_fragment_maps:_3,clearcoat_pars_fragment:v3,iridescence_pars_fragment:x3,opaque_fragment:S3,packing:M3,premultiplied_alpha_fragment:E3,project_vertex:y3,dithering_fragment:T3,dithering_pars_fragment:A3,roughnessmap_fragment:b3,roughnessmap_pars_fragment:w3,shadowmap_pars_fragment:R3,shadowmap_pars_vertex:C3,shadowmap_vertex:L3,shadowmask_pars_fragment:P3,skinbase_vertex:D3,skinning_pars_vertex:U3,skinning_vertex:I3,skinnormal_vertex:N3,specularmap_fragment:F3,specularmap_pars_fragment:O3,tonemapping_fragment:B3,tonemapping_pars_fragment:k3,transmission_fragment:z3,transmission_pars_fragment:G3,uv_pars_fragment:H3,uv_pars_vertex:V3,uv_vertex:W3,worldpos_vertex:X3,background_vert:q3,background_frag:Y3,backgroundCube_vert:j3,backgroundCube_frag:K3,cube_vert:$3,cube_frag:Z3,depth_vert:J3,depth_frag:Q3,distanceRGBA_vert:tx,distanceRGBA_frag:ex,equirect_vert:nx,equirect_frag:ix,linedashed_vert:sx,linedashed_frag:rx,meshbasic_vert:ax,meshbasic_frag:ox,meshlambert_vert:cx,meshlambert_frag:lx,meshmatcap_vert:hx,meshmatcap_frag:ux,meshnormal_vert:dx,meshnormal_frag:fx,meshphong_vert:px,meshphong_frag:mx,meshphysical_vert:gx,meshphysical_frag:_x,meshtoon_vert:vx,meshtoon_frag:xx,points_vert:Sx,points_frag:Mx,shadow_vert:Ex,shadow_frag:yx,sprite_vert:Tx,sprite_frag:Ax},at={common:{diffuse:{value:new Jt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Vt},alphaMap:{value:null},alphaMapTransform:{value:new Vt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Vt}},envmap:{envMap:{value:null},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Vt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Vt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Vt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Vt},normalScale:{value:new ne(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Vt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Vt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Vt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Vt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Jt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Jt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Vt},alphaTest:{value:0},uvTransform:{value:new Vt}},sprite:{diffuse:{value:new Jt(16777215)},opacity:{value:1},center:{value:new ne(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Vt},alphaMap:{value:null},alphaMapTransform:{value:new Vt},alphaTest:{value:0}}},ii={basic:{uniforms:Je([at.common,at.specularmap,at.envmap,at.aomap,at.lightmap,at.fog]),vertexShader:Bt.meshbasic_vert,fragmentShader:Bt.meshbasic_frag},lambert:{uniforms:Je([at.common,at.specularmap,at.envmap,at.aomap,at.lightmap,at.emissivemap,at.bumpmap,at.normalmap,at.displacementmap,at.fog,at.lights,{emissive:{value:new Jt(0)}}]),vertexShader:Bt.meshlambert_vert,fragmentShader:Bt.meshlambert_frag},phong:{uniforms:Je([at.common,at.specularmap,at.envmap,at.aomap,at.lightmap,at.emissivemap,at.bumpmap,at.normalmap,at.displacementmap,at.fog,at.lights,{emissive:{value:new Jt(0)},specular:{value:new Jt(1118481)},shininess:{value:30}}]),vertexShader:Bt.meshphong_vert,fragmentShader:Bt.meshphong_frag},standard:{uniforms:Je([at.common,at.envmap,at.aomap,at.lightmap,at.emissivemap,at.bumpmap,at.normalmap,at.displacementmap,at.roughnessmap,at.metalnessmap,at.fog,at.lights,{emissive:{value:new Jt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Bt.meshphysical_vert,fragmentShader:Bt.meshphysical_frag},toon:{uniforms:Je([at.common,at.aomap,at.lightmap,at.emissivemap,at.bumpmap,at.normalmap,at.displacementmap,at.gradientmap,at.fog,at.lights,{emissive:{value:new Jt(0)}}]),vertexShader:Bt.meshtoon_vert,fragmentShader:Bt.meshtoon_frag},matcap:{uniforms:Je([at.common,at.bumpmap,at.normalmap,at.displacementmap,at.fog,{matcap:{value:null}}]),vertexShader:Bt.meshmatcap_vert,fragmentShader:Bt.meshmatcap_frag},points:{uniforms:Je([at.points,at.fog]),vertexShader:Bt.points_vert,fragmentShader:Bt.points_frag},dashed:{uniforms:Je([at.common,at.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Bt.linedashed_vert,fragmentShader:Bt.linedashed_frag},depth:{uniforms:Je([at.common,at.displacementmap]),vertexShader:Bt.depth_vert,fragmentShader:Bt.depth_frag},normal:{uniforms:Je([at.common,at.bumpmap,at.normalmap,at.displacementmap,{opacity:{value:1}}]),vertexShader:Bt.meshnormal_vert,fragmentShader:Bt.meshnormal_frag},sprite:{uniforms:Je([at.sprite,at.fog]),vertexShader:Bt.sprite_vert,fragmentShader:Bt.sprite_frag},background:{uniforms:{uvTransform:{value:new Vt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Bt.background_vert,fragmentShader:Bt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1}},vertexShader:Bt.backgroundCube_vert,fragmentShader:Bt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Bt.cube_vert,fragmentShader:Bt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Bt.equirect_vert,fragmentShader:Bt.equirect_frag},distanceRGBA:{uniforms:Je([at.common,at.displacementmap,{referencePosition:{value:new N},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Bt.distanceRGBA_vert,fragmentShader:Bt.distanceRGBA_frag},shadow:{uniforms:Je([at.lights,at.fog,{color:{value:new Jt(0)},opacity:{value:1}}]),vertexShader:Bt.shadow_vert,fragmentShader:Bt.shadow_frag}};ii.physical={uniforms:Je([ii.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Vt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Vt},clearcoatNormalScale:{value:new ne(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Vt},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Vt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Vt},sheen:{value:0},sheenColor:{value:new Jt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Vt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Vt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Vt},transmissionSamplerSize:{value:new ne},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Vt},attenuationDistance:{value:0},attenuationColor:{value:new Jt(0)},specularColor:{value:new Jt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Vt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Vt},anisotropyVector:{value:new ne},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Vt}}]),vertexShader:Bt.meshphysical_vert,fragmentShader:Bt.meshphysical_frag};const Da={r:0,b:0,g:0};function bx(e,t,n,i,s,r,a){const o=new Jt(0);let c=r===!0?0:1,l,h,d=null,f=0,m=null;function g(p,u){let A=!1,E=u.isScene===!0?u.background:null;E&&E.isTexture&&(E=(u.backgroundBlurriness>0?n:t).get(E)),E===null?_(o,c):E&&E.isColor&&(_(E,1),A=!0);const T=e.xr.getEnvironmentBlendMode();T==="additive"?i.buffers.color.setClear(0,0,0,1,a):T==="alpha-blend"&&i.buffers.color.setClear(0,0,0,0,a),(e.autoClear||A)&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),E&&(E.isCubeTexture||E.mapping===No)?(h===void 0&&(h=new Ti(new ta(1,1,1),new Li({name:"BackgroundCubeMaterial",uniforms:cr(ii.backgroundCube.uniforms),vertexShader:ii.backgroundCube.vertexShader,fragmentShader:ii.backgroundCube.fragmentShader,side:an,depthTest:!1,depthWrite:!1,fog:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(L,w,b){this.matrixWorld.copyPosition(b.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(h)),h.material.uniforms.envMap.value=E,h.material.uniforms.flipEnvMap.value=E.isCubeTexture&&E.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=u.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=u.backgroundIntensity,h.material.toneMapped=te.getTransfer(E.colorSpace)!==le,(d!==E||f!==E.version||m!==e.toneMapping)&&(h.material.needsUpdate=!0,d=E,f=E.version,m=e.toneMapping),h.layers.enableAll(),p.unshift(h,h.geometry,h.material,0,0,null)):E&&E.isTexture&&(l===void 0&&(l=new Ti(new ko(2,2),new Li({name:"BackgroundMaterial",uniforms:cr(ii.background.uniforms),vertexShader:ii.background.vertexShader,fragmentShader:ii.background.fragmentShader,side:Ji,depthTest:!1,depthWrite:!1,fog:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(l)),l.material.uniforms.t2D.value=E,l.material.uniforms.backgroundIntensity.value=u.backgroundIntensity,l.material.toneMapped=te.getTransfer(E.colorSpace)!==le,E.matrixAutoUpdate===!0&&E.updateMatrix(),l.material.uniforms.uvTransform.value.copy(E.matrix),(d!==E||f!==E.version||m!==e.toneMapping)&&(l.material.needsUpdate=!0,d=E,f=E.version,m=e.toneMapping),l.layers.enableAll(),p.unshift(l,l.geometry,l.material,0,0,null))}function _(p,u){p.getRGB(Da,Qm(e)),i.buffers.color.setClear(Da.r,Da.g,Da.b,u,a)}return{getClearColor:function(){return o},setClearColor:function(p,u=1){o.set(p),c=u,_(o,c)},getClearAlpha:function(){return c},setClearAlpha:function(p){c=p,_(o,c)},render:g}}function wx(e,t,n,i){const s=e.getParameter(e.MAX_VERTEX_ATTRIBS),r=i.isWebGL2?null:t.get("OES_vertex_array_object"),a=i.isWebGL2||r!==null,o={},c=p(null);let l=c,h=!1;function d(R,D,k,W,G){let X=!1;if(a){const q=_(W,k,D);l!==q&&(l=q,m(l.object)),X=u(R,W,k,G),X&&A(R,W,k,G)}else{const q=D.wireframe===!0;(l.geometry!==W.id||l.program!==k.id||l.wireframe!==q)&&(l.geometry=W.id,l.program=k.id,l.wireframe=q,X=!0)}G!==null&&n.update(G,e.ELEMENT_ARRAY_BUFFER),(X||h)&&(h=!1,Y(R,D,k,W),G!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,n.get(G).buffer))}function f(){return i.isWebGL2?e.createVertexArray():r.createVertexArrayOES()}function m(R){return i.isWebGL2?e.bindVertexArray(R):r.bindVertexArrayOES(R)}function g(R){return i.isWebGL2?e.deleteVertexArray(R):r.deleteVertexArrayOES(R)}function _(R,D,k){const W=k.wireframe===!0;let G=o[R.id];G===void 0&&(G={},o[R.id]=G);let X=G[D.id];X===void 0&&(X={},G[D.id]=X);let q=X[W];return q===void 0&&(q=p(f()),X[W]=q),q}function p(R){const D=[],k=[],W=[];for(let G=0;G<s;G++)D[G]=0,k[G]=0,W[G]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:D,enabledAttributes:k,attributeDivisors:W,object:R,attributes:{},index:null}}function u(R,D,k,W){const G=l.attributes,X=D.attributes;let q=0;const $=k.getAttributes();for(const it in $)if($[it].location>=0){const K=G[it];let Q=X[it];if(Q===void 0&&(it==="instanceMatrix"&&R.instanceMatrix&&(Q=R.instanceMatrix),it==="instanceColor"&&R.instanceColor&&(Q=R.instanceColor)),K===void 0||K.attribute!==Q||Q&&K.data!==Q.data)return!0;q++}return l.attributesNum!==q||l.index!==W}function A(R,D,k,W){const G={},X=D.attributes;let q=0;const $=k.getAttributes();for(const it in $)if($[it].location>=0){let K=X[it];K===void 0&&(it==="instanceMatrix"&&R.instanceMatrix&&(K=R.instanceMatrix),it==="instanceColor"&&R.instanceColor&&(K=R.instanceColor));const Q={};Q.attribute=K,K&&K.data&&(Q.data=K.data),G[it]=Q,q++}l.attributes=G,l.attributesNum=q,l.index=W}function E(){const R=l.newAttributes;for(let D=0,k=R.length;D<k;D++)R[D]=0}function T(R){L(R,0)}function L(R,D){const k=l.newAttributes,W=l.enabledAttributes,G=l.attributeDivisors;k[R]=1,W[R]===0&&(e.enableVertexAttribArray(R),W[R]=1),G[R]!==D&&((i.isWebGL2?e:t.get("ANGLE_instanced_arrays"))[i.isWebGL2?"vertexAttribDivisor":"vertexAttribDivisorANGLE"](R,D),G[R]=D)}function w(){const R=l.newAttributes,D=l.enabledAttributes;for(let k=0,W=D.length;k<W;k++)D[k]!==R[k]&&(e.disableVertexAttribArray(k),D[k]=0)}function b(R,D,k,W,G,X,q){q===!0?e.vertexAttribIPointer(R,D,k,G,X):e.vertexAttribPointer(R,D,k,W,G,X)}function Y(R,D,k,W){if(i.isWebGL2===!1&&(R.isInstancedMesh||W.isInstancedBufferGeometry)&&t.get("ANGLE_instanced_arrays")===null)return;E();const G=W.attributes,X=k.getAttributes(),q=D.defaultAttributeValues;for(const $ in X){const it=X[$];if(it.location>=0){let H=G[$];if(H===void 0&&($==="instanceMatrix"&&R.instanceMatrix&&(H=R.instanceMatrix),$==="instanceColor"&&R.instanceColor&&(H=R.instanceColor)),H!==void 0){const K=H.normalized,Q=H.itemSize,et=n.get(H);if(et===void 0)continue;const st=et.buffer,ut=et.type,At=et.bytesPerElement,_t=i.isWebGL2===!0&&(ut===e.INT||ut===e.UNSIGNED_INT||H.gpuType===Im);if(H.isInterleavedBufferAttribute){const Lt=H.data,U=Lt.stride,fe=H.offset;if(Lt.isInstancedInterleavedBuffer){for(let St=0;St<it.locationSize;St++)L(it.location+St,Lt.meshPerAttribute);R.isInstancedMesh!==!0&&W._maxInstanceCount===void 0&&(W._maxInstanceCount=Lt.meshPerAttribute*Lt.count)}else for(let St=0;St<it.locationSize;St++)T(it.location+St);e.bindBuffer(e.ARRAY_BUFFER,st);for(let St=0;St<it.locationSize;St++)b(it.location+St,Q/it.locationSize,ut,K,U*At,(fe+Q/it.locationSize*St)*At,_t)}else{if(H.isInstancedBufferAttribute){for(let Lt=0;Lt<it.locationSize;Lt++)L(it.location+Lt,H.meshPerAttribute);R.isInstancedMesh!==!0&&W._maxInstanceCount===void 0&&(W._maxInstanceCount=H.meshPerAttribute*H.count)}else for(let Lt=0;Lt<it.locationSize;Lt++)T(it.location+Lt);e.bindBuffer(e.ARRAY_BUFFER,st);for(let Lt=0;Lt<it.locationSize;Lt++)b(it.location+Lt,Q/it.locationSize,ut,K,Q*At,Q/it.locationSize*Lt*At,_t)}}else if(q!==void 0){const K=q[$];if(K!==void 0)switch(K.length){case 2:e.vertexAttrib2fv(it.location,K);break;case 3:e.vertexAttrib3fv(it.location,K);break;case 4:e.vertexAttrib4fv(it.location,K);break;default:e.vertexAttrib1fv(it.location,K)}}}}w()}function x(){z();for(const R in o){const D=o[R];for(const k in D){const W=D[k];for(const G in W)g(W[G].object),delete W[G];delete D[k]}delete o[R]}}function y(R){if(o[R.id]===void 0)return;const D=o[R.id];for(const k in D){const W=D[k];for(const G in W)g(W[G].object),delete W[G];delete D[k]}delete o[R.id]}function I(R){for(const D in o){const k=o[D];if(k[R.id]===void 0)continue;const W=k[R.id];for(const G in W)g(W[G].object),delete W[G];delete k[R.id]}}function z(){j(),h=!0,l!==c&&(l=c,m(l.object))}function j(){c.geometry=null,c.program=null,c.wireframe=!1}return{setup:d,reset:z,resetDefaultState:j,dispose:x,releaseStatesOfGeometry:y,releaseStatesOfProgram:I,initAttributes:E,enableAttribute:T,disableUnusedAttributes:w}}function Rx(e,t,n,i){const s=i.isWebGL2;let r;function a(h){r=h}function o(h,d){e.drawArrays(r,h,d),n.update(d,r,1)}function c(h,d,f){if(f===0)return;let m,g;if(s)m=e,g="drawArraysInstanced";else if(m=t.get("ANGLE_instanced_arrays"),g="drawArraysInstancedANGLE",m===null){console.error("THREE.WebGLBufferRenderer: using THREE.InstancedBufferGeometry but hardware does not support extension ANGLE_instanced_arrays.");return}m[g](r,h,d,f),n.update(d,r,f)}function l(h,d,f){if(f===0)return;const m=t.get("WEBGL_multi_draw");if(m===null)for(let g=0;g<f;g++)this.render(h[g],d[g]);else{m.multiDrawArraysWEBGL(r,h,0,d,0,f);let g=0;for(let _=0;_<f;_++)g+=d[_];n.update(g,r,1)}}this.setMode=a,this.render=o,this.renderInstances=c,this.renderMultiDraw=l}function Cx(e,t,n){let i;function s(){if(i!==void 0)return i;if(t.has("EXT_texture_filter_anisotropic")===!0){const b=t.get("EXT_texture_filter_anisotropic");i=e.getParameter(b.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function r(b){if(b==="highp"){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return"highp";b="mediump"}return b==="mediump"&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}const a=typeof WebGL2RenderingContext<"u"&&e.constructor.name==="WebGL2RenderingContext";let o=n.precision!==void 0?n.precision:"highp";const c=r(o);c!==o&&(console.warn("THREE.WebGLRenderer:",o,"not supported, using",c,"instead."),o=c);const l=a||t.has("WEBGL_draw_buffers"),h=n.logarithmicDepthBuffer===!0,d=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),f=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),m=e.getParameter(e.MAX_TEXTURE_SIZE),g=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),p=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),u=e.getParameter(e.MAX_VARYING_VECTORS),A=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),E=f>0,T=a||t.has("OES_texture_float"),L=E&&T,w=a?e.getParameter(e.MAX_SAMPLES):0;return{isWebGL2:a,drawBuffers:l,getMaxAnisotropy:s,getMaxPrecision:r,precision:o,logarithmicDepthBuffer:h,maxTextures:d,maxVertexTextures:f,maxTextureSize:m,maxCubemapSize:g,maxAttributes:_,maxVertexUniforms:p,maxVaryings:u,maxFragmentUniforms:A,vertexTextures:E,floatFragmentTextures:T,floatVertexTextures:L,maxSamples:w}}function Lx(e){const t=this;let n=null,i=0,s=!1,r=!1;const a=new us,o=new Vt,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(d,f){const m=d.length!==0||f||i!==0||s;return s=f,i=d.length,m},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(d,f){n=h(d,f,0)},this.setState=function(d,f,m){const g=d.clippingPlanes,_=d.clipIntersection,p=d.clipShadows,u=e.get(d);if(!s||g===null||g.length===0||r&&!p)r?h(null):l();else{const A=r?0:i,E=A*4;let T=u.clippingState||null;c.value=T,T=h(g,f,E,m);for(let L=0;L!==E;++L)T[L]=n[L];u.clippingState=T,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=A}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=i>0),t.numPlanes=i,t.numIntersection=0}function h(d,f,m,g){const _=d!==null?d.length:0;let p=null;if(_!==0){if(p=c.value,g!==!0||p===null){const u=m+_*4,A=f.matrixWorldInverse;o.getNormalMatrix(A),(p===null||p.length<u)&&(p=new Float32Array(u));for(let E=0,T=m;E!==_;++E,T+=4)a.copy(d[E]).applyMatrix4(A,o),a.normal.toArray(p,T),p[T+3]=a.constant}c.value=p,c.needsUpdate=!0}return t.numPlanes=_,t.numIntersection=0,p}}function Px(e){let t=new WeakMap;function n(a,o){return o===cl?a.mapping=rr:o===ll&&(a.mapping=ar),a}function i(a){if(a&&a.isTexture){const o=a.mapping;if(o===cl||o===ll)if(t.has(a)){const c=t.get(a).texture;return n(c,a.mapping)}else{const c=a.image;if(c&&c.height>0){const l=new V2(c.height/2);return l.fromEquirectangularTexture(e,a),t.set(a,l),a.addEventListener("dispose",s),n(l.texture,a.mapping)}else return null}}return a}function s(a){const o=a.target;o.removeEventListener("dispose",s);const c=t.get(o);c!==void 0&&(t.delete(o),c.dispose())}function r(){t=new WeakMap}return{get:i,dispose:r}}class Dx extends tg{constructor(t=-1,n=1,i=1,s=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=n,this.top=i,this.bottom=s,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(t,n){return super.copy(t,n),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,n,i,s,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=n,this.view.offsetX=i,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const t=(this.right-this.left)/(2*this.zoom),n=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,s=(this.top+this.bottom)/2;let r=i-t,a=i+t,o=s+n,c=s-n;if(this.view!==null&&this.view.enabled){const l=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=l*this.view.offsetX,a=r+l*this.view.width,o-=h*this.view.offsetY,c=o-h*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,c,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){const n=super.toJSON(t);return n.object.zoom=this.zoom,n.object.left=this.left,n.object.right=this.right,n.object.top=this.top,n.object.bottom=this.bottom,n.object.near=this.near,n.object.far=this.far,this.view!==null&&(n.object.view=Object.assign({},this.view)),n}}const qs=4,kd=[.125,.215,.35,.446,.526,.582],ps=20,Cc=new Dx,zd=new Jt;let Lc=null,Pc=0,Dc=0;const ds=(1+Math.sqrt(5))/2,Vs=1/ds,Gd=[new N(1,1,1),new N(-1,1,1),new N(1,1,-1),new N(-1,1,-1),new N(0,ds,Vs),new N(0,ds,-Vs),new N(Vs,0,ds),new N(-Vs,0,ds),new N(ds,Vs,0),new N(-ds,Vs,0)];class Hd{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,n=0,i=.1,s=100){Lc=this._renderer.getRenderTarget(),Pc=this._renderer.getActiveCubeFace(),Dc=this._renderer.getActiveMipmapLevel(),this._setSize(256);const r=this._allocateTargets();return r.depthBuffer=!0,this._sceneToCubeUV(t,i,s,r),n>0&&this._blur(r,0,0,n),this._applyPMREM(r),this._cleanup(r),r}fromEquirectangular(t,n=null){return this._fromTexture(t,n)}fromCubemap(t,n=null){return this._fromTexture(t,n)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Xd(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Wd(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(Lc,Pc,Dc),t.scissorTest=!1,Ua(t,0,0,t.width,t.height)}_fromTexture(t,n){t.mapping===rr||t.mapping===ar?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),Lc=this._renderer.getRenderTarget(),Pc=this._renderer.getActiveCubeFace(),Dc=this._renderer.getActiveMipmapLevel();const i=n||this._allocateTargets();return this._textureToCubeUV(t,i),this._applyPMREM(i),this._cleanup(i),i}_allocateTargets(){const t=3*Math.max(this._cubeSize,112),n=4*this._cubeSize,i={magFilter:Cn,minFilter:Cn,generateMipmaps:!1,type:zr,format:Wn,colorSpace:Ci,depthBuffer:!1},s=Vd(t,n,i);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==n){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Vd(t,n,i);const{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=Ux(r)),this._blurMaterial=Ix(r,t,n)}return s}_compileMaterial(t){const n=new Ti(this._lodPlanes[0],t);this._renderer.compile(n,Cc)}_sceneToCubeUV(t,n,i,s){const o=new Ln(90,1,n,i),c=[1,-1,1,1,1,1],l=[1,1,1,-1,-1,-1],h=this._renderer,d=h.autoClear,f=h.toneMapping;h.getClearColor(zd),h.toneMapping=Xi,h.autoClear=!1;const m=new $m({name:"PMREM.Background",side:an,depthWrite:!1,depthTest:!1}),g=new Ti(new ta,m);let _=!1;const p=t.background;p?p.isColor&&(m.color.copy(p),t.background=null,_=!0):(m.color.copy(zd),_=!0);for(let u=0;u<6;u++){const A=u%3;A===0?(o.up.set(0,c[u],0),o.lookAt(l[u],0,0)):A===1?(o.up.set(0,0,c[u]),o.lookAt(0,l[u],0)):(o.up.set(0,c[u],0),o.lookAt(0,0,l[u]));const E=this._cubeSize;Ua(s,A*E,u>2?E:0,E,E),h.setRenderTarget(s),_&&h.render(g,o),h.render(t,o)}g.geometry.dispose(),g.material.dispose(),h.toneMapping=f,h.autoClear=d,t.background=p}_textureToCubeUV(t,n){const i=this._renderer,s=t.mapping===rr||t.mapping===ar;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=Xd()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Wd());const r=s?this._cubemapMaterial:this._equirectMaterial,a=new Ti(this._lodPlanes[0],r),o=r.uniforms;o.envMap.value=t;const c=this._cubeSize;Ua(n,0,0,3*c,2*c),i.setRenderTarget(n),i.render(a,Cc)}_applyPMREM(t){const n=this._renderer,i=n.autoClear;n.autoClear=!1;for(let s=1;s<this._lodPlanes.length;s++){const r=Math.sqrt(this._sigmas[s]*this._sigmas[s]-this._sigmas[s-1]*this._sigmas[s-1]),a=Gd[(s-1)%Gd.length];this._blur(t,s-1,s,r,a)}n.autoClear=i}_blur(t,n,i,s,r){const a=this._pingPongRenderTarget;this._halfBlur(t,a,n,i,s,"latitudinal",r),this._halfBlur(a,t,i,i,s,"longitudinal",r)}_halfBlur(t,n,i,s,r,a,o){const c=this._renderer,l=this._blurMaterial;a!=="latitudinal"&&a!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const h=3,d=new Ti(this._lodPlanes[s],l),f=l.uniforms,m=this._sizeLods[i]-1,g=isFinite(r)?Math.PI/(2*m):2*Math.PI/(2*ps-1),_=r/g,p=isFinite(r)?1+Math.floor(h*_):ps;p>ps&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${p} samples when the maximum is set to ${ps}`);const u=[];let A=0;for(let b=0;b<ps;++b){const Y=b/_,x=Math.exp(-Y*Y/2);u.push(x),b===0?A+=x:b<p&&(A+=2*x)}for(let b=0;b<u.length;b++)u[b]=u[b]/A;f.envMap.value=t.texture,f.samples.value=p,f.weights.value=u,f.latitudinal.value=a==="latitudinal",o&&(f.poleAxis.value=o);const{_lodMax:E}=this;f.dTheta.value=g,f.mipInt.value=E-i;const T=this._sizeLods[s],L=3*T*(s>E-qs?s-E+qs:0),w=4*(this._cubeSize-T);Ua(n,L,w,3*T,2*T),c.setRenderTarget(n),c.render(d,Cc)}}function Ux(e){const t=[],n=[],i=[];let s=e;const r=e-qs+1+kd.length;for(let a=0;a<r;a++){const o=Math.pow(2,s);n.push(o);let c=1/o;a>e-qs?c=kd[a-e+qs-1]:a===0&&(c=0),i.push(c);const l=1/(o-2),h=-l,d=1+l,f=[h,h,d,h,d,d,h,h,d,d,h,d],m=6,g=6,_=3,p=2,u=1,A=new Float32Array(_*g*m),E=new Float32Array(p*g*m),T=new Float32Array(u*g*m);for(let w=0;w<m;w++){const b=w%3*2/3-1,Y=w>2?0:-1,x=[b,Y,0,b+2/3,Y,0,b+2/3,Y+1,0,b,Y,0,b+2/3,Y+1,0,b,Y+1,0];A.set(x,_*g*w),E.set(f,p*g*w);const y=[w,w,w,w,w,w];T.set(y,u*g*w)}const L=new Pi;L.setAttribute("position",new rn(A,_)),L.setAttribute("uv",new rn(E,p)),L.setAttribute("faceIndex",new rn(T,u)),t.push(L),s>qs&&s--}return{lodPlanes:t,sizeLods:n,sigmas:i}}function Vd(e,t,n){const i=new bs(e,t,n);return i.texture.mapping=No,i.texture.name="PMREM.cubeUv",i.scissorTest=!0,i}function Ua(e,t,n,i,s){e.viewport.set(t,n,i,s),e.scissor.set(t,n,i,s)}function Ix(e,t,n){const i=new Float32Array(ps),s=new N(0,1,0);return new Li({name:"SphericalGaussianBlur",defines:{n:ps,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/n,CUBEUV_MAX_MIP:`${e}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:i},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:Sh(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:Wi,depthTest:!1,depthWrite:!1})}function Wd(){return new Li({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Sh(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:Wi,depthTest:!1,depthWrite:!1})}function Xd(){return new Li({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Sh(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Wi,depthTest:!1,depthWrite:!1})}function Sh(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function Nx(e){let t=new WeakMap,n=null;function i(o){if(o&&o.isTexture){const c=o.mapping,l=c===cl||c===ll,h=c===rr||c===ar;if(l||h)if(o.isRenderTargetTexture&&o.needsPMREMUpdate===!0){o.needsPMREMUpdate=!1;let d=t.get(o);return n===null&&(n=new Hd(e)),d=l?n.fromEquirectangular(o,d):n.fromCubemap(o,d),t.set(o,d),d.texture}else{if(t.has(o))return t.get(o).texture;{const d=o.image;if(l&&d&&d.height>0||h&&d&&s(d)){n===null&&(n=new Hd(e));const f=l?n.fromEquirectangular(o):n.fromCubemap(o);return t.set(o,f),o.addEventListener("dispose",r),f.texture}else return null}}}return o}function s(o){let c=0;const l=6;for(let h=0;h<l;h++)o[h]!==void 0&&c++;return c===l}function r(o){const c=o.target;c.removeEventListener("dispose",r);const l=t.get(c);l!==void 0&&(t.delete(c),l.dispose())}function a(){t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:i,dispose:a}}function Fx(e){const t={};function n(i){if(t[i]!==void 0)return t[i];let s;switch(i){case"WEBGL_depth_texture":s=e.getExtension("WEBGL_depth_texture")||e.getExtension("MOZ_WEBGL_depth_texture")||e.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=e.getExtension("EXT_texture_filter_anisotropic")||e.getExtension("MOZ_EXT_texture_filter_anisotropic")||e.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=e.getExtension("WEBGL_compressed_texture_s3tc")||e.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||e.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=e.getExtension("WEBGL_compressed_texture_pvrtc")||e.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=e.getExtension(i)}return t[i]=s,s}return{has:function(i){return n(i)!==null},init:function(i){i.isWebGL2?(n("EXT_color_buffer_float"),n("WEBGL_clip_cull_distance")):(n("WEBGL_depth_texture"),n("OES_texture_float"),n("OES_texture_half_float"),n("OES_texture_half_float_linear"),n("OES_standard_derivatives"),n("OES_element_index_uint"),n("OES_vertex_array_object"),n("ANGLE_instanced_arrays")),n("OES_texture_float_linear"),n("EXT_color_buffer_half_float"),n("WEBGL_multisampled_render_to_texture")},get:function(i){const s=n(i);return s===null&&console.warn("THREE.WebGLRenderer: "+i+" extension not supported."),s}}}function Ox(e,t,n,i){const s={},r=new WeakMap;function a(d){const f=d.target;f.index!==null&&t.remove(f.index);for(const g in f.attributes)t.remove(f.attributes[g]);for(const g in f.morphAttributes){const _=f.morphAttributes[g];for(let p=0,u=_.length;p<u;p++)t.remove(_[p])}f.removeEventListener("dispose",a),delete s[f.id];const m=r.get(f);m&&(t.remove(m),r.delete(f)),i.releaseStatesOfGeometry(f),f.isInstancedBufferGeometry===!0&&delete f._maxInstanceCount,n.memory.geometries--}function o(d,f){return s[f.id]===!0||(f.addEventListener("dispose",a),s[f.id]=!0,n.memory.geometries++),f}function c(d){const f=d.attributes;for(const g in f)t.update(f[g],e.ARRAY_BUFFER);const m=d.morphAttributes;for(const g in m){const _=m[g];for(let p=0,u=_.length;p<u;p++)t.update(_[p],e.ARRAY_BUFFER)}}function l(d){const f=[],m=d.index,g=d.attributes.position;let _=0;if(m!==null){const A=m.array;_=m.version;for(let E=0,T=A.length;E<T;E+=3){const L=A[E+0],w=A[E+1],b=A[E+2];f.push(L,w,w,b,b,L)}}else if(g!==void 0){const A=g.array;_=g.version;for(let E=0,T=A.length/3-1;E<T;E+=3){const L=E+0,w=E+1,b=E+2;f.push(L,w,w,b,b,L)}}else return;const p=new(Vm(f)?Jm:Zm)(f,1);p.version=_;const u=r.get(d);u&&t.remove(u),r.set(d,p)}function h(d){const f=r.get(d);if(f){const m=d.index;m!==null&&f.version<m.version&&l(d)}else l(d);return r.get(d)}return{get:o,update:c,getWireframeAttribute:h}}function Bx(e,t,n,i){const s=i.isWebGL2;let r;function a(m){r=m}let o,c;function l(m){o=m.type,c=m.bytesPerElement}function h(m,g){e.drawElements(r,g,o,m*c),n.update(g,r,1)}function d(m,g,_){if(_===0)return;let p,u;if(s)p=e,u="drawElementsInstanced";else if(p=t.get("ANGLE_instanced_arrays"),u="drawElementsInstancedANGLE",p===null){console.error("THREE.WebGLIndexedBufferRenderer: using THREE.InstancedBufferGeometry but hardware does not support extension ANGLE_instanced_arrays.");return}p[u](r,g,o,m*c,_),n.update(g,r,_)}function f(m,g,_){if(_===0)return;const p=t.get("WEBGL_multi_draw");if(p===null)for(let u=0;u<_;u++)this.render(m[u]/c,g[u]);else{p.multiDrawElementsWEBGL(r,g,0,o,m,0,_);let u=0;for(let A=0;A<_;A++)u+=g[A];n.update(u,r,1)}}this.setMode=a,this.setIndex=l,this.render=h,this.renderInstances=d,this.renderMultiDraw=f}function kx(e){const t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function i(r,a,o){switch(n.calls++,a){case e.TRIANGLES:n.triangles+=o*(r/3);break;case e.LINES:n.lines+=o*(r/2);break;case e.LINE_STRIP:n.lines+=o*(r-1);break;case e.LINE_LOOP:n.lines+=o*r;break;case e.POINTS:n.points+=o*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",a);break}}function s(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:s,update:i}}function zx(e,t){return e[0]-t[0]}function Gx(e,t){return Math.abs(t[1])-Math.abs(e[1])}function Hx(e,t,n){const i={},s=new Float32Array(8),r=new WeakMap,a=new He,o=[];for(let l=0;l<8;l++)o[l]=[l,0];function c(l,h,d){const f=l.morphTargetInfluences;if(t.isWebGL2===!0){const g=h.morphAttributes.position||h.morphAttributes.normal||h.morphAttributes.color,_=g!==void 0?g.length:0;let p=r.get(h);if(p===void 0||p.count!==_){let D=function(){j.dispose(),r.delete(h),h.removeEventListener("dispose",D)};var m=D;p!==void 0&&p.texture.dispose();const E=h.morphAttributes.position!==void 0,T=h.morphAttributes.normal!==void 0,L=h.morphAttributes.color!==void 0,w=h.morphAttributes.position||[],b=h.morphAttributes.normal||[],Y=h.morphAttributes.color||[];let x=0;E===!0&&(x=1),T===!0&&(x=2),L===!0&&(x=3);let y=h.attributes.position.count*x,I=1;y>t.maxTextureSize&&(I=Math.ceil(y/t.maxTextureSize),y=t.maxTextureSize);const z=new Float32Array(y*I*4*_),j=new qm(z,y,I,_);j.type=Hi,j.needsUpdate=!0;const R=x*4;for(let k=0;k<_;k++){const W=w[k],G=b[k],X=Y[k],q=y*I*4*k;for(let $=0;$<W.count;$++){const it=$*R;E===!0&&(a.fromBufferAttribute(W,$),z[q+it+0]=a.x,z[q+it+1]=a.y,z[q+it+2]=a.z,z[q+it+3]=0),T===!0&&(a.fromBufferAttribute(G,$),z[q+it+4]=a.x,z[q+it+5]=a.y,z[q+it+6]=a.z,z[q+it+7]=0),L===!0&&(a.fromBufferAttribute(X,$),z[q+it+8]=a.x,z[q+it+9]=a.y,z[q+it+10]=a.z,z[q+it+11]=X.itemSize===4?a.w:1)}}p={count:_,texture:j,size:new ne(y,I)},r.set(h,p),h.addEventListener("dispose",D)}let u=0;for(let E=0;E<f.length;E++)u+=f[E];const A=h.morphTargetsRelative?1:1-u;d.getUniforms().setValue(e,"morphTargetBaseInfluence",A),d.getUniforms().setValue(e,"morphTargetInfluences",f),d.getUniforms().setValue(e,"morphTargetsTexture",p.texture,n),d.getUniforms().setValue(e,"morphTargetsTextureSize",p.size)}else{const g=f===void 0?0:f.length;let _=i[h.id];if(_===void 0||_.length!==g){_=[];for(let T=0;T<g;T++)_[T]=[T,0];i[h.id]=_}for(let T=0;T<g;T++){const L=_[T];L[0]=T,L[1]=f[T]}_.sort(Gx);for(let T=0;T<8;T++)T<g&&_[T][1]?(o[T][0]=_[T][0],o[T][1]=_[T][1]):(o[T][0]=Number.MAX_SAFE_INTEGER,o[T][1]=0);o.sort(zx);const p=h.morphAttributes.position,u=h.morphAttributes.normal;let A=0;for(let T=0;T<8;T++){const L=o[T],w=L[0],b=L[1];w!==Number.MAX_SAFE_INTEGER&&b?(p&&h.getAttribute("morphTarget"+T)!==p[w]&&h.setAttribute("morphTarget"+T,p[w]),u&&h.getAttribute("morphNormal"+T)!==u[w]&&h.setAttribute("morphNormal"+T,u[w]),s[T]=b,A+=b):(p&&h.hasAttribute("morphTarget"+T)===!0&&h.deleteAttribute("morphTarget"+T),u&&h.hasAttribute("morphNormal"+T)===!0&&h.deleteAttribute("morphNormal"+T),s[T]=0)}const E=h.morphTargetsRelative?1:1-A;d.getUniforms().setValue(e,"morphTargetBaseInfluence",E),d.getUniforms().setValue(e,"morphTargetInfluences",s)}}return{update:c}}function Vx(e,t,n,i){let s=new WeakMap;function r(c){const l=i.render.frame,h=c.geometry,d=t.get(c,h);if(s.get(d)!==l&&(t.update(d),s.set(d,l)),c.isInstancedMesh&&(c.hasEventListener("dispose",o)===!1&&c.addEventListener("dispose",o),s.get(c)!==l&&(n.update(c.instanceMatrix,e.ARRAY_BUFFER),c.instanceColor!==null&&n.update(c.instanceColor,e.ARRAY_BUFFER),s.set(c,l))),c.isSkinnedMesh){const f=c.skeleton;s.get(f)!==l&&(f.update(),s.set(f,l))}return d}function a(){s=new WeakMap}function o(c){const l=c.target;l.removeEventListener("dispose",o),n.remove(l.instanceMatrix),l.instanceColor!==null&&n.remove(l.instanceColor)}return{update:r,dispose:a}}class sg extends _n{constructor(t,n,i,s,r,a,o,c,l,h){if(h=h!==void 0?h:Ms,h!==Ms&&h!==or)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");i===void 0&&h===Ms&&(i=Gi),i===void 0&&h===or&&(i=Ss),super(null,s,r,a,o,c,h,i,l),this.isDepthTexture=!0,this.image={width:t,height:n},this.magFilter=o!==void 0?o:Qe,this.minFilter=c!==void 0?c:Qe,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.compareFunction=t.compareFunction,this}toJSON(t){const n=super.toJSON(t);return this.compareFunction!==null&&(n.compareFunction=this.compareFunction),n}}const rg=new _n,ag=new sg(1,1);ag.compareFunction=Hm;const og=new qm,cg=new b2,lg=new eg,qd=[],Yd=[],jd=new Float32Array(16),Kd=new Float32Array(9),$d=new Float32Array(4);function _r(e,t,n){const i=e[0];if(i<=0||i>0)return e;const s=t*n;let r=qd[s];if(r===void 0&&(r=new Float32Array(s),qd[s]=r),t!==0){i.toArray(r,0);for(let a=1,o=0;a!==t;++a)o+=n,e[a].toArray(r,o)}return r}function De(e,t){if(e.length!==t.length)return!1;for(let n=0,i=e.length;n<i;n++)if(e[n]!==t[n])return!1;return!0}function Ue(e,t){for(let n=0,i=t.length;n<i;n++)e[n]=t[n]}function zo(e,t){let n=Yd[t];n===void 0&&(n=new Int32Array(t),Yd[t]=n);for(let i=0;i!==t;++i)n[i]=e.allocateTextureUnit();return n}function Wx(e,t){const n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function Xx(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(De(n,t))return;e.uniform2fv(this.addr,t),Ue(n,t)}}function qx(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(De(n,t))return;e.uniform3fv(this.addr,t),Ue(n,t)}}function Yx(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(De(n,t))return;e.uniform4fv(this.addr,t),Ue(n,t)}}function jx(e,t){const n=this.cache,i=t.elements;if(i===void 0){if(De(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),Ue(n,t)}else{if(De(n,i))return;$d.set(i),e.uniformMatrix2fv(this.addr,!1,$d),Ue(n,i)}}function Kx(e,t){const n=this.cache,i=t.elements;if(i===void 0){if(De(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),Ue(n,t)}else{if(De(n,i))return;Kd.set(i),e.uniformMatrix3fv(this.addr,!1,Kd),Ue(n,i)}}function $x(e,t){const n=this.cache,i=t.elements;if(i===void 0){if(De(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),Ue(n,t)}else{if(De(n,i))return;jd.set(i),e.uniformMatrix4fv(this.addr,!1,jd),Ue(n,i)}}function Zx(e,t){const n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function Jx(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(De(n,t))return;e.uniform2iv(this.addr,t),Ue(n,t)}}function Qx(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(De(n,t))return;e.uniform3iv(this.addr,t),Ue(n,t)}}function tS(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(De(n,t))return;e.uniform4iv(this.addr,t),Ue(n,t)}}function eS(e,t){const n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function nS(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(De(n,t))return;e.uniform2uiv(this.addr,t),Ue(n,t)}}function iS(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(De(n,t))return;e.uniform3uiv(this.addr,t),Ue(n,t)}}function sS(e,t){const n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(De(n,t))return;e.uniform4uiv(this.addr,t),Ue(n,t)}}function rS(e,t,n){const i=this.cache,s=n.allocateTextureUnit();i[0]!==s&&(e.uniform1i(this.addr,s),i[0]=s);const r=this.type===e.SAMPLER_2D_SHADOW?ag:rg;n.setTexture2D(t||r,s)}function aS(e,t,n){const i=this.cache,s=n.allocateTextureUnit();i[0]!==s&&(e.uniform1i(this.addr,s),i[0]=s),n.setTexture3D(t||cg,s)}function oS(e,t,n){const i=this.cache,s=n.allocateTextureUnit();i[0]!==s&&(e.uniform1i(this.addr,s),i[0]=s),n.setTextureCube(t||lg,s)}function cS(e,t,n){const i=this.cache,s=n.allocateTextureUnit();i[0]!==s&&(e.uniform1i(this.addr,s),i[0]=s),n.setTexture2DArray(t||og,s)}function lS(e){switch(e){case 5126:return Wx;case 35664:return Xx;case 35665:return qx;case 35666:return Yx;case 35674:return jx;case 35675:return Kx;case 35676:return $x;case 5124:case 35670:return Zx;case 35667:case 35671:return Jx;case 35668:case 35672:return Qx;case 35669:case 35673:return tS;case 5125:return eS;case 36294:return nS;case 36295:return iS;case 36296:return sS;case 35678:case 36198:case 36298:case 36306:case 35682:return rS;case 35679:case 36299:case 36307:return aS;case 35680:case 36300:case 36308:case 36293:return oS;case 36289:case 36303:case 36311:case 36292:return cS}}function hS(e,t){e.uniform1fv(this.addr,t)}function uS(e,t){const n=_r(t,this.size,2);e.uniform2fv(this.addr,n)}function dS(e,t){const n=_r(t,this.size,3);e.uniform3fv(this.addr,n)}function fS(e,t){const n=_r(t,this.size,4);e.uniform4fv(this.addr,n)}function pS(e,t){const n=_r(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function mS(e,t){const n=_r(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function gS(e,t){const n=_r(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function _S(e,t){e.uniform1iv(this.addr,t)}function vS(e,t){e.uniform2iv(this.addr,t)}function xS(e,t){e.uniform3iv(this.addr,t)}function SS(e,t){e.uniform4iv(this.addr,t)}function MS(e,t){e.uniform1uiv(this.addr,t)}function ES(e,t){e.uniform2uiv(this.addr,t)}function yS(e,t){e.uniform3uiv(this.addr,t)}function TS(e,t){e.uniform4uiv(this.addr,t)}function AS(e,t,n){const i=this.cache,s=t.length,r=zo(n,s);De(i,r)||(e.uniform1iv(this.addr,r),Ue(i,r));for(let a=0;a!==s;++a)n.setTexture2D(t[a]||rg,r[a])}function bS(e,t,n){const i=this.cache,s=t.length,r=zo(n,s);De(i,r)||(e.uniform1iv(this.addr,r),Ue(i,r));for(let a=0;a!==s;++a)n.setTexture3D(t[a]||cg,r[a])}function wS(e,t,n){const i=this.cache,s=t.length,r=zo(n,s);De(i,r)||(e.uniform1iv(this.addr,r),Ue(i,r));for(let a=0;a!==s;++a)n.setTextureCube(t[a]||lg,r[a])}function RS(e,t,n){const i=this.cache,s=t.length,r=zo(n,s);De(i,r)||(e.uniform1iv(this.addr,r),Ue(i,r));for(let a=0;a!==s;++a)n.setTexture2DArray(t[a]||og,r[a])}function CS(e){switch(e){case 5126:return hS;case 35664:return uS;case 35665:return dS;case 35666:return fS;case 35674:return pS;case 35675:return mS;case 35676:return gS;case 5124:case 35670:return _S;case 35667:case 35671:return vS;case 35668:case 35672:return xS;case 35669:case 35673:return SS;case 5125:return MS;case 36294:return ES;case 36295:return yS;case 36296:return TS;case 35678:case 36198:case 36298:case 36306:case 35682:return AS;case 35679:case 36299:case 36307:return bS;case 35680:case 36300:case 36308:case 36293:return wS;case 36289:case 36303:case 36311:case 36292:return RS}}class LS{constructor(t,n,i){this.id=t,this.addr=i,this.cache=[],this.type=n.type,this.setValue=lS(n.type)}}class PS{constructor(t,n,i){this.id=t,this.addr=i,this.cache=[],this.type=n.type,this.size=n.size,this.setValue=CS(n.type)}}class DS{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,n,i){const s=this.seq;for(let r=0,a=s.length;r!==a;++r){const o=s[r];o.setValue(t,n[o.id],i)}}}const Uc=/(\w+)(\])?(\[|\.)?/g;function Zd(e,t){e.seq.push(t),e.map[t.id]=t}function US(e,t,n){const i=e.name,s=i.length;for(Uc.lastIndex=0;;){const r=Uc.exec(i),a=Uc.lastIndex;let o=r[1];const c=r[2]==="]",l=r[3];if(c&&(o=o|0),l===void 0||l==="["&&a+2===s){Zd(n,l===void 0?new LS(o,e,t):new PS(o,e,t));break}else{let d=n.map[o];d===void 0&&(d=new DS(o),Zd(n,d)),n=d}}}class Ya{constructor(t,n){this.seq=[],this.map={};const i=t.getProgramParameter(n,t.ACTIVE_UNIFORMS);for(let s=0;s<i;++s){const r=t.getActiveUniform(n,s),a=t.getUniformLocation(n,r.name);US(r,a,this)}}setValue(t,n,i,s){const r=this.map[n];r!==void 0&&r.setValue(t,i,s)}setOptional(t,n,i){const s=n[i];s!==void 0&&this.setValue(t,i,s)}static upload(t,n,i,s){for(let r=0,a=n.length;r!==a;++r){const o=n[r],c=i[o.id];c.needsUpdate!==!1&&o.setValue(t,c.value,s)}}static seqWithValue(t,n){const i=[];for(let s=0,r=t.length;s!==r;++s){const a=t[s];a.id in n&&i.push(a)}return i}}function Jd(e,t,n){const i=e.createShader(t);return e.shaderSource(i,n),e.compileShader(i),i}const IS=37297;let NS=0;function FS(e,t){const n=e.split(`
`),i=[],s=Math.max(t-6,0),r=Math.min(t+6,n.length);for(let a=s;a<r;a++){const o=a+1;i.push(`${o===t?">":" "} ${o}: ${n[a]}`)}return i.join(`
`)}function OS(e){const t=te.getPrimaries(te.workingColorSpace),n=te.getPrimaries(e);let i;switch(t===n?i="":t===co&&n===oo?i="LinearDisplayP3ToLinearSRGB":t===oo&&n===co&&(i="LinearSRGBToLinearDisplayP3"),e){case Ci:case Fo:return[i,"LinearTransferOETF"];case Ge:case xh:return[i,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space:",e),[i,"LinearTransferOETF"]}}function Qd(e,t,n){const i=e.getShaderParameter(t,e.COMPILE_STATUS),s=e.getShaderInfoLog(t).trim();if(i&&s==="")return"";const r=/ERROR: 0:(\d+)/.exec(s);if(r){const a=parseInt(r[1]);return n.toUpperCase()+`

`+s+`

`+FS(e.getShaderSource(t),a)}else return s}function BS(e,t){const n=OS(t);return`vec4 ${e}( vec4 value ) { return ${n[0]}( ${n[1]}( value ) ); }`}function kS(e,t){let n;switch(t){case j1:n="Linear";break;case K1:n="Reinhard";break;case $1:n="OptimizedCineon";break;case Z1:n="ACESFilmic";break;case Q1:n="AgX";break;case J1:n="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),n="Linear"}return"vec3 "+e+"( vec3 color ) { return "+n+"ToneMapping( color ); }"}function zS(e){return[e.extensionDerivatives||e.envMapCubeUVHeight||e.bumpMap||e.normalMapTangentSpace||e.clearcoatNormalMap||e.flatShading||e.shaderID==="physical"?"#extension GL_OES_standard_derivatives : enable":"",(e.extensionFragDepth||e.logarithmicDepthBuffer)&&e.rendererExtensionFragDepth?"#extension GL_EXT_frag_depth : enable":"",e.extensionDrawBuffers&&e.rendererExtensionDrawBuffers?"#extension GL_EXT_draw_buffers : require":"",(e.extensionShaderTextureLOD||e.envMap||e.transmission)&&e.rendererExtensionShaderTextureLod?"#extension GL_EXT_shader_texture_lod : enable":""].filter(Ys).join(`
`)}function GS(e){return[e.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":""].filter(Ys).join(`
`)}function HS(e){const t=[];for(const n in e){const i=e[n];i!==!1&&t.push("#define "+n+" "+i)}return t.join(`
`)}function VS(e,t){const n={},i=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let s=0;s<i;s++){const r=e.getActiveAttrib(t,s),a=r.name;let o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function Ys(e){return e!==""}function tf(e,t){const n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function ef(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}const WS=/^[ \t]*#include +<([\w\d./]+)>/gm;function ml(e){return e.replace(WS,qS)}const XS=new Map([["encodings_fragment","colorspace_fragment"],["encodings_pars_fragment","colorspace_pars_fragment"],["output_fragment","opaque_fragment"]]);function qS(e,t){let n=Bt[t];if(n===void 0){const i=XS.get(t);if(i!==void 0)n=Bt[i],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,i);else throw new Error("Can not resolve #include <"+t+">")}return ml(n)}const YS=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function nf(e){return e.replace(YS,jS)}function jS(e,t,n,i){let s="";for(let r=parseInt(t);r<parseInt(n);r++)s+=i.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function sf(e){let t="precision "+e.precision+` float;
precision `+e.precision+" int;";return e.precision==="highp"?t+=`
#define HIGH_PRECISION`:e.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:e.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}function KS(e){let t="SHADOWMAP_TYPE_BASIC";return e.shadowMapType===Pm?t="SHADOWMAP_TYPE_PCF":e.shadowMapType===E1?t="SHADOWMAP_TYPE_PCF_SOFT":e.shadowMapType===xi&&(t="SHADOWMAP_TYPE_VSM"),t}function $S(e){let t="ENVMAP_TYPE_CUBE";if(e.envMap)switch(e.envMapMode){case rr:case ar:t="ENVMAP_TYPE_CUBE";break;case No:t="ENVMAP_TYPE_CUBE_UV";break}return t}function ZS(e){let t="ENVMAP_MODE_REFLECTION";if(e.envMap)switch(e.envMapMode){case ar:t="ENVMAP_MODE_REFRACTION";break}return t}function JS(e){let t="ENVMAP_BLENDING_NONE";if(e.envMap)switch(e.combine){case Dm:t="ENVMAP_BLENDING_MULTIPLY";break;case q1:t="ENVMAP_BLENDING_MIX";break;case Y1:t="ENVMAP_BLENDING_ADD";break}return t}function QS(e){const t=e.envMapCubeUVHeight;if(t===null)return null;const n=Math.log2(t)-2,i=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,n),7*16)),texelHeight:i,maxMip:n}}function tM(e,t,n,i){const s=e.getContext(),r=n.defines;let a=n.vertexShader,o=n.fragmentShader;const c=KS(n),l=$S(n),h=ZS(n),d=JS(n),f=QS(n),m=n.isWebGL2?"":zS(n),g=GS(n),_=HS(r),p=s.createProgram();let u,A,E=n.glslVersion?"#version "+n.glslVersion+`
`:"";n.isRawShaderMaterial?(u=["#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,_].filter(Ys).join(`
`),u.length>0&&(u+=`
`),A=[m,"#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,_].filter(Ys).join(`
`),A.length>0&&(A+=`
`)):(u=[sf(n),"#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,_,n.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",n.batching?"#define USE_BATCHING":"",n.instancing?"#define USE_INSTANCING":"",n.instancingColor?"#define USE_INSTANCING_COLOR":"",n.useFog&&n.fog?"#define USE_FOG":"",n.useFog&&n.fogExp2?"#define FOG_EXP2":"",n.map?"#define USE_MAP":"",n.envMap?"#define USE_ENVMAP":"",n.envMap?"#define "+h:"",n.lightMap?"#define USE_LIGHTMAP":"",n.aoMap?"#define USE_AOMAP":"",n.bumpMap?"#define USE_BUMPMAP":"",n.normalMap?"#define USE_NORMALMAP":"",n.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",n.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",n.displacementMap?"#define USE_DISPLACEMENTMAP":"",n.emissiveMap?"#define USE_EMISSIVEMAP":"",n.anisotropy?"#define USE_ANISOTROPY":"",n.anisotropyMap?"#define USE_ANISOTROPYMAP":"",n.clearcoatMap?"#define USE_CLEARCOATMAP":"",n.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",n.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",n.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",n.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",n.specularMap?"#define USE_SPECULARMAP":"",n.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",n.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",n.roughnessMap?"#define USE_ROUGHNESSMAP":"",n.metalnessMap?"#define USE_METALNESSMAP":"",n.alphaMap?"#define USE_ALPHAMAP":"",n.alphaHash?"#define USE_ALPHAHASH":"",n.transmission?"#define USE_TRANSMISSION":"",n.transmissionMap?"#define USE_TRANSMISSIONMAP":"",n.thicknessMap?"#define USE_THICKNESSMAP":"",n.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",n.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",n.mapUv?"#define MAP_UV "+n.mapUv:"",n.alphaMapUv?"#define ALPHAMAP_UV "+n.alphaMapUv:"",n.lightMapUv?"#define LIGHTMAP_UV "+n.lightMapUv:"",n.aoMapUv?"#define AOMAP_UV "+n.aoMapUv:"",n.emissiveMapUv?"#define EMISSIVEMAP_UV "+n.emissiveMapUv:"",n.bumpMapUv?"#define BUMPMAP_UV "+n.bumpMapUv:"",n.normalMapUv?"#define NORMALMAP_UV "+n.normalMapUv:"",n.displacementMapUv?"#define DISPLACEMENTMAP_UV "+n.displacementMapUv:"",n.metalnessMapUv?"#define METALNESSMAP_UV "+n.metalnessMapUv:"",n.roughnessMapUv?"#define ROUGHNESSMAP_UV "+n.roughnessMapUv:"",n.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+n.anisotropyMapUv:"",n.clearcoatMapUv?"#define CLEARCOATMAP_UV "+n.clearcoatMapUv:"",n.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+n.clearcoatNormalMapUv:"",n.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+n.clearcoatRoughnessMapUv:"",n.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+n.iridescenceMapUv:"",n.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+n.iridescenceThicknessMapUv:"",n.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+n.sheenColorMapUv:"",n.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+n.sheenRoughnessMapUv:"",n.specularMapUv?"#define SPECULARMAP_UV "+n.specularMapUv:"",n.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+n.specularColorMapUv:"",n.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+n.specularIntensityMapUv:"",n.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+n.transmissionMapUv:"",n.thicknessMapUv?"#define THICKNESSMAP_UV "+n.thicknessMapUv:"",n.vertexTangents&&n.flatShading===!1?"#define USE_TANGENT":"",n.vertexColors?"#define USE_COLOR":"",n.vertexAlphas?"#define USE_COLOR_ALPHA":"",n.vertexUv1s?"#define USE_UV1":"",n.vertexUv2s?"#define USE_UV2":"",n.vertexUv3s?"#define USE_UV3":"",n.pointsUvs?"#define USE_POINTS_UV":"",n.flatShading?"#define FLAT_SHADED":"",n.skinning?"#define USE_SKINNING":"",n.morphTargets?"#define USE_MORPHTARGETS":"",n.morphNormals&&n.flatShading===!1?"#define USE_MORPHNORMALS":"",n.morphColors&&n.isWebGL2?"#define USE_MORPHCOLORS":"",n.morphTargetsCount>0&&n.isWebGL2?"#define MORPHTARGETS_TEXTURE":"",n.morphTargetsCount>0&&n.isWebGL2?"#define MORPHTARGETS_TEXTURE_STRIDE "+n.morphTextureStride:"",n.morphTargetsCount>0&&n.isWebGL2?"#define MORPHTARGETS_COUNT "+n.morphTargetsCount:"",n.doubleSided?"#define DOUBLE_SIDED":"",n.flipSided?"#define FLIP_SIDED":"",n.shadowMapEnabled?"#define USE_SHADOWMAP":"",n.shadowMapEnabled?"#define "+c:"",n.sizeAttenuation?"#define USE_SIZEATTENUATION":"",n.numLightProbes>0?"#define USE_LIGHT_PROBES":"",n.useLegacyLights?"#define LEGACY_LIGHTS":"",n.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",n.logarithmicDepthBuffer&&n.rendererExtensionFragDepth?"#define USE_LOGDEPTHBUF_EXT":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#if ( defined( USE_MORPHTARGETS ) && ! defined( MORPHTARGETS_TEXTURE ) )","	attribute vec3 morphTarget0;","	attribute vec3 morphTarget1;","	attribute vec3 morphTarget2;","	attribute vec3 morphTarget3;","	#ifdef USE_MORPHNORMALS","		attribute vec3 morphNormal0;","		attribute vec3 morphNormal1;","		attribute vec3 morphNormal2;","		attribute vec3 morphNormal3;","	#else","		attribute vec3 morphTarget4;","		attribute vec3 morphTarget5;","		attribute vec3 morphTarget6;","		attribute vec3 morphTarget7;","	#endif","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Ys).join(`
`),A=[m,sf(n),"#define SHADER_TYPE "+n.shaderType,"#define SHADER_NAME "+n.shaderName,_,n.useFog&&n.fog?"#define USE_FOG":"",n.useFog&&n.fogExp2?"#define FOG_EXP2":"",n.map?"#define USE_MAP":"",n.matcap?"#define USE_MATCAP":"",n.envMap?"#define USE_ENVMAP":"",n.envMap?"#define "+l:"",n.envMap?"#define "+h:"",n.envMap?"#define "+d:"",f?"#define CUBEUV_TEXEL_WIDTH "+f.texelWidth:"",f?"#define CUBEUV_TEXEL_HEIGHT "+f.texelHeight:"",f?"#define CUBEUV_MAX_MIP "+f.maxMip+".0":"",n.lightMap?"#define USE_LIGHTMAP":"",n.aoMap?"#define USE_AOMAP":"",n.bumpMap?"#define USE_BUMPMAP":"",n.normalMap?"#define USE_NORMALMAP":"",n.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",n.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",n.emissiveMap?"#define USE_EMISSIVEMAP":"",n.anisotropy?"#define USE_ANISOTROPY":"",n.anisotropyMap?"#define USE_ANISOTROPYMAP":"",n.clearcoat?"#define USE_CLEARCOAT":"",n.clearcoatMap?"#define USE_CLEARCOATMAP":"",n.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",n.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",n.iridescence?"#define USE_IRIDESCENCE":"",n.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",n.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",n.specularMap?"#define USE_SPECULARMAP":"",n.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",n.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",n.roughnessMap?"#define USE_ROUGHNESSMAP":"",n.metalnessMap?"#define USE_METALNESSMAP":"",n.alphaMap?"#define USE_ALPHAMAP":"",n.alphaTest?"#define USE_ALPHATEST":"",n.alphaHash?"#define USE_ALPHAHASH":"",n.sheen?"#define USE_SHEEN":"",n.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",n.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",n.transmission?"#define USE_TRANSMISSION":"",n.transmissionMap?"#define USE_TRANSMISSIONMAP":"",n.thicknessMap?"#define USE_THICKNESSMAP":"",n.vertexTangents&&n.flatShading===!1?"#define USE_TANGENT":"",n.vertexColors||n.instancingColor?"#define USE_COLOR":"",n.vertexAlphas?"#define USE_COLOR_ALPHA":"",n.vertexUv1s?"#define USE_UV1":"",n.vertexUv2s?"#define USE_UV2":"",n.vertexUv3s?"#define USE_UV3":"",n.pointsUvs?"#define USE_POINTS_UV":"",n.gradientMap?"#define USE_GRADIENTMAP":"",n.flatShading?"#define FLAT_SHADED":"",n.doubleSided?"#define DOUBLE_SIDED":"",n.flipSided?"#define FLIP_SIDED":"",n.shadowMapEnabled?"#define USE_SHADOWMAP":"",n.shadowMapEnabled?"#define "+c:"",n.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",n.numLightProbes>0?"#define USE_LIGHT_PROBES":"",n.useLegacyLights?"#define LEGACY_LIGHTS":"",n.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",n.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",n.logarithmicDepthBuffer&&n.rendererExtensionFragDepth?"#define USE_LOGDEPTHBUF_EXT":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",n.toneMapping!==Xi?"#define TONE_MAPPING":"",n.toneMapping!==Xi?Bt.tonemapping_pars_fragment:"",n.toneMapping!==Xi?kS("toneMapping",n.toneMapping):"",n.dithering?"#define DITHERING":"",n.opaque?"#define OPAQUE":"",Bt.colorspace_pars_fragment,BS("linearToOutputTexel",n.outputColorSpace),n.useDepthPacking?"#define DEPTH_PACKING "+n.depthPacking:"",`
`].filter(Ys).join(`
`)),a=ml(a),a=tf(a,n),a=ef(a,n),o=ml(o),o=tf(o,n),o=ef(o,n),a=nf(a),o=nf(o),n.isWebGL2&&n.isRawShaderMaterial!==!0&&(E=`#version 300 es
`,u=[g,"precision mediump sampler2DArray;","#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+u,A=["precision mediump sampler2DArray;","#define varying in",n.glslVersion===Md?"":"layout(location = 0) out highp vec4 pc_fragColor;",n.glslVersion===Md?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+A);const T=E+u+a,L=E+A+o,w=Jd(s,s.VERTEX_SHADER,T),b=Jd(s,s.FRAGMENT_SHADER,L);s.attachShader(p,w),s.attachShader(p,b),n.index0AttributeName!==void 0?s.bindAttribLocation(p,0,n.index0AttributeName):n.morphTargets===!0&&s.bindAttribLocation(p,0,"position"),s.linkProgram(p);function Y(z){if(e.debug.checkShaderErrors){const j=s.getProgramInfoLog(p).trim(),R=s.getShaderInfoLog(w).trim(),D=s.getShaderInfoLog(b).trim();let k=!0,W=!0;if(s.getProgramParameter(p,s.LINK_STATUS)===!1)if(k=!1,typeof e.debug.onShaderError=="function")e.debug.onShaderError(s,p,w,b);else{const G=Qd(s,w,"vertex"),X=Qd(s,b,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(p,s.VALIDATE_STATUS)+`

Program Info Log: `+j+`
`+G+`
`+X)}else j!==""?console.warn("THREE.WebGLProgram: Program Info Log:",j):(R===""||D==="")&&(W=!1);W&&(z.diagnostics={runnable:k,programLog:j,vertexShader:{log:R,prefix:u},fragmentShader:{log:D,prefix:A}})}s.deleteShader(w),s.deleteShader(b),x=new Ya(s,p),y=VS(s,p)}let x;this.getUniforms=function(){return x===void 0&&Y(this),x};let y;this.getAttributes=function(){return y===void 0&&Y(this),y};let I=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return I===!1&&(I=s.getProgramParameter(p,IS)),I},this.destroy=function(){i.releaseStatesOfProgram(this),s.deleteProgram(p),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=NS++,this.cacheKey=t,this.usedTimes=1,this.program=p,this.vertexShader=w,this.fragmentShader=b,this}let eM=0;class nM{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){const n=t.vertexShader,i=t.fragmentShader,s=this._getShaderStage(n),r=this._getShaderStage(i),a=this._getShaderCacheForMaterial(t);return a.has(s)===!1&&(a.add(s),s.usedTimes++),a.has(r)===!1&&(a.add(r),r.usedTimes++),this}remove(t){const n=this.materialCache.get(t);for(const i of n)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){const n=this.materialCache;let i=n.get(t);return i===void 0&&(i=new Set,n.set(t,i)),i}_getShaderStage(t){const n=this.shaderCache;let i=n.get(t);return i===void 0&&(i=new iM(t),n.set(t,i)),i}}class iM{constructor(t){this.id=eM++,this.code=t,this.usedTimes=0}}function sM(e,t,n,i,s,r,a){const o=new jm,c=new nM,l=[],h=s.isWebGL2,d=s.logarithmicDepthBuffer,f=s.vertexTextures;let m=s.precision;const g={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function _(x){return x===0?"uv":`uv${x}`}function p(x,y,I,z,j){const R=z.fog,D=j.geometry,k=x.isMeshStandardMaterial?z.environment:null,W=(x.isMeshStandardMaterial?n:t).get(x.envMap||k),G=W&&W.mapping===No?W.image.height:null,X=g[x.type];x.precision!==null&&(m=s.getMaxPrecision(x.precision),m!==x.precision&&console.warn("THREE.WebGLProgram.getParameters:",x.precision,"not supported, using",m,"instead."));const q=D.morphAttributes.position||D.morphAttributes.normal||D.morphAttributes.color,$=q!==void 0?q.length:0;let it=0;D.morphAttributes.position!==void 0&&(it=1),D.morphAttributes.normal!==void 0&&(it=2),D.morphAttributes.color!==void 0&&(it=3);let H,K,Q,et;if(X){const Ke=ii[X];H=Ke.vertexShader,K=Ke.fragmentShader}else H=x.vertexShader,K=x.fragmentShader,c.update(x),Q=c.getVertexShaderID(x),et=c.getFragmentShaderID(x);const st=e.getRenderTarget(),ut=j.isInstancedMesh===!0,At=j.isBatchedMesh===!0,_t=!!x.map,Lt=!!x.matcap,U=!!W,fe=!!x.aoMap,St=!!x.lightMap,Rt=!!x.bumpMap,ot=!!x.normalMap,$t=!!x.displacementMap,Nt=!!x.emissiveMap,M=!!x.metalnessMap,v=!!x.roughnessMap,O=x.anisotropy>0,tt=x.clearcoat>0,J=x.iridescence>0,nt=x.sheen>0,Mt=x.transmission>0,ht=O&&!!x.anisotropyMap,pt=tt&&!!x.clearcoatMap,Ct=tt&&!!x.clearcoatNormalMap,kt=tt&&!!x.clearcoatRoughnessMap,Z=J&&!!x.iridescenceMap,Qt=J&&!!x.iridescenceThicknessMap,Wt=nt&&!!x.sheenColorMap,Ut=nt&&!!x.sheenRoughnessMap,Tt=!!x.specularMap,mt=!!x.specularColorMap,Ot=!!x.specularIntensityMap,Zt=Mt&&!!x.transmissionMap,ve=Mt&&!!x.thicknessMap,Gt=!!x.gradientMap,rt=!!x.alphaMap,C=x.alphaTest>0,ct=!!x.alphaHash,lt=!!x.extensions,Pt=!!D.attributes.uv1,bt=!!D.attributes.uv2,se=!!D.attributes.uv3;let re=Xi;return x.toneMapped&&(st===null||st.isXRRenderTarget===!0)&&(re=e.toneMapping),{isWebGL2:h,shaderID:X,shaderType:x.type,shaderName:x.name,vertexShader:H,fragmentShader:K,defines:x.defines,customVertexShaderID:Q,customFragmentShaderID:et,isRawShaderMaterial:x.isRawShaderMaterial===!0,glslVersion:x.glslVersion,precision:m,batching:At,instancing:ut,instancingColor:ut&&j.instanceColor!==null,supportsVertexTextures:f,outputColorSpace:st===null?e.outputColorSpace:st.isXRRenderTarget===!0?st.texture.colorSpace:Ci,map:_t,matcap:Lt,envMap:U,envMapMode:U&&W.mapping,envMapCubeUVHeight:G,aoMap:fe,lightMap:St,bumpMap:Rt,normalMap:ot,displacementMap:f&&$t,emissiveMap:Nt,normalMapObjectSpace:ot&&x.normalMapType===d2,normalMapTangentSpace:ot&&x.normalMapType===u2,metalnessMap:M,roughnessMap:v,anisotropy:O,anisotropyMap:ht,clearcoat:tt,clearcoatMap:pt,clearcoatNormalMap:Ct,clearcoatRoughnessMap:kt,iridescence:J,iridescenceMap:Z,iridescenceThicknessMap:Qt,sheen:nt,sheenColorMap:Wt,sheenRoughnessMap:Ut,specularMap:Tt,specularColorMap:mt,specularIntensityMap:Ot,transmission:Mt,transmissionMap:Zt,thicknessMap:ve,gradientMap:Gt,opaque:x.transparent===!1&&x.blending===xs,alphaMap:rt,alphaTest:C,alphaHash:ct,combine:x.combine,mapUv:_t&&_(x.map.channel),aoMapUv:fe&&_(x.aoMap.channel),lightMapUv:St&&_(x.lightMap.channel),bumpMapUv:Rt&&_(x.bumpMap.channel),normalMapUv:ot&&_(x.normalMap.channel),displacementMapUv:$t&&_(x.displacementMap.channel),emissiveMapUv:Nt&&_(x.emissiveMap.channel),metalnessMapUv:M&&_(x.metalnessMap.channel),roughnessMapUv:v&&_(x.roughnessMap.channel),anisotropyMapUv:ht&&_(x.anisotropyMap.channel),clearcoatMapUv:pt&&_(x.clearcoatMap.channel),clearcoatNormalMapUv:Ct&&_(x.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:kt&&_(x.clearcoatRoughnessMap.channel),iridescenceMapUv:Z&&_(x.iridescenceMap.channel),iridescenceThicknessMapUv:Qt&&_(x.iridescenceThicknessMap.channel),sheenColorMapUv:Wt&&_(x.sheenColorMap.channel),sheenRoughnessMapUv:Ut&&_(x.sheenRoughnessMap.channel),specularMapUv:Tt&&_(x.specularMap.channel),specularColorMapUv:mt&&_(x.specularColorMap.channel),specularIntensityMapUv:Ot&&_(x.specularIntensityMap.channel),transmissionMapUv:Zt&&_(x.transmissionMap.channel),thicknessMapUv:ve&&_(x.thicknessMap.channel),alphaMapUv:rt&&_(x.alphaMap.channel),vertexTangents:!!D.attributes.tangent&&(ot||O),vertexColors:x.vertexColors,vertexAlphas:x.vertexColors===!0&&!!D.attributes.color&&D.attributes.color.itemSize===4,vertexUv1s:Pt,vertexUv2s:bt,vertexUv3s:se,pointsUvs:j.isPoints===!0&&!!D.attributes.uv&&(_t||rt),fog:!!R,useFog:x.fog===!0,fogExp2:R&&R.isFogExp2,flatShading:x.flatShading===!0,sizeAttenuation:x.sizeAttenuation===!0,logarithmicDepthBuffer:d,skinning:j.isSkinnedMesh===!0,morphTargets:D.morphAttributes.position!==void 0,morphNormals:D.morphAttributes.normal!==void 0,morphColors:D.morphAttributes.color!==void 0,morphTargetsCount:$,morphTextureStride:it,numDirLights:y.directional.length,numPointLights:y.point.length,numSpotLights:y.spot.length,numSpotLightMaps:y.spotLightMap.length,numRectAreaLights:y.rectArea.length,numHemiLights:y.hemi.length,numDirLightShadows:y.directionalShadowMap.length,numPointLightShadows:y.pointShadowMap.length,numSpotLightShadows:y.spotShadowMap.length,numSpotLightShadowsWithMaps:y.numSpotLightShadowsWithMaps,numLightProbes:y.numLightProbes,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:x.dithering,shadowMapEnabled:e.shadowMap.enabled&&I.length>0,shadowMapType:e.shadowMap.type,toneMapping:re,useLegacyLights:e._useLegacyLights,decodeVideoTexture:_t&&x.map.isVideoTexture===!0&&te.getTransfer(x.map.colorSpace)===le,premultipliedAlpha:x.premultipliedAlpha,doubleSided:x.side===Ei,flipSided:x.side===an,useDepthPacking:x.depthPacking>=0,depthPacking:x.depthPacking||0,index0AttributeName:x.index0AttributeName,extensionDerivatives:lt&&x.extensions.derivatives===!0,extensionFragDepth:lt&&x.extensions.fragDepth===!0,extensionDrawBuffers:lt&&x.extensions.drawBuffers===!0,extensionShaderTextureLOD:lt&&x.extensions.shaderTextureLOD===!0,extensionClipCullDistance:lt&&x.extensions.clipCullDistance&&i.has("WEBGL_clip_cull_distance"),rendererExtensionFragDepth:h||i.has("EXT_frag_depth"),rendererExtensionDrawBuffers:h||i.has("WEBGL_draw_buffers"),rendererExtensionShaderTextureLod:h||i.has("EXT_shader_texture_lod"),rendererExtensionParallelShaderCompile:i.has("KHR_parallel_shader_compile"),customProgramCacheKey:x.customProgramCacheKey()}}function u(x){const y=[];if(x.shaderID?y.push(x.shaderID):(y.push(x.customVertexShaderID),y.push(x.customFragmentShaderID)),x.defines!==void 0)for(const I in x.defines)y.push(I),y.push(x.defines[I]);return x.isRawShaderMaterial===!1&&(A(y,x),E(y,x),y.push(e.outputColorSpace)),y.push(x.customProgramCacheKey),y.join()}function A(x,y){x.push(y.precision),x.push(y.outputColorSpace),x.push(y.envMapMode),x.push(y.envMapCubeUVHeight),x.push(y.mapUv),x.push(y.alphaMapUv),x.push(y.lightMapUv),x.push(y.aoMapUv),x.push(y.bumpMapUv),x.push(y.normalMapUv),x.push(y.displacementMapUv),x.push(y.emissiveMapUv),x.push(y.metalnessMapUv),x.push(y.roughnessMapUv),x.push(y.anisotropyMapUv),x.push(y.clearcoatMapUv),x.push(y.clearcoatNormalMapUv),x.push(y.clearcoatRoughnessMapUv),x.push(y.iridescenceMapUv),x.push(y.iridescenceThicknessMapUv),x.push(y.sheenColorMapUv),x.push(y.sheenRoughnessMapUv),x.push(y.specularMapUv),x.push(y.specularColorMapUv),x.push(y.specularIntensityMapUv),x.push(y.transmissionMapUv),x.push(y.thicknessMapUv),x.push(y.combine),x.push(y.fogExp2),x.push(y.sizeAttenuation),x.push(y.morphTargetsCount),x.push(y.morphAttributeCount),x.push(y.numDirLights),x.push(y.numPointLights),x.push(y.numSpotLights),x.push(y.numSpotLightMaps),x.push(y.numHemiLights),x.push(y.numRectAreaLights),x.push(y.numDirLightShadows),x.push(y.numPointLightShadows),x.push(y.numSpotLightShadows),x.push(y.numSpotLightShadowsWithMaps),x.push(y.numLightProbes),x.push(y.shadowMapType),x.push(y.toneMapping),x.push(y.numClippingPlanes),x.push(y.numClipIntersection),x.push(y.depthPacking)}function E(x,y){o.disableAll(),y.isWebGL2&&o.enable(0),y.supportsVertexTextures&&o.enable(1),y.instancing&&o.enable(2),y.instancingColor&&o.enable(3),y.matcap&&o.enable(4),y.envMap&&o.enable(5),y.normalMapObjectSpace&&o.enable(6),y.normalMapTangentSpace&&o.enable(7),y.clearcoat&&o.enable(8),y.iridescence&&o.enable(9),y.alphaTest&&o.enable(10),y.vertexColors&&o.enable(11),y.vertexAlphas&&o.enable(12),y.vertexUv1s&&o.enable(13),y.vertexUv2s&&o.enable(14),y.vertexUv3s&&o.enable(15),y.vertexTangents&&o.enable(16),y.anisotropy&&o.enable(17),y.alphaHash&&o.enable(18),y.batching&&o.enable(19),x.push(o.mask),o.disableAll(),y.fog&&o.enable(0),y.useFog&&o.enable(1),y.flatShading&&o.enable(2),y.logarithmicDepthBuffer&&o.enable(3),y.skinning&&o.enable(4),y.morphTargets&&o.enable(5),y.morphNormals&&o.enable(6),y.morphColors&&o.enable(7),y.premultipliedAlpha&&o.enable(8),y.shadowMapEnabled&&o.enable(9),y.useLegacyLights&&o.enable(10),y.doubleSided&&o.enable(11),y.flipSided&&o.enable(12),y.useDepthPacking&&o.enable(13),y.dithering&&o.enable(14),y.transmission&&o.enable(15),y.sheen&&o.enable(16),y.opaque&&o.enable(17),y.pointsUvs&&o.enable(18),y.decodeVideoTexture&&o.enable(19),x.push(o.mask)}function T(x){const y=g[x.type];let I;if(y){const z=ii[y];I=k2.clone(z.uniforms)}else I=x.uniforms;return I}function L(x,y){let I;for(let z=0,j=l.length;z<j;z++){const R=l[z];if(R.cacheKey===y){I=R,++I.usedTimes;break}}return I===void 0&&(I=new tM(e,y,x,r),l.push(I)),I}function w(x){if(--x.usedTimes===0){const y=l.indexOf(x);l[y]=l[l.length-1],l.pop(),x.destroy()}}function b(x){c.remove(x)}function Y(){c.dispose()}return{getParameters:p,getProgramCacheKey:u,getUniforms:T,acquireProgram:L,releaseProgram:w,releaseShaderCache:b,programs:l,dispose:Y}}function rM(){let e=new WeakMap;function t(r){let a=e.get(r);return a===void 0&&(a={},e.set(r,a)),a}function n(r){e.delete(r)}function i(r,a,o){e.get(r)[a]=o}function s(){e=new WeakMap}return{get:t,remove:n,update:i,dispose:s}}function aM(e,t){return e.groupOrder!==t.groupOrder?e.groupOrder-t.groupOrder:e.renderOrder!==t.renderOrder?e.renderOrder-t.renderOrder:e.material.id!==t.material.id?e.material.id-t.material.id:e.z!==t.z?e.z-t.z:e.id-t.id}function rf(e,t){return e.groupOrder!==t.groupOrder?e.groupOrder-t.groupOrder:e.renderOrder!==t.renderOrder?e.renderOrder-t.renderOrder:e.z!==t.z?t.z-e.z:e.id-t.id}function af(){const e=[];let t=0;const n=[],i=[],s=[];function r(){t=0,n.length=0,i.length=0,s.length=0}function a(d,f,m,g,_,p){let u=e[t];return u===void 0?(u={id:d.id,object:d,geometry:f,material:m,groupOrder:g,renderOrder:d.renderOrder,z:_,group:p},e[t]=u):(u.id=d.id,u.object=d,u.geometry=f,u.material=m,u.groupOrder=g,u.renderOrder=d.renderOrder,u.z=_,u.group=p),t++,u}function o(d,f,m,g,_,p){const u=a(d,f,m,g,_,p);m.transmission>0?i.push(u):m.transparent===!0?s.push(u):n.push(u)}function c(d,f,m,g,_,p){const u=a(d,f,m,g,_,p);m.transmission>0?i.unshift(u):m.transparent===!0?s.unshift(u):n.unshift(u)}function l(d,f){n.length>1&&n.sort(d||aM),i.length>1&&i.sort(f||rf),s.length>1&&s.sort(f||rf)}function h(){for(let d=t,f=e.length;d<f;d++){const m=e[d];if(m.id===null)break;m.id=null,m.object=null,m.geometry=null,m.material=null,m.group=null}}return{opaque:n,transmissive:i,transparent:s,init:r,push:o,unshift:c,finish:h,sort:l}}function oM(){let e=new WeakMap;function t(i,s){const r=e.get(i);let a;return r===void 0?(a=new af,e.set(i,[a])):s>=r.length?(a=new af,r.push(a)):a=r[s],a}function n(){e=new WeakMap}return{get:t,dispose:n}}function cM(){const e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case"DirectionalLight":n={direction:new N,color:new Jt};break;case"SpotLight":n={position:new N,direction:new N,color:new Jt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":n={position:new N,color:new Jt,distance:0,decay:0};break;case"HemisphereLight":n={direction:new N,skyColor:new Jt,groundColor:new Jt};break;case"RectAreaLight":n={color:new Jt,position:new N,halfWidth:new N,halfHeight:new N};break}return e[t.id]=n,n}}}function lM(){const e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case"DirectionalLight":n={shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new ne};break;case"SpotLight":n={shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new ne};break;case"PointLight":n={shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new ne,shadowCameraNear:1,shadowCameraFar:1e3};break}return e[t.id]=n,n}}}let hM=0;function uM(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+(t.map?1:0)-(e.map?1:0)}function dM(e,t){const n=new cM,i=lM(),s={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let h=0;h<9;h++)s.probe.push(new N);const r=new N,a=new ke,o=new ke;function c(h,d){let f=0,m=0,g=0;for(let z=0;z<9;z++)s.probe[z].set(0,0,0);let _=0,p=0,u=0,A=0,E=0,T=0,L=0,w=0,b=0,Y=0,x=0;h.sort(uM);const y=d===!0?Math.PI:1;for(let z=0,j=h.length;z<j;z++){const R=h[z],D=R.color,k=R.intensity,W=R.distance,G=R.shadow&&R.shadow.map?R.shadow.map.texture:null;if(R.isAmbientLight)f+=D.r*k*y,m+=D.g*k*y,g+=D.b*k*y;else if(R.isLightProbe){for(let X=0;X<9;X++)s.probe[X].addScaledVector(R.sh.coefficients[X],k);x++}else if(R.isDirectionalLight){const X=n.get(R);if(X.color.copy(R.color).multiplyScalar(R.intensity*y),R.castShadow){const q=R.shadow,$=i.get(R);$.shadowBias=q.bias,$.shadowNormalBias=q.normalBias,$.shadowRadius=q.radius,$.shadowMapSize=q.mapSize,s.directionalShadow[_]=$,s.directionalShadowMap[_]=G,s.directionalShadowMatrix[_]=R.shadow.matrix,T++}s.directional[_]=X,_++}else if(R.isSpotLight){const X=n.get(R);X.position.setFromMatrixPosition(R.matrixWorld),X.color.copy(D).multiplyScalar(k*y),X.distance=W,X.coneCos=Math.cos(R.angle),X.penumbraCos=Math.cos(R.angle*(1-R.penumbra)),X.decay=R.decay,s.spot[u]=X;const q=R.shadow;if(R.map&&(s.spotLightMap[b]=R.map,b++,q.updateMatrices(R),R.castShadow&&Y++),s.spotLightMatrix[u]=q.matrix,R.castShadow){const $=i.get(R);$.shadowBias=q.bias,$.shadowNormalBias=q.normalBias,$.shadowRadius=q.radius,$.shadowMapSize=q.mapSize,s.spotShadow[u]=$,s.spotShadowMap[u]=G,w++}u++}else if(R.isRectAreaLight){const X=n.get(R);X.color.copy(D).multiplyScalar(k),X.halfWidth.set(R.width*.5,0,0),X.halfHeight.set(0,R.height*.5,0),s.rectArea[A]=X,A++}else if(R.isPointLight){const X=n.get(R);if(X.color.copy(R.color).multiplyScalar(R.intensity*y),X.distance=R.distance,X.decay=R.decay,R.castShadow){const q=R.shadow,$=i.get(R);$.shadowBias=q.bias,$.shadowNormalBias=q.normalBias,$.shadowRadius=q.radius,$.shadowMapSize=q.mapSize,$.shadowCameraNear=q.camera.near,$.shadowCameraFar=q.camera.far,s.pointShadow[p]=$,s.pointShadowMap[p]=G,s.pointShadowMatrix[p]=R.shadow.matrix,L++}s.point[p]=X,p++}else if(R.isHemisphereLight){const X=n.get(R);X.skyColor.copy(R.color).multiplyScalar(k*y),X.groundColor.copy(R.groundColor).multiplyScalar(k*y),s.hemi[E]=X,E++}}A>0&&(t.isWebGL2?e.has("OES_texture_float_linear")===!0?(s.rectAreaLTC1=at.LTC_FLOAT_1,s.rectAreaLTC2=at.LTC_FLOAT_2):(s.rectAreaLTC1=at.LTC_HALF_1,s.rectAreaLTC2=at.LTC_HALF_2):e.has("OES_texture_float_linear")===!0?(s.rectAreaLTC1=at.LTC_FLOAT_1,s.rectAreaLTC2=at.LTC_FLOAT_2):e.has("OES_texture_half_float_linear")===!0?(s.rectAreaLTC1=at.LTC_HALF_1,s.rectAreaLTC2=at.LTC_HALF_2):console.error("THREE.WebGLRenderer: Unable to use RectAreaLight. Missing WebGL extensions.")),s.ambient[0]=f,s.ambient[1]=m,s.ambient[2]=g;const I=s.hash;(I.directionalLength!==_||I.pointLength!==p||I.spotLength!==u||I.rectAreaLength!==A||I.hemiLength!==E||I.numDirectionalShadows!==T||I.numPointShadows!==L||I.numSpotShadows!==w||I.numSpotMaps!==b||I.numLightProbes!==x)&&(s.directional.length=_,s.spot.length=u,s.rectArea.length=A,s.point.length=p,s.hemi.length=E,s.directionalShadow.length=T,s.directionalShadowMap.length=T,s.pointShadow.length=L,s.pointShadowMap.length=L,s.spotShadow.length=w,s.spotShadowMap.length=w,s.directionalShadowMatrix.length=T,s.pointShadowMatrix.length=L,s.spotLightMatrix.length=w+b-Y,s.spotLightMap.length=b,s.numSpotLightShadowsWithMaps=Y,s.numLightProbes=x,I.directionalLength=_,I.pointLength=p,I.spotLength=u,I.rectAreaLength=A,I.hemiLength=E,I.numDirectionalShadows=T,I.numPointShadows=L,I.numSpotShadows=w,I.numSpotMaps=b,I.numLightProbes=x,s.version=hM++)}function l(h,d){let f=0,m=0,g=0,_=0,p=0;const u=d.matrixWorldInverse;for(let A=0,E=h.length;A<E;A++){const T=h[A];if(T.isDirectionalLight){const L=s.directional[f];L.direction.setFromMatrixPosition(T.matrixWorld),r.setFromMatrixPosition(T.target.matrixWorld),L.direction.sub(r),L.direction.transformDirection(u),f++}else if(T.isSpotLight){const L=s.spot[g];L.position.setFromMatrixPosition(T.matrixWorld),L.position.applyMatrix4(u),L.direction.setFromMatrixPosition(T.matrixWorld),r.setFromMatrixPosition(T.target.matrixWorld),L.direction.sub(r),L.direction.transformDirection(u),g++}else if(T.isRectAreaLight){const L=s.rectArea[_];L.position.setFromMatrixPosition(T.matrixWorld),L.position.applyMatrix4(u),o.identity(),a.copy(T.matrixWorld),a.premultiply(u),o.extractRotation(a),L.halfWidth.set(T.width*.5,0,0),L.halfHeight.set(0,T.height*.5,0),L.halfWidth.applyMatrix4(o),L.halfHeight.applyMatrix4(o),_++}else if(T.isPointLight){const L=s.point[m];L.position.setFromMatrixPosition(T.matrixWorld),L.position.applyMatrix4(u),m++}else if(T.isHemisphereLight){const L=s.hemi[p];L.direction.setFromMatrixPosition(T.matrixWorld),L.direction.transformDirection(u),p++}}}return{setup:c,setupView:l,state:s}}function of(e,t){const n=new dM(e,t),i=[],s=[];function r(){i.length=0,s.length=0}function a(d){i.push(d)}function o(d){s.push(d)}function c(d){n.setup(i,d)}function l(d){n.setupView(i,d)}return{init:r,state:{lightsArray:i,shadowsArray:s,lights:n},setupLights:c,setupLightsView:l,pushLight:a,pushShadow:o}}function fM(e,t){let n=new WeakMap;function i(r,a=0){const o=n.get(r);let c;return o===void 0?(c=new of(e,t),n.set(r,[c])):a>=o.length?(c=new of(e,t),o.push(c)):c=o[a],c}function s(){n=new WeakMap}return{get:i,dispose:s}}class pM extends Qr{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=l2,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}}class mM extends Qr{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}}const gM=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,_M=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function vM(e,t,n){let i=new ng;const s=new ne,r=new ne,a=new He,o=new pM({depthPacking:h2}),c=new mM,l={},h=n.maxTextureSize,d={[Ji]:an,[an]:Ji,[Ei]:Ei},f=new Li({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new ne},radius:{value:4}},vertexShader:gM,fragmentShader:_M}),m=f.clone();m.defines.HORIZONTAL_PASS=1;const g=new Pi;g.setAttribute("position",new rn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const _=new Ti(g,f),p=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Pm;let u=this.type;this.render=function(w,b,Y){if(p.enabled===!1||p.autoUpdate===!1&&p.needsUpdate===!1||w.length===0)return;const x=e.getRenderTarget(),y=e.getActiveCubeFace(),I=e.getActiveMipmapLevel(),z=e.state;z.setBlending(Wi),z.buffers.color.setClear(1,1,1,1),z.buffers.depth.setTest(!0),z.setScissorTest(!1);const j=u!==xi&&this.type===xi,R=u===xi&&this.type!==xi;for(let D=0,k=w.length;D<k;D++){const W=w[D],G=W.shadow;if(G===void 0){console.warn("THREE.WebGLShadowMap:",W,"has no shadow.");continue}if(G.autoUpdate===!1&&G.needsUpdate===!1)continue;s.copy(G.mapSize);const X=G.getFrameExtents();if(s.multiply(X),r.copy(G.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/X.x),s.x=r.x*X.x,G.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/X.y),s.y=r.y*X.y,G.mapSize.y=r.y)),G.map===null||j===!0||R===!0){const $=this.type!==xi?{minFilter:Qe,magFilter:Qe}:{};G.map!==null&&G.map.dispose(),G.map=new bs(s.x,s.y,$),G.map.texture.name=W.name+".shadowMap",G.camera.updateProjectionMatrix()}e.setRenderTarget(G.map),e.clear();const q=G.getViewportCount();for(let $=0;$<q;$++){const it=G.getViewport($);a.set(r.x*it.x,r.y*it.y,r.x*it.z,r.y*it.w),z.viewport(a),G.updateMatrices(W,$),i=G.getFrustum(),T(b,Y,G.camera,W,this.type)}G.isPointLightShadow!==!0&&this.type===xi&&A(G,Y),G.needsUpdate=!1}u=this.type,p.needsUpdate=!1,e.setRenderTarget(x,y,I)};function A(w,b){const Y=t.update(_);f.defines.VSM_SAMPLES!==w.blurSamples&&(f.defines.VSM_SAMPLES=w.blurSamples,m.defines.VSM_SAMPLES=w.blurSamples,f.needsUpdate=!0,m.needsUpdate=!0),w.mapPass===null&&(w.mapPass=new bs(s.x,s.y)),f.uniforms.shadow_pass.value=w.map.texture,f.uniforms.resolution.value=w.mapSize,f.uniforms.radius.value=w.radius,e.setRenderTarget(w.mapPass),e.clear(),e.renderBufferDirect(b,null,Y,f,_,null),m.uniforms.shadow_pass.value=w.mapPass.texture,m.uniforms.resolution.value=w.mapSize,m.uniforms.radius.value=w.radius,e.setRenderTarget(w.map),e.clear(),e.renderBufferDirect(b,null,Y,m,_,null)}function E(w,b,Y,x){let y=null;const I=Y.isPointLight===!0?w.customDistanceMaterial:w.customDepthMaterial;if(I!==void 0)y=I;else if(y=Y.isPointLight===!0?c:o,e.localClippingEnabled&&b.clipShadows===!0&&Array.isArray(b.clippingPlanes)&&b.clippingPlanes.length!==0||b.displacementMap&&b.displacementScale!==0||b.alphaMap&&b.alphaTest>0||b.map&&b.alphaTest>0){const z=y.uuid,j=b.uuid;let R=l[z];R===void 0&&(R={},l[z]=R);let D=R[j];D===void 0&&(D=y.clone(),R[j]=D,b.addEventListener("dispose",L)),y=D}if(y.visible=b.visible,y.wireframe=b.wireframe,x===xi?y.side=b.shadowSide!==null?b.shadowSide:b.side:y.side=b.shadowSide!==null?b.shadowSide:d[b.side],y.alphaMap=b.alphaMap,y.alphaTest=b.alphaTest,y.map=b.map,y.clipShadows=b.clipShadows,y.clippingPlanes=b.clippingPlanes,y.clipIntersection=b.clipIntersection,y.displacementMap=b.displacementMap,y.displacementScale=b.displacementScale,y.displacementBias=b.displacementBias,y.wireframeLinewidth=b.wireframeLinewidth,y.linewidth=b.linewidth,Y.isPointLight===!0&&y.isMeshDistanceMaterial===!0){const z=e.properties.get(y);z.light=Y}return y}function T(w,b,Y,x,y){if(w.visible===!1)return;if(w.layers.test(b.layers)&&(w.isMesh||w.isLine||w.isPoints)&&(w.castShadow||w.receiveShadow&&y===xi)&&(!w.frustumCulled||i.intersectsObject(w))){w.modelViewMatrix.multiplyMatrices(Y.matrixWorldInverse,w.matrixWorld);const j=t.update(w),R=w.material;if(Array.isArray(R)){const D=j.groups;for(let k=0,W=D.length;k<W;k++){const G=D[k],X=R[G.materialIndex];if(X&&X.visible){const q=E(w,X,x,y);w.onBeforeShadow(e,w,b,Y,j,q,G),e.renderBufferDirect(Y,null,j,q,w,G),w.onAfterShadow(e,w,b,Y,j,q,G)}}}else if(R.visible){const D=E(w,R,x,y);w.onBeforeShadow(e,w,b,Y,j,D,null),e.renderBufferDirect(Y,null,j,D,w,null),w.onAfterShadow(e,w,b,Y,j,D,null)}}const z=w.children;for(let j=0,R=z.length;j<R;j++)T(z[j],b,Y,x,y)}function L(w){w.target.removeEventListener("dispose",L);for(const Y in l){const x=l[Y],y=w.target.uuid;y in x&&(x[y].dispose(),delete x[y])}}}function xM(e,t,n){const i=n.isWebGL2;function s(){let C=!1;const ct=new He;let lt=null;const Pt=new He(0,0,0,0);return{setMask:function(bt){lt!==bt&&!C&&(e.colorMask(bt,bt,bt,bt),lt=bt)},setLocked:function(bt){C=bt},setClear:function(bt,se,re,Ie,Ke){Ke===!0&&(bt*=Ie,se*=Ie,re*=Ie),ct.set(bt,se,re,Ie),Pt.equals(ct)===!1&&(e.clearColor(bt,se,re,Ie),Pt.copy(ct))},reset:function(){C=!1,lt=null,Pt.set(-1,0,0,0)}}}function r(){let C=!1,ct=null,lt=null,Pt=null;return{setTest:function(bt){bt?At(e.DEPTH_TEST):_t(e.DEPTH_TEST)},setMask:function(bt){ct!==bt&&!C&&(e.depthMask(bt),ct=bt)},setFunc:function(bt){if(lt!==bt){switch(bt){case k1:e.depthFunc(e.NEVER);break;case z1:e.depthFunc(e.ALWAYS);break;case G1:e.depthFunc(e.LESS);break;case ro:e.depthFunc(e.LEQUAL);break;case H1:e.depthFunc(e.EQUAL);break;case V1:e.depthFunc(e.GEQUAL);break;case W1:e.depthFunc(e.GREATER);break;case X1:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}lt=bt}},setLocked:function(bt){C=bt},setClear:function(bt){Pt!==bt&&(e.clearDepth(bt),Pt=bt)},reset:function(){C=!1,ct=null,lt=null,Pt=null}}}function a(){let C=!1,ct=null,lt=null,Pt=null,bt=null,se=null,re=null,Ie=null,Ke=null;return{setTest:function(ae){C||(ae?At(e.STENCIL_TEST):_t(e.STENCIL_TEST))},setMask:function(ae){ct!==ae&&!C&&(e.stencilMask(ae),ct=ae)},setFunc:function(ae,$e,Kn){(lt!==ae||Pt!==$e||bt!==Kn)&&(e.stencilFunc(ae,$e,Kn),lt=ae,Pt=$e,bt=Kn)},setOp:function(ae,$e,Kn){(se!==ae||re!==$e||Ie!==Kn)&&(e.stencilOp(ae,$e,Kn),se=ae,re=$e,Ie=Kn)},setLocked:function(ae){C=ae},setClear:function(ae){Ke!==ae&&(e.clearStencil(ae),Ke=ae)},reset:function(){C=!1,ct=null,lt=null,Pt=null,bt=null,se=null,re=null,Ie=null,Ke=null}}}const o=new s,c=new r,l=new a,h=new WeakMap,d=new WeakMap;let f={},m={},g=new WeakMap,_=[],p=null,u=!1,A=null,E=null,T=null,L=null,w=null,b=null,Y=null,x=new Jt(0,0,0),y=0,I=!1,z=null,j=null,R=null,D=null,k=null;const W=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let G=!1,X=0;const q=e.getParameter(e.VERSION);q.indexOf("WebGL")!==-1?(X=parseFloat(/^WebGL (\d)/.exec(q)[1]),G=X>=1):q.indexOf("OpenGL ES")!==-1&&(X=parseFloat(/^OpenGL ES (\d)/.exec(q)[1]),G=X>=2);let $=null,it={};const H=e.getParameter(e.SCISSOR_BOX),K=e.getParameter(e.VIEWPORT),Q=new He().fromArray(H),et=new He().fromArray(K);function st(C,ct,lt,Pt){const bt=new Uint8Array(4),se=e.createTexture();e.bindTexture(C,se),e.texParameteri(C,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(C,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let re=0;re<lt;re++)i&&(C===e.TEXTURE_3D||C===e.TEXTURE_2D_ARRAY)?e.texImage3D(ct,0,e.RGBA,1,1,Pt,0,e.RGBA,e.UNSIGNED_BYTE,bt):e.texImage2D(ct+re,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,bt);return se}const ut={};ut[e.TEXTURE_2D]=st(e.TEXTURE_2D,e.TEXTURE_2D,1),ut[e.TEXTURE_CUBE_MAP]=st(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),i&&(ut[e.TEXTURE_2D_ARRAY]=st(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),ut[e.TEXTURE_3D]=st(e.TEXTURE_3D,e.TEXTURE_3D,1,1)),o.setClear(0,0,0,1),c.setClear(1),l.setClear(0),At(e.DEPTH_TEST),c.setFunc(ro),Nt(!1),M(Hu),At(e.CULL_FACE),ot(Wi);function At(C){f[C]!==!0&&(e.enable(C),f[C]=!0)}function _t(C){f[C]!==!1&&(e.disable(C),f[C]=!1)}function Lt(C,ct){return m[C]!==ct?(e.bindFramebuffer(C,ct),m[C]=ct,i&&(C===e.DRAW_FRAMEBUFFER&&(m[e.FRAMEBUFFER]=ct),C===e.FRAMEBUFFER&&(m[e.DRAW_FRAMEBUFFER]=ct)),!0):!1}function U(C,ct){let lt=_,Pt=!1;if(C)if(lt=g.get(ct),lt===void 0&&(lt=[],g.set(ct,lt)),C.isWebGLMultipleRenderTargets){const bt=C.texture;if(lt.length!==bt.length||lt[0]!==e.COLOR_ATTACHMENT0){for(let se=0,re=bt.length;se<re;se++)lt[se]=e.COLOR_ATTACHMENT0+se;lt.length=bt.length,Pt=!0}}else lt[0]!==e.COLOR_ATTACHMENT0&&(lt[0]=e.COLOR_ATTACHMENT0,Pt=!0);else lt[0]!==e.BACK&&(lt[0]=e.BACK,Pt=!0);Pt&&(n.isWebGL2?e.drawBuffers(lt):t.get("WEBGL_draw_buffers").drawBuffersWEBGL(lt))}function fe(C){return p!==C?(e.useProgram(C),p=C,!0):!1}const St={[fs]:e.FUNC_ADD,[T1]:e.FUNC_SUBTRACT,[A1]:e.FUNC_REVERSE_SUBTRACT};if(i)St[Xu]=e.MIN,St[qu]=e.MAX;else{const C=t.get("EXT_blend_minmax");C!==null&&(St[Xu]=C.MIN_EXT,St[qu]=C.MAX_EXT)}const Rt={[b1]:e.ZERO,[w1]:e.ONE,[R1]:e.SRC_COLOR,[al]:e.SRC_ALPHA,[I1]:e.SRC_ALPHA_SATURATE,[D1]:e.DST_COLOR,[L1]:e.DST_ALPHA,[C1]:e.ONE_MINUS_SRC_COLOR,[ol]:e.ONE_MINUS_SRC_ALPHA,[U1]:e.ONE_MINUS_DST_COLOR,[P1]:e.ONE_MINUS_DST_ALPHA,[N1]:e.CONSTANT_COLOR,[F1]:e.ONE_MINUS_CONSTANT_COLOR,[O1]:e.CONSTANT_ALPHA,[B1]:e.ONE_MINUS_CONSTANT_ALPHA};function ot(C,ct,lt,Pt,bt,se,re,Ie,Ke,ae){if(C===Wi){u===!0&&(_t(e.BLEND),u=!1);return}if(u===!1&&(At(e.BLEND),u=!0),C!==y1){if(C!==A||ae!==I){if((E!==fs||w!==fs)&&(e.blendEquation(e.FUNC_ADD),E=fs,w=fs),ae)switch(C){case xs:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case rl:e.blendFunc(e.ONE,e.ONE);break;case Vu:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case Wu:e.blendFuncSeparate(e.ZERO,e.SRC_COLOR,e.ZERO,e.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",C);break}else switch(C){case xs:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case rl:e.blendFunc(e.SRC_ALPHA,e.ONE);break;case Vu:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case Wu:e.blendFunc(e.ZERO,e.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",C);break}T=null,L=null,b=null,Y=null,x.set(0,0,0),y=0,A=C,I=ae}return}bt=bt||ct,se=se||lt,re=re||Pt,(ct!==E||bt!==w)&&(e.blendEquationSeparate(St[ct],St[bt]),E=ct,w=bt),(lt!==T||Pt!==L||se!==b||re!==Y)&&(e.blendFuncSeparate(Rt[lt],Rt[Pt],Rt[se],Rt[re]),T=lt,L=Pt,b=se,Y=re),(Ie.equals(x)===!1||Ke!==y)&&(e.blendColor(Ie.r,Ie.g,Ie.b,Ke),x.copy(Ie),y=Ke),A=C,I=!1}function $t(C,ct){C.side===Ei?_t(e.CULL_FACE):At(e.CULL_FACE);let lt=C.side===an;ct&&(lt=!lt),Nt(lt),C.blending===xs&&C.transparent===!1?ot(Wi):ot(C.blending,C.blendEquation,C.blendSrc,C.blendDst,C.blendEquationAlpha,C.blendSrcAlpha,C.blendDstAlpha,C.blendColor,C.blendAlpha,C.premultipliedAlpha),c.setFunc(C.depthFunc),c.setTest(C.depthTest),c.setMask(C.depthWrite),o.setMask(C.colorWrite);const Pt=C.stencilWrite;l.setTest(Pt),Pt&&(l.setMask(C.stencilWriteMask),l.setFunc(C.stencilFunc,C.stencilRef,C.stencilFuncMask),l.setOp(C.stencilFail,C.stencilZFail,C.stencilZPass)),O(C.polygonOffset,C.polygonOffsetFactor,C.polygonOffsetUnits),C.alphaToCoverage===!0?At(e.SAMPLE_ALPHA_TO_COVERAGE):_t(e.SAMPLE_ALPHA_TO_COVERAGE)}function Nt(C){z!==C&&(C?e.frontFace(e.CW):e.frontFace(e.CCW),z=C)}function M(C){C!==S1?(At(e.CULL_FACE),C!==j&&(C===Hu?e.cullFace(e.BACK):C===M1?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))):_t(e.CULL_FACE),j=C}function v(C){C!==R&&(G&&e.lineWidth(C),R=C)}function O(C,ct,lt){C?(At(e.POLYGON_OFFSET_FILL),(D!==ct||k!==lt)&&(e.polygonOffset(ct,lt),D=ct,k=lt)):_t(e.POLYGON_OFFSET_FILL)}function tt(C){C?At(e.SCISSOR_TEST):_t(e.SCISSOR_TEST)}function J(C){C===void 0&&(C=e.TEXTURE0+W-1),$!==C&&(e.activeTexture(C),$=C)}function nt(C,ct,lt){lt===void 0&&($===null?lt=e.TEXTURE0+W-1:lt=$);let Pt=it[lt];Pt===void 0&&(Pt={type:void 0,texture:void 0},it[lt]=Pt),(Pt.type!==C||Pt.texture!==ct)&&($!==lt&&(e.activeTexture(lt),$=lt),e.bindTexture(C,ct||ut[C]),Pt.type=C,Pt.texture=ct)}function Mt(){const C=it[$];C!==void 0&&C.type!==void 0&&(e.bindTexture(C.type,null),C.type=void 0,C.texture=void 0)}function ht(){try{e.compressedTexImage2D.apply(e,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function pt(){try{e.compressedTexImage3D.apply(e,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function Ct(){try{e.texSubImage2D.apply(e,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function kt(){try{e.texSubImage3D.apply(e,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function Z(){try{e.compressedTexSubImage2D.apply(e,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function Qt(){try{e.compressedTexSubImage3D.apply(e,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function Wt(){try{e.texStorage2D.apply(e,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function Ut(){try{e.texStorage3D.apply(e,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function Tt(){try{e.texImage2D.apply(e,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function mt(){try{e.texImage3D.apply(e,arguments)}catch(C){console.error("THREE.WebGLState:",C)}}function Ot(C){Q.equals(C)===!1&&(e.scissor(C.x,C.y,C.z,C.w),Q.copy(C))}function Zt(C){et.equals(C)===!1&&(e.viewport(C.x,C.y,C.z,C.w),et.copy(C))}function ve(C,ct){let lt=d.get(ct);lt===void 0&&(lt=new WeakMap,d.set(ct,lt));let Pt=lt.get(C);Pt===void 0&&(Pt=e.getUniformBlockIndex(ct,C.name),lt.set(C,Pt))}function Gt(C,ct){const Pt=d.get(ct).get(C);h.get(ct)!==Pt&&(e.uniformBlockBinding(ct,Pt,C.__bindingPointIndex),h.set(ct,Pt))}function rt(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),e.clearDepth(1),e.stencilMask(4294967295),e.stencilFunc(e.ALWAYS,0,4294967295),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),i===!0&&(e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null)),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),f={},$=null,it={},m={},g=new WeakMap,_=[],p=null,u=!1,A=null,E=null,T=null,L=null,w=null,b=null,Y=null,x=new Jt(0,0,0),y=0,I=!1,z=null,j=null,R=null,D=null,k=null,Q.set(0,0,e.canvas.width,e.canvas.height),et.set(0,0,e.canvas.width,e.canvas.height),o.reset(),c.reset(),l.reset()}return{buffers:{color:o,depth:c,stencil:l},enable:At,disable:_t,bindFramebuffer:Lt,drawBuffers:U,useProgram:fe,setBlending:ot,setMaterial:$t,setFlipSided:Nt,setCullFace:M,setLineWidth:v,setPolygonOffset:O,setScissorTest:tt,activeTexture:J,bindTexture:nt,unbindTexture:Mt,compressedTexImage2D:ht,compressedTexImage3D:pt,texImage2D:Tt,texImage3D:mt,updateUBOMapping:ve,uniformBlockBinding:Gt,texStorage2D:Wt,texStorage3D:Ut,texSubImage2D:Ct,texSubImage3D:kt,compressedTexSubImage2D:Z,compressedTexSubImage3D:Qt,scissor:Ot,viewport:Zt,reset:rt}}function SM(e,t,n,i,s,r,a){const o=s.isWebGL2,c=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),h=new WeakMap;let d;const f=new WeakMap;let m=!1;try{m=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(M,v){return m?new OffscreenCanvas(M,v):ho("canvas")}function _(M,v,O,tt){let J=1;if((M.width>tt||M.height>tt)&&(J=tt/Math.max(M.width,M.height)),J<1||v===!0)if(typeof HTMLImageElement<"u"&&M instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&M instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&M instanceof ImageBitmap){const nt=v?pl:Math.floor,Mt=nt(J*M.width),ht=nt(J*M.height);d===void 0&&(d=g(Mt,ht));const pt=O?g(Mt,ht):d;return pt.width=Mt,pt.height=ht,pt.getContext("2d").drawImage(M,0,0,Mt,ht),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+M.width+"x"+M.height+") to ("+Mt+"x"+ht+")."),pt}else return"data"in M&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+M.width+"x"+M.height+")."),M;return M}function p(M){return Ed(M.width)&&Ed(M.height)}function u(M){return o?!1:M.wrapS!==Vn||M.wrapT!==Vn||M.minFilter!==Qe&&M.minFilter!==Cn}function A(M,v){return M.generateMipmaps&&v&&M.minFilter!==Qe&&M.minFilter!==Cn}function E(M){e.generateMipmap(M)}function T(M,v,O,tt,J=!1){if(o===!1)return v;if(M!==null){if(e[M]!==void 0)return e[M];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+M+"'")}let nt=v;if(v===e.RED&&(O===e.FLOAT&&(nt=e.R32F),O===e.HALF_FLOAT&&(nt=e.R16F),O===e.UNSIGNED_BYTE&&(nt=e.R8)),v===e.RED_INTEGER&&(O===e.UNSIGNED_BYTE&&(nt=e.R8UI),O===e.UNSIGNED_SHORT&&(nt=e.R16UI),O===e.UNSIGNED_INT&&(nt=e.R32UI),O===e.BYTE&&(nt=e.R8I),O===e.SHORT&&(nt=e.R16I),O===e.INT&&(nt=e.R32I)),v===e.RG&&(O===e.FLOAT&&(nt=e.RG32F),O===e.HALF_FLOAT&&(nt=e.RG16F),O===e.UNSIGNED_BYTE&&(nt=e.RG8)),v===e.RGBA){const Mt=J?ao:te.getTransfer(tt);O===e.FLOAT&&(nt=e.RGBA32F),O===e.HALF_FLOAT&&(nt=e.RGBA16F),O===e.UNSIGNED_BYTE&&(nt=Mt===le?e.SRGB8_ALPHA8:e.RGBA8),O===e.UNSIGNED_SHORT_4_4_4_4&&(nt=e.RGBA4),O===e.UNSIGNED_SHORT_5_5_5_1&&(nt=e.RGB5_A1)}return(nt===e.R16F||nt===e.R32F||nt===e.RG16F||nt===e.RG32F||nt===e.RGBA16F||nt===e.RGBA32F)&&t.get("EXT_color_buffer_float"),nt}function L(M,v,O){return A(M,O)===!0||M.isFramebufferTexture&&M.minFilter!==Qe&&M.minFilter!==Cn?Math.log2(Math.max(v.width,v.height))+1:M.mipmaps!==void 0&&M.mipmaps.length>0?M.mipmaps.length:M.isCompressedTexture&&Array.isArray(M.image)?v.mipmaps.length:1}function w(M){return M===Qe||M===Yu||M===ic?e.NEAREST:e.LINEAR}function b(M){const v=M.target;v.removeEventListener("dispose",b),x(v),v.isVideoTexture&&h.delete(v)}function Y(M){const v=M.target;v.removeEventListener("dispose",Y),I(v)}function x(M){const v=i.get(M);if(v.__webglInit===void 0)return;const O=M.source,tt=f.get(O);if(tt){const J=tt[v.__cacheKey];J.usedTimes--,J.usedTimes===0&&y(M),Object.keys(tt).length===0&&f.delete(O)}i.remove(M)}function y(M){const v=i.get(M);e.deleteTexture(v.__webglTexture);const O=M.source,tt=f.get(O);delete tt[v.__cacheKey],a.memory.textures--}function I(M){const v=M.texture,O=i.get(M),tt=i.get(v);if(tt.__webglTexture!==void 0&&(e.deleteTexture(tt.__webglTexture),a.memory.textures--),M.depthTexture&&M.depthTexture.dispose(),M.isWebGLCubeRenderTarget)for(let J=0;J<6;J++){if(Array.isArray(O.__webglFramebuffer[J]))for(let nt=0;nt<O.__webglFramebuffer[J].length;nt++)e.deleteFramebuffer(O.__webglFramebuffer[J][nt]);else e.deleteFramebuffer(O.__webglFramebuffer[J]);O.__webglDepthbuffer&&e.deleteRenderbuffer(O.__webglDepthbuffer[J])}else{if(Array.isArray(O.__webglFramebuffer))for(let J=0;J<O.__webglFramebuffer.length;J++)e.deleteFramebuffer(O.__webglFramebuffer[J]);else e.deleteFramebuffer(O.__webglFramebuffer);if(O.__webglDepthbuffer&&e.deleteRenderbuffer(O.__webglDepthbuffer),O.__webglMultisampledFramebuffer&&e.deleteFramebuffer(O.__webglMultisampledFramebuffer),O.__webglColorRenderbuffer)for(let J=0;J<O.__webglColorRenderbuffer.length;J++)O.__webglColorRenderbuffer[J]&&e.deleteRenderbuffer(O.__webglColorRenderbuffer[J]);O.__webglDepthRenderbuffer&&e.deleteRenderbuffer(O.__webglDepthRenderbuffer)}if(M.isWebGLMultipleRenderTargets)for(let J=0,nt=v.length;J<nt;J++){const Mt=i.get(v[J]);Mt.__webglTexture&&(e.deleteTexture(Mt.__webglTexture),a.memory.textures--),i.remove(v[J])}i.remove(v),i.remove(M)}let z=0;function j(){z=0}function R(){const M=z;return M>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+M+" texture units while this GPU supports only "+s.maxTextures),z+=1,M}function D(M){const v=[];return v.push(M.wrapS),v.push(M.wrapT),v.push(M.wrapR||0),v.push(M.magFilter),v.push(M.minFilter),v.push(M.anisotropy),v.push(M.internalFormat),v.push(M.format),v.push(M.type),v.push(M.generateMipmaps),v.push(M.premultiplyAlpha),v.push(M.flipY),v.push(M.unpackAlignment),v.push(M.colorSpace),v.join()}function k(M,v){const O=i.get(M);if(M.isVideoTexture&&$t(M),M.isRenderTargetTexture===!1&&M.version>0&&O.__version!==M.version){const tt=M.image;if(tt===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(tt.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{Q(O,M,v);return}}n.bindTexture(e.TEXTURE_2D,O.__webglTexture,e.TEXTURE0+v)}function W(M,v){const O=i.get(M);if(M.version>0&&O.__version!==M.version){Q(O,M,v);return}n.bindTexture(e.TEXTURE_2D_ARRAY,O.__webglTexture,e.TEXTURE0+v)}function G(M,v){const O=i.get(M);if(M.version>0&&O.__version!==M.version){Q(O,M,v);return}n.bindTexture(e.TEXTURE_3D,O.__webglTexture,e.TEXTURE0+v)}function X(M,v){const O=i.get(M);if(M.version>0&&O.__version!==M.version){et(O,M,v);return}n.bindTexture(e.TEXTURE_CUBE_MAP,O.__webglTexture,e.TEXTURE0+v)}const q={[hl]:e.REPEAT,[Vn]:e.CLAMP_TO_EDGE,[ul]:e.MIRRORED_REPEAT},$={[Qe]:e.NEAREST,[Yu]:e.NEAREST_MIPMAP_NEAREST,[ic]:e.NEAREST_MIPMAP_LINEAR,[Cn]:e.LINEAR,[t2]:e.LINEAR_MIPMAP_NEAREST,[kr]:e.LINEAR_MIPMAP_LINEAR},it={[f2]:e.NEVER,[x2]:e.ALWAYS,[p2]:e.LESS,[Hm]:e.LEQUAL,[m2]:e.EQUAL,[v2]:e.GEQUAL,[g2]:e.GREATER,[_2]:e.NOTEQUAL};function H(M,v,O){if(O?(e.texParameteri(M,e.TEXTURE_WRAP_S,q[v.wrapS]),e.texParameteri(M,e.TEXTURE_WRAP_T,q[v.wrapT]),(M===e.TEXTURE_3D||M===e.TEXTURE_2D_ARRAY)&&e.texParameteri(M,e.TEXTURE_WRAP_R,q[v.wrapR]),e.texParameteri(M,e.TEXTURE_MAG_FILTER,$[v.magFilter]),e.texParameteri(M,e.TEXTURE_MIN_FILTER,$[v.minFilter])):(e.texParameteri(M,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(M,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),(M===e.TEXTURE_3D||M===e.TEXTURE_2D_ARRAY)&&e.texParameteri(M,e.TEXTURE_WRAP_R,e.CLAMP_TO_EDGE),(v.wrapS!==Vn||v.wrapT!==Vn)&&console.warn("THREE.WebGLRenderer: Texture is not power of two. Texture.wrapS and Texture.wrapT should be set to THREE.ClampToEdgeWrapping."),e.texParameteri(M,e.TEXTURE_MAG_FILTER,w(v.magFilter)),e.texParameteri(M,e.TEXTURE_MIN_FILTER,w(v.minFilter)),v.minFilter!==Qe&&v.minFilter!==Cn&&console.warn("THREE.WebGLRenderer: Texture is not power of two. Texture.minFilter should be set to THREE.NearestFilter or THREE.LinearFilter.")),v.compareFunction&&(e.texParameteri(M,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(M,e.TEXTURE_COMPARE_FUNC,it[v.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){const tt=t.get("EXT_texture_filter_anisotropic");if(v.magFilter===Qe||v.minFilter!==ic&&v.minFilter!==kr||v.type===Hi&&t.has("OES_texture_float_linear")===!1||o===!1&&v.type===zr&&t.has("OES_texture_half_float_linear")===!1)return;(v.anisotropy>1||i.get(v).__currentAnisotropy)&&(e.texParameterf(M,tt.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(v.anisotropy,s.getMaxAnisotropy())),i.get(v).__currentAnisotropy=v.anisotropy)}}function K(M,v){let O=!1;M.__webglInit===void 0&&(M.__webglInit=!0,v.addEventListener("dispose",b));const tt=v.source;let J=f.get(tt);J===void 0&&(J={},f.set(tt,J));const nt=D(v);if(nt!==M.__cacheKey){J[nt]===void 0&&(J[nt]={texture:e.createTexture(),usedTimes:0},a.memory.textures++,O=!0),J[nt].usedTimes++;const Mt=J[M.__cacheKey];Mt!==void 0&&(J[M.__cacheKey].usedTimes--,Mt.usedTimes===0&&y(v)),M.__cacheKey=nt,M.__webglTexture=J[nt].texture}return O}function Q(M,v,O){let tt=e.TEXTURE_2D;(v.isDataArrayTexture||v.isCompressedArrayTexture)&&(tt=e.TEXTURE_2D_ARRAY),v.isData3DTexture&&(tt=e.TEXTURE_3D);const J=K(M,v),nt=v.source;n.bindTexture(tt,M.__webglTexture,e.TEXTURE0+O);const Mt=i.get(nt);if(nt.version!==Mt.__version||J===!0){n.activeTexture(e.TEXTURE0+O);const ht=te.getPrimaries(te.workingColorSpace),pt=v.colorSpace===Pn?null:te.getPrimaries(v.colorSpace),Ct=v.colorSpace===Pn||ht===pt?e.NONE:e.BROWSER_DEFAULT_WEBGL;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,v.flipY),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,v.premultiplyAlpha),e.pixelStorei(e.UNPACK_ALIGNMENT,v.unpackAlignment),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ct);const kt=u(v)&&p(v.image)===!1;let Z=_(v.image,kt,!1,s.maxTextureSize);Z=Nt(v,Z);const Qt=p(Z)||o,Wt=r.convert(v.format,v.colorSpace);let Ut=r.convert(v.type),Tt=T(v.internalFormat,Wt,Ut,v.colorSpace,v.isVideoTexture);H(tt,v,Qt);let mt;const Ot=v.mipmaps,Zt=o&&v.isVideoTexture!==!0&&Tt!==zm,ve=Mt.__version===void 0||J===!0,Gt=L(v,Z,Qt);if(v.isDepthTexture)Tt=e.DEPTH_COMPONENT,o?v.type===Hi?Tt=e.DEPTH_COMPONENT32F:v.type===Gi?Tt=e.DEPTH_COMPONENT24:v.type===Ss?Tt=e.DEPTH24_STENCIL8:Tt=e.DEPTH_COMPONENT16:v.type===Hi&&console.error("WebGLRenderer: Floating point depth texture requires WebGL2."),v.format===Ms&&Tt===e.DEPTH_COMPONENT&&v.type!==vh&&v.type!==Gi&&(console.warn("THREE.WebGLRenderer: Use UnsignedShortType or UnsignedIntType for DepthFormat DepthTexture."),v.type=Gi,Ut=r.convert(v.type)),v.format===or&&Tt===e.DEPTH_COMPONENT&&(Tt=e.DEPTH_STENCIL,v.type!==Ss&&(console.warn("THREE.WebGLRenderer: Use UnsignedInt248Type for DepthStencilFormat DepthTexture."),v.type=Ss,Ut=r.convert(v.type))),ve&&(Zt?n.texStorage2D(e.TEXTURE_2D,1,Tt,Z.width,Z.height):n.texImage2D(e.TEXTURE_2D,0,Tt,Z.width,Z.height,0,Wt,Ut,null));else if(v.isDataTexture)if(Ot.length>0&&Qt){Zt&&ve&&n.texStorage2D(e.TEXTURE_2D,Gt,Tt,Ot[0].width,Ot[0].height);for(let rt=0,C=Ot.length;rt<C;rt++)mt=Ot[rt],Zt?n.texSubImage2D(e.TEXTURE_2D,rt,0,0,mt.width,mt.height,Wt,Ut,mt.data):n.texImage2D(e.TEXTURE_2D,rt,Tt,mt.width,mt.height,0,Wt,Ut,mt.data);v.generateMipmaps=!1}else Zt?(ve&&n.texStorage2D(e.TEXTURE_2D,Gt,Tt,Z.width,Z.height),n.texSubImage2D(e.TEXTURE_2D,0,0,0,Z.width,Z.height,Wt,Ut,Z.data)):n.texImage2D(e.TEXTURE_2D,0,Tt,Z.width,Z.height,0,Wt,Ut,Z.data);else if(v.isCompressedTexture)if(v.isCompressedArrayTexture){Zt&&ve&&n.texStorage3D(e.TEXTURE_2D_ARRAY,Gt,Tt,Ot[0].width,Ot[0].height,Z.depth);for(let rt=0,C=Ot.length;rt<C;rt++)mt=Ot[rt],v.format!==Wn?Wt!==null?Zt?n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,rt,0,0,0,mt.width,mt.height,Z.depth,Wt,mt.data,0,0):n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,rt,Tt,mt.width,mt.height,Z.depth,0,mt.data,0,0):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Zt?n.texSubImage3D(e.TEXTURE_2D_ARRAY,rt,0,0,0,mt.width,mt.height,Z.depth,Wt,Ut,mt.data):n.texImage3D(e.TEXTURE_2D_ARRAY,rt,Tt,mt.width,mt.height,Z.depth,0,Wt,Ut,mt.data)}else{Zt&&ve&&n.texStorage2D(e.TEXTURE_2D,Gt,Tt,Ot[0].width,Ot[0].height);for(let rt=0,C=Ot.length;rt<C;rt++)mt=Ot[rt],v.format!==Wn?Wt!==null?Zt?n.compressedTexSubImage2D(e.TEXTURE_2D,rt,0,0,mt.width,mt.height,Wt,mt.data):n.compressedTexImage2D(e.TEXTURE_2D,rt,Tt,mt.width,mt.height,0,mt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Zt?n.texSubImage2D(e.TEXTURE_2D,rt,0,0,mt.width,mt.height,Wt,Ut,mt.data):n.texImage2D(e.TEXTURE_2D,rt,Tt,mt.width,mt.height,0,Wt,Ut,mt.data)}else if(v.isDataArrayTexture)Zt?(ve&&n.texStorage3D(e.TEXTURE_2D_ARRAY,Gt,Tt,Z.width,Z.height,Z.depth),n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,Z.width,Z.height,Z.depth,Wt,Ut,Z.data)):n.texImage3D(e.TEXTURE_2D_ARRAY,0,Tt,Z.width,Z.height,Z.depth,0,Wt,Ut,Z.data);else if(v.isData3DTexture)Zt?(ve&&n.texStorage3D(e.TEXTURE_3D,Gt,Tt,Z.width,Z.height,Z.depth),n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,Z.width,Z.height,Z.depth,Wt,Ut,Z.data)):n.texImage3D(e.TEXTURE_3D,0,Tt,Z.width,Z.height,Z.depth,0,Wt,Ut,Z.data);else if(v.isFramebufferTexture){if(ve)if(Zt)n.texStorage2D(e.TEXTURE_2D,Gt,Tt,Z.width,Z.height);else{let rt=Z.width,C=Z.height;for(let ct=0;ct<Gt;ct++)n.texImage2D(e.TEXTURE_2D,ct,Tt,rt,C,0,Wt,Ut,null),rt>>=1,C>>=1}}else if(Ot.length>0&&Qt){Zt&&ve&&n.texStorage2D(e.TEXTURE_2D,Gt,Tt,Ot[0].width,Ot[0].height);for(let rt=0,C=Ot.length;rt<C;rt++)mt=Ot[rt],Zt?n.texSubImage2D(e.TEXTURE_2D,rt,0,0,Wt,Ut,mt):n.texImage2D(e.TEXTURE_2D,rt,Tt,Wt,Ut,mt);v.generateMipmaps=!1}else Zt?(ve&&n.texStorage2D(e.TEXTURE_2D,Gt,Tt,Z.width,Z.height),n.texSubImage2D(e.TEXTURE_2D,0,0,0,Wt,Ut,Z)):n.texImage2D(e.TEXTURE_2D,0,Tt,Wt,Ut,Z);A(v,Qt)&&E(tt),Mt.__version=nt.version,v.onUpdate&&v.onUpdate(v)}M.__version=v.version}function et(M,v,O){if(v.image.length!==6)return;const tt=K(M,v),J=v.source;n.bindTexture(e.TEXTURE_CUBE_MAP,M.__webglTexture,e.TEXTURE0+O);const nt=i.get(J);if(J.version!==nt.__version||tt===!0){n.activeTexture(e.TEXTURE0+O);const Mt=te.getPrimaries(te.workingColorSpace),ht=v.colorSpace===Pn?null:te.getPrimaries(v.colorSpace),pt=v.colorSpace===Pn||Mt===ht?e.NONE:e.BROWSER_DEFAULT_WEBGL;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,v.flipY),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,v.premultiplyAlpha),e.pixelStorei(e.UNPACK_ALIGNMENT,v.unpackAlignment),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,pt);const Ct=v.isCompressedTexture||v.image[0].isCompressedTexture,kt=v.image[0]&&v.image[0].isDataTexture,Z=[];for(let rt=0;rt<6;rt++)!Ct&&!kt?Z[rt]=_(v.image[rt],!1,!0,s.maxCubemapSize):Z[rt]=kt?v.image[rt].image:v.image[rt],Z[rt]=Nt(v,Z[rt]);const Qt=Z[0],Wt=p(Qt)||o,Ut=r.convert(v.format,v.colorSpace),Tt=r.convert(v.type),mt=T(v.internalFormat,Ut,Tt,v.colorSpace),Ot=o&&v.isVideoTexture!==!0,Zt=nt.__version===void 0||tt===!0;let ve=L(v,Qt,Wt);H(e.TEXTURE_CUBE_MAP,v,Wt);let Gt;if(Ct){Ot&&Zt&&n.texStorage2D(e.TEXTURE_CUBE_MAP,ve,mt,Qt.width,Qt.height);for(let rt=0;rt<6;rt++){Gt=Z[rt].mipmaps;for(let C=0;C<Gt.length;C++){const ct=Gt[C];v.format!==Wn?Ut!==null?Ot?n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+rt,C,0,0,ct.width,ct.height,Ut,ct.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+rt,C,mt,ct.width,ct.height,0,ct.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Ot?n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+rt,C,0,0,ct.width,ct.height,Ut,Tt,ct.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+rt,C,mt,ct.width,ct.height,0,Ut,Tt,ct.data)}}}else{Gt=v.mipmaps,Ot&&Zt&&(Gt.length>0&&ve++,n.texStorage2D(e.TEXTURE_CUBE_MAP,ve,mt,Z[0].width,Z[0].height));for(let rt=0;rt<6;rt++)if(kt){Ot?n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+rt,0,0,0,Z[rt].width,Z[rt].height,Ut,Tt,Z[rt].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+rt,0,mt,Z[rt].width,Z[rt].height,0,Ut,Tt,Z[rt].data);for(let C=0;C<Gt.length;C++){const lt=Gt[C].image[rt].image;Ot?n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+rt,C+1,0,0,lt.width,lt.height,Ut,Tt,lt.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+rt,C+1,mt,lt.width,lt.height,0,Ut,Tt,lt.data)}}else{Ot?n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+rt,0,0,0,Ut,Tt,Z[rt]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+rt,0,mt,Ut,Tt,Z[rt]);for(let C=0;C<Gt.length;C++){const ct=Gt[C];Ot?n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+rt,C+1,0,0,Ut,Tt,ct.image[rt]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+rt,C+1,mt,Ut,Tt,ct.image[rt])}}}A(v,Wt)&&E(e.TEXTURE_CUBE_MAP),nt.__version=J.version,v.onUpdate&&v.onUpdate(v)}M.__version=v.version}function st(M,v,O,tt,J,nt){const Mt=r.convert(O.format,O.colorSpace),ht=r.convert(O.type),pt=T(O.internalFormat,Mt,ht,O.colorSpace);if(!i.get(v).__hasExternalTextures){const kt=Math.max(1,v.width>>nt),Z=Math.max(1,v.height>>nt);J===e.TEXTURE_3D||J===e.TEXTURE_2D_ARRAY?n.texImage3D(J,nt,pt,kt,Z,v.depth,0,Mt,ht,null):n.texImage2D(J,nt,pt,kt,Z,0,Mt,ht,null)}n.bindFramebuffer(e.FRAMEBUFFER,M),ot(v)?c.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,tt,J,i.get(O).__webglTexture,0,Rt(v)):(J===e.TEXTURE_2D||J>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&J<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,tt,J,i.get(O).__webglTexture,nt),n.bindFramebuffer(e.FRAMEBUFFER,null)}function ut(M,v,O){if(e.bindRenderbuffer(e.RENDERBUFFER,M),v.depthBuffer&&!v.stencilBuffer){let tt=o===!0?e.DEPTH_COMPONENT24:e.DEPTH_COMPONENT16;if(O||ot(v)){const J=v.depthTexture;J&&J.isDepthTexture&&(J.type===Hi?tt=e.DEPTH_COMPONENT32F:J.type===Gi&&(tt=e.DEPTH_COMPONENT24));const nt=Rt(v);ot(v)?c.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,nt,tt,v.width,v.height):e.renderbufferStorageMultisample(e.RENDERBUFFER,nt,tt,v.width,v.height)}else e.renderbufferStorage(e.RENDERBUFFER,tt,v.width,v.height);e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,M)}else if(v.depthBuffer&&v.stencilBuffer){const tt=Rt(v);O&&ot(v)===!1?e.renderbufferStorageMultisample(e.RENDERBUFFER,tt,e.DEPTH24_STENCIL8,v.width,v.height):ot(v)?c.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,tt,e.DEPTH24_STENCIL8,v.width,v.height):e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_STENCIL,v.width,v.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_STENCIL_ATTACHMENT,e.RENDERBUFFER,M)}else{const tt=v.isWebGLMultipleRenderTargets===!0?v.texture:[v.texture];for(let J=0;J<tt.length;J++){const nt=tt[J],Mt=r.convert(nt.format,nt.colorSpace),ht=r.convert(nt.type),pt=T(nt.internalFormat,Mt,ht,nt.colorSpace),Ct=Rt(v);O&&ot(v)===!1?e.renderbufferStorageMultisample(e.RENDERBUFFER,Ct,pt,v.width,v.height):ot(v)?c.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,Ct,pt,v.width,v.height):e.renderbufferStorage(e.RENDERBUFFER,pt,v.width,v.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function At(M,v){if(v&&v.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(n.bindFramebuffer(e.FRAMEBUFFER,M),!(v.depthTexture&&v.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");(!i.get(v.depthTexture).__webglTexture||v.depthTexture.image.width!==v.width||v.depthTexture.image.height!==v.height)&&(v.depthTexture.image.width=v.width,v.depthTexture.image.height=v.height,v.depthTexture.needsUpdate=!0),k(v.depthTexture,0);const tt=i.get(v.depthTexture).__webglTexture,J=Rt(v);if(v.depthTexture.format===Ms)ot(v)?c.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,tt,0,J):e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,tt,0);else if(v.depthTexture.format===or)ot(v)?c.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,e.DEPTH_STENCIL_ATTACHMENT,e.TEXTURE_2D,tt,0,J):e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_STENCIL_ATTACHMENT,e.TEXTURE_2D,tt,0);else throw new Error("Unknown depthTexture format")}function _t(M){const v=i.get(M),O=M.isWebGLCubeRenderTarget===!0;if(M.depthTexture&&!v.__autoAllocateDepthBuffer){if(O)throw new Error("target.depthTexture not supported in Cube render targets");At(v.__webglFramebuffer,M)}else if(O){v.__webglDepthbuffer=[];for(let tt=0;tt<6;tt++)n.bindFramebuffer(e.FRAMEBUFFER,v.__webglFramebuffer[tt]),v.__webglDepthbuffer[tt]=e.createRenderbuffer(),ut(v.__webglDepthbuffer[tt],M,!1)}else n.bindFramebuffer(e.FRAMEBUFFER,v.__webglFramebuffer),v.__webglDepthbuffer=e.createRenderbuffer(),ut(v.__webglDepthbuffer,M,!1);n.bindFramebuffer(e.FRAMEBUFFER,null)}function Lt(M,v,O){const tt=i.get(M);v!==void 0&&st(tt.__webglFramebuffer,M,M.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),O!==void 0&&_t(M)}function U(M){const v=M.texture,O=i.get(M),tt=i.get(v);M.addEventListener("dispose",Y),M.isWebGLMultipleRenderTargets!==!0&&(tt.__webglTexture===void 0&&(tt.__webglTexture=e.createTexture()),tt.__version=v.version,a.memory.textures++);const J=M.isWebGLCubeRenderTarget===!0,nt=M.isWebGLMultipleRenderTargets===!0,Mt=p(M)||o;if(J){O.__webglFramebuffer=[];for(let ht=0;ht<6;ht++)if(o&&v.mipmaps&&v.mipmaps.length>0){O.__webglFramebuffer[ht]=[];for(let pt=0;pt<v.mipmaps.length;pt++)O.__webglFramebuffer[ht][pt]=e.createFramebuffer()}else O.__webglFramebuffer[ht]=e.createFramebuffer()}else{if(o&&v.mipmaps&&v.mipmaps.length>0){O.__webglFramebuffer=[];for(let ht=0;ht<v.mipmaps.length;ht++)O.__webglFramebuffer[ht]=e.createFramebuffer()}else O.__webglFramebuffer=e.createFramebuffer();if(nt)if(s.drawBuffers){const ht=M.texture;for(let pt=0,Ct=ht.length;pt<Ct;pt++){const kt=i.get(ht[pt]);kt.__webglTexture===void 0&&(kt.__webglTexture=e.createTexture(),a.memory.textures++)}}else console.warn("THREE.WebGLRenderer: WebGLMultipleRenderTargets can only be used with WebGL2 or WEBGL_draw_buffers extension.");if(o&&M.samples>0&&ot(M)===!1){const ht=nt?v:[v];O.__webglMultisampledFramebuffer=e.createFramebuffer(),O.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,O.__webglMultisampledFramebuffer);for(let pt=0;pt<ht.length;pt++){const Ct=ht[pt];O.__webglColorRenderbuffer[pt]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,O.__webglColorRenderbuffer[pt]);const kt=r.convert(Ct.format,Ct.colorSpace),Z=r.convert(Ct.type),Qt=T(Ct.internalFormat,kt,Z,Ct.colorSpace,M.isXRRenderTarget===!0),Wt=Rt(M);e.renderbufferStorageMultisample(e.RENDERBUFFER,Wt,Qt,M.width,M.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+pt,e.RENDERBUFFER,O.__webglColorRenderbuffer[pt])}e.bindRenderbuffer(e.RENDERBUFFER,null),M.depthBuffer&&(O.__webglDepthRenderbuffer=e.createRenderbuffer(),ut(O.__webglDepthRenderbuffer,M,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(J){n.bindTexture(e.TEXTURE_CUBE_MAP,tt.__webglTexture),H(e.TEXTURE_CUBE_MAP,v,Mt);for(let ht=0;ht<6;ht++)if(o&&v.mipmaps&&v.mipmaps.length>0)for(let pt=0;pt<v.mipmaps.length;pt++)st(O.__webglFramebuffer[ht][pt],M,v,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+ht,pt);else st(O.__webglFramebuffer[ht],M,v,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+ht,0);A(v,Mt)&&E(e.TEXTURE_CUBE_MAP),n.unbindTexture()}else if(nt){const ht=M.texture;for(let pt=0,Ct=ht.length;pt<Ct;pt++){const kt=ht[pt],Z=i.get(kt);n.bindTexture(e.TEXTURE_2D,Z.__webglTexture),H(e.TEXTURE_2D,kt,Mt),st(O.__webglFramebuffer,M,kt,e.COLOR_ATTACHMENT0+pt,e.TEXTURE_2D,0),A(kt,Mt)&&E(e.TEXTURE_2D)}n.unbindTexture()}else{let ht=e.TEXTURE_2D;if((M.isWebGL3DRenderTarget||M.isWebGLArrayRenderTarget)&&(o?ht=M.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY:console.error("THREE.WebGLTextures: THREE.Data3DTexture and THREE.DataArrayTexture only supported with WebGL2.")),n.bindTexture(ht,tt.__webglTexture),H(ht,v,Mt),o&&v.mipmaps&&v.mipmaps.length>0)for(let pt=0;pt<v.mipmaps.length;pt++)st(O.__webglFramebuffer[pt],M,v,e.COLOR_ATTACHMENT0,ht,pt);else st(O.__webglFramebuffer,M,v,e.COLOR_ATTACHMENT0,ht,0);A(v,Mt)&&E(ht),n.unbindTexture()}M.depthBuffer&&_t(M)}function fe(M){const v=p(M)||o,O=M.isWebGLMultipleRenderTargets===!0?M.texture:[M.texture];for(let tt=0,J=O.length;tt<J;tt++){const nt=O[tt];if(A(nt,v)){const Mt=M.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:e.TEXTURE_2D,ht=i.get(nt).__webglTexture;n.bindTexture(Mt,ht),E(Mt),n.unbindTexture()}}}function St(M){if(o&&M.samples>0&&ot(M)===!1){const v=M.isWebGLMultipleRenderTargets?M.texture:[M.texture],O=M.width,tt=M.height;let J=e.COLOR_BUFFER_BIT;const nt=[],Mt=M.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,ht=i.get(M),pt=M.isWebGLMultipleRenderTargets===!0;if(pt)for(let Ct=0;Ct<v.length;Ct++)n.bindFramebuffer(e.FRAMEBUFFER,ht.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+Ct,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,ht.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+Ct,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,ht.__webglMultisampledFramebuffer),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,ht.__webglFramebuffer);for(let Ct=0;Ct<v.length;Ct++){nt.push(e.COLOR_ATTACHMENT0+Ct),M.depthBuffer&&nt.push(Mt);const kt=ht.__ignoreDepthValues!==void 0?ht.__ignoreDepthValues:!1;if(kt===!1&&(M.depthBuffer&&(J|=e.DEPTH_BUFFER_BIT),M.stencilBuffer&&(J|=e.STENCIL_BUFFER_BIT)),pt&&e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,ht.__webglColorRenderbuffer[Ct]),kt===!0&&(e.invalidateFramebuffer(e.READ_FRAMEBUFFER,[Mt]),e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[Mt])),pt){const Z=i.get(v[Ct]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,Z,0)}e.blitFramebuffer(0,0,O,tt,0,0,O,tt,J,e.NEAREST),l&&e.invalidateFramebuffer(e.READ_FRAMEBUFFER,nt)}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),pt)for(let Ct=0;Ct<v.length;Ct++){n.bindFramebuffer(e.FRAMEBUFFER,ht.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+Ct,e.RENDERBUFFER,ht.__webglColorRenderbuffer[Ct]);const kt=i.get(v[Ct]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,ht.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+Ct,e.TEXTURE_2D,kt,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,ht.__webglMultisampledFramebuffer)}}function Rt(M){return Math.min(s.maxSamples,M.samples)}function ot(M){const v=i.get(M);return o&&M.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&v.__useRenderToTexture!==!1}function $t(M){const v=a.render.frame;h.get(M)!==v&&(h.set(M,v),M.update())}function Nt(M,v){const O=M.colorSpace,tt=M.format,J=M.type;return M.isCompressedTexture===!0||M.isVideoTexture===!0||M.format===dl||O!==Ci&&O!==Pn&&(te.getTransfer(O)===le?o===!1?t.has("EXT_sRGB")===!0&&tt===Wn?(M.format=dl,M.minFilter=Cn,M.generateMipmaps=!1):v=Wm.sRGBToLinear(v):(tt!==Wn||J!==qi)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",O)),v}this.allocateTextureUnit=R,this.resetTextureUnits=j,this.setTexture2D=k,this.setTexture2DArray=W,this.setTexture3D=G,this.setTextureCube=X,this.rebindTextures=Lt,this.setupRenderTarget=U,this.updateRenderTargetMipmap=fe,this.updateMultisampleRenderTarget=St,this.setupDepthRenderbuffer=_t,this.setupFrameBufferTexture=st,this.useMultisampledRTT=ot}function MM(e,t,n){const i=n.isWebGL2;function s(r,a=Pn){let o;const c=te.getTransfer(a);if(r===qi)return e.UNSIGNED_BYTE;if(r===Nm)return e.UNSIGNED_SHORT_4_4_4_4;if(r===Fm)return e.UNSIGNED_SHORT_5_5_5_1;if(r===e2)return e.BYTE;if(r===n2)return e.SHORT;if(r===vh)return e.UNSIGNED_SHORT;if(r===Im)return e.INT;if(r===Gi)return e.UNSIGNED_INT;if(r===Hi)return e.FLOAT;if(r===zr)return i?e.HALF_FLOAT:(o=t.get("OES_texture_half_float"),o!==null?o.HALF_FLOAT_OES:null);if(r===i2)return e.ALPHA;if(r===Wn)return e.RGBA;if(r===s2)return e.LUMINANCE;if(r===r2)return e.LUMINANCE_ALPHA;if(r===Ms)return e.DEPTH_COMPONENT;if(r===or)return e.DEPTH_STENCIL;if(r===dl)return o=t.get("EXT_sRGB"),o!==null?o.SRGB_ALPHA_EXT:null;if(r===a2)return e.RED;if(r===Om)return e.RED_INTEGER;if(r===o2)return e.RG;if(r===Bm)return e.RG_INTEGER;if(r===km)return e.RGBA_INTEGER;if(r===sc||r===rc||r===ac||r===oc)if(c===le)if(o=t.get("WEBGL_compressed_texture_s3tc_srgb"),o!==null){if(r===sc)return o.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(r===rc)return o.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(r===ac)return o.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(r===oc)return o.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(o=t.get("WEBGL_compressed_texture_s3tc"),o!==null){if(r===sc)return o.COMPRESSED_RGB_S3TC_DXT1_EXT;if(r===rc)return o.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(r===ac)return o.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(r===oc)return o.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(r===ju||r===Ku||r===$u||r===Zu)if(o=t.get("WEBGL_compressed_texture_pvrtc"),o!==null){if(r===ju)return o.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(r===Ku)return o.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(r===$u)return o.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(r===Zu)return o.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(r===zm)return o=t.get("WEBGL_compressed_texture_etc1"),o!==null?o.COMPRESSED_RGB_ETC1_WEBGL:null;if(r===Ju||r===Qu)if(o=t.get("WEBGL_compressed_texture_etc"),o!==null){if(r===Ju)return c===le?o.COMPRESSED_SRGB8_ETC2:o.COMPRESSED_RGB8_ETC2;if(r===Qu)return c===le?o.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:o.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(r===td||r===ed||r===nd||r===id||r===sd||r===rd||r===ad||r===od||r===cd||r===ld||r===hd||r===ud||r===dd||r===fd)if(o=t.get("WEBGL_compressed_texture_astc"),o!==null){if(r===td)return c===le?o.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:o.COMPRESSED_RGBA_ASTC_4x4_KHR;if(r===ed)return c===le?o.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:o.COMPRESSED_RGBA_ASTC_5x4_KHR;if(r===nd)return c===le?o.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:o.COMPRESSED_RGBA_ASTC_5x5_KHR;if(r===id)return c===le?o.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:o.COMPRESSED_RGBA_ASTC_6x5_KHR;if(r===sd)return c===le?o.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:o.COMPRESSED_RGBA_ASTC_6x6_KHR;if(r===rd)return c===le?o.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:o.COMPRESSED_RGBA_ASTC_8x5_KHR;if(r===ad)return c===le?o.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:o.COMPRESSED_RGBA_ASTC_8x6_KHR;if(r===od)return c===le?o.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:o.COMPRESSED_RGBA_ASTC_8x8_KHR;if(r===cd)return c===le?o.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:o.COMPRESSED_RGBA_ASTC_10x5_KHR;if(r===ld)return c===le?o.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:o.COMPRESSED_RGBA_ASTC_10x6_KHR;if(r===hd)return c===le?o.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:o.COMPRESSED_RGBA_ASTC_10x8_KHR;if(r===ud)return c===le?o.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:o.COMPRESSED_RGBA_ASTC_10x10_KHR;if(r===dd)return c===le?o.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:o.COMPRESSED_RGBA_ASTC_12x10_KHR;if(r===fd)return c===le?o.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:o.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(r===cc||r===pd||r===md)if(o=t.get("EXT_texture_compression_bptc"),o!==null){if(r===cc)return c===le?o.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:o.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(r===pd)return o.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(r===md)return o.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(r===c2||r===gd||r===_d||r===vd)if(o=t.get("EXT_texture_compression_rgtc"),o!==null){if(r===cc)return o.COMPRESSED_RED_RGTC1_EXT;if(r===gd)return o.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(r===_d)return o.COMPRESSED_RED_GREEN_RGTC2_EXT;if(r===vd)return o.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return r===Ss?i?e.UNSIGNED_INT_24_8:(o=t.get("WEBGL_depth_texture"),o!==null?o.UNSIGNED_INT_24_8_WEBGL:null):e[r]!==void 0?e[r]:null}return{convert:s}}class EM extends Ln{constructor(t=[]){super(),this.isArrayCamera=!0,this.cameras=t}}class Ia extends on{constructor(){super(),this.isGroup=!0,this.type="Group"}}const yM={type:"move"};class Ic{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Ia,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Ia,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new N,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new N),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Ia,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new N,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new N),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){const n=this._hand;if(n)for(const i of t.hand.values())this._getHandJoint(n,i)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,n,i){let s=null,r=null,a=null;const o=this._targetRay,c=this._grip,l=this._hand;if(t&&n.session.visibilityState!=="visible-blurred"){if(l&&t.hand){a=!0;for(const _ of t.hand.values()){const p=n.getJointPose(_,i),u=this._getHandJoint(l,_);p!==null&&(u.matrix.fromArray(p.transform.matrix),u.matrix.decompose(u.position,u.rotation,u.scale),u.matrixWorldNeedsUpdate=!0,u.jointRadius=p.radius),u.visible=p!==null}const h=l.joints["index-finger-tip"],d=l.joints["thumb-tip"],f=h.position.distanceTo(d.position),m=.02,g=.005;l.inputState.pinching&&f>m+g?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!l.inputState.pinching&&f<=m-g&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else c!==null&&t.gripSpace&&(r=n.getPose(t.gripSpace,i),r!==null&&(c.matrix.fromArray(r.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,r.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(r.linearVelocity)):c.hasLinearVelocity=!1,r.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(r.angularVelocity)):c.hasAngularVelocity=!1));o!==null&&(s=n.getPose(t.targetRaySpace,i),s===null&&r!==null&&(s=r),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.rotation,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(yM)))}return o!==null&&(o.visible=s!==null),c!==null&&(c.visible=r!==null),l!==null&&(l.visible=a!==null),this}_getHandJoint(t,n){if(t.joints[n.jointName]===void 0){const i=new Ia;i.matrixAutoUpdate=!1,i.visible=!1,t.joints[n.jointName]=i,t.add(i)}return t.joints[n.jointName]}}class TM extends gr{constructor(t,n){super();const i=this;let s=null,r=1,a=null,o="local-floor",c=1,l=null,h=null,d=null,f=null,m=null,g=null;const _=n.getContextAttributes();let p=null,u=null;const A=[],E=[],T=new ne;let L=null;const w=new Ln;w.layers.enable(1),w.viewport=new He;const b=new Ln;b.layers.enable(2),b.viewport=new He;const Y=[w,b],x=new EM;x.layers.enable(1),x.layers.enable(2);let y=null,I=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(H){let K=A[H];return K===void 0&&(K=new Ic,A[H]=K),K.getTargetRaySpace()},this.getControllerGrip=function(H){let K=A[H];return K===void 0&&(K=new Ic,A[H]=K),K.getGripSpace()},this.getHand=function(H){let K=A[H];return K===void 0&&(K=new Ic,A[H]=K),K.getHandSpace()};function z(H){const K=E.indexOf(H.inputSource);if(K===-1)return;const Q=A[K];Q!==void 0&&(Q.update(H.inputSource,H.frame,l||a),Q.dispatchEvent({type:H.type,data:H.inputSource}))}function j(){s.removeEventListener("select",z),s.removeEventListener("selectstart",z),s.removeEventListener("selectend",z),s.removeEventListener("squeeze",z),s.removeEventListener("squeezestart",z),s.removeEventListener("squeezeend",z),s.removeEventListener("end",j),s.removeEventListener("inputsourceschange",R);for(let H=0;H<A.length;H++){const K=E[H];K!==null&&(E[H]=null,A[H].disconnect(K))}y=null,I=null,t.setRenderTarget(p),m=null,f=null,d=null,s=null,u=null,it.stop(),i.isPresenting=!1,t.setPixelRatio(L),t.setSize(T.width,T.height,!1),i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(H){r=H,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(H){o=H,i.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||a},this.setReferenceSpace=function(H){l=H},this.getBaseLayer=function(){return f!==null?f:m},this.getBinding=function(){return d},this.getFrame=function(){return g},this.getSession=function(){return s},this.setSession=async function(H){if(s=H,s!==null){if(p=t.getRenderTarget(),s.addEventListener("select",z),s.addEventListener("selectstart",z),s.addEventListener("selectend",z),s.addEventListener("squeeze",z),s.addEventListener("squeezestart",z),s.addEventListener("squeezeend",z),s.addEventListener("end",j),s.addEventListener("inputsourceschange",R),_.xrCompatible!==!0&&await n.makeXRCompatible(),L=t.getPixelRatio(),t.getSize(T),s.renderState.layers===void 0||t.capabilities.isWebGL2===!1){const K={antialias:s.renderState.layers===void 0?_.antialias:!0,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:r};m=new XRWebGLLayer(s,n,K),s.updateRenderState({baseLayer:m}),t.setPixelRatio(1),t.setSize(m.framebufferWidth,m.framebufferHeight,!1),u=new bs(m.framebufferWidth,m.framebufferHeight,{format:Wn,type:qi,colorSpace:t.outputColorSpace,stencilBuffer:_.stencil})}else{let K=null,Q=null,et=null;_.depth&&(et=_.stencil?n.DEPTH24_STENCIL8:n.DEPTH_COMPONENT24,K=_.stencil?or:Ms,Q=_.stencil?Ss:Gi);const st={colorFormat:n.RGBA8,depthFormat:et,scaleFactor:r};d=new XRWebGLBinding(s,n),f=d.createProjectionLayer(st),s.updateRenderState({layers:[f]}),t.setPixelRatio(1),t.setSize(f.textureWidth,f.textureHeight,!1),u=new bs(f.textureWidth,f.textureHeight,{format:Wn,type:qi,depthTexture:new sg(f.textureWidth,f.textureHeight,Q,void 0,void 0,void 0,void 0,void 0,void 0,K),stencilBuffer:_.stencil,colorSpace:t.outputColorSpace,samples:_.antialias?4:0});const ut=t.properties.get(u);ut.__ignoreDepthValues=f.ignoreDepthValues}u.isXRRenderTarget=!0,this.setFoveation(c),l=null,a=await s.requestReferenceSpace(o),it.setContext(s),it.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode};function R(H){for(let K=0;K<H.removed.length;K++){const Q=H.removed[K],et=E.indexOf(Q);et>=0&&(E[et]=null,A[et].disconnect(Q))}for(let K=0;K<H.added.length;K++){const Q=H.added[K];let et=E.indexOf(Q);if(et===-1){for(let ut=0;ut<A.length;ut++)if(ut>=E.length){E.push(Q),et=ut;break}else if(E[ut]===null){E[ut]=Q,et=ut;break}if(et===-1)break}const st=A[et];st&&st.connect(Q)}}const D=new N,k=new N;function W(H,K,Q){D.setFromMatrixPosition(K.matrixWorld),k.setFromMatrixPosition(Q.matrixWorld);const et=D.distanceTo(k),st=K.projectionMatrix.elements,ut=Q.projectionMatrix.elements,At=st[14]/(st[10]-1),_t=st[14]/(st[10]+1),Lt=(st[9]+1)/st[5],U=(st[9]-1)/st[5],fe=(st[8]-1)/st[0],St=(ut[8]+1)/ut[0],Rt=At*fe,ot=At*St,$t=et/(-fe+St),Nt=$t*-fe;K.matrixWorld.decompose(H.position,H.quaternion,H.scale),H.translateX(Nt),H.translateZ($t),H.matrixWorld.compose(H.position,H.quaternion,H.scale),H.matrixWorldInverse.copy(H.matrixWorld).invert();const M=At+$t,v=_t+$t,O=Rt-Nt,tt=ot+(et-Nt),J=Lt*_t/v*M,nt=U*_t/v*M;H.projectionMatrix.makePerspective(O,tt,J,nt,M,v),H.projectionMatrixInverse.copy(H.projectionMatrix).invert()}function G(H,K){K===null?H.matrixWorld.copy(H.matrix):H.matrixWorld.multiplyMatrices(K.matrixWorld,H.matrix),H.matrixWorldInverse.copy(H.matrixWorld).invert()}this.updateCamera=function(H){if(s===null)return;x.near=b.near=w.near=H.near,x.far=b.far=w.far=H.far,(y!==x.near||I!==x.far)&&(s.updateRenderState({depthNear:x.near,depthFar:x.far}),y=x.near,I=x.far);const K=H.parent,Q=x.cameras;G(x,K);for(let et=0;et<Q.length;et++)G(Q[et],K);Q.length===2?W(x,w,b):x.projectionMatrix.copy(w.projectionMatrix),X(H,x,K)};function X(H,K,Q){Q===null?H.matrix.copy(K.matrixWorld):(H.matrix.copy(Q.matrixWorld),H.matrix.invert(),H.matrix.multiply(K.matrixWorld)),H.matrix.decompose(H.position,H.quaternion,H.scale),H.updateMatrixWorld(!0),H.projectionMatrix.copy(K.projectionMatrix),H.projectionMatrixInverse.copy(K.projectionMatrixInverse),H.isPerspectiveCamera&&(H.fov=fl*2*Math.atan(1/H.projectionMatrix.elements[5]),H.zoom=1)}this.getCamera=function(){return x},this.getFoveation=function(){if(!(f===null&&m===null))return c},this.setFoveation=function(H){c=H,f!==null&&(f.fixedFoveation=H),m!==null&&m.fixedFoveation!==void 0&&(m.fixedFoveation=H)};let q=null;function $(H,K){if(h=K.getViewerPose(l||a),g=K,h!==null){const Q=h.views;m!==null&&(t.setRenderTargetFramebuffer(u,m.framebuffer),t.setRenderTarget(u));let et=!1;Q.length!==x.cameras.length&&(x.cameras.length=0,et=!0);for(let st=0;st<Q.length;st++){const ut=Q[st];let At=null;if(m!==null)At=m.getViewport(ut);else{const Lt=d.getViewSubImage(f,ut);At=Lt.viewport,st===0&&(t.setRenderTargetTextures(u,Lt.colorTexture,f.ignoreDepthValues?void 0:Lt.depthStencilTexture),t.setRenderTarget(u))}let _t=Y[st];_t===void 0&&(_t=new Ln,_t.layers.enable(st),_t.viewport=new He,Y[st]=_t),_t.matrix.fromArray(ut.transform.matrix),_t.matrix.decompose(_t.position,_t.quaternion,_t.scale),_t.projectionMatrix.fromArray(ut.projectionMatrix),_t.projectionMatrixInverse.copy(_t.projectionMatrix).invert(),_t.viewport.set(At.x,At.y,At.width,At.height),st===0&&(x.matrix.copy(_t.matrix),x.matrix.decompose(x.position,x.quaternion,x.scale)),et===!0&&x.cameras.push(_t)}}for(let Q=0;Q<A.length;Q++){const et=E[Q],st=A[Q];et!==null&&st!==void 0&&st.update(et,K,l||a)}q&&q(H,K),K.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:K}),g=null}const it=new ig;it.setAnimationLoop($),this.setAnimationLoop=function(H){q=H},this.dispose=function(){}}}function AM(e,t){function n(p,u){p.matrixAutoUpdate===!0&&p.updateMatrix(),u.value.copy(p.matrix)}function i(p,u){u.color.getRGB(p.fogColor.value,Qm(e)),u.isFog?(p.fogNear.value=u.near,p.fogFar.value=u.far):u.isFogExp2&&(p.fogDensity.value=u.density)}function s(p,u,A,E,T){u.isMeshBasicMaterial||u.isMeshLambertMaterial?r(p,u):u.isMeshToonMaterial?(r(p,u),d(p,u)):u.isMeshPhongMaterial?(r(p,u),h(p,u)):u.isMeshStandardMaterial?(r(p,u),f(p,u),u.isMeshPhysicalMaterial&&m(p,u,T)):u.isMeshMatcapMaterial?(r(p,u),g(p,u)):u.isMeshDepthMaterial?r(p,u):u.isMeshDistanceMaterial?(r(p,u),_(p,u)):u.isMeshNormalMaterial?r(p,u):u.isLineBasicMaterial?(a(p,u),u.isLineDashedMaterial&&o(p,u)):u.isPointsMaterial?c(p,u,A,E):u.isSpriteMaterial?l(p,u):u.isShadowMaterial?(p.color.value.copy(u.color),p.opacity.value=u.opacity):u.isShaderMaterial&&(u.uniformsNeedUpdate=!1)}function r(p,u){p.opacity.value=u.opacity,u.color&&p.diffuse.value.copy(u.color),u.emissive&&p.emissive.value.copy(u.emissive).multiplyScalar(u.emissiveIntensity),u.map&&(p.map.value=u.map,n(u.map,p.mapTransform)),u.alphaMap&&(p.alphaMap.value=u.alphaMap,n(u.alphaMap,p.alphaMapTransform)),u.bumpMap&&(p.bumpMap.value=u.bumpMap,n(u.bumpMap,p.bumpMapTransform),p.bumpScale.value=u.bumpScale,u.side===an&&(p.bumpScale.value*=-1)),u.normalMap&&(p.normalMap.value=u.normalMap,n(u.normalMap,p.normalMapTransform),p.normalScale.value.copy(u.normalScale),u.side===an&&p.normalScale.value.negate()),u.displacementMap&&(p.displacementMap.value=u.displacementMap,n(u.displacementMap,p.displacementMapTransform),p.displacementScale.value=u.displacementScale,p.displacementBias.value=u.displacementBias),u.emissiveMap&&(p.emissiveMap.value=u.emissiveMap,n(u.emissiveMap,p.emissiveMapTransform)),u.specularMap&&(p.specularMap.value=u.specularMap,n(u.specularMap,p.specularMapTransform)),u.alphaTest>0&&(p.alphaTest.value=u.alphaTest);const A=t.get(u).envMap;if(A&&(p.envMap.value=A,p.flipEnvMap.value=A.isCubeTexture&&A.isRenderTargetTexture===!1?-1:1,p.reflectivity.value=u.reflectivity,p.ior.value=u.ior,p.refractionRatio.value=u.refractionRatio),u.lightMap){p.lightMap.value=u.lightMap;const E=e._useLegacyLights===!0?Math.PI:1;p.lightMapIntensity.value=u.lightMapIntensity*E,n(u.lightMap,p.lightMapTransform)}u.aoMap&&(p.aoMap.value=u.aoMap,p.aoMapIntensity.value=u.aoMapIntensity,n(u.aoMap,p.aoMapTransform))}function a(p,u){p.diffuse.value.copy(u.color),p.opacity.value=u.opacity,u.map&&(p.map.value=u.map,n(u.map,p.mapTransform))}function o(p,u){p.dashSize.value=u.dashSize,p.totalSize.value=u.dashSize+u.gapSize,p.scale.value=u.scale}function c(p,u,A,E){p.diffuse.value.copy(u.color),p.opacity.value=u.opacity,p.size.value=u.size*A,p.scale.value=E*.5,u.map&&(p.map.value=u.map,n(u.map,p.uvTransform)),u.alphaMap&&(p.alphaMap.value=u.alphaMap,n(u.alphaMap,p.alphaMapTransform)),u.alphaTest>0&&(p.alphaTest.value=u.alphaTest)}function l(p,u){p.diffuse.value.copy(u.color),p.opacity.value=u.opacity,p.rotation.value=u.rotation,u.map&&(p.map.value=u.map,n(u.map,p.mapTransform)),u.alphaMap&&(p.alphaMap.value=u.alphaMap,n(u.alphaMap,p.alphaMapTransform)),u.alphaTest>0&&(p.alphaTest.value=u.alphaTest)}function h(p,u){p.specular.value.copy(u.specular),p.shininess.value=Math.max(u.shininess,1e-4)}function d(p,u){u.gradientMap&&(p.gradientMap.value=u.gradientMap)}function f(p,u){p.metalness.value=u.metalness,u.metalnessMap&&(p.metalnessMap.value=u.metalnessMap,n(u.metalnessMap,p.metalnessMapTransform)),p.roughness.value=u.roughness,u.roughnessMap&&(p.roughnessMap.value=u.roughnessMap,n(u.roughnessMap,p.roughnessMapTransform)),t.get(u).envMap&&(p.envMapIntensity.value=u.envMapIntensity)}function m(p,u,A){p.ior.value=u.ior,u.sheen>0&&(p.sheenColor.value.copy(u.sheenColor).multiplyScalar(u.sheen),p.sheenRoughness.value=u.sheenRoughness,u.sheenColorMap&&(p.sheenColorMap.value=u.sheenColorMap,n(u.sheenColorMap,p.sheenColorMapTransform)),u.sheenRoughnessMap&&(p.sheenRoughnessMap.value=u.sheenRoughnessMap,n(u.sheenRoughnessMap,p.sheenRoughnessMapTransform))),u.clearcoat>0&&(p.clearcoat.value=u.clearcoat,p.clearcoatRoughness.value=u.clearcoatRoughness,u.clearcoatMap&&(p.clearcoatMap.value=u.clearcoatMap,n(u.clearcoatMap,p.clearcoatMapTransform)),u.clearcoatRoughnessMap&&(p.clearcoatRoughnessMap.value=u.clearcoatRoughnessMap,n(u.clearcoatRoughnessMap,p.clearcoatRoughnessMapTransform)),u.clearcoatNormalMap&&(p.clearcoatNormalMap.value=u.clearcoatNormalMap,n(u.clearcoatNormalMap,p.clearcoatNormalMapTransform),p.clearcoatNormalScale.value.copy(u.clearcoatNormalScale),u.side===an&&p.clearcoatNormalScale.value.negate())),u.iridescence>0&&(p.iridescence.value=u.iridescence,p.iridescenceIOR.value=u.iridescenceIOR,p.iridescenceThicknessMinimum.value=u.iridescenceThicknessRange[0],p.iridescenceThicknessMaximum.value=u.iridescenceThicknessRange[1],u.iridescenceMap&&(p.iridescenceMap.value=u.iridescenceMap,n(u.iridescenceMap,p.iridescenceMapTransform)),u.iridescenceThicknessMap&&(p.iridescenceThicknessMap.value=u.iridescenceThicknessMap,n(u.iridescenceThicknessMap,p.iridescenceThicknessMapTransform))),u.transmission>0&&(p.transmission.value=u.transmission,p.transmissionSamplerMap.value=A.texture,p.transmissionSamplerSize.value.set(A.width,A.height),u.transmissionMap&&(p.transmissionMap.value=u.transmissionMap,n(u.transmissionMap,p.transmissionMapTransform)),p.thickness.value=u.thickness,u.thicknessMap&&(p.thicknessMap.value=u.thicknessMap,n(u.thicknessMap,p.thicknessMapTransform)),p.attenuationDistance.value=u.attenuationDistance,p.attenuationColor.value.copy(u.attenuationColor)),u.anisotropy>0&&(p.anisotropyVector.value.set(u.anisotropy*Math.cos(u.anisotropyRotation),u.anisotropy*Math.sin(u.anisotropyRotation)),u.anisotropyMap&&(p.anisotropyMap.value=u.anisotropyMap,n(u.anisotropyMap,p.anisotropyMapTransform))),p.specularIntensity.value=u.specularIntensity,p.specularColor.value.copy(u.specularColor),u.specularColorMap&&(p.specularColorMap.value=u.specularColorMap,n(u.specularColorMap,p.specularColorMapTransform)),u.specularIntensityMap&&(p.specularIntensityMap.value=u.specularIntensityMap,n(u.specularIntensityMap,p.specularIntensityMapTransform))}function g(p,u){u.matcap&&(p.matcap.value=u.matcap)}function _(p,u){const A=t.get(u).light;p.referencePosition.value.setFromMatrixPosition(A.matrixWorld),p.nearDistance.value=A.shadow.camera.near,p.farDistance.value=A.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:s}}function bM(e,t,n,i){let s={},r={},a=[];const o=n.isWebGL2?e.getParameter(e.MAX_UNIFORM_BUFFER_BINDINGS):0;function c(A,E){const T=E.program;i.uniformBlockBinding(A,T)}function l(A,E){let T=s[A.id];T===void 0&&(g(A),T=h(A),s[A.id]=T,A.addEventListener("dispose",p));const L=E.program;i.updateUBOMapping(A,L);const w=t.render.frame;r[A.id]!==w&&(f(A),r[A.id]=w)}function h(A){const E=d();A.__bindingPointIndex=E;const T=e.createBuffer(),L=A.__size,w=A.usage;return e.bindBuffer(e.UNIFORM_BUFFER,T),e.bufferData(e.UNIFORM_BUFFER,L,w),e.bindBuffer(e.UNIFORM_BUFFER,null),e.bindBufferBase(e.UNIFORM_BUFFER,E,T),T}function d(){for(let A=0;A<o;A++)if(a.indexOf(A)===-1)return a.push(A),A;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function f(A){const E=s[A.id],T=A.uniforms,L=A.__cache;e.bindBuffer(e.UNIFORM_BUFFER,E);for(let w=0,b=T.length;w<b;w++){const Y=Array.isArray(T[w])?T[w]:[T[w]];for(let x=0,y=Y.length;x<y;x++){const I=Y[x];if(m(I,w,x,L)===!0){const z=I.__offset,j=Array.isArray(I.value)?I.value:[I.value];let R=0;for(let D=0;D<j.length;D++){const k=j[D],W=_(k);typeof k=="number"||typeof k=="boolean"?(I.__data[0]=k,e.bufferSubData(e.UNIFORM_BUFFER,z+R,I.__data)):k.isMatrix3?(I.__data[0]=k.elements[0],I.__data[1]=k.elements[1],I.__data[2]=k.elements[2],I.__data[3]=0,I.__data[4]=k.elements[3],I.__data[5]=k.elements[4],I.__data[6]=k.elements[5],I.__data[7]=0,I.__data[8]=k.elements[6],I.__data[9]=k.elements[7],I.__data[10]=k.elements[8],I.__data[11]=0):(k.toArray(I.__data,R),R+=W.storage/Float32Array.BYTES_PER_ELEMENT)}e.bufferSubData(e.UNIFORM_BUFFER,z,I.__data)}}}e.bindBuffer(e.UNIFORM_BUFFER,null)}function m(A,E,T,L){const w=A.value,b=E+"_"+T;if(L[b]===void 0)return typeof w=="number"||typeof w=="boolean"?L[b]=w:L[b]=w.clone(),!0;{const Y=L[b];if(typeof w=="number"||typeof w=="boolean"){if(Y!==w)return L[b]=w,!0}else if(Y.equals(w)===!1)return Y.copy(w),!0}return!1}function g(A){const E=A.uniforms;let T=0;const L=16;for(let b=0,Y=E.length;b<Y;b++){const x=Array.isArray(E[b])?E[b]:[E[b]];for(let y=0,I=x.length;y<I;y++){const z=x[y],j=Array.isArray(z.value)?z.value:[z.value];for(let R=0,D=j.length;R<D;R++){const k=j[R],W=_(k),G=T%L;G!==0&&L-G<W.boundary&&(T+=L-G),z.__data=new Float32Array(W.storage/Float32Array.BYTES_PER_ELEMENT),z.__offset=T,T+=W.storage}}}const w=T%L;return w>0&&(T+=L-w),A.__size=T,A.__cache={},this}function _(A){const E={boundary:0,storage:0};return typeof A=="number"||typeof A=="boolean"?(E.boundary=4,E.storage=4):A.isVector2?(E.boundary=8,E.storage=8):A.isVector3||A.isColor?(E.boundary=16,E.storage=12):A.isVector4?(E.boundary=16,E.storage=16):A.isMatrix3?(E.boundary=48,E.storage=48):A.isMatrix4?(E.boundary=64,E.storage=64):A.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",A),E}function p(A){const E=A.target;E.removeEventListener("dispose",p);const T=a.indexOf(E.__bindingPointIndex);a.splice(T,1),e.deleteBuffer(s[E.id]),delete s[E.id],delete r[E.id]}function u(){for(const A in s)e.deleteBuffer(s[A]);a=[],s={},r={}}return{bind:c,update:l,dispose:u}}class hg{constructor(t={}){const{canvas:n=M2(),context:i=null,depth:s=!0,stencil:r=!0,alpha:a=!1,antialias:o=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:d=!1}=t;this.isWebGLRenderer=!0;let f;i!==null?f=i.getContextAttributes().alpha:f=a;const m=new Uint32Array(4),g=new Int32Array(4);let _=null,p=null;const u=[],A=[];this.domElement=n,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=Ge,this._useLegacyLights=!1,this.toneMapping=Xi,this.toneMappingExposure=1;const E=this;let T=!1,L=0,w=0,b=null,Y=-1,x=null;const y=new He,I=new He;let z=null;const j=new Jt(0);let R=0,D=n.width,k=n.height,W=1,G=null,X=null;const q=new He(0,0,D,k),$=new He(0,0,D,k);let it=!1;const H=new ng;let K=!1,Q=!1,et=null;const st=new ke,ut=new ne,At=new N,_t={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};function Lt(){return b===null?W:1}let U=i;function fe(S,P){for(let B=0;B<S.length;B++){const V=S[B],F=n.getContext(V,P);if(F!==null)return F}return null}try{const S={alpha:!0,depth:s,stencil:r,antialias:o,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:h,failIfMajorPerformanceCaveat:d};if("setAttribute"in n&&n.setAttribute("data-engine",`three.js r${_h}`),n.addEventListener("webglcontextlost",rt,!1),n.addEventListener("webglcontextrestored",C,!1),n.addEventListener("webglcontextcreationerror",ct,!1),U===null){const P=["webgl2","webgl","experimental-webgl"];if(E.isWebGL1Renderer===!0&&P.shift(),U=fe(P,S),U===null)throw fe(P)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}typeof WebGLRenderingContext<"u"&&U instanceof WebGLRenderingContext&&console.warn("THREE.WebGLRenderer: WebGL 1 support was deprecated in r153 and will be removed in r163."),U.getShaderPrecisionFormat===void 0&&(U.getShaderPrecisionFormat=function(){return{rangeMin:1,rangeMax:1,precision:1}})}catch(S){throw console.error("THREE.WebGLRenderer: "+S.message),S}let St,Rt,ot,$t,Nt,M,v,O,tt,J,nt,Mt,ht,pt,Ct,kt,Z,Qt,Wt,Ut,Tt,mt,Ot,Zt;function ve(){St=new Fx(U),Rt=new Cx(U,St,t),St.init(Rt),mt=new MM(U,St,Rt),ot=new xM(U,St,Rt),$t=new kx(U),Nt=new rM,M=new SM(U,St,ot,Nt,Rt,mt,$t),v=new Px(E),O=new Nx(E),tt=new q2(U,Rt),Ot=new wx(U,St,tt,Rt),J=new Ox(U,tt,$t,Ot),nt=new Vx(U,J,tt,$t),Wt=new Hx(U,Rt,M),kt=new Lx(Nt),Mt=new sM(E,v,O,St,Rt,Ot,kt),ht=new AM(E,Nt),pt=new oM,Ct=new fM(St,Rt),Qt=new bx(E,v,O,ot,nt,f,c),Z=new vM(E,nt,Rt),Zt=new bM(U,$t,Rt,ot),Ut=new Rx(U,St,$t,Rt),Tt=new Bx(U,St,$t,Rt),$t.programs=Mt.programs,E.capabilities=Rt,E.extensions=St,E.properties=Nt,E.renderLists=pt,E.shadowMap=Z,E.state=ot,E.info=$t}ve();const Gt=new TM(E,U);this.xr=Gt,this.getContext=function(){return U},this.getContextAttributes=function(){return U.getContextAttributes()},this.forceContextLoss=function(){const S=St.get("WEBGL_lose_context");S&&S.loseContext()},this.forceContextRestore=function(){const S=St.get("WEBGL_lose_context");S&&S.restoreContext()},this.getPixelRatio=function(){return W},this.setPixelRatio=function(S){S!==void 0&&(W=S,this.setSize(D,k,!1))},this.getSize=function(S){return S.set(D,k)},this.setSize=function(S,P,B=!0){if(Gt.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}D=S,k=P,n.width=Math.floor(S*W),n.height=Math.floor(P*W),B===!0&&(n.style.width=S+"px",n.style.height=P+"px"),this.setViewport(0,0,S,P)},this.getDrawingBufferSize=function(S){return S.set(D*W,k*W).floor()},this.setDrawingBufferSize=function(S,P,B){D=S,k=P,W=B,n.width=Math.floor(S*B),n.height=Math.floor(P*B),this.setViewport(0,0,S,P)},this.getCurrentViewport=function(S){return S.copy(y)},this.getViewport=function(S){return S.copy(q)},this.setViewport=function(S,P,B,V){S.isVector4?q.set(S.x,S.y,S.z,S.w):q.set(S,P,B,V),ot.viewport(y.copy(q).multiplyScalar(W).floor())},this.getScissor=function(S){return S.copy($)},this.setScissor=function(S,P,B,V){S.isVector4?$.set(S.x,S.y,S.z,S.w):$.set(S,P,B,V),ot.scissor(I.copy($).multiplyScalar(W).floor())},this.getScissorTest=function(){return it},this.setScissorTest=function(S){ot.setScissorTest(it=S)},this.setOpaqueSort=function(S){G=S},this.setTransparentSort=function(S){X=S},this.getClearColor=function(S){return S.copy(Qt.getClearColor())},this.setClearColor=function(){Qt.setClearColor.apply(Qt,arguments)},this.getClearAlpha=function(){return Qt.getClearAlpha()},this.setClearAlpha=function(){Qt.setClearAlpha.apply(Qt,arguments)},this.clear=function(S=!0,P=!0,B=!0){let V=0;if(S){let F=!1;if(b!==null){const dt=b.texture.format;F=dt===km||dt===Bm||dt===Om}if(F){const dt=b.texture.type,Et=dt===qi||dt===Gi||dt===vh||dt===Ss||dt===Nm||dt===Fm,wt=Qt.getClearColor(),Dt=Qt.getClearAlpha(),zt=wt.r,It=wt.g,Ft=wt.b;Et?(m[0]=zt,m[1]=It,m[2]=Ft,m[3]=Dt,U.clearBufferuiv(U.COLOR,0,m)):(g[0]=zt,g[1]=It,g[2]=Ft,g[3]=Dt,U.clearBufferiv(U.COLOR,0,g))}else V|=U.COLOR_BUFFER_BIT}P&&(V|=U.DEPTH_BUFFER_BIT),B&&(V|=U.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),U.clear(V)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){n.removeEventListener("webglcontextlost",rt,!1),n.removeEventListener("webglcontextrestored",C,!1),n.removeEventListener("webglcontextcreationerror",ct,!1),pt.dispose(),Ct.dispose(),Nt.dispose(),v.dispose(),O.dispose(),nt.dispose(),Ot.dispose(),Zt.dispose(),Mt.dispose(),Gt.dispose(),Gt.removeEventListener("sessionstart",Ke),Gt.removeEventListener("sessionend",ae),et&&(et.dispose(),et=null),$e.stop()};function rt(S){S.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),T=!0}function C(){console.log("THREE.WebGLRenderer: Context Restored."),T=!1;const S=$t.autoReset,P=Z.enabled,B=Z.autoUpdate,V=Z.needsUpdate,F=Z.type;ve(),$t.autoReset=S,Z.enabled=P,Z.autoUpdate=B,Z.needsUpdate=V,Z.type=F}function ct(S){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",S.statusMessage)}function lt(S){const P=S.target;P.removeEventListener("dispose",lt),Pt(P)}function Pt(S){bt(S),Nt.remove(S)}function bt(S){const P=Nt.get(S).programs;P!==void 0&&(P.forEach(function(B){Mt.releaseProgram(B)}),S.isShaderMaterial&&Mt.releaseShaderCache(S))}this.renderBufferDirect=function(S,P,B,V,F,dt){P===null&&(P=_t);const Et=F.isMesh&&F.matrixWorld.determinant()<0,wt=pg(S,P,B,V,F);ot.setMaterial(V,Et);let Dt=B.index,zt=1;if(V.wireframe===!0){if(Dt=J.getWireframeAttribute(B),Dt===void 0)return;zt=2}const It=B.drawRange,Ft=B.attributes.position;let Te=It.start*zt,un=(It.start+It.count)*zt;dt!==null&&(Te=Math.max(Te,dt.start*zt),un=Math.min(un,(dt.start+dt.count)*zt)),Dt!==null?(Te=Math.max(Te,0),un=Math.min(un,Dt.count)):Ft!=null&&(Te=Math.max(Te,0),un=Math.min(un,Ft.count));const Ne=un-Te;if(Ne<0||Ne===1/0)return;Ot.setup(F,V,wt,B,Dt);let ui,_e=Ut;if(Dt!==null&&(ui=tt.get(Dt),_e=Tt,_e.setIndex(ui)),F.isMesh)V.wireframe===!0?(ot.setLineWidth(V.wireframeLinewidth*Lt()),_e.setMode(U.LINES)):_e.setMode(U.TRIANGLES);else if(F.isLine){let Ht=V.linewidth;Ht===void 0&&(Ht=1),ot.setLineWidth(Ht*Lt()),F.isLineSegments?_e.setMode(U.LINES):F.isLineLoop?_e.setMode(U.LINE_LOOP):_e.setMode(U.LINE_STRIP)}else F.isPoints?_e.setMode(U.POINTS):F.isSprite&&_e.setMode(U.TRIANGLES);if(F.isBatchedMesh)_e.renderMultiDraw(F._multiDrawStarts,F._multiDrawCounts,F._multiDrawCount);else if(F.isInstancedMesh)_e.renderInstances(Te,Ne,F.count);else if(B.isInstancedBufferGeometry){const Ht=B._maxInstanceCount!==void 0?B._maxInstanceCount:1/0,Go=Math.min(B.instanceCount,Ht);_e.renderInstances(Te,Ne,Go)}else _e.render(Te,Ne)};function se(S,P,B){S.transparent===!0&&S.side===Ei&&S.forceSinglePass===!1?(S.side=an,S.needsUpdate=!0,na(S,P,B),S.side=Ji,S.needsUpdate=!0,na(S,P,B),S.side=Ei):na(S,P,B)}this.compile=function(S,P,B=null){B===null&&(B=S),p=Ct.get(B),p.init(),A.push(p),B.traverseVisible(function(F){F.isLight&&F.layers.test(P.layers)&&(p.pushLight(F),F.castShadow&&p.pushShadow(F))}),S!==B&&S.traverseVisible(function(F){F.isLight&&F.layers.test(P.layers)&&(p.pushLight(F),F.castShadow&&p.pushShadow(F))}),p.setupLights(E._useLegacyLights);const V=new Set;return S.traverse(function(F){const dt=F.material;if(dt)if(Array.isArray(dt))for(let Et=0;Et<dt.length;Et++){const wt=dt[Et];se(wt,B,F),V.add(wt)}else se(dt,B,F),V.add(dt)}),A.pop(),p=null,V},this.compileAsync=function(S,P,B=null){const V=this.compile(S,P,B);return new Promise(F=>{function dt(){if(V.forEach(function(Et){Nt.get(Et).currentProgram.isReady()&&V.delete(Et)}),V.size===0){F(S);return}setTimeout(dt,10)}St.get("KHR_parallel_shader_compile")!==null?dt():setTimeout(dt,10)})};let re=null;function Ie(S){re&&re(S)}function Ke(){$e.stop()}function ae(){$e.start()}const $e=new ig;$e.setAnimationLoop(Ie),typeof self<"u"&&$e.setContext(self),this.setAnimationLoop=function(S){re=S,Gt.setAnimationLoop(S),S===null?$e.stop():$e.start()},Gt.addEventListener("sessionstart",Ke),Gt.addEventListener("sessionend",ae),this.render=function(S,P){if(P!==void 0&&P.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(T===!0)return;S.matrixWorldAutoUpdate===!0&&S.updateMatrixWorld(),P.parent===null&&P.matrixWorldAutoUpdate===!0&&P.updateMatrixWorld(),Gt.enabled===!0&&Gt.isPresenting===!0&&(Gt.cameraAutoUpdate===!0&&Gt.updateCamera(P),P=Gt.getCamera()),S.isScene===!0&&S.onBeforeRender(E,S,P,b),p=Ct.get(S,A.length),p.init(),A.push(p),st.multiplyMatrices(P.projectionMatrix,P.matrixWorldInverse),H.setFromProjectionMatrix(st),Q=this.localClippingEnabled,K=kt.init(this.clippingPlanes,Q),_=pt.get(S,u.length),_.init(),u.push(_),Kn(S,P,0,E.sortObjects),_.finish(),E.sortObjects===!0&&_.sort(G,X),this.info.render.frame++,K===!0&&kt.beginShadows();const B=p.state.shadowsArray;if(Z.render(B,S,P),K===!0&&kt.endShadows(),this.info.autoReset===!0&&this.info.reset(),Qt.render(_,S),p.setupLights(E._useLegacyLights),P.isArrayCamera){const V=P.cameras;for(let F=0,dt=V.length;F<dt;F++){const Et=V[F];Eh(_,S,Et,Et.viewport)}}else Eh(_,S,P);b!==null&&(M.updateMultisampleRenderTarget(b),M.updateRenderTargetMipmap(b)),S.isScene===!0&&S.onAfterRender(E,S,P),Ot.resetDefaultState(),Y=-1,x=null,A.pop(),A.length>0?p=A[A.length-1]:p=null,u.pop(),u.length>0?_=u[u.length-1]:_=null};function Kn(S,P,B,V){if(S.visible===!1)return;if(S.layers.test(P.layers)){if(S.isGroup)B=S.renderOrder;else if(S.isLOD)S.autoUpdate===!0&&S.update(P);else if(S.isLight)p.pushLight(S),S.castShadow&&p.pushShadow(S);else if(S.isSprite){if(!S.frustumCulled||H.intersectsSprite(S)){V&&At.setFromMatrixPosition(S.matrixWorld).applyMatrix4(st);const Et=nt.update(S),wt=S.material;wt.visible&&_.push(S,Et,wt,B,At.z,null)}}else if((S.isMesh||S.isLine||S.isPoints)&&(!S.frustumCulled||H.intersectsObject(S))){const Et=nt.update(S),wt=S.material;if(V&&(S.boundingSphere!==void 0?(S.boundingSphere===null&&S.computeBoundingSphere(),At.copy(S.boundingSphere.center)):(Et.boundingSphere===null&&Et.computeBoundingSphere(),At.copy(Et.boundingSphere.center)),At.applyMatrix4(S.matrixWorld).applyMatrix4(st)),Array.isArray(wt)){const Dt=Et.groups;for(let zt=0,It=Dt.length;zt<It;zt++){const Ft=Dt[zt],Te=wt[Ft.materialIndex];Te&&Te.visible&&_.push(S,Et,Te,B,At.z,Ft)}}else wt.visible&&_.push(S,Et,wt,B,At.z,null)}}const dt=S.children;for(let Et=0,wt=dt.length;Et<wt;Et++)Kn(dt[Et],P,B,V)}function Eh(S,P,B,V){const F=S.opaque,dt=S.transmissive,Et=S.transparent;p.setupLightsView(B),K===!0&&kt.setGlobalState(E.clippingPlanes,B),dt.length>0&&fg(F,dt,P,B),V&&ot.viewport(y.copy(V)),F.length>0&&ea(F,P,B),dt.length>0&&ea(dt,P,B),Et.length>0&&ea(Et,P,B),ot.buffers.depth.setTest(!0),ot.buffers.depth.setMask(!0),ot.buffers.color.setMask(!0),ot.setPolygonOffset(!1)}function fg(S,P,B,V){if((B.isScene===!0?B.overrideMaterial:null)!==null)return;const dt=Rt.isWebGL2;et===null&&(et=new bs(1,1,{generateMipmaps:!0,type:St.has("EXT_color_buffer_half_float")?zr:qi,minFilter:kr,samples:dt?4:0})),E.getDrawingBufferSize(ut),dt?et.setSize(ut.x,ut.y):et.setSize(pl(ut.x),pl(ut.y));const Et=E.getRenderTarget();E.setRenderTarget(et),E.getClearColor(j),R=E.getClearAlpha(),R<1&&E.setClearColor(16777215,.5),E.clear();const wt=E.toneMapping;E.toneMapping=Xi,ea(S,B,V),M.updateMultisampleRenderTarget(et),M.updateRenderTargetMipmap(et);let Dt=!1;for(let zt=0,It=P.length;zt<It;zt++){const Ft=P[zt],Te=Ft.object,un=Ft.geometry,Ne=Ft.material,ui=Ft.group;if(Ne.side===Ei&&Te.layers.test(V.layers)){const _e=Ne.side;Ne.side=an,Ne.needsUpdate=!0,yh(Te,B,V,un,Ne,ui),Ne.side=_e,Ne.needsUpdate=!0,Dt=!0}}Dt===!0&&(M.updateMultisampleRenderTarget(et),M.updateRenderTargetMipmap(et)),E.setRenderTarget(Et),E.setClearColor(j,R),E.toneMapping=wt}function ea(S,P,B){const V=P.isScene===!0?P.overrideMaterial:null;for(let F=0,dt=S.length;F<dt;F++){const Et=S[F],wt=Et.object,Dt=Et.geometry,zt=V===null?Et.material:V,It=Et.group;wt.layers.test(B.layers)&&yh(wt,P,B,Dt,zt,It)}}function yh(S,P,B,V,F,dt){S.onBeforeRender(E,P,B,V,F,dt),S.modelViewMatrix.multiplyMatrices(B.matrixWorldInverse,S.matrixWorld),S.normalMatrix.getNormalMatrix(S.modelViewMatrix),F.onBeforeRender(E,P,B,V,S,dt),F.transparent===!0&&F.side===Ei&&F.forceSinglePass===!1?(F.side=an,F.needsUpdate=!0,E.renderBufferDirect(B,P,V,F,S,dt),F.side=Ji,F.needsUpdate=!0,E.renderBufferDirect(B,P,V,F,S,dt),F.side=Ei):E.renderBufferDirect(B,P,V,F,S,dt),S.onAfterRender(E,P,B,V,F,dt)}function na(S,P,B){P.isScene!==!0&&(P=_t);const V=Nt.get(S),F=p.state.lights,dt=p.state.shadowsArray,Et=F.state.version,wt=Mt.getParameters(S,F.state,dt,P,B),Dt=Mt.getProgramCacheKey(wt);let zt=V.programs;V.environment=S.isMeshStandardMaterial?P.environment:null,V.fog=P.fog,V.envMap=(S.isMeshStandardMaterial?O:v).get(S.envMap||V.environment),zt===void 0&&(S.addEventListener("dispose",lt),zt=new Map,V.programs=zt);let It=zt.get(Dt);if(It!==void 0){if(V.currentProgram===It&&V.lightsStateVersion===Et)return Ah(S,wt),It}else wt.uniforms=Mt.getUniforms(S),S.onBuild(B,wt,E),S.onBeforeCompile(wt,E),It=Mt.acquireProgram(wt,Dt),zt.set(Dt,It),V.uniforms=wt.uniforms;const Ft=V.uniforms;return(!S.isShaderMaterial&&!S.isRawShaderMaterial||S.clipping===!0)&&(Ft.clippingPlanes=kt.uniform),Ah(S,wt),V.needsLights=gg(S),V.lightsStateVersion=Et,V.needsLights&&(Ft.ambientLightColor.value=F.state.ambient,Ft.lightProbe.value=F.state.probe,Ft.directionalLights.value=F.state.directional,Ft.directionalLightShadows.value=F.state.directionalShadow,Ft.spotLights.value=F.state.spot,Ft.spotLightShadows.value=F.state.spotShadow,Ft.rectAreaLights.value=F.state.rectArea,Ft.ltc_1.value=F.state.rectAreaLTC1,Ft.ltc_2.value=F.state.rectAreaLTC2,Ft.pointLights.value=F.state.point,Ft.pointLightShadows.value=F.state.pointShadow,Ft.hemisphereLights.value=F.state.hemi,Ft.directionalShadowMap.value=F.state.directionalShadowMap,Ft.directionalShadowMatrix.value=F.state.directionalShadowMatrix,Ft.spotShadowMap.value=F.state.spotShadowMap,Ft.spotLightMatrix.value=F.state.spotLightMatrix,Ft.spotLightMap.value=F.state.spotLightMap,Ft.pointShadowMap.value=F.state.pointShadowMap,Ft.pointShadowMatrix.value=F.state.pointShadowMatrix),V.currentProgram=It,V.uniformsList=null,It}function Th(S){if(S.uniformsList===null){const P=S.currentProgram.getUniforms();S.uniformsList=Ya.seqWithValue(P.seq,S.uniforms)}return S.uniformsList}function Ah(S,P){const B=Nt.get(S);B.outputColorSpace=P.outputColorSpace,B.batching=P.batching,B.instancing=P.instancing,B.instancingColor=P.instancingColor,B.skinning=P.skinning,B.morphTargets=P.morphTargets,B.morphNormals=P.morphNormals,B.morphColors=P.morphColors,B.morphTargetsCount=P.morphTargetsCount,B.numClippingPlanes=P.numClippingPlanes,B.numIntersection=P.numClipIntersection,B.vertexAlphas=P.vertexAlphas,B.vertexTangents=P.vertexTangents,B.toneMapping=P.toneMapping}function pg(S,P,B,V,F){P.isScene!==!0&&(P=_t),M.resetTextureUnits();const dt=P.fog,Et=V.isMeshStandardMaterial?P.environment:null,wt=b===null?E.outputColorSpace:b.isXRRenderTarget===!0?b.texture.colorSpace:Ci,Dt=(V.isMeshStandardMaterial?O:v).get(V.envMap||Et),zt=V.vertexColors===!0&&!!B.attributes.color&&B.attributes.color.itemSize===4,It=!!B.attributes.tangent&&(!!V.normalMap||V.anisotropy>0),Ft=!!B.morphAttributes.position,Te=!!B.morphAttributes.normal,un=!!B.morphAttributes.color;let Ne=Xi;V.toneMapped&&(b===null||b.isXRRenderTarget===!0)&&(Ne=E.toneMapping);const ui=B.morphAttributes.position||B.morphAttributes.normal||B.morphAttributes.color,_e=ui!==void 0?ui.length:0,Ht=Nt.get(V),Go=p.state.lights;if(K===!0&&(Q===!0||S!==x)){const En=S===x&&V.id===Y;kt.setState(V,S,En)}let xe=!1;V.version===Ht.__version?(Ht.needsLights&&Ht.lightsStateVersion!==Go.state.version||Ht.outputColorSpace!==wt||F.isBatchedMesh&&Ht.batching===!1||!F.isBatchedMesh&&Ht.batching===!0||F.isInstancedMesh&&Ht.instancing===!1||!F.isInstancedMesh&&Ht.instancing===!0||F.isSkinnedMesh&&Ht.skinning===!1||!F.isSkinnedMesh&&Ht.skinning===!0||F.isInstancedMesh&&Ht.instancingColor===!0&&F.instanceColor===null||F.isInstancedMesh&&Ht.instancingColor===!1&&F.instanceColor!==null||Ht.envMap!==Dt||V.fog===!0&&Ht.fog!==dt||Ht.numClippingPlanes!==void 0&&(Ht.numClippingPlanes!==kt.numPlanes||Ht.numIntersection!==kt.numIntersection)||Ht.vertexAlphas!==zt||Ht.vertexTangents!==It||Ht.morphTargets!==Ft||Ht.morphNormals!==Te||Ht.morphColors!==un||Ht.toneMapping!==Ne||Rt.isWebGL2===!0&&Ht.morphTargetsCount!==_e)&&(xe=!0):(xe=!0,Ht.__version=V.version);let es=Ht.currentProgram;xe===!0&&(es=na(V,P,F));let bh=!1,vr=!1,Ho=!1;const Ve=es.getUniforms(),ns=Ht.uniforms;if(ot.useProgram(es.program)&&(bh=!0,vr=!0,Ho=!0),V.id!==Y&&(Y=V.id,vr=!0),bh||x!==S){Ve.setValue(U,"projectionMatrix",S.projectionMatrix),Ve.setValue(U,"viewMatrix",S.matrixWorldInverse);const En=Ve.map.cameraPosition;En!==void 0&&En.setValue(U,At.setFromMatrixPosition(S.matrixWorld)),Rt.logarithmicDepthBuffer&&Ve.setValue(U,"logDepthBufFC",2/(Math.log(S.far+1)/Math.LN2)),(V.isMeshPhongMaterial||V.isMeshToonMaterial||V.isMeshLambertMaterial||V.isMeshBasicMaterial||V.isMeshStandardMaterial||V.isShaderMaterial)&&Ve.setValue(U,"isOrthographic",S.isOrthographicCamera===!0),x!==S&&(x=S,vr=!0,Ho=!0)}if(F.isSkinnedMesh){Ve.setOptional(U,F,"bindMatrix"),Ve.setOptional(U,F,"bindMatrixInverse");const En=F.skeleton;En&&(Rt.floatVertexTextures?(En.boneTexture===null&&En.computeBoneTexture(),Ve.setValue(U,"boneTexture",En.boneTexture,M)):console.warn("THREE.WebGLRenderer: SkinnedMesh can only be used with WebGL 2. With WebGL 1 OES_texture_float and vertex textures support is required."))}F.isBatchedMesh&&(Ve.setOptional(U,F,"batchingTexture"),Ve.setValue(U,"batchingTexture",F._matricesTexture,M));const Vo=B.morphAttributes;if((Vo.position!==void 0||Vo.normal!==void 0||Vo.color!==void 0&&Rt.isWebGL2===!0)&&Wt.update(F,B,es),(vr||Ht.receiveShadow!==F.receiveShadow)&&(Ht.receiveShadow=F.receiveShadow,Ve.setValue(U,"receiveShadow",F.receiveShadow)),V.isMeshGouraudMaterial&&V.envMap!==null&&(ns.envMap.value=Dt,ns.flipEnvMap.value=Dt.isCubeTexture&&Dt.isRenderTargetTexture===!1?-1:1),vr&&(Ve.setValue(U,"toneMappingExposure",E.toneMappingExposure),Ht.needsLights&&mg(ns,Ho),dt&&V.fog===!0&&ht.refreshFogUniforms(ns,dt),ht.refreshMaterialUniforms(ns,V,W,k,et),Ya.upload(U,Th(Ht),ns,M)),V.isShaderMaterial&&V.uniformsNeedUpdate===!0&&(Ya.upload(U,Th(Ht),ns,M),V.uniformsNeedUpdate=!1),V.isSpriteMaterial&&Ve.setValue(U,"center",F.center),Ve.setValue(U,"modelViewMatrix",F.modelViewMatrix),Ve.setValue(U,"normalMatrix",F.normalMatrix),Ve.setValue(U,"modelMatrix",F.matrixWorld),V.isShaderMaterial||V.isRawShaderMaterial){const En=V.uniformsGroups;for(let Wo=0,_g=En.length;Wo<_g;Wo++)if(Rt.isWebGL2){const wh=En[Wo];Zt.update(wh,es),Zt.bind(wh,es)}else console.warn("THREE.WebGLRenderer: Uniform Buffer Objects can only be used with WebGL 2.")}return es}function mg(S,P){S.ambientLightColor.needsUpdate=P,S.lightProbe.needsUpdate=P,S.directionalLights.needsUpdate=P,S.directionalLightShadows.needsUpdate=P,S.pointLights.needsUpdate=P,S.pointLightShadows.needsUpdate=P,S.spotLights.needsUpdate=P,S.spotLightShadows.needsUpdate=P,S.rectAreaLights.needsUpdate=P,S.hemisphereLights.needsUpdate=P}function gg(S){return S.isMeshLambertMaterial||S.isMeshToonMaterial||S.isMeshPhongMaterial||S.isMeshStandardMaterial||S.isShadowMaterial||S.isShaderMaterial&&S.lights===!0}this.getActiveCubeFace=function(){return L},this.getActiveMipmapLevel=function(){return w},this.getRenderTarget=function(){return b},this.setRenderTargetTextures=function(S,P,B){Nt.get(S.texture).__webglTexture=P,Nt.get(S.depthTexture).__webglTexture=B;const V=Nt.get(S);V.__hasExternalTextures=!0,V.__hasExternalTextures&&(V.__autoAllocateDepthBuffer=B===void 0,V.__autoAllocateDepthBuffer||St.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),V.__useRenderToTexture=!1))},this.setRenderTargetFramebuffer=function(S,P){const B=Nt.get(S);B.__webglFramebuffer=P,B.__useDefaultFramebuffer=P===void 0},this.setRenderTarget=function(S,P=0,B=0){b=S,L=P,w=B;let V=!0,F=null,dt=!1,Et=!1;if(S){const Dt=Nt.get(S);Dt.__useDefaultFramebuffer!==void 0?(ot.bindFramebuffer(U.FRAMEBUFFER,null),V=!1):Dt.__webglFramebuffer===void 0?M.setupRenderTarget(S):Dt.__hasExternalTextures&&M.rebindTextures(S,Nt.get(S.texture).__webglTexture,Nt.get(S.depthTexture).__webglTexture);const zt=S.texture;(zt.isData3DTexture||zt.isDataArrayTexture||zt.isCompressedArrayTexture)&&(Et=!0);const It=Nt.get(S).__webglFramebuffer;S.isWebGLCubeRenderTarget?(Array.isArray(It[P])?F=It[P][B]:F=It[P],dt=!0):Rt.isWebGL2&&S.samples>0&&M.useMultisampledRTT(S)===!1?F=Nt.get(S).__webglMultisampledFramebuffer:Array.isArray(It)?F=It[B]:F=It,y.copy(S.viewport),I.copy(S.scissor),z=S.scissorTest}else y.copy(q).multiplyScalar(W).floor(),I.copy($).multiplyScalar(W).floor(),z=it;if(ot.bindFramebuffer(U.FRAMEBUFFER,F)&&Rt.drawBuffers&&V&&ot.drawBuffers(S,F),ot.viewport(y),ot.scissor(I),ot.setScissorTest(z),dt){const Dt=Nt.get(S.texture);U.framebufferTexture2D(U.FRAMEBUFFER,U.COLOR_ATTACHMENT0,U.TEXTURE_CUBE_MAP_POSITIVE_X+P,Dt.__webglTexture,B)}else if(Et){const Dt=Nt.get(S.texture),zt=P||0;U.framebufferTextureLayer(U.FRAMEBUFFER,U.COLOR_ATTACHMENT0,Dt.__webglTexture,B||0,zt)}Y=-1},this.readRenderTargetPixels=function(S,P,B,V,F,dt,Et){if(!(S&&S.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let wt=Nt.get(S).__webglFramebuffer;if(S.isWebGLCubeRenderTarget&&Et!==void 0&&(wt=wt[Et]),wt){ot.bindFramebuffer(U.FRAMEBUFFER,wt);try{const Dt=S.texture,zt=Dt.format,It=Dt.type;if(zt!==Wn&&mt.convert(zt)!==U.getParameter(U.IMPLEMENTATION_COLOR_READ_FORMAT)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}const Ft=It===zr&&(St.has("EXT_color_buffer_half_float")||Rt.isWebGL2&&St.has("EXT_color_buffer_float"));if(It!==qi&&mt.convert(It)!==U.getParameter(U.IMPLEMENTATION_COLOR_READ_TYPE)&&!(It===Hi&&(Rt.isWebGL2||St.has("OES_texture_float")||St.has("WEBGL_color_buffer_float")))&&!Ft){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}P>=0&&P<=S.width-V&&B>=0&&B<=S.height-F&&U.readPixels(P,B,V,F,mt.convert(zt),mt.convert(It),dt)}finally{const Dt=b!==null?Nt.get(b).__webglFramebuffer:null;ot.bindFramebuffer(U.FRAMEBUFFER,Dt)}}},this.copyFramebufferToTexture=function(S,P,B=0){const V=Math.pow(2,-B),F=Math.floor(P.image.width*V),dt=Math.floor(P.image.height*V);M.setTexture2D(P,0),U.copyTexSubImage2D(U.TEXTURE_2D,B,0,0,S.x,S.y,F,dt),ot.unbindTexture()},this.copyTextureToTexture=function(S,P,B,V=0){const F=P.image.width,dt=P.image.height,Et=mt.convert(B.format),wt=mt.convert(B.type);M.setTexture2D(B,0),U.pixelStorei(U.UNPACK_FLIP_Y_WEBGL,B.flipY),U.pixelStorei(U.UNPACK_PREMULTIPLY_ALPHA_WEBGL,B.premultiplyAlpha),U.pixelStorei(U.UNPACK_ALIGNMENT,B.unpackAlignment),P.isDataTexture?U.texSubImage2D(U.TEXTURE_2D,V,S.x,S.y,F,dt,Et,wt,P.image.data):P.isCompressedTexture?U.compressedTexSubImage2D(U.TEXTURE_2D,V,S.x,S.y,P.mipmaps[0].width,P.mipmaps[0].height,Et,P.mipmaps[0].data):U.texSubImage2D(U.TEXTURE_2D,V,S.x,S.y,Et,wt,P.image),V===0&&B.generateMipmaps&&U.generateMipmap(U.TEXTURE_2D),ot.unbindTexture()},this.copyTextureToTexture3D=function(S,P,B,V,F=0){if(E.isWebGL1Renderer){console.warn("THREE.WebGLRenderer.copyTextureToTexture3D: can only be used with WebGL2.");return}const dt=S.max.x-S.min.x+1,Et=S.max.y-S.min.y+1,wt=S.max.z-S.min.z+1,Dt=mt.convert(V.format),zt=mt.convert(V.type);let It;if(V.isData3DTexture)M.setTexture3D(V,0),It=U.TEXTURE_3D;else if(V.isDataArrayTexture||V.isCompressedArrayTexture)M.setTexture2DArray(V,0),It=U.TEXTURE_2D_ARRAY;else{console.warn("THREE.WebGLRenderer.copyTextureToTexture3D: only supports THREE.DataTexture3D and THREE.DataTexture2DArray.");return}U.pixelStorei(U.UNPACK_FLIP_Y_WEBGL,V.flipY),U.pixelStorei(U.UNPACK_PREMULTIPLY_ALPHA_WEBGL,V.premultiplyAlpha),U.pixelStorei(U.UNPACK_ALIGNMENT,V.unpackAlignment);const Ft=U.getParameter(U.UNPACK_ROW_LENGTH),Te=U.getParameter(U.UNPACK_IMAGE_HEIGHT),un=U.getParameter(U.UNPACK_SKIP_PIXELS),Ne=U.getParameter(U.UNPACK_SKIP_ROWS),ui=U.getParameter(U.UNPACK_SKIP_IMAGES),_e=B.isCompressedTexture?B.mipmaps[F]:B.image;U.pixelStorei(U.UNPACK_ROW_LENGTH,_e.width),U.pixelStorei(U.UNPACK_IMAGE_HEIGHT,_e.height),U.pixelStorei(U.UNPACK_SKIP_PIXELS,S.min.x),U.pixelStorei(U.UNPACK_SKIP_ROWS,S.min.y),U.pixelStorei(U.UNPACK_SKIP_IMAGES,S.min.z),B.isDataTexture||B.isData3DTexture?U.texSubImage3D(It,F,P.x,P.y,P.z,dt,Et,wt,Dt,zt,_e.data):B.isCompressedArrayTexture?(console.warn("THREE.WebGLRenderer.copyTextureToTexture3D: untested support for compressed srcTexture."),U.compressedTexSubImage3D(It,F,P.x,P.y,P.z,dt,Et,wt,Dt,_e.data)):U.texSubImage3D(It,F,P.x,P.y,P.z,dt,Et,wt,Dt,zt,_e),U.pixelStorei(U.UNPACK_ROW_LENGTH,Ft),U.pixelStorei(U.UNPACK_IMAGE_HEIGHT,Te),U.pixelStorei(U.UNPACK_SKIP_PIXELS,un),U.pixelStorei(U.UNPACK_SKIP_ROWS,Ne),U.pixelStorei(U.UNPACK_SKIP_IMAGES,ui),F===0&&V.generateMipmaps&&U.generateMipmap(It),ot.unbindTexture()},this.initTexture=function(S){S.isCubeTexture?M.setTextureCube(S,0):S.isData3DTexture?M.setTexture3D(S,0):S.isDataArrayTexture||S.isCompressedArrayTexture?M.setTexture2DArray(S,0):M.setTexture2D(S,0),ot.unbindTexture()},this.resetState=function(){L=0,w=0,b=null,ot.reset(),Ot.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return yi}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;const n=this.getContext();n.drawingBufferColorSpace=t===xh?"display-p3":"srgb",n.unpackColorSpace=te.workingColorSpace===Fo?"display-p3":"srgb"}get outputEncoding(){return console.warn("THREE.WebGLRenderer: Property .outputEncoding has been removed. Use .outputColorSpace instead."),this.outputColorSpace===Ge?Es:Gm}set outputEncoding(t){console.warn("THREE.WebGLRenderer: Property .outputEncoding has been removed. Use .outputColorSpace instead."),this.outputColorSpace=t===Es?Ge:Ci}get useLegacyLights(){return console.warn("THREE.WebGLRenderer: The property .useLegacyLights has been deprecated. Migrate your lighting according to the following guide: https://discourse.threejs.org/t/updates-to-lighting-in-three-js-r155/53733."),this._useLegacyLights}set useLegacyLights(t){console.warn("THREE.WebGLRenderer: The property .useLegacyLights has been deprecated. Migrate your lighting according to the following guide: https://discourse.threejs.org/t/updates-to-lighting-in-three-js-r155/53733."),this._useLegacyLights=t}}class wM extends hg{}wM.prototype.isWebGL1Renderer=!0;class cf extends on{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,n){return super.copy(t,n),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){const n=super.toJSON(t);return this.fog!==null&&(n.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(n.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(n.object.backgroundIntensity=this.backgroundIntensity),n}}class RM extends Qr{constructor(t){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new Jt(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.size=t.size,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}}const lf=new ke,gl=new Ym,Na=new Oo,Fa=new N;class CM extends on{constructor(t=new Pi,n=new RM){super(),this.isPoints=!0,this.type="Points",this.geometry=t,this.material=n,this.updateMorphTargets()}copy(t,n){return super.copy(t,n),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}raycast(t,n){const i=this.geometry,s=this.matrixWorld,r=t.params.Points.threshold,a=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),Na.copy(i.boundingSphere),Na.applyMatrix4(s),Na.radius+=r,t.ray.intersectsSphere(Na)===!1)return;lf.copy(s).invert(),gl.copy(t.ray).applyMatrix4(lf);const o=r/((this.scale.x+this.scale.y+this.scale.z)/3),c=o*o,l=i.index,d=i.attributes.position;if(l!==null){const f=Math.max(0,a.start),m=Math.min(l.count,a.start+a.count);for(let g=f,_=m;g<_;g++){const p=l.getX(g);Fa.fromBufferAttribute(d,p),hf(Fa,p,c,s,t,n,this)}}else{const f=Math.max(0,a.start),m=Math.min(d.count,a.start+a.count);for(let g=f,_=m;g<_;g++)Fa.fromBufferAttribute(d,g),hf(Fa,g,c,s,t,n,this)}}updateMorphTargets(){const n=this.geometry.morphAttributes,i=Object.keys(n);if(i.length>0){const s=n[i[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){const o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}}function hf(e,t,n,i,s,r,a){const o=gl.distanceSqToPoint(e);if(o<n){const c=new N;gl.closestPointToPoint(e,c),c.applyMatrix4(i);const l=s.ray.origin.distanceTo(c);if(l<s.near||l>s.far)return;r.push({distance:l,distanceToRay:Math.sqrt(o),point:c,index:t,face:null,object:a})}}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:_h}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=_h);const LM=`
precision highp float;

uniform float uTime;        // segundos acumulados; congela na pausa
uniform float uPixelRatio;  // gl_PointSize é em pixels físicos do buffer
uniform float uSize;        // escala global do sprite (UI: intensidade)
uniform vec3 uHand;         // centro da palma em espaço de mundo
uniform float uActivity;    // 0..1 energia global do campo neste instante
uniform float uCompression; // 0..1 punho comprimindo o campo inteiro
uniform float uSwirl;       // rotação acumulada, em radianos
uniform float uSpiral;      // torção estática por raio: desenha os braços

attribute float aSeed;      // semente estável: fase e frequência próprias
attribute float aSize;      // tamanho relativo de cada partícula
attribute float aEnergy;    // 0..1 energia que a simulação acumulou

varying float vEnergy;
varying float vSeed;

void main() {
  // --- pose do campo -----------------------------------------------------
  // Compressão e giro são aplicados aqui, na GPU, e não como força na
  // simulação. É o que permite o punho "apertar" a nebulosa inteira sem
  // destruir a estrutura: a topologia é preservada, só a escala muda.
  vec3 p = position;
  p *= 1.0 - 0.62 * uCompression;

  float rxz = length(p.xz);
  float angle = uSwirl + uSpiral * (1.5 / (0.9 + rxz));
  float ca = cos(angle);
  float sa = sin(angle);
  p.xz = vec2(p.x * ca - p.z * sa, p.x * sa + p.z * ca);

  // Posição em mundo para comparar com a mão; view para a perspectiva.
  vec4 worldPosition = modelMatrix * vec4(p, 1.0);
  vec4 mvPosition = viewMatrix * worldPosition;

  // Cintilação lenta: frequências de ~0.55 a ~1.45 rad/s (períodos de 4 a 11 s)
  // e fase por semente. Rápido demais viraria pisca-pisca; assim o campo inteiro
  // parece respirar em vez de cintilar em sincronia.
  float twinkle = 0.78 + 0.22 * sin(uTime * (0.55 + aSeed * 0.9) + aSeed * 43.0);

  // Atividade infla um pouco os sprites: gesto rápido adensa o campo.
  // A compressão também: o mesmo número de partículas num volume menor é luz
  // concentrada, então o núcleo acende sozinho conforme fecha.
  float growth = (0.88 + 0.34 * uActivity) * (1.0 + 0.55 * uCompression);

  // Halo local ao redor da mão, de graça, no vertex shader.
  // smoothstep com bordas crescentes (0 -> 2.6) porque a ordem invertida é
  // indefinida em GLSL.
  float handDistance = distance(worldPosition.xyz, uHand);
  float lift = 1.0 + 0.5 * (1.0 - smoothstep(0.0, 2.6, handDistance));

  // Dividir por -z mantém a escala coerente com o dolly da câmera.
  gl_PointSize = aSize * uSize * uPixelRatio * twinkle * growth * lift / max(-mvPosition.z, 0.001);
  gl_PointSize = clamp(gl_PointSize, 0.5, 48.0);

  vEnergy = clamp(aEnergy + uActivity * 0.12, 0.0, 1.0);
  vSeed = aSeed;

  gl_Position = projectionMatrix * mvPosition;
}
`,PM=`
precision highp float;

varying float vEnergy;
varying float vSeed;

void main() {
  // Sprite circular: gl_PointCoord vai de 0..1; d normalizado é 0 no centro
  // e 1 na borda do disco.
  vec2 offset = gl_PointCoord - 0.5;
  float d = length(offset) * 2.0;

  // Fora do disco não existe quadrado: corta e deixa o fundo aparecer.
  if (d > 1.0) discard;

  // Núcleo nítido + halo largo. É essa soma que faz ler como estrela numa
  // nebulosa, e não como bolinha de partícula.
  float core = pow(1.0 - d, 2.5);
  float halo = pow(1.0 - d, 0.9) * 0.35;
  float shape = core + halo;

  // Azul profundo -> violeta -> ciano -> branco. Faixas com sobreposição curta
  // para que a transição seja contínua em vez de três degraus.
  // O "azul profundo" é mais claro do que a intuição pede: contra preto puro,
  // um azul escuro com alpha 0.4 simplesmente desaparece. A escuridão da cena
  // vem do véu de rastro, não da cor base.
  const vec3 DEEP_BLUE = vec3(0.09, 0.20, 0.62);
  const vec3 VIOLET    = vec3(0.44, 0.24, 0.90);
  const vec3 CYAN      = vec3(0.30, 0.82, 1.00);
  const vec3 WHITE     = vec3(0.96, 0.98, 1.00);

  vec3 color = mix(DEEP_BLUE, VIOLET, smoothstep(0.00, 0.40, vEnergy));
  color = mix(color, CYAN, smoothstep(0.36, 0.74, vEnergy));
  color = mix(color, WHITE, smoothstep(0.72, 1.00, vEnergy));

  // Alpha preso em 0.45..0.85. Com ~20k sprites aditivos, qualquer coisa acima
  // disso satura para branco em poucos quadros e o contemplativo vira estouro.
  float alpha = mix(0.45, 0.85, clamp(vEnergy * 0.8 + vSeed * 0.2, 0.0, 1.0));

  gl_FragColor = vec4(color * shape, alpha);
}
`,DM=`
precision highp float;

varying vec2 vUv;

void main() {
  vUv = uv;
  // PlaneGeometry(2, 2) já cobre o clip space inteiro: nenhuma matriz aqui.
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,UM=`
precision highp float;

uniform vec3 uFadeColor;  // mesma cor do fundo do documento (#03040a)
uniform float uOpacity;   // calculado por quadro a partir do slider de rastro

varying vec2 vUv;

void main() {
  // As bordas desbotam mais rápido que o centro: o rastro nunca encosta na
  // moldura e o quadro ganha uma vinheta natural, sem pós-processo.
  float edge = smoothstep(0.15, 0.72, length(vUv - 0.5));
  float opacity = uOpacity * mix(0.55, 1.0, edge);

  gl_FragColor = vec4(uFadeColor, opacity);
}
`,IM=197642,uf=23,df=.015,NM=1,FM=2.5,ff=.08,OM=.06,pf=1e3,BM=.05,kM=2,Oa=e=>e<0?0:e>1?1:e;class zM{canvas;renderer;camera;fadeScene=new cf;fadeGeometry=new ko(2,2);uFadeColor={value:new N(3/255,4/255,10/255)};uOpacity={value:0};fadeMaterial;fadeMesh;fieldScene=new cf;uTime={value:0};uPixelRatio={value:1};uSize={value:uf};uHand={value:new N(0,0,pf)};uActivity={value:0};uCompression={value:0};uSwirl={value:0};uSpiral={value:.13};geometry=null;points=null;material=null;dynamicAttributes=[];time=0;trail=.9;particleScale=1;targetDistance=6.8;targetFov=52;distance=6.8;fov=52;parallax=new N;constructor(t){this.canvas=t,this.renderer=new hg({canvas:t,antialias:!1,alpha:!1,powerPreference:"high-performance"}),this.renderer.autoClear=!1,this.renderer.setClearColor(IM,1),this.camera=new Ln(this.fov,1,.1,200),this.camera.position.set(0,0,this.distance),this.fadeMaterial=new Li({vertexShader:DM,fragmentShader:UM,uniforms:{uFadeColor:this.uFadeColor,uOpacity:this.uOpacity},transparent:!0,depthTest:!1,depthWrite:!1,blending:xs}),this.fadeMesh=new Ti(this.fadeGeometry,this.fadeMaterial),this.fadeMesh.frustumCulled=!1,this.fadeScene.add(this.fadeMesh),this.resize()}setParticles(t){this.releaseGeometry();const n=new Pi,i=new rn(t.positions,3);i.setUsage(lc);const s=new rn(t.energy,1);s.setUsage(lc);const r=new rn(t.sizes,1);r.setUsage(lc);const a=new rn(t.seeds,1);n.setAttribute("position",i),n.setAttribute("aEnergy",s),n.setAttribute("aSize",r),n.setAttribute("aSeed",a),this.geometry=n,this.dynamicAttributes=[i,s,r],this.material??=new Li({vertexShader:LM,fragmentShader:PM,uniforms:{uTime:this.uTime,uPixelRatio:this.uPixelRatio,uSize:this.uSize,uHand:this.uHand,uActivity:this.uActivity,uCompression:this.uCompression,uSwirl:this.uSwirl,uSpiral:this.uSpiral},transparent:!0,depthTest:!1,depthWrite:!1,blending:rl}),this.points=new CM(n,this.material),this.points.frustumCulled=!1,this.fieldScene.add(this.points)}updateParticles(){for(const t of this.dynamicAttributes)t.needsUpdate=!0}render(t,n){const i=Math.min(Math.max(t,0),BM);n.paused||(this.time+=i);const s=1-Math.exp(-i*2.5),r=n.hand.detected?n.hand.x*ff:0,a=n.hand.detected?n.hand.y*ff:0;this.parallax.x+=(r-this.parallax.x)*s,this.parallax.y+=(a-this.parallax.y)*s,this.distance+=(this.targetDistance-this.distance)*s,this.fov+=(this.targetFov-this.fov)*s;const o=Oa(n.breath),c=this.distance*(1-OM*o);this.camera.position.set(this.parallax.x,this.parallax.y,c),this.camera.lookAt(0,0,0),Math.abs(this.camera.fov-this.fov)>.001&&(this.camera.fov=this.fov,this.camera.updateProjectionMatrix()),this.uTime.value=this.time,this.uActivity.value=Oa(n.activity),this.uCompression.value=Oa(n.compression),this.uSwirl.value=n.swirl,this.uSize.value=uf*this.particleScale,n.hand.detected?this.uHand.value.set(n.hand.x,n.hand.y,n.hand.z):this.uHand.value.set(0,0,pf);const l=df+(NM-df)*Math.pow(1-this.trail,FM);this.uOpacity.value=1-Math.pow(1-l,i*60),this.renderer.render(this.fadeScene,this.camera),this.points&&this.renderer.render(this.fieldScene,this.camera)}setTrail(t){this.trail=Oa(t)}setParticleScale(t){this.particleScale=Math.max(.05,t)}setCamera(t,n){Number.isFinite(t)&&(this.targetDistance=Math.min(Math.max(t,2),40)),Number.isFinite(n)&&(this.targetFov=Math.min(Math.max(n,25),90))}resize(){const t=Math.max(1,this.canvas.clientWidth||window.innerWidth),n=Math.max(1,this.canvas.clientHeight||window.innerHeight),i=Math.min(window.devicePixelRatio||1,kM);this.renderer.setPixelRatio(i),this.renderer.setSize(t,n,!1),this.uPixelRatio.value=i,this.camera.aspect=t/n,this.camera.updateProjectionMatrix(),this.renderer.clear()}dispose(){this.releaseGeometry(),this.fieldScene.clear(),this.material&&(this.material.dispose(),this.material=null),this.fadeScene.remove(this.fadeMesh),this.fadeGeometry.dispose(),this.fadeMaterial.dispose(),this.renderer.dispose(),this.renderer.forceContextLoss()}releaseGeometry(){this.points&&(this.fieldScene.remove(this.points),this.points=null),this.geometry&&(this.geometry.dispose(),this.geometry=null),this.dynamicAttributes=[]}}const zn={attract:6,repel:4,vortex:.9,flow:.8,radial:0,damping:.965,maxSpeed:7,containment:.8,radius:4.2},GM=1/3,Qn=1/6,wn=new Float32Array([1,1,0,-1,1,0,1,-1,0,-1,-1,0,1,0,1,-1,0,1,1,0,-1,-1,0,-1,0,1,1,0,-1,1,0,1,-1,0,-1,-1]),HM=new Uint8Array([151,160,137,91,90,15,131,13,201,95,96,53,194,233,7,225,140,36,103,30,69,142,8,99,37,240,21,10,23,190,6,148,247,120,234,75,0,26,197,62,94,252,219,203,117,35,11,32,57,177,33,88,237,149,56,87,174,20,125,136,171,168,68,175,74,165,71,134,139,48,27,166,77,146,158,231,83,111,229,122,60,211,133,230,220,105,92,41,55,46,245,40,244,102,143,54,65,25,63,161,1,216,80,73,209,76,132,187,208,89,18,169,200,196,135,130,116,188,159,86,164,100,109,198,173,186,3,64,52,217,226,250,124,123,5,202,38,147,118,126,255,82,85,212,207,206,59,227,47,16,58,17,182,189,28,42,223,183,170,213,119,248,152,2,44,154,163,70,221,153,101,155,167,43,172,9,129,22,39,253,19,98,108,110,79,113,224,232,178,185,112,104,218,246,97,228,251,34,242,193,238,210,144,12,191,179,162,241,81,51,145,235,249,14,239,107,49,192,214,31,181,199,106,157,184,84,204,176,115,121,50,45,127,4,150,254,138,236,205,93,222,114,67,29,24,72,243,141,128,195,78,66,215,61,156,180]),VM=new Uint8Array(HM),Si=new Uint8Array(512),Cr=new Uint8Array(512);function WM(){for(let e=0;e<512;e++){const t=VM[e&255];Si[e]=t,Cr[e]=t%12}}WM();function Ws(e,t,n){const i=(e+t+n)*GM,s=Math.floor(e+i),r=Math.floor(t+i),a=Math.floor(n+i),o=(s+r+a)*Qn,c=e-(s-o),l=t-(r-o),h=n-(a-o);let d=0,f=0,m=0,g=0,_=0,p=0;c>=l?l>=h?(d=1,f=0,m=0,g=1,_=1,p=0):c>=h?(d=1,f=0,m=0,g=1,_=0,p=1):(d=0,f=0,m=1,g=1,_=0,p=1):l<h?(d=0,f=0,m=1,g=0,_=1,p=1):c<h?(d=0,f=1,m=0,g=0,_=1,p=1):(d=0,f=1,m=0,g=1,_=1,p=0);const u=c-d+Qn,A=l-f+Qn,E=h-m+Qn,T=c-g+2*Qn,L=l-_+2*Qn,w=h-p+2*Qn,b=c-1+3*Qn,Y=l-1+3*Qn,x=h-1+3*Qn,y=s&255,I=r&255,z=a&255;let j=0,R=.6-c*c-l*l-h*h;if(R>0){const G=Cr[y+Si[I+Si[z]]]*3;R*=R,j+=R*R*(wn[G]*c+wn[G+1]*l+wn[G+2]*h)}let D=.6-u*u-A*A-E*E;if(D>0){const G=Cr[y+d+Si[I+f+Si[z+m]]]*3;D*=D,j+=D*D*(wn[G]*u+wn[G+1]*A+wn[G+2]*E)}let k=.6-T*T-L*L-w*w;if(k>0){const G=Cr[y+g+Si[I+_+Si[z+p]]]*3;k*=k,j+=k*k*(wn[G]*T+wn[G+1]*L+wn[G+2]*w)}let W=.6-b*b-Y*Y-x*x;if(W>0){const G=Cr[y+1+Si[I+1+Si[z+1]]]*3;W*=W,j+=W*W*(wn[G]*b+wn[G+1]*Y+wn[G+2]*x)}return 32*j}const ki=-5,mf=5,XM=.14,Nc=.22,qM=.06,_i=2.3,YM=.7,ug=.63,dg=.37,gf=Math.cos(ug),_f=Math.sin(ug),vf=Math.cos(dg),xf=Math.sin(dg);class jM{size;data;cells;lastTime=Number.NEGATIVE_INFINITY;constructor(t=8){const n=Math.max(2,Math.floor(t));this.size=n,this.cells=n*n*n,this.data=new Float32Array(this.cells*3)}update(t,n){if(t>=this.lastTime&&t-this.lastTime<XM)return;this.lastTime=t;const i=this.size,s=this.data,r=1/(i-1),a=mf-ki;let o=n*.35;o<0?o=0:o>.7&&(o=.7);const c=t*qM;let l=0;for(let g=0;g<i;g++){const _=ki+a*g*r;for(let p=0;p<i;p++){const u=ki+a*p*r;for(let A=0;A<i;A++){const E=ki+a*A*r,T=E*gf+_*_f,L=-E*_f+_*gf,w=T,b=u*vf-L*xf,Y=u*xf+L*vf,x=w*Nc,y=b*Nc,I=Y*Nc,z=y+c;let j=Ws(x,z,I),R=Ws(x+31.4,z-12.7,I+17.7),D=Ws(x-8.3,z+43.1,I-25.9);if(o>0){const W=c*YM;j+=Ws(x*_i+5.1,y*_i+W,I*_i-3.7)*o,R+=Ws(x*_i+91.2,y*_i+W+7.7,I*_i+63.4)*o,D+=Ws(x*_i-44.6,y*_i+W+88.9,I*_i+12.2)*o}const k=Math.sqrt(j*j+R*R+D*D);if(k>1e-5){const W=1/k;j*=W,R*=W,D*=W}else j=1,R=0,D=0;s[l]=j,s[l+1]=R,s[l+2]=D,l+=3}}}let h=0,d=0,f=0;const m=i*i*i;for(let g=0;g<m*3;g+=3)h+=s[g],d+=s[g+1],f+=s[g+2];h/=m,d/=m,f/=m;for(let g=0;g<m*3;g+=3)s[g]-=h,s[g+1]-=d,s[g+2]-=f}sample(t,n,i,s){const r=this.size,a=r-1,o=(r-1)/(mf-ki);let c=(t-ki)*o,l=(n-ki)*o,h=(i-ki)*o;c<0?c=0:c>a&&(c=a),l<0?l=0:l>a&&(l=a),h<0?h=0:h>a&&(h=a);const d=c|0,f=l|0,m=h|0,g=d<a?d+1:d,_=f<a?f+1:f,p=m<a?m+1:m,u=c-d,A=l-f,E=h-m,T=this.data,L=r*3,w=r*L,b=d*3,Y=g*3,x=f*L,y=_*L,I=m*w,z=p*w,j=b+x+I,R=Y+x+I,D=b+y+I,k=Y+y+I,W=b+x+z,G=Y+x+z,X=b+y+z,q=Y+y+z,$=1-u,it=1-A,H=1-E,K=$*it*H,Q=u*it*H,et=$*A*H,st=u*A*H,ut=$*it*E,At=u*it*E,_t=$*A*E,Lt=u*A*E,U=T[j]*K+T[R]*Q+T[D]*et+T[k]*st+T[W]*ut+T[G]*At+T[X]*_t+T[q]*Lt,fe=T[j+1]*K+T[R+1]*Q+T[D+1]*et+T[k+1]*st+T[W+1]*ut+T[G+1]*At+T[X+1]*_t+T[q+1]*Lt,St=T[j+2]*K+T[R+2]*Q+T[D+2]*et+T[k+2]*st+T[W+2]*ut+T[G+2]*At+T[X+2]*_t+T[q+2]*Lt,Rt=Math.sqrt(U*U+fe*fe+St*St);if(Rt>1e-5){const ot=1/Rt;s[0]=U*ot,s[1]=fe*ot,s[2]=St*ot}else s[0]=0,s[1]=0,s[2]=0}}const KM=.5,$M=1.2,Sf=.1,ZM=8,Mf=.5;function Fc(e){return e<0?0:e>1?1:e}function vi(e,t,n){return e+(t-e)*n}class JM{params;target;attractGain=zn.attract;repelGain=zn.repel;vortexGain=zn.vortex;flowGain=zn.flow;radialGain=zn.radial;dampingFactor=zn.damping;maxSpeed=zn.maxSpeed;containmentGain=zn.containment;radius=zn.radius;compression=0;swirl=0;activity=0;compressionVel=0;flow=new jM(ZM);time=0;constructor(){this.params={...zn},this.target={...zn}}setTargets(t){const n=this.target;n.attract=t.attract,n.repel=t.repel,n.vortex=t.vortex,n.flow=t.flow,n.radial=t.radial,n.damping=t.damping,n.maxSpeed=t.maxSpeed,n.containment=t.containment,n.radius=t.radius}update(t,n,i,s){const r=t>0?t<Sf?t:Sf:0,a=1-Math.exp(-r/KM),o=1-Math.exp(-r/$M),c=this.params,l=this.target;c.attract=vi(c.attract,l.attract,a),c.repel=vi(c.repel,l.repel,a),c.vortex=vi(c.vortex,l.vortex,a),c.flow=vi(c.flow,l.flow,a),c.radial=vi(c.radial,l.radial,a),c.containment=vi(c.containment,l.containment,a),c.damping=vi(c.damping,l.damping,o),c.maxSpeed=vi(c.maxSpeed,l.maxSpeed,o),c.radius=vi(c.radius,l.radius,o);const h=Fc(n.openness),d=Fc(s),f=Fc(i),m=1-h;this.attractGain=c.attract*(.05+.95*m*m),this.repelGain=c.repel*(.06+.94*h*h),this.vortexGain=c.vortex,this.radialGain=c.radial+(f-.5)*.55,this.flowGain=c.flow*(.3+1.3*d)+f*.35,this.dampingFactor=c.damping<Mf?Mf:c.damping>1?1:c.damping,this.maxSpeed=c.maxSpeed,this.containmentGain=c.containment,this.radius=c.radius;const g=c.attract/5.6,_=m*m*(g<.4?.4:g>1.3?1.3:g),p=7;this.compressionVel+=(_-this.compression)*p*p*r,this.compressionVel*=Math.exp(-2*p*r),this.compression+=this.compressionVel*r,this.compression<0?(this.compression=0,this.compressionVel=0):this.compression>1.06&&(this.compression=1.06,this.compressionVel=0),this.swirl+=r*(.09+c.vortex*.22+d*1.1),this.activity=d,this.time+=r,this.flow.update(this.time,c.flow)}sampleFlow(t,n,i,s){this.flow.sample(t,n,i,s)}}const QM=Math.PI*(3-Math.sqrt(5)),tE=(Math.sqrt(5)-1)/2,Ef=1/30,eE=2.6,nE=18,yf=4,iE=2.4,sE=3.5,rE=4.2,aE=.12,oE=.15,cE=.55,lE=.45,hE=.6;class uE{cap;active;posBuf;velBuf;energyBuf;sizeBuf;seedBuf;invMassBuf;rngBuf;homeBuf;posView;energyView;sizeView;seedView;flowOut=new Float32Array(3);handX=0;handY=0;handZ=0;constructor(t){const n=Math.max(1,Math.floor(t));this.cap=n,this.active=n,this.posBuf=new Float32Array(n*3),this.velBuf=new Float32Array(n*3),this.energyBuf=new Float32Array(n),this.sizeBuf=new Float32Array(n),this.seedBuf=new Float32Array(n),this.invMassBuf=new Float32Array(n),this.rngBuf=new Uint32Array(n),this.homeBuf=new Float32Array(n*3),this.posView=this.posBuf,this.energyView=this.energyBuf,this.sizeView=this.sizeBuf,this.seedView=this.seedBuf,this.seedRange(0,n)}get count(){return this.active}get positions(){return this.posView}get energy(){return this.energyView}get sizes(){return this.sizeView}get seeds(){return this.seedView}setCount(t){const n=Math.max(1,Math.floor(t));if(n>this.cap){const s=Math.max(n,Math.ceil(this.cap*1.5)),r=this.posBuf,a=this.velBuf,o=this.energyBuf,c=this.sizeBuf,l=this.seedBuf,h=this.invMassBuf,d=this.rngBuf,f=this.homeBuf;this.cap=s,this.posBuf=new Float32Array(s*3),this.velBuf=new Float32Array(s*3),this.energyBuf=new Float32Array(s),this.sizeBuf=new Float32Array(s),this.seedBuf=new Float32Array(s),this.invMassBuf=new Float32Array(s),this.rngBuf=new Uint32Array(s),this.homeBuf=new Float32Array(s*3),this.posBuf.set(r),this.velBuf.set(a),this.energyBuf.set(o),this.sizeBuf.set(c),this.seedBuf.set(l),this.invMassBuf.set(h),this.rngBuf.set(d),this.homeBuf.set(f)}const i=this.active;this.active=n,this.refreshViews(),n>i&&this.seedRange(i,n)}refreshViews(){const t=this.active;this.posView=this.posBuf.subarray(0,t*3),this.energyView=this.energyBuf.subarray(0,t),this.sizeView=this.sizeBuf.subarray(0,t),this.seedView=this.seedBuf.subarray(0,t)}seedRange(t,n){const i=this.posBuf,s=this.velBuf,r=this.energyBuf,a=this.sizeBuf,o=this.seedBuf,c=this.invMassBuf,l=this.rngBuf,h=this.homeBuf;for(let d=t;d<n;d++){const f=d*3,m=3.1*Math.pow(Math.random(),1.05),g=1-2*((d+.5)*tE%1),_=Math.sqrt(Math.max(0,1-g*g)),p=d*QM+m*.85,u=Math.cos(p)*_*m,A=g*m*.86,E=Math.sin(p)*_*m;i[f]=u,i[f+1]=A,i[f+2]=E,h[f]=u,h[f+1]=A,h[f+2]=E,s[f]=0,s[f+1]=0,s[f+2]=0;const T=Math.random();o[d]=T,a[d]=.55+T*.9,r[d]=0,c[d]=.7+Math.random()*.7,l[d]=d*2654435761>>>0}}step(t,n,i){const s=this.active;if(s===0||t<=0)return;const r=t<Ef?t:Ef;i.detected&&(this.handX=i.x,this.handY=i.y,this.handZ=i.z);const a=this.handX,o=this.handY,c=this.handZ,l=n.repelGain,h=n.flowGain,d=n.radialGain,f=n.containmentGain,m=n.radius,g=n.maxSpeed;let _=r*60;_>yf&&(_=yf);const p=Math.pow(n.dampingFactor,_),u=this.posBuf,A=this.velBuf,E=this.energyBuf,T=this.invMassBuf,L=this.rngBuf,w=this.homeBuf,b=this.flowOut,Y=g>0?1/g:0,x=1-Math.exp(-r/aE),y=iE+n.activity*rE;for(let I=0,z=0;I<s;I++,z+=3){const j=u[z],R=u[z+1],D=u[z+2],k=T[I];let W=0,G=0,X=0;const q=sE;W+=(w[z]-j)*q,G+=(w[z+1]-R)*q,X+=(w[z+2]-D)*q;let $=L[I]*1664525+1013904223>>>0;const it=$/4294967296-.5;$=$*1664525+1013904223>>>0;const H=$/4294967296-.5;$=$*1664525+1013904223>>>0;const K=$/4294967296-.5;L[I]=$,W+=it*y,G+=H*y,X+=K*y;const Q=a-j,et=o-R,st=c-D,ut=Q*Q+et*et+st*st;if(l!==0&&ut<nE){const ot=Math.sqrt(ut)+1e-4,$t=Math.exp(-ut/eE),Nt=ot/(ot+.8),M=l*$t*Nt/ot;W-=Q*M,G-=et*M,X-=st*M}const At=j*j+R*R+D*D;if(d!==0){const ot=Math.sqrt(At);if(ot>1e-4){const $t=d/ot;W+=j*$t,G+=R*$t,X+=D*$t}}h!==0&&(n.sampleFlow(j,R,D,b),W+=b[0]*h,G+=b[1]*h,X+=b[2]*h);{const ot=-f/m;W+=j*ot,G+=R*ot,X+=D*ot}let _t=(A[z]+W*r*k)*p,Lt=(A[z+1]+G*r*k)*p,U=(A[z+2]+X*r*k)*p,fe=Math.sqrt(_t*_t+Lt*Lt+U*U);if(fe>g){const ot=g/fe;_t*=ot,Lt*=ot,U*=ot,fe=g}A[z]=_t,A[z+1]=Lt,A[z+2]=U,u[z]=j+_t*r,u[z+1]=R+Lt*r,u[z+2]=D+U*r;const St=oE+cE*fe*Y+lE/(1+ut*hE),Rt=St>1?1:St;E[I]+=(Rt-E[I])*x}}}const Tf=["inhale","holdTop","exhale","holdBottom"],Af=.001;function bf(e){return .5-.5*Math.cos(Math.PI*e)}function Ba(e){return Number.isFinite(e)&&e>Af?e:Af}function wf(e){return{inhale:Ba(e.inhale),holdTop:Ba(e.holdTop),exhale:Ba(e.exhale),holdBottom:Ba(e.holdBottom)}}class dE{cfg;index=0;elapsed=0;constructor(t){this.cfg=wf(t)}configure(t){const n=this.phaseDuration(this.index),i=this.elapsed/n;this.cfg=wf(t),this.elapsed=i*this.phaseDuration(this.index)}update(t){if(!Number.isFinite(t)||t<=0)return;let n=t<=this.cycleDuration?t:t%this.cycleDuration;for(;n>0;){const i=this.phaseDuration(this.index)-this.elapsed;if(i<=0){this.elapsed=0,this.advance();continue}if(n<i){this.elapsed+=n;return}n-=i,this.elapsed=0,this.advance()}}get value(){const t=this.phaseProgress;switch(this.phase){case"inhale":return bf(t);case"holdTop":return 1;case"exhale":return 1-bf(t);case"holdBottom":return 0}}get phase(){return Tf[this.index]}get phaseProgress(){const t=this.elapsed/this.phaseDuration(this.index);return t<0?0:t>1?1:t}get cycleDuration(){const t=this.cfg;return t.inhale+t.holdTop+t.exhale+t.holdBottom}advance(){this.index=(this.index+1)%Tf.length}phaseDuration(t){const n=this.cfg;switch(t){case 0:return n.inhale;case 1:return n.holdTop;case 2:return n.exhale;default:return n.holdBottom}}}const ls={convergence:{id:"convergence",index:1,name:"Convergência",hint:"feche a mão e conduza o campo ao núcleo",params:{attract:5.6,repel:2.4,vortex:.42,flow:.5,radial:-.12,damping:.986,maxSpeed:6.5,containment:1.25,radius:2.6},breath:{inhale:4,holdTop:1,exhale:6,holdBottom:1},camera:{distance:6.2,fov:52},trail:.9},expansion:{id:"expansion",index:2,name:"Expansão",hint:"abra a mão e deixe o campo respirar",params:{attract:2.2,repel:4.8,vortex:.6,flow:1.25,radial:.3,damping:.975,maxSpeed:8,containment:.95,radius:3.3},breath:{inhale:5,holdTop:.5,exhale:7,holdBottom:.5},camera:{distance:7.6,fov:58},trail:.86},equilibrium:{id:"equilibrium",index:3,name:"Equilíbrio",hint:"fique imóvel e sustente a suspensão",params:{attract:3.4,repel:2.9,vortex:.72,flow:.85,radial:.02,damping:.991,maxSpeed:4.5,containment:1.4,radius:2.9},breath:{inhale:4,holdTop:4,exhale:4,holdBottom:4},camera:{distance:6.8,fov:50},trail:.93}},ze=e=>{const t=document.getElementById(e);if(!t)throw new Error(`#${e} não encontrado no documento`);return t};class fE{settings={intensity:1,sensitivity:1,speed:1,trail:.62,particles:18e3,volume:.35};onStart;onModeChange;onSettingsChange;onTogglePause;onToggleMute;onToggleCamera;onFullscreen;veil=ze("veil");panel=ze("panel");hud=ze("hud");dot=ze("dot");hudText=ze("hud-text");hint=ze("hint");gear=ze("gear");fpsEl=ze("fps");stateEl=ze("tracker-state");pauseBtn=ze("t-pause");muteBtn=ze("t-mute");camBtn=ze("t-cam");hintTimer=0;firstStart=!0;constructor(){ze("enter").addEventListener("click",()=>this.start()),this.gear.addEventListener("click",()=>this.togglePanel()),ze("close-panel").addEventListener("click",()=>this.togglePanel(!1));for(const t of this.panel.querySelectorAll(".mode"))t.addEventListener("click",()=>{const n=t.dataset.mode;n&&this.onModeChange?.(n)});this.bindSlider("s-intensity","intensity"),this.bindSlider("s-sensitivity","sensitivity"),this.bindSlider("s-speed","speed"),this.bindSlider("s-trail","trail"),this.bindSlider("s-particles","particles"),this.bindSlider("s-volume","volume"),this.pauseBtn.addEventListener("click",()=>{const t=this.onTogglePause?.()??!1;this.pauseBtn.textContent=t?"retomar":"pausar",this.pauseBtn.classList.toggle("on",t)}),this.muteBtn.addEventListener("click",()=>{const t=this.onToggleMute?.()??!1;this.muteBtn.classList.toggle("on",t)}),this.camBtn.addEventListener("click",()=>{this.onToggleCamera?.()}),ze("t-full").addEventListener("click",()=>this.onFullscreen?.()),window.addEventListener("keydown",t=>this.onKey(t))}start(){this.firstStart&&(this.firstStart=!1,this.veil.classList.add("gone"),this.showHint(9e3),this.setHud(!0),this.onStart?.())}bindSlider(t,n){const i=ze(t);i.addEventListener("input",()=>{const s=Number(i.value);Number.isFinite(s)&&(this.settings[n]=s,this.onSettingsChange?.(this.settings,n))})}onKey(t){if(t.metaKey||t.ctrlKey||t.altKey)return;const n=t.target;if(!(n&&(n.tagName==="INPUT"||n.tagName==="TEXTAREA")))switch(t.key){case"1":this.onModeChange?.("convergence");break;case"2":this.onModeChange?.("expansion");break;case"3":this.onModeChange?.("equilibrium");break;case" ":t.preventDefault(),this.pauseBtn.click();break;case"s":case"S":this.togglePanel();break;case"m":case"M":this.muteBtn.click();break;case"c":case"C":this.camBtn.click();break;case"f":case"F":this.onFullscreen?.();break}}togglePanel(t){const n=t??!this.panel.classList.contains("open");this.panel.classList.toggle("open",n),this.panel.setAttribute("aria-hidden",String(!n)),this.gear.setAttribute("aria-expanded",String(n))}showHint(t){this.hint.classList.add("on"),window.clearTimeout(this.hintTimer),this.hintTimer=window.setTimeout(()=>this.hint.classList.remove("on"),t)}setHud(t){this.hud.classList.toggle("on",t)}syncParticleCount(t){this.settings.particles=t,ze("s-particles").value=String(t)}setMode(t,n){for(const i of this.panel.querySelectorAll(".mode"))i.classList.toggle("active",i.dataset.mode===t);this.showHint(0),this.hint.textContent=`modo ${n.toLowerCase()} · ${this.modeHint(t)}`,this.showHint(4200)}modeHint(t){switch(t){case"convergence":return"feche a mão para concentrar";case"expansion":return"abra a mão para dispersar";case"equilibrium":return"fique imóvel"}}setHand(t,n){this.dot.classList.toggle("off",!t.detected),this.dot.style.setProperty("--o",(.45+t.openness*1.5).toFixed(3)),this.hudText.textContent=n}setStatus(t){this.stateEl.textContent=t.message||t.state,this.fpsEl.textContent=t.fps>0?`${Math.round(t.fps)} fps`:"—",this.camBtn.classList.toggle("on",t.state==="ready"),(t.state==="denied"||t.state==="error")&&(this.hudText.textContent=t.message.toLowerCase())}setFps(t){this.fpsEl.textContent=`${Math.round(t)} fps`}}function pE(){const e=navigator.hardwareConcurrency??4;return matchMedia("(pointer: coarse)").matches&&Math.min(screen.width,screen.height)<720?7e3:e<=4?11e3:18e3}class mE{ui=new fE;canvas;video;visual;particles;field=new JM;analyzer=new $g;audio=new wg;breathing;tracker;virtualHand;mode="convergence";hand;useCamera=!1;virtualActive=!1;paused=!1;started=!1;activity=0;frame=0;last=0;raf=0;fps=60;audioClock=0;uiClock=0;lastBreath=0;constructor(){this.canvas=document.getElementById("c"),this.video=document.getElementById("cam");const t=pE();this.ui.syncParticleCount(t),this.visual=new zM(this.canvas),this.particles=new uE(t),this.visual.setParticles(this.particles),this.visual.setTrail(ls[this.mode].trail),this.breathing=new dE(ls[this.mode].breath),this.field.setTargets(ls[this.mode].params),this.tracker=new i1(this.video),this.tracker.onStatusChange=n=>this.onTrackerStatus(n),this.virtualHand=new x1(this.canvas),this.hand=this.analyzer.update(null,.016,1.777),this.bindUI()}bindUI(){this.ui.onStart=()=>void this.start(),this.ui.onModeChange=t=>this.setMode(t),this.ui.onSettingsChange=(t,n)=>this.onSettings(t,n),this.ui.onTogglePause=()=>this.togglePause(),this.ui.onToggleMute=()=>this.toggleMute(),this.ui.onToggleCamera=()=>void this.toggleCamera(),this.ui.onFullscreen=()=>{this.toggleFullscreen()}}async start(){if(!this.started){this.started=!0,this.audio.setVolume(this.ui.settings.volume),this.audio.init().then(()=>this.audio.resume()),this.startLoop(),this.setMode("convergence");try{await this.tracker.init(),await this.tracker.start(),this.useCamera=!0}catch{this.useCamera=!1,this.virtualHand.attach(),this.virtualActive=!0,this.ui.setStatus({state:"virtual",message:"ponteiro",fps:0,hands:0})}}}setMode(t){this.mode=t;const n=ls[t];this.field.setTargets(n.params),this.breathing.configure(n.breath),this.applyTrail(),this.visual.setCamera(n.camera.distance,n.camera.fov),this.ui.setMode(t,n.name)}onSettings(t,n){switch(n){case"intensity":this.visual.setParticleScale(t.intensity),this.field.setTargets(gE(ls[this.mode].params,t.intensity));break;case"sensitivity":this.analyzer.setSensitivity(t.sensitivity);break;case"trail":this.applyTrail();break;case"particles":this.particles.setCount(Math.round(t.particles)),this.visual.setParticles(this.particles);break;case"volume":this.audio.setVolume(t.volume),this.audio.setMuted(t.volume<=.001);break}}applyTrail(){const t=ls[this.mode].trail;this.visual.setTrail(Math.min(.985,t*(.35+.75*this.ui.settings.trail)))}startLoop(){this.last=performance.now();const t=n=>{this.raf=requestAnimationFrame(t),this.frame+=1,this.update(n)};this.raf=requestAnimationFrame(t)}update(t){const n=Math.min(Math.max((t-this.last)/1e3,1e-4),.05);this.last=t,this.fps+=(1/n-this.fps)*.06;const i=n*this.ui.settings.speed;if(!this.paused){this.breathing.update(n),this.useCamera?(this.tracker.detect(t),this.hand=this.analyzer.update(this.tracker.landmarks,n,window.innerWidth/window.innerHeight)):this.virtualActive&&(this.hand=this.virtualHand.update(n));const s=Math.abs(this.breathing.value-this.lastBreath)/Math.max(n,.001);this.lastBreath=this.breathing.value;const r=Math.min(1,this.hand.speed*1.35+s*.55);this.activity+=(r-this.activity)*(r>this.activity?.12:.03),this.field.update(i,this.hand,this.breathing.value,this.activity),this.particles.step(i,this.field,this.hand),this.visual.updateParticles()}this.visual.render(n,{breath:this.breathing.value,activity:this.activity,compression:this.field.compression,swirl:this.field.swirl,hand:this.hand,paused:this.paused}),this.audioClock+=n,this.audioClock>1/12&&(this.audioClock=0,this.audio.update({openness:this.hand.openness,speed:this.hand.speed,activity:this.activity,breath:this.breathing.value,modeIndex:ls[this.mode].index-1})),this.uiClock+=n,this.uiClock>1/8&&(this.uiClock=0,this.ui.setHand(this.hand,this.handLabel()),this.ui.setFps(this.fps))}handLabel(){return!this.useCamera&&this.virtualActive?"ponteiro":this.hand.detected?this.hand.openness>.66?"mão aberta":this.hand.openness<.34?"punho":"campo":"sem mão"}togglePause(){return this.paused=!this.paused,this.paused}toggleMute(){return!this.audio.toggleMuted()}async toggleCamera(){if(this.useCamera)return this.tracker.stop(),this.useCamera=!1,this.virtualHand.attach(),this.virtualActive=!0,this.ui.setStatus({state:"virtual",message:"ponteiro",fps:0,hands:0}),!0;this.ui.setStatus({state:"loading",message:"iniciando câmera",fps:0,hands:0});try{return await this.tracker.start(),this.virtualHand.detach(),this.virtualActive=!1,this.useCamera=!0,!0}catch{return this.virtualHand.attach(),this.virtualActive=!0,!1}}toggleFullscreen(){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})}onTrackerStatus(t){this.ui.setStatus(t)}resize(){this.visual.resize()}resyncClock(){this.last=performance.now()}dispose(){cancelAnimationFrame(this.raf),this.tracker.dispose(),this.virtualHand.detach(),this.virtualActive=!1,this.audio.dispose(),this.visual.dispose()}}function gE(e,t){return{...e,attract:e.attract*t,repel:e.repel*t,vortex:e.vortex*(.6+.4*t),flow:e.flow*(.7+.3*t)}}const Mh=new mE;window.addEventListener("resize",()=>Mh.resize());document.addEventListener("visibilitychange",()=>{document.hidden||Mh.resyncClock()});window.addEventListener("beforeunload",()=>Mh.dispose());
