import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setupCamera} from '../../camera-controller.js';
test('controller acquires a fake track, recognizes a gesture, and releases resources on hide and inference failure',async()=>{
 let raf, detectorCloses=0, stops=0, trackEnded, sample, fail=false, checks=0, acquire, model, rejectModel=false;
 const win=new Map(),doc=new Map(), moves=[];
 const track={stop(){stops++},getSettings(){return {facingMode:'user'}},addEventListener(name,cb){assert.equal(name,'ended');trackEnded=cb}};
 const stream={getTracks:()=>[track],getVideoTracks:()=>[track]};
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{async getUserMedia(q){assert.equal(q.audio,false);return acquire ? acquire.promise : stream}}}});
 Object.assign(globalThis,{
  window:{addEventListener:(k,f)=>win.set(k,f)},
  document:{hidden:false,addEventListener:(k,f)=>doc.set(k,f)},
  requestAnimationFrame:f=>{raf=f;return 1},cancelAnimationFrame(){raf=undefined},
  cameraHarness:{
   async resolveFiles(base){assert.match(base,/tasks-vision@0\.10\.35\/wasm$/);return 'local-double'},
   async makeDetector(files,opt){
    assert.equal(files,'local-double');assert.equal(opt.baseOptions.delegate,'CPU');assert.equal(opt.runningMode,'VIDEO');
    if(rejectModel)throw Error('model rejected');
    if(model)await model.promise;
    return {close(){detectorCloses++},detectForVideo(){checks++;if(fail)throw Error('inference failed');return {landmarks:sample?[Array.from({length:10},()=>sample)]:[]}}};
   },
  },
 });
 const ui=()=>({events:new Map(),style:{},addEventListener(k,f){this.events.set(k,f)},emit(k='click'){return this.events.get(k)()}});
 const button=ui(),stopButton=ui(),panel=ui(),video=Object.assign(ui(),{readyState:2,currentTime:1,clientWidth:100,clientHeight:100,async play(){}}),dot=ui(),status=ui(),live=ui();
 setupCamera({button,stopButton,panel,video,dot,status,live,onMove:m=>moves.push(m)});
 await button.emit();assert.equal(video.srcObject,stream);assert.equal(panel.hidden,false);assert.match(status.textContent,/Camera on/);
 sample={x:.5,y:.5};raf(100);assert.equal(dot.hidden,false);
 raf(130);assert.equal(checks,1,'throttled frames do not trigger another inference');
 sample={x:.33,y:.5};video.currentTime++;raf(200);assert.deepEqual(moves,['right']);assert.equal(dot.style.left,'74px');
 sample=null;video.currentTime++;raf(290);
 assert.equal(dot.hidden,false,'a brief tracking gap keeps the last dot');
 video.currentTime++;raf(600);assert.equal(dot.hidden,true);assert.match(live.textContent,/Hand lost/);
 win.get('orientationchange')();assert.match(live.textContent,/Orientation changed/);
 const pendingFrame=raf;
 document.hidden=true;doc.get('visibilitychange')();pendingFrame(690);
 assert.equal(video.srcObject,null);assert.equal(stops,1);assert.equal(detectorCloses,1);assert.equal(raf,undefined);
 trackEnded();assert.equal(stops,1,'stale track event is ignored after cleanup');
 document.hidden=false;await button.emit();await button.emit();assert.equal(detectorCloses,2);assert.equal(stops,2);
 await button.emit();fail=true;video.currentTime++;raf(700);assert.match(status.textContent,/Hand tracking stopped/);
 assert.equal(stops,3);assert.equal(detectorCloses,3);assert.equal(raf,undefined);
 fail=false;rejectModel=true;await button.emit();assert.match(status.textContent,/model could not start/);
 assert.equal(stops,4);assert.equal(detectorCloses,3);
 rejectModel=false;await button.emit();trackEnded();assert.match(status.textContent,/Camera stopped/);
 assert.equal(stops,5);assert.equal(detectorCloses,4);
 acquire=Promise.withResolvers();const pending=button.emit();assert.equal(button.disabled,true);
 document.hidden=true;doc.get('visibilitychange')();acquire.resolve(stream);await pending;
 assert.equal(video.srcObject,null);assert.equal(stops,6);assert.equal(detectorCloses,4);
 acquire=undefined;document.hidden=false;
 model=Promise.withResolvers();const late=button.emit();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(video.srcObject,stream);
 stopButton.emit();model.resolve();await late;
 assert.equal(video.srcObject,null);assert.equal(stops,7);assert.equal(detectorCloses,5);assert.equal(raf,undefined);
 model=Promise.withResolvers();const rejected=button.emit();
 await new Promise(resolve=>setImmediate(resolve));
 stopButton.emit();const statusAfterStop=status.textContent;model.reject(Error('late setup rejection'));await rejected;
 assert.equal(status.textContent,statusAfterStop);
 assert.equal(stops,8);assert.equal(detectorCloses,5);assert.equal(video.srcObject,null);
});
