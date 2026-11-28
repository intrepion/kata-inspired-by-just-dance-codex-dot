import type { Direction } from './camera.js';
type SensorHost = {isSecureContext:boolean;DeviceMotionEvent?: {prototype:DeviceMotionEvent;requestPermission?:()=>Promise<string>}};
// Phone held upright in portrait: x points right, y points toward the top.
// Linear acceleration is a rough gesture proxy, not pose recognition.
export function motionDirection(acceleration:{x:number|null;y:number|null}|null):Direction|null {
  if (!acceleration) return null;
  const {x, y} = acceleration;
  if (!Number.isFinite(x) || !Number.isFinite(y) || x===null || y===null) return null;
  const ax = Math.abs(x), ay = Math.abs(y);
  if (Math.max(ax, ay) < 4) return null;
  return ax > ay ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'up' : 'down');
}
export async function requestMotionAccess(host:SensorHost) {
  const Motion = host.DeviceMotionEvent;
  if (!Motion || !host.isSecureContext) return 'unavailable';
  try {
    return typeof Motion.requestPermission === 'function'
      ? (await Motion.requestPermission()) === 'granted' ? 'granted' : 'denied'
      : 'granted';
  } catch { return 'denied'; }
}
