import { useFrame, useThree } from '@react-three/fiber';
import { N8AOPass } from 'n8ao';
import { useEffect, useMemo } from 'react';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';

/** Soft contact shadows where furniture meets the floor and walls. Frames are drawn only when something changes, so this stays cheap. */
export function Effects({ light }: { light: boolean }) {
  const { gl, scene, camera, size, viewport } = useThree();
  const { composer, ao } = useMemo(() => {
    const c = new EffectComposer(gl);
    const pass = new N8AOPass(scene, camera, size.width, size.height);
    pass.configuration.aoRadius = 0.5;
    pass.configuration.distanceFalloff = 0.6;
    pass.configuration.intensity = 4.2;
    pass.configuration.color.set('#3a200c');
    pass.configuration.gammaCorrection = false; // OutputPass does tone mapping and colour space once, at the end
    pass.configuration.halfRes = light;
    pass.setQualityMode(light ? 'Low' : 'Medium');
    c.addPass(pass);
    c.addPass(new OutputPass());
    c.addPass(new SMAAPass());
    return { composer: c, ao: pass };
    // Size is applied below so a resize does not rebuild the whole chain.
  }, [gl, scene, camera, light]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { composer.setPixelRatio(viewport.dpr); composer.setSize(size.width, size.height); }, [composer, size, viewport.dpr]);
  useEffect(() => () => { ao.dispose?.(); composer.dispose(); }, [composer, ao]);
  useFrame(() => { composer.render(); }, 1);
  return null;
}
