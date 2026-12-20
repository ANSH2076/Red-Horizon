import science from './data/homecoming-science.json' with {type:'json'};

// Pure story adapter. The model's flags select limits, not measured chemistry.
// Earlier mined ice became ship supplies; these cards concern the dust sample.
export function buildLabFindings(mission = {}) {
  const flags = mission?.flags || {};
  const integrity = !flags.sampleCollected ? 'no-sample'
    : !flags.sampleSealed && !flags.returnSampleContained ? 'unsealed'
    : !flags.contaminationCleaned ? 'contamination-uncertain'
    : !flags.sampleSealed ? 'late-contained' : 'protected';
  const route = flags.exploreLongRoute ? 'long' : 'short';
  const location = science.routeContexts[flags.sampleCollected ? 'collected' : 'missing'][route];
  return science.findings.map(definition => ({
    id:definition.id,
    title:definition.title,
    result:definition.results[integrity],
    context:'TRAINING LAB: a fictional comparison. ' + (definition.id === 'lab-integrity'
      ? science.integrityContexts[integrity]
      : definition.context + (definition.id === 'lab-grains' ? ' ' + location : '')),
    visual:definition.visual,
    integrity,
    sourceRefs:[...definition.sourceRefs],
  }));
}
