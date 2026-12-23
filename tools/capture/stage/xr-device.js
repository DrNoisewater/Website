import { XRDevice, metaQuest3 } from 'iwer';
const d = new XRDevice(metaQuest3);
d.installRuntime({ polyfillLayers: false, forceInstall: true });
window.__xr = { d };
