import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const checkout = process.argv[2] || '.';
const {cleanGraph, createEvaluator} = await import(pathToFileURL(resolve(checkout, 'src/model.js')));
const batchSize = 400;

for (const name of ['shared-noise', 'glass', 'fluid']) {
 const graph = cleanGraph(JSON.parse(readFileSync(new URL('../examples/' + name + '.llnodes.json', import.meta.url))));
 const shapeIndex = graph.nodes.findIndex(node => node.data.kind === 'shapes');
 for (const mode of ['playback', 'edit']) {
  const evaluator = createEvaluator();
  function runBatch(count) {
   const start = performance.now();
   for (let frame = 0; frame < count; frame++) {
    let current = graph;
    let time = (frame % 180) / 60;
    if (mode === 'edit') {
     const nodes = graph.nodes.slice();
     const shape = nodes[shapeIndex];
     nodes[shapeIndex] = {...shape, data: {...shape.data, params: {...shape.data.params, x: frame % 100}}};
     current = {...graph, nodes};
     time = 0;
    }
    const result = evaluator.evaluate(current, current.preview, time);
    if (result.error) throw new Error(name + ': ' + result.error);
   }
   return performance.now() - start;
  }

  runBatch(500);
  const samples = Array.from({length: 7}, () => runBatch(batchSize)).sort((a, b) => a - b);
  const microseconds = samples[3] * 1000 / batchSize;
  console.log(name, mode, microseconds.toFixed(2), 'µs/evaluation');
 }
}
