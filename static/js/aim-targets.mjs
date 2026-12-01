export const sensitivity = 0.002;
export const pitchLimit = Math.PI / 3;
export function cameraDelta(counts, configuredSensitivity=.35, calibration=1) {
  return counts * sensitivity * (configuredSensitivity/.35) * calibration;
}
export function targetOffset(time, phase, moving=true) {
  return {x:moving?Math.sin(time*1.25+phase)*1.1:0,y:.07+Math.sin(time*1.8+phase)*.06};
}
export function popScale(timeSinceHit) {
  return Math.max(0,1-timeSinceHit/.12)**2;
}
export function clearTargetPosition(x,z,bounds,boxes,radius=1.6) {
  return x>bounds[0]+radius&&x<bounds[1]-radius&&z>bounds[2]+radius&&z<bounds[3]-radius&&!boxes.some(b=>x>b.min.x-radius&&x<b.max.x+radius&&z>b.min.z-radius&&z<b.max.z+radius);
}
