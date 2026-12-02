import test from 'node:test';
import assert from 'node:assert/strict';
import {cameraDelta,pitchLimit,targetOffset,popScale,clearTargetPosition,accuracyPercent,walkingPose} from '../static/js/aim-targets.mjs';
test('direct mouse rotation scales counts and configuration',()=>{assert.ok(Math.abs(cameraDelta(100)-.0427605667)<1e-9);assert.equal(cameraDelta(-100),-cameraDelta(100));assert.equal(cameraDelta(100,.7),2*cameraDelta(100));assert.equal(pitchLimit,Math.PI/3);});
test('target motion uses bounded deterministic time instead of frame count',()=>{for(let t=0;t<60;t+=.1){const p=targetOffset(t,0);assert.ok(Math.abs(p.x)<=1.1);assert.equal(p.y,0);}assert.notEqual(targetOffset(0,0).x,targetOffset(1,0).x);});
test('pop reaches zero in 120 milliseconds',()=>{assert.equal(popScale(0),1);assert.ok(popScale(.06)>0&&popScale(.06)<1);assert.equal(popScale(.12),0);assert.equal(popScale(1),0);});
test('random spawn validation rejects walls and boundaries',()=>{const boxes=[{min:{x:-1,z:-1},max:{x:1,z:1}}],bounds=[-10,10,-10,10];assert.equal(clearTargetPosition(0,0,bounds,boxes),false);assert.equal(clearTargetPosition(9,0,bounds,boxes),false);assert.equal(clearTargetPosition(5,5,bounds,boxes),true);});

test('live accuracy counts hits per shot, including misses and reset',()=>{assert.equal(accuracyPercent(0,0),0);assert.equal(accuracyPercent(1,1),100);assert.equal(accuracyPercent(1,2),50);assert.equal(accuracyPercent(2,3),66.7);assert.equal(accuracyPercent(0,5),0);});
test('walking articulates limbs and keeps feet near the floor',()=>{assert.notEqual(walkingPose(0,0).stride,walkingPose(.1,0).stride);for(let t=0;t<5;t+=.01){const pose=walkingPose(t,1);assert.ok(Math.abs(pose.stride)<=.38);assert.ok(pose.bob>=0&&pose.bob<=.035);}});
