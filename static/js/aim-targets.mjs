// 0.07 degrees per count × default in-game sensitivity 0.35.
export const sensitivity = .07 * .35 * Math.PI / 180;
export const pitchLimit = Math.PI / 3;
export function cameraDelta(counts, configuredSensitivity=.35, calibration=1) {
  return counts * sensitivity * (configuredSensitivity/.35) * calibration;
}
export function targetOffset(time, phase, moving=true) {
  return {x:moving?Math.sin(time*1.25+phase)*1.1:0,y:0};
}
export function popScale(timeSinceHit) {
  return Math.max(0,1-timeSinceHit/.12)**2;
}
export function clearTargetPosition(x,z,bounds,boxes,radius=1.6) {
  return x>bounds[0]+radius&&x<bounds[1]-radius&&z>bounds[2]+radius&&z<bounds[3]-radius&&!boxes.some(b=>x>b.min.x-radius&&x<b.max.x+radius&&z>b.min.z-radius&&z<b.max.z+radius);
}

export function accuracyPercent(hits,shots) {
  return shots > 0 ? Math.round(hits / shots * 1000) / 10 : 0;
}
export function walkingPose(time,phase) {
  const stride=Math.sin(time*7+phase)*.38;
  return {stride,bob:Math.abs(Math.sin(time*7+phase))*.035};
}
