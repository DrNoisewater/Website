import { XRDevice, metaQuest3 } from 'iwer';
import { SyntheticEnvironmentModule } from '@iwer/sem';
const d=new XRDevice(metaQuest3);
d.installRuntime({ polyfillLayers:false, forceInstall:true });
d.installSEM(SyntheticEnvironmentModule); const sem=d.sem;

window.__xr={ d, sem };
