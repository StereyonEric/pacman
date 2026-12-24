// Loads the DOM-free sim + levels into Node and returns their top-level bindings.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import vm from 'vm';
export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const simFiles = () => [...['core', 'world', 'entities', 'mech', 'bosses'].map(f => `src/sim/${f}.js`), ...fs.readdirSync(path.join(ROOT, 'src/sim')).filter(f => !/^(core|world|entities|bosses|mech)\.js$/.test(f)).sort().map(f => 'src/sim/' + f), ...fs.readdirSync(path.join(ROOT, 'src/levels')).filter(f => f.endsWith('.js')).sort().map(f => 'src/levels/' + f)];
export function loadSim() {
  const names = 'T,HZ,DT,IN,PH,EN,LEG,TF,STAGES,STAGE_IDS,compileStage,newWorld,stepWorld,cloneW,tAt,sol,oneway,freeAt,respawn,givePower,setT,emit,WATER,LAVA,SPIKE,SPIKED,PHA,PHB,BRICK,CRACK,GATE,SOLID,AIR,HIDDEN,FAKE,ONEWAY,LEAF,F_SOL,comboMult,ARENAS,spawn,die,pitFall,bossOf,bossDmg,isSlope,LOCK,BARS,QSAND,PDIR,LETTERS,nextOf,wOf,nOf,isDeep,stagesIn,stageLabel,hookNear,flowAt';
  const src = simFiles().map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n;\n') + `\n;({${names}})`;
  return vm.runInThisContext('(()=>{' + src.replace(/;\(\{([^}]*)\}\)$/, 'return {$1}') + '})()', { filename: 'sim.js' });
}
