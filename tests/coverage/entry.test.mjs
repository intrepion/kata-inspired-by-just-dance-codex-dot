import {test} from 'node:test';
import assert from 'node:assert/strict';
test('good/perfect/repeated and incorrect inputs, keyboard pause, visibility pause, and track completion',async()=>{
 let now=0, next;
 const nodes=new Map(), handlers=new Map(), frequencies=[], windowEvents=new Map(), timeouts=[];let permission="denied";
 class El {
  listeners=new Map();attrs={};style={};dataset={};
  addEventListener(k,f){this.listeners.set(k,f)}
  setAttribute(k,v){this.attrs[k]=v}
  emit(k,e={}){return this.listeners.get(k)?.(e)}
 }
 const el=id=>{if(!nodes.has(id))nodes.set(id,new El());return nodes.get(id)};
 const down=el('downButton');down.dataset.move='down';
 const doc={getElementById:el,querySelectorAll:()=>[down],addEventListener:(k,f)=>handlers.set(k,[...(handlers.get(k)??[]),f]),hidden:false};
 class AudioDouble{
  currentTime=0;destination={};
  async resume(){}
  createOscillator(){return {frequency:{setValueAtTime:f=>frequencies.push(f)},connect:g=>g,start(){},stop(){}}}
  createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}}
 }
 Object.assign(globalThis,{document:doc,window:{AudioContext:AudioDouble,isSecureContext:true,DeviceMotionEvent:{async requestPermission(){return permission}},addEventListener(k,f){windowEvents.set(k,f)},removeEventListener(k){windowEvents.delete(k)}},requestAnimationFrame:f=>{next=f;return 1},cancelAnimationFrame(){next=undefined}});
 Object.defineProperty(globalThis,'performance',{configurable:true,value:{now:()=>now}});
 globalThis.setTimeout=fn=>{timeouts.push(fn);return 1};
 await import('../../game.js');
 const click=id=>el(id).emit('click');
 const key=(key,repeat=false)=>handlers.get('keydown')[0]({key,repeat,preventDefault(){}});
 const frame=t=>{now=t;next()};
 const beat=60/112*1000,lead=beat*4,interval=beat*2;
 click('start');assert.equal(el('game').hidden,false);frame(0);assert.equal(el('move').textContent,'Get ready');assert.ok(frequencies.length);
 now=lead;key('ArrowLeft',true);assert.equal(el('score').textContent,'0');key('ArrowLeft');assert.equal(el('score').textContent,'100');assert.equal(el('feedback').textContent,'PERFECT!');
 now=lead+interval+200;key('ArrowRight');assert.equal(el('score').textContent,'160');assert.equal(el('feedback').textContent,'GOOD!');
 now=lead+interval*2;key('ArrowDown');assert.equal(el('feedback').textContent,'TRY THE MOVE');
 now=lead+interval*3;down.emit('click');assert.equal(el('score').textContent,'260');
 frame(lead+interval*4+400);assert.equal(el('feedback').textContent,'KEEP GOING');
 key('Escape');assert.equal(el('feedback').textContent,'PAUSED');
 click('pause');doc.hidden=true;handlers.get('visibilitychange').forEach(f=>f());assert.equal(el('feedback').textContent,'PAUSED');
 doc.hidden=false;click('pause');click('sound');assert.equal(el('sound').attrs['aria-pressed'],'false');
 frame(lead+interval*33);assert.equal(el('result').hidden,false);assert.equal(el('finalScore').textContent,'260');assert.match(el('summary').textContent,/3 of 32/);
 assert.match(el('cameraStatus').textContent,/stopped after the track/);
 click('home');assert.equal(el('intro').hidden,false);
 click('again');assert.equal(el('score').textContent,'0');
 await click('motion');assert.match(el('motionStatus').textContent,/permission was denied/);assert.equal(windowEvents.has('devicemotion'),false);
 permission='granted';await click('motion');assert.equal(windowEvents.has('devicemotion'),true);
 timeouts.shift()();assert.match(el('motionStatus').textContent,/No usable motion data/);
 now+=lead;windowEvents.get('devicemotion')({acceleration:{x:-5,y:0}});assert.equal(el('score').textContent,'100');
 await click('motion');assert.equal(windowEvents.has('devicemotion'),false);assert.match(el('motionStatus').textContent,/motion is off/);
 window.DeviceMotionEvent=undefined;await click('motion');assert.match(el('motionStatus').textContent,/unavailable/);
});
