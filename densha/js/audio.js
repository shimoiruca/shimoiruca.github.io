'use strict';
/* すべて合成音。モーター音は VVVF インバータの変調モードを模擬 */
const SND={on:true,ctx:null,
  start(){if(this.ctx){this.ctx.resume();return}try{const A=this.ctx=new(window.AudioContext||window.webkitAudioContext)(),m=this.m=A.createGain();m.gain.value=.5;const cp=A.createDynamicsCompressor();m.connect(cp);cp.connect(A.destination);
    const n=A.createBuffer(1,A.sampleRate*2,A.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.nb=n;
    const ns=(t,f,q)=>{const s=A.createBufferSource();s.buffer=n;s.loop=true;const b=A.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;const g=A.createGain();g.gain.value=0;s.connect(b);b.connect(g);g.connect(m);s.start();return{b,g}};
    const os=(t)=>{const o=A.createOscillator();o.type=t;const b=A.createBiquadFilter();b.type='lowpass';b.frequency.value=2600;const g=A.createGain();g.gain.value=0;o.connect(b);b.connect(g);g.connect(m);o.start();return{o,g,b}};
    this.roll=ns('lowpass',260,.5);this.wind=ns('bandpass',900,.4);this.air=ns('highpass',2600,.4);this.rain=ns('bandpass',3800,.3);this.m1=os('square');this.m2=os('triangle');this.gear=os('sawtooth');this.gear.b.frequency.value=900;this.hum=os('sine');this.hum.o.frequency.value=100;this.rot=ns('lowpass',210,.8);const lf=A.createOscillator(),lg=A.createGain();lf.frequency.value=11;this.rotL=lg;lg.gain.value=0;lf.connect(lg);lg.connect(this.rot.g.gain);lf.start();this.jd=0}catch(e){this.ctx=null}},
  set(p,v,t=.06){p.setTargetAtTime(v,this.ctx.currentTime,t)},
  blip(f,d,v,type='sine',f2){const A=this.ctx;if(!A||!this.on)return;const o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f,A.currentTime);if(f2)o.frequency.exponentialRampToValueAtTime(f2,A.currentTime+d);g.gain.setValueAtTime(v,A.currentTime);g.gain.exponentialRampToValueAtTime(.0005,A.currentTime+d);o.connect(g);g.connect(this.m);o.start();o.stop(A.currentTime+d+.02)},
  thud(v,f=170){const A=this.ctx;if(!A||!this.on)return;const s=A.createBufferSource(),b=A.createBiquadFilter(),g=A.createGain();s.buffer=this.nb;b.type='bandpass';b.frequency.value=f;b.Q.value=1.2;g.gain.setValueAtTime(v,A.currentTime);g.gain.exponentialRampToValueAtTime(.001,A.currentTime+.11);s.connect(b);b.connect(g);g.connect(this.m);s.start(0,Math.random());s.stop(A.currentTime+.13)},
  horn(on){this.hon=!!on;const A=this.ctx;if(!A)return;if(on&&!this.h&&this.on){this.h=[370,466,311].map(f=>{const o=A.createOscillator(),g=A.createGain(),b=A.createBiquadFilter();b.type='lowpass';b.frequency.value=1800;o.type='sawtooth';o.frequency.value=f;g.gain.value=0;g.gain.setTargetAtTime(.13,A.currentTime,.04);o.connect(b);b.connect(g);g.connect(this.m);o.start();return{o,g}})}else if(!on&&this.h){for(const{o,g}of this.h){g.gain.setTargetAtTime(0,A.currentTime,.07);o.stop(A.currentTime+.5)}this.h=null}},
  update(S,dt,cab,tn,run){const A=this.ctx;if(!A)return;this.set(this.m.gain,this.on&&run?.5:0,.05);if(!run)return;const hv=GAME.watch?.13:0;this.set(this.rot.g.gain,hv,.4);this.set(this.rotL.gain,hv,.4);const v=S.v,k=v*3.6,e=Math.abs(S.F)/S.TE;
    const fi=k*1.15,sd=LOCO.snd;let fc,g1=1,g2=1;
    if(sd=='igbt'){fc=k<30?1050:fi*21;g1=.45;g2=.9}                         /* 高い搬送波 */
    else if(sd=='chop'){fc=300;g1=.9;g2=.5}                                 /* チョッパの唸り */
    else if(sd=='gto'){const sc=[262,294,330,349,392,440,494,523];fc=k<16?sc[Math.min(7,k/2|0)]:fi*(k<28?21:k<45?11:k<66?7:3);g1=.8;g2=1.1}
    else if(sd=='old'){fc=60+k*5;g1=.25;g2=.35;if(S.notch!=this.pn){if(this.pn!=null)this.thud(.4,420);this.pn=S.notch}}  /* 抵抗制御: 吊り掛けの唸りと接触器音 */
    else fc=k<6?330:k<12?440:fi*(k<22?27:k<33?15:k<48?9:5);
    this.set(this.m1.o.frequency,clamp(fc,60,2600),.015);this.set(this.m2.o.frequency,clamp(fc*2+fi,60,4000),.015);
    const a=(S.mcb&&S.line>300?e:0)*(cab?.5:1);this.set(this.m1.g.gain,a*.05*g1);this.set(this.m2.g.gain,a*.11*g2);this.set(this.gear.o.frequency,40+k*9);this.set(this.gear.g.gain,Math.min(.05,k*.0007)*(.3+e)*(sd=='old'?2.6:1));this.set(this.hum.g.gain,S.line>300?.018:0);
    this.set(this.roll.g.gain,Math.min(.5,k*.0062)*(tn?1.6:1));this.set(this.roll.b.frequency,130+k*5);this.set(this.wind.g.gain,k*k*(tn?.000018:.000007));this.set(this.rain.g.gain,S.wet()*.07);
    this.set(this.air.g.gain,clamp(Math.abs(S.bc-(this.pb??S.bc))/Math.max(dt,.005)*.12,0,.12),.04);this.pb=S.bc;
    this.jd+=v*dt;if(this.jd>25){this.jd-=25;if(v>1){const q=Math.min(.5,.12+k*.005),g=2500/Math.max(v,3);this.thud(q);setTimeout(()=>this.thud(q*.8),g*.6);setTimeout(()=>this.thud(q*.5,130),g*2.2)}}
    if(S.warn||S.over>0){this.bt=(this.bt||0)-dt;if(this.bt<0){this.bt=.5;this.blip(1250,.3,.07,'triangle')}}}
};
