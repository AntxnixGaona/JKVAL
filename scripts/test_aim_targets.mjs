import test from 'node:test';
import assert from 'node:assert/strict';
import {cameraDelta,pitchLimit,targetOffset,popScale,clearTargetPosition} from '../static/js/aim-targets.mjs';
test('direct mouse rotation scales counts and configuration',()=>{assert.equal(cameraDelta(100),.2);assert.equal(cameraDelta(-100),-.2);assert.equal(cameraDelta(100,.7),.4);assert.equal(pitchLimit,Math.PI/3);});
test('target motion uses bounded deterministic time instead of frame count',()=>{for(let t=0;t<60;t+=.1){const p=targetOffset(t,0);assert.ok(Math.abs(p.x)<=1.1);assert.ok(p.y>=.01-.00001&&p.y<=.13);}assert.notEqual(targetOffset(0,0).x,targetOffset(1,0).x);});
test('pop reaches zero in 120 milliseconds',()=>{assert.equal(popScale(0),1);assert.ok(popScale(.06)>0&&popScale(.06)<1);assert.equal(popScale(.12),0);assert.equal(popScale(1),0);});
test('random spawn validation rejects walls and boundaries',()=>{const boxes=[{min:{x:-1,z:-1},max:{x:1,z:1}}],bounds=[-10,10,-10,10];assert.equal(clearTargetPosition(0,0,bounds,boxes),false);assert.equal(clearTargetPosition(9,0,bounds,boxes),false);assert.equal(clearTargetPosition(5,5,bounds,boxes),true);});
