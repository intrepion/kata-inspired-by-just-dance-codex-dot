import {registerHooks} from 'node:module';
const resolved=new URL('./vision-double.mjs',import.meta.url).href;
const pinned='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/vision_bundle.mjs';
registerHooks({resolve(specifier,context,next){
 if(specifier===pinned&&/\/camera-controller\.(js|ts)$/.test(context.parentURL??''))return {url:resolved,shortCircuit:true};
 return next(specifier,context);
}});
