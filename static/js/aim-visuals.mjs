import {daylightSky} from './aim-art.mjs';
import * as T from '../vendor/three.module.js';
import {EffectComposer} from '../vendor/three-addons/postprocessing/EffectComposer.js';
import {RenderPass} from '../vendor/three-addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from '../vendor/three-addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from '../vendor/three-addons/postprocessing/OutputPass.js';
import {ShaderPass} from '../vendor/three-addons/postprocessing/ShaderPass.js';
import {FXAAShader} from '../vendor/three-addons/shaders/FXAAShader.js';
import {RoomEnvironment} from '../vendor/three-addons/environments/RoomEnvironment.js';

/** Local lighting and HDR postprocessing; no network assets or inline shaders in HTML. */
export function createVisuals(renderer, scene, camera) {
  renderer.setClearColor(0xc4d4dc);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  scene.fog = new T.Fog(0xc4d4dc, 35, 100);

  const sky=daylightSky();scene.background=sky;

  const pmrem = new T.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, .04);
  scene.environment = environment.texture;
  room.dispose(); pmrem.dispose();

  scene.add(new T.AmbientLight(0xa4bbd0, .3));
  scene.add(new T.HemisphereLight(0xdceeff, 0x99846b, 1.3));
  const key = new T.DirectionalLight(0xffefdb, 2.8);
  key.position.set(-16, 28, 12); key.target.position.set(0, 0, -8);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {left:-36,right:36,top:36,bottom:-36,near:1,far:100});
  key.shadow.bias = -.00015; key.shadow.normalBias = .025;
  scene.add(key, key.target);
  const rim = new T.DirectionalLight(0xdceeff, .35); rim.position.set(14, 9, -24); scene.add(rim);

  // Only HDR emissive targets cross this threshold; ordinary surfaces stay crisp.
  const supported = renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float');
  let composer, bloom, output, aa, renderPass;
  if (supported) {
    composer = new EffectComposer(renderer);
    renderPass = new RenderPass(scene, camera);
    bloom = new UnrealBloomPass(new T.Vector2(1,1), .12, .2, 1.8);
    output = new OutputPass(); aa = new ShaderPass(FXAAShader);
    composer.addPass(renderPass); composer.addPass(bloom); composer.addPass(output); composer.addPass(aa);
  }
  let disposed = false;
  return {
    bloomAvailable: supported,
    resize(width, height) {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2200000 / (width * height)));
      renderer.setPixelRatio(ratio); renderer.setSize(width, height, false);
      if (composer) {
        composer.setPixelRatio(ratio); composer.setSize(width,height);
        aa.material.uniforms.resolution.value.set(1/(width*ratio),1/(height*ratio));
      }
    },
    render(dt) { if (!disposed) { if (composer) composer.render(dt); else renderer.render(scene,camera); } },
    dispose() {
      if (disposed) return; disposed = true;
      for (const pass of [renderPass,bloom,output,aa]) pass?.dispose();
      composer?.dispose(); environment.dispose(); sky.dispose(); key.shadow.dispose();
    },
  };
}
