// Shared by the server engine and the browser: which directions a fighter will hit with a given action.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Patterns = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const shapeToPattern = (shape, ownArrows) => {
    if (shape === 'all') return { arrows: ['L', 'F', 'R'], all: true, none: false };
    if (shape === 'lane3') return { arrows: ['L', 'F', 'R'], all: false, none: false };
    if (shape === 'F') return { arrows: ['F'], all: false, none: false };
    return { arrows: ownArrows.slice(), all: false, none: false };
  };
  const megawatt = (arrows) => (arrows.includes('F') ? ['F'] : [arrows[0]]);

  // f: fighter data, unit: { timed }, action: { type, choice }, ctx: { copied: fighter data of enemy across (Kirby), base: pattern of combo base }
  function pattern(f, unit, action, ctx = {}) {
    const type = (action && action.type) || 'attack';
    const own = f.forms ? f.forms[(unit && unit.form) || f.startForm].arrows : f.arrows;
    const arm = unit && unit.timed && unit.timed.arm && unit.timed.arm.name;
    if (type === 'final') return shapeToPattern(f.final.shape, own);
    if (type === 'combo') return ctx.base || { arrows: [], all: false, none: true };
    if (type === 'skill') {
      let sk = f.skill;
      if (sk.kind === 'Copy') {
        if (!ctx.copied || ctx.copied.id === f.id) return { arrows: [], all: false, none: true };
        sk = ctx.copied.skill;
        if (sk.kind === 'Copy') return { arrows: [], all: false, none: true };
      }
      if (sk.kind === 'Support') return { arrows: [], all: false, none: true };
      if (sk.shape) return shapeToPattern(sk.shape, own);
      if (f.forms && f.forms[action.choice]) return { arrows: f.forms[action.choice].arrows.slice(), all: false, none: false };
      if (f.id === 'hero' && action.choice === 'Bang') return shapeToPattern('lane3', own);
      if (f.id === 'sora' && action.choice === 'Thundaga') return shapeToPattern('lane3', own);
      if (f.id === 'minmin' && action.choice === 'Megawatt') return { arrows: megawatt(own), all: false, none: false };
      if (f.id === 'minmin' && action.choice && action.choice !== 'Megawatt') return { arrows: own.slice(), all: false, none: false };
      return { arrows: arm === 'Megawatt' ? megawatt(own) : own.slice(), all: false, none: false };
    }
    return { arrows: arm === 'Megawatt' ? megawatt(own) : own.slice(), all: false, none: false };
  }

  const OFF = { L: -1, F: 0, R: 1 };
  const DIR = { F: 'Front', L: 'Right', R: 'Left' }; // which side of the target a hit lands on
  return { pattern, OFF, DIR };
});
