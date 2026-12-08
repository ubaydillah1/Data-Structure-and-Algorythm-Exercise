/**
 * General JavaScript Execution & Call Stack Visualizer (Loupe Inspired)
 * Traces ANY JavaScript function, recursion, loops, variables, and console output.
 */

// Preset algorithms
const PRESETS = {
  hanoi: {
    name: "Tower of Hanoi (Rekursi)",
    type: "hanoi",
    code: `function towerOfHanoi(n, fromRod, toRod, usingRod) {
  if (n === 1) {
    console.log(\`Move disk 1 from \${fromRod} to \${toRod}\`);
    return;
  }

  towerOfHanoi(n - 1, fromRod, usingRod, toRod);
  console.log(\`Move disk \${n} from \${fromRod} to \${toRod}\`);

  towerOfHanoi(n - 1, usingRod, toRod, fromRod);
}

towerOfHanoi(3, "A", "B", "C");`
  },

  mergeSort: {
    name: "Merge Sort (Divide & Conquer)",
    type: "array",
    code: `function mergeSort(arr) {
  if (arr.length < 2) {
    return arr;
  }

  const mid = Math.floor(arr.length / 2);
  const leftArr = arr.slice(0, mid);
  const rightArr = arr.slice(mid);

  return merge(mergeSort(leftArr), mergeSort(rightArr));
}

function merge(leftArr, rightArr) {
  const sortedArr = [];

  while (leftArr.length && rightArr.length) {
    if (leftArr[0] <= rightArr[0]) {
      sortedArr.push(leftArr.shift());
    } else {
      sortedArr.push(rightArr.shift());
    }
  }

  return [...sortedArr, ...leftArr, ...rightArr];
}

const arr = [5, 4, 3, 2, 1];
console.log("Hasil Akhir:", mergeSort(arr));`
  },

  fibonacci: {
    name: "Fibonacci (Tree Recursion)",
    type: "generic",
    code: `function fibonacci(n) {
  if (n <= 1) {
    return n;
  }

  const left = fibonacci(n - 1);
  const right = fibonacci(n - 2);

  return left + right;
}

console.log("Fibonacci(4) =", fibonacci(4));`
  },

  factorial: {
    name: "Factorial (Linear Recursion)",
    type: "generic",
    code: `function factorial(n) {
  if (n <= 1) {
    return 1;
  }

  return n * factorial(n - 1);
}

console.log("Factorial(4) =", factorial(4));`
  },

  bubbleSort: {
    name: "Bubble Sort (Nested Loops)",
    type: "array",
    code: `function bubbleSort(arr) {
  let swapped;
  do {
    swapped = false;
    for (let i = 0; i < arr.length - 1; i++) {
      if (arr[i] > arr[i + 1]) {
        let temp = arr[i];
        arr[i] = arr[i + 1];
        arr[i + 1] = temp;
        swapped = true;
        console.log(\`Swap \${arr[i + 1]} & \${arr[i]}:\`, [...arr]);
      }
    }
  } while (swapped);
  return arr;
}

const angka = [4, 2, 5, 1, 3];
bubbleSort(angka);`
  },

  binarySearch: {
    name: "Binary Search (Iterative)",
    type: "array",
    code: `function binarySearch(arr, target) {
  let left = 0;
  let right = arr.length - 1;

  while (left <= right) {
    let mid = Math.floor((left + right) / 2);
    if (target === arr[mid]) {
      console.log(\`Target \${target} ditemukan di index \${mid}\`);
      return mid;
    }
    if (target < arr[mid]) {
      right = mid - 1;
    } else {
      left = mid + 1;
    }
  }

  return -1;
}

const list = [1, 3, 5, 7, 9, 11];
binarySearch(list, 7);`
  }
};

// Global State
let rawSourceCode = PRESETS.hanoi.code;
let traceSteps = [];
let currentStepIndex = 0;
let isPlaying = false;
let playTimer = null;
let activePresetKey = 'hanoi';
let activeStageView = 'tree'; // 'tree' | 'data'

// DOM Elements
const codeViewerEl = document.getElementById('codeViewer');
const codeEditorAreaEl = document.getElementById('codeEditorArea');
const btnToggleEdit = document.getElementById('btnToggleEdit');
const btnRunCode = document.getElementById('btnRunCode');
const presetSelectEl = document.getElementById('presetSelect');

const callStackBoxEl = document.getElementById('callStackBox');
const stackDepthBadgeEl = document.getElementById('stackDepthBadge');
const consoleLogsBoxEl = document.getElementById('consoleLogsBox');
const btnClearConsole = document.getElementById('btnClearConsole');

const explanationTextEl = document.getElementById('explanationText');
const scopeVarsEl = document.getElementById('scopeVars');
const visDynamicContainerEl = document.getElementById('visDynamicContainer');
const stageTitleEl = document.getElementById('stageTitle');
const tabTreeEl = document.getElementById('tabTree');
const tabDataEl = document.getElementById('tabData');

const workspaceEl = document.getElementById('workspace');
const codePanelEl = document.getElementById('codePanel');
const panelResizerEl = document.getElementById('panelResizer');
const sidebarPanelEl = document.getElementById('sidebarPanel');
const btnToggleSidebarEl = document.getElementById('btnToggleSidebar');

const btnPrev = document.getElementById('btnPrev');
const btnNext = document.getElementById('btnNext');
const btnPlayPause = document.getElementById('btnPlayPause');
const btnReset = document.getElementById('btnReset');
const speedSliderEl = document.getElementById('speedSlider');
const scrubberSliderEl = document.getElementById('scrubberSlider');
const stepCounterBadgeEl = document.getElementById('stepCounterBadge');

// Helper to safely clone objects
function safeClone(data) {
  if (data === undefined) return undefined;
  if (data === null) return null;
  if (typeof data === 'function') return '[Function]';
  try {
    return JSON.parse(JSON.stringify(data));
  } catch (e) {
    if (Array.isArray(data)) return data.map(safeClone);
    return String(data);
  }
}

// Format values for human-readable display
function formatVal(val) {
  if (val === undefined) return 'undefined';
  if (val === null) return 'null';
  if (typeof val === 'string') return `"${val}"`;
  if (Array.isArray(val)) return `[${val.map(formatVal).join(', ')}]`;
  if (typeof val === 'object') {
    return `{ ${Object.entries(val).map(([k, v]) => `${k}: ${formatVal(v)}`).join(', ')} }`;
  }
  return String(val);
}

// -------------------------------------------------------------
// GENERAL CODE INSTRUMENTER & RUNNER
// -------------------------------------------------------------

function instrumentCode(source) {
  const lines = source.split('\n');
  const transformed = [];
  let braceDepth = 0;
  const functionStack = [];

  // Helper to extract local variables declared inside function body
  function extractLocalVars(fnBodyLines) {
    const vars = new Set();
    const varRegex = /(?:const|let|var)\s+([a-zA-Z0-9_$]+)/g;
    fnBodyLines.forEach(l => {
      let m;
      while ((m = varRegex.exec(l)) !== null) {
        vars.add(m[1]);
      }
    });
    return Array.from(vars);
  }

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    let line = lines[i];
    const trimmed = line.trim();

    // Check function declaration: function name(a, b, c) {
    const fnMatch = trimmed.match(/^function\s+([a-zA-Z0-9_$]+)\s*\(([^)]*)\)\s*\{/);
    if (fnMatch) {
      const fnName = fnMatch[1];
      const params = fnMatch[2].split(',').map(p => p.trim()).filter(Boolean);
      
      const bodyLines = lines.slice(i, i + 80);
      const locals = extractLocalVars(bodyLines);
      const allScopeVars = Array.from(new Set([...params, ...locals]));

      const scopeFnName = `__scope_${fnName}_${lineNum}`;
      const currentFn = {
        name: fnName,
        params: params,
        startDepth: braceDepth,
        scopeFnName: scopeFnName
      };
      functionStack.push(currentFn);

      braceDepth += (line.match(/\{/g) || []).length;
      braceDepth -= (line.match(/\}/g) || []).length;

      const scopeGetters = allScopeVars.map(v => `"${v}": __getVar(() => ${v})`).join(', ');

      transformed.push(line);
      transformed.push(`  __t.enter("${fnName}", { ${params.map(p => `"${p}": __getVar(() => ${p})`).join(', ')} }, ${lineNum});`);
      transformed.push(`  const ${scopeFnName} = () => ({ ${scopeGetters} });`);
      transformed.push(`  try {`);
      continue;
    }

    const openCount = (line.match(/\{/g) || []).length;
    const closeCount = (line.match(/\}/g) || []).length;

    // Check if exiting a function body
    if (functionStack.length > 0) {
      const topFn = functionStack[functionStack.length - 1];
      if (braceDepth - closeCount <= topFn.startDepth && closeCount > 0 && trimmed === '}') {
        braceDepth += openCount;
        braceDepth -= closeCount;
        transformed.push(`  } finally { __t.exit("${topFn.name}", ${lineNum}); }`);
        transformed.push(line);
        functionStack.pop();
        continue;
      }
    }

    braceDepth += openCount;
    braceDepth -= closeCount;

    // Scope getter reference for current line
    const currentFn = functionStack[functionStack.length - 1];
    const scopeRef = currentFn ? `(typeof ${currentFn.scopeFnName} === 'function' ? ${currentFn.scopeFnName} : () => ({}))` : '(() => ({}))';

    // Handle return statement
    if (trimmed.startsWith('return ') || trimmed === 'return;' || trimmed === 'return') {
      const indent = line.substring(0, line.indexOf(trimmed));
      const retExpr = (trimmed === 'return;' || trimmed === 'return') ? 'undefined' : trimmed.substring(7).replace(/;$/, '');
      
      transformed.push(`${indent}__t.step(${lineNum}, ${scopeRef});`);
      transformed.push(`${indent}return __t.ret(${retExpr}, ${lineNum});`);
      continue;
    }

    // Handle while loops
    if (trimmed.startsWith('while (') || trimmed.startsWith('while(')) {
      const indent = line.substring(0, line.indexOf(trimmed));
      const firstParen = line.indexOf('(');
      const lastParen = line.lastIndexOf(')');
      const condition = line.substring(firstParen + 1, lastParen);
      const rest = line.substring(lastParen + 1);

      transformed.push(`${indent}while (__t.step(${lineNum}, ${scopeRef}) && (${condition}))${rest}`);
      continue;
    }

    // Handle console.log
    if (trimmed.includes('console.log(')) {
      const indent = line.substring(0, line.indexOf(trimmed));
      transformed.push(`${indent}__t.step(${lineNum}, ${scopeRef});`);
      transformed.push(line);
      continue;
    }

    // Statements
    if (trimmed && !trimmed.startsWith('//') && !trimmed.startsWith('/*') && trimmed !== '{' && trimmed !== '}') {
      const indent = line.substring(0, line.indexOf(trimmed));
      if (!trimmed.startsWith('else')) {
        transformed.push(`${indent}__t.step(${lineNum}, ${scopeRef});`);
      }
    }

    transformed.push(line);
  }

  return transformed.join('\n');
}

// Execute and record steps
function runAndTraceCode(source) {
  const steps = [];
  const callStack = [];
  const consoleOutput = [];
  const sourceLines = source.split('\n');
  let stepCounter = 0;
  const MAX_STEPS = 600;

  // Execution Tree state (for indented nested call view)
  let nextNodeId = 0;
  const treeNodes = {};
  const rootNode = {
    id: nextNodeId++,
    name: "Global Context",
    args: {},
    depth: 0,
    parentId: null,
    callSiteLine: null,
    defLine: 1,
    currentLine: 1,
    currentLineText: (sourceLines[0] || '').trim(),
    status: 'running',
    returnValue: undefined,
    hasReturned: false,
    items: []
  };
  treeNodes[rootNode.id] = rootNode;
  const activeNodeStack = [rootNode];

  // Global context initial step
  callStack.push({ name: "Global Context", args: {} });
  steps.push({
    line: 1,
    type: 'START',
    stack: safeClone(callStack),
    tree: safeClone(treeNodes),
    activeNodeId: rootNode.id,
    vars: {},
    logs: [],
    note: "Program dimulai dalam Global Execution Context."
  });

  const tracer = {
    step(line, getVarsFn) {
      stepCounter++;
      if (stepCounter > MAX_STEPS) {
        throw new Error(`Batas eksekusi terlampaui (${MAX_STEPS} steps). Pastikan rekursi atau perulangan memiliki kondisi berhenti.`);
      }

      let vars = {};
      try {
        if (typeof getVarsFn === 'function') {
          vars = getVarsFn() || {};
        }
      } catch (e) {
        vars = {};
      }

      // Filter out undefined vars to keep scope clean
      const cleanVars = {};
      for (let k in vars) {
        if (vars[k] !== undefined) cleanVars[k] = vars[k];
      }

      const activeNode = activeNodeStack[activeNodeStack.length - 1];
      if (activeNode) {
        activeNode.currentLine = line;
        activeNode.currentLineText = (sourceLines[line - 1] || '').trim();
        activeNode.status = 'running';
      }

      const activeFrame = callStack[callStack.length - 1];
      let note = `Mengeksekusi baris ${line}`;
      if (activeFrame && activeFrame.name !== 'Global Context') {
        note = `Di dalam <strong>${activeFrame.name}()</strong>: mengeksekusi baris ${line}`;
      }

      steps.push({
        line,
        type: 'STEP',
        stack: safeClone(callStack),
        tree: safeClone(treeNodes),
        activeNodeId: activeNode ? activeNode.id : 0,
        vars: safeClone(cleanVars),
        logs: safeClone(consoleOutput),
        note: note
      });
      return true;
    },

    enter(name, args, line) {
      const parentNode = activeNodeStack[activeNodeStack.length - 1];
      const callSiteLine = parentNode ? parentNode.currentLine : line;
      if (parentNode) {
        parentNode.status = 'waiting';
      }

      const newNode = {
        id: nextNodeId++,
        name,
        args: safeClone(args),
        depth: parentNode ? parentNode.depth + 1 : 0,
        parentId: parentNode ? parentNode.id : null,
        callSiteLine,
        defLine: line,
        currentLine: line,
        currentLineText: (sourceLines[line - 1] || '').trim(),
        status: 'running',
        returnValue: undefined,
        hasReturned: false,
        items: []
      };
      treeNodes[newNode.id] = newNode;
      if (parentNode) {
        parentNode.items.push({ kind: 'child', nodeId: newNode.id });
      }
      activeNodeStack.push(newNode);

      callStack.push({ name, args: safeClone(args), line });
      const argsStr = Object.entries(args).map(([k, v]) => `${k}=${formatVal(v)}`).join(', ');
      steps.push({
        line,
        type: 'CALL',
        stack: safeClone(callStack),
        tree: safeClone(treeNodes),
        activeNodeId: newNode.id,
        vars: safeClone(args),
        logs: safeClone(consoleOutput),
        note: `Memanggil <strong>${name}(${argsStr})</strong> dari baris ${callSiteLine}. Frame baru didorong (PUSH) ke Call Stack!`
      });
    },

    exit(name, line) {
      const poppedNode = activeNodeStack.pop();
      if (poppedNode) {
        poppedNode.status = 'done';
      }
      const parentNode = activeNodeStack[activeNodeStack.length - 1];
      if (parentNode) {
        parentNode.status = 'running';
      }

      const popped = callStack.pop();
      steps.push({
        line,
        type: 'EXIT',
        stack: safeClone(callStack),
        tree: safeClone(treeNodes),
        activeNodeId: parentNode ? parentNode.id : 0,
        vars: {},
        logs: safeClone(consoleOutput),
        note: `Fungsi <strong>${popped ? popped.name : name}()</strong> selesai dieksekusi. Kembali ke <strong>${parentNode ? parentNode.name : 'Global'}()</strong>.`
      });
    },

    ret(value, line) {
      const activeNode = activeNodeStack[activeNodeStack.length - 1];
      if (activeNode) {
        activeNode.returnValue = safeClone(value);
        activeNode.hasReturned = true;
        activeNode.items.push({ kind: 'return', value: safeClone(value), line });
      }

      const top = callStack[callStack.length - 1];
      steps.push({
        line,
        type: 'RETURN',
        stack: safeClone(callStack),
        tree: safeClone(treeNodes),
        activeNodeId: activeNode ? activeNode.id : 0,
        vars: top ? safeClone(top.args) : {},
        value: safeClone(value),
        logs: safeClone(consoleOutput),
        note: `Fungsi me-return nilai: <code>${formatVal(value)}</code>`
      });
      return value;
    },

    log(...args) {
      const text = args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
      consoleOutput.push(text);

      const activeNode = activeNodeStack[activeNodeStack.length - 1];
      const currentLine = activeNode ? activeNode.currentLine : undefined;
      if (activeNode) {
        activeNode.items.push({ kind: 'log', text, line: currentLine });
      }

      steps.push({
        line: currentLine,
        type: 'LOG',
        stack: safeClone(callStack),
        tree: safeClone(treeNodes),
        activeNodeId: activeNode ? activeNode.id : 0,
        vars: {},
        logs: safeClone(consoleOutput),
        note: `Output console.log: <code>${text}</code>`
      });
    }
  };

  // Safe variable getter helper
  function __getVar(fn) {
    try {
      return fn();
    } catch (e) {
      return undefined;
    }
  }

  // Intercept console.log inside user code
  const customConsole = {
    log: (...args) => tracer.log(...args)
  };

  try {
    const transformedCode = instrumentCode(source);

    // Create execution scope
    const runner = new Function('__t', '__getVar', 'console', transformedCode);
    runner(tracer, __getVar, customConsole);

    rootNode.status = 'done';

    steps.push({
      line: sourceLines.length,
      type: 'FINISH',
      stack: [{ name: "Global Context (Selesai)", args: {} }],
      tree: safeClone(treeNodes),
      activeNodeId: rootNode.id,
      vars: {},
      logs: safeClone(consoleOutput),
      note: "🎉 <strong>SELESAI!</strong> Seluruh alur program telah berhasil dieksekusi tuntas."
    });

    return { steps, error: null };
  } catch (err) {
    return {
      steps,
      error: err.message || String(err)
    };
  }
}

// -------------------------------------------------------------
// DYNAMIC VISUALIZERS (Hanoi, Array Bars, Call Tree)
// -------------------------------------------------------------

function renderTowersOfHanoi(step) {
  const rods = { A: [3, 2, 1], B: [], C: [] };
  let lastMove = null;

  if (step.logs) {
    step.logs.forEach(msg => {
      const match = msg.match(/Move disk (\d+) from ([ABC]) to ([ABC])/);
      if (match) {
        const disk = parseInt(match[1]);
        const from = match[2];
        const to = match[3];
        const idx = rods[from].indexOf(disk);
        if (idx !== -1) {
          rods[from].splice(idx, 1);
          rods[to].push(disk);
          lastMove = `${from} ➔ ${to} (Disk ${disk})`;
        }
      }
    });
  }

  stageTitleEl.textContent = `TOWERS OF HANOI ${lastMove ? '• ' + lastMove : ''}`;

  visDynamicContainerEl.innerHTML = `
    <div class="towers-arena">
      <div class="peg-container">
        <div class="peg-rod"></div>
        <div class="peg-base"></div>
        <div class="disks-stack" id="pA"></div>
        <div class="peg-label">A <span>Asal</span></div>
      </div>
      <div class="peg-container">
        <div class="peg-rod"></div>
        <div class="peg-base"></div>
        <div class="disks-stack" id="pB"></div>
        <div class="peg-label">B <span>Tujuan</span></div>
      </div>
      <div class="peg-container">
        <div class="peg-rod"></div>
        <div class="peg-base"></div>
        <div class="disks-stack" id="pC"></div>
        <div class="peg-label">C <span>Bantuan</span></div>
      </div>
    </div>
  `;

  function fill(pegId, disks) {
    const el = document.getElementById(pegId);
    if (!el) return;
    el.innerHTML = '';
    disks.forEach(d => {
      const diskEl = document.createElement('div');
      diskEl.className = `disk disk-${d}`;
      diskEl.textContent = d;
      el.appendChild(diskEl);
    });
  }

  fill('pA', rods.A);
  fill('pB', rods.B);
  fill('pC', rods.C);
}

function renderArrayBars(step) {
  stageTitleEl.textContent = "ARRAY VISUALIZATION";
  let targetArr = null;

  // Look for array variables in active scope
  if (step.vars) {
    for (let key in step.vars) {
      if (Array.isArray(step.vars[key]) && step.vars[key].length > 0) {
        targetArr = step.vars[key];
        break;
      }
    }
  }

  // Or check return value
  if (!targetArr && Array.isArray(step.value)) {
    targetArr = step.value;
  }

  if (!targetArr) {
    targetArr = [5, 4, 3, 2, 1];
  }

  const maxVal = Math.max(...targetArr.map(Number).filter(n => !isNaN(n)), 6);
  let barsHtml = '';

  targetArr.forEach((val, idx) => {
    const num = Number(val);
    const heightPercent = isNaN(num) ? 40 : Math.max(16, (num / maxVal) * 85);
    barsHtml += `
      <div class="array-bar-wrapper">
        <div class="array-bar" style="height: ${heightPercent}%;">
          ${val}
        </div>
        <div class="array-index">[${idx}]</div>
      </div>
    `;
  });

  visDynamicContainerEl.innerHTML = `
    <div class="array-arena">
      ${barsHtml}
    </div>
  `;
}

function renderGenericVisual(step) {
  stageTitleEl.textContent = "EXECUTION FLOW";
  const activeFrame = step.stack && step.stack.length > 0 ? step.stack[step.stack.length - 1] : null;

  visDynamicContainerEl.innerHTML = `
    <div class="generic-tree-arena">
      <div class="generic-icon">⚡</div>
      <div class="generic-badge">
        ${activeFrame ? activeFrame.name + '()' : 'Global Scope'}
      </div>
      <div style="font-size: 0.85rem; color: #94a3b8; max-width: 320px;">
        ${activeFrame && activeFrame.args && Object.keys(activeFrame.args).length > 0 
          ? 'Argumen: ' + Object.entries(activeFrame.args).map(([k,v]) => `${k}=${formatVal(v)}`).join(', ')
          : 'Menjalankan instruksi sinkronus step-by-step.'}
      </div>
    </div>
  `;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderExecutionTree(step) {
  stageTitleEl.textContent = "ALUR FUNGSI (INDENTED TREE)";
  const tree = step.tree;
  const root = tree && tree[0];
  if (!root) {
    visDynamicContainerEl.innerHTML = '';
    return;
  }

  // Find all ancestor IDs of activeNodeId so we can highlight the active branch
  const activeBranchIds = new Set();
  let cursorId = step.activeNodeId;
  while (cursorId !== null && cursorId !== undefined && tree[cursorId]) {
    activeBranchIds.add(cursorId);
    cursorId = tree[cursorId].parentId;
  }

  function buildItemsHtml(items) {
    if (!items || items.length === 0) return '';
    let html = '';
    items.forEach(item => {
      if (item.kind === 'child') {
        html += buildNodeHtml(item.nodeId);
      } else if (item.kind === 'log') {
        html += `<div class="tree-event-row"><span>•</span><span>${escapeHtml(item.text)}</span></div>`;
      } else if (item.kind === 'return' && item.value !== undefined) {
        html += `<div class="tree-event-row event-return"><span>↩</span><span>return ${escapeHtml(formatVal(item.value))}</span></div>`;
      }
    });
    return html;
  }

  function buildNodeHtml(nodeId) {
    const node = tree[nodeId];
    if (!node) return '';

    const isActiveNode = node.id === step.activeNodeId && node.status !== 'done';
    const isWaiting = node.status === 'waiting';
    const isDone = node.status === 'done';
    const hasActiveDesc = activeBranchIds.has(node.id) && !isActiveNode;

    let rowClass = 'tree-row';
    if (isActiveNode) rowClass += ' is-active';
    else if (isWaiting) rowClass += ' is-waiting';
    else if (isDone) rowClass += ' is-done';

    let arrowHtml = '<span class="tree-arrow done-icon">✓</span>';
    if (isActiveNode) {
      arrowHtml = '<span class="tree-arrow active-arrow">➔</span>';
    } else if (isWaiting) {
      arrowHtml = '<span class="tree-arrow waiting-icon">⏳</span>';
    }

    const argsStr = node.args && Object.keys(node.args).length > 0
      ? Object.values(node.args).map(v => formatVal(v)).join(', ')
      : '';

    const originBadge = node.callSiteLine
      ? `<span class="tree-origin-badge">[L${node.callSiteLine}]</span>`
      : '';

    let rightTag = '';
    if (isActiveNode) {
      rightTag = `<span class="tree-active-line-badge">◀ line ${node.currentLine}</span>`;
    } else if (isDone && node.hasReturned && node.returnValue !== undefined) {
      rightTag = `<span class="tree-return-inline">➔ ${escapeHtml(formatVal(node.returnValue))}</span>`;
    }

    const inner = buildItemsHtml(node.items);
    const childrenHtml = inner ? `<div class="tree-children">${inner}</div>` : '';

    return `
      <div class="tree-node ${hasActiveDesc ? 'has-active-descendant' : ''}" data-node-id="${node.id}">
        <div class="${rowClass}">
          ${arrowHtml}
          <span class="tree-fn-name">${escapeHtml(node.name)}(<span class="tree-fn-args">${escapeHtml(argsStr)}</span>)</span>
          ${originBadge}
          ${rightTag}
        </div>
        ${childrenHtml}
      </div>
    `;
  }

  const rootItemsHtml = buildItemsHtml(root.items);
  visDynamicContainerEl.innerHTML = `<div class="tree-arena">${
    rootItemsHtml || '<div style="color:#64748b;font-size:0.84rem;padding:8px;">Tekan Next (➔) untuk mulai menjalankan fungsi...</div>'
  }</div>`;

  // Auto-scroll active element into view smoothly
  const activeTarget = visDynamicContainerEl.querySelector('.tree-row.is-active');
  if (activeTarget) {
    activeTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function renderVisualStage(step) {
  if (activeStageView === 'tree') {
    renderExecutionTree(step);
    return;
  }

  if (rawSourceCode.includes('towerOfHanoi') || activePresetKey === 'hanoi') {
    renderTowersOfHanoi(step);
  } else if (rawSourceCode.includes('Sort') || rawSourceCode.includes('arr') || activePresetKey === 'mergeSort' || activePresetKey === 'bubbleSort' || activePresetKey === 'binarySearch') {
    renderArrayBars(step);
  } else {
    renderGenericVisual(step);
  }
}

// -------------------------------------------------------------
// UI RENDERING & STEP SYNC
// -------------------------------------------------------------

function renderCodeLines(source) {
  codeViewerEl.innerHTML = '';
  const lines = source.split('\n');
  lines.forEach((lineText, idx) => {
    const lineNum = idx + 1;
    const lineDiv = document.createElement('div');
    lineDiv.className = 'code-line';
    lineDiv.id = `line-${lineNum}`;

    const arrowSpan = document.createElement('span');
    arrowSpan.className = 'line-arrow';
    arrowSpan.textContent = '➔';

    const numSpan = document.createElement('span');
    numSpan.className = 'line-number';
    numSpan.textContent = lineNum;

    const contentSpan = document.createElement('span');
    contentSpan.className = 'line-content';
    contentSpan.textContent = lineText;

    lineDiv.appendChild(arrowSpan);
    lineDiv.appendChild(numSpan);
    lineDiv.appendChild(contentSpan);
    codeViewerEl.appendChild(lineDiv);
  });
}

function renderCallStack(stack) {
  callStackBoxEl.innerHTML = '';
  stackDepthBadgeEl.textContent = `${stack.length} frame${stack.length > 1 ? 's' : ''}`;

  stack.forEach((frame, idx) => {
    const isTop = idx === stack.length - 1;
    const frameDiv = document.createElement('div');
    frameDiv.className = `stack-frame ${isTop ? 'active-frame' : ''}`;

    let argsHtml = '';
    if (frame.args && Object.keys(frame.args).length > 0) {
      argsHtml = `<div class="frame-args">${Object.entries(frame.args).map(([k, v]) => `${k}: ${formatVal(v)}`).join(', ')}</div>`;
    }

    frameDiv.innerHTML = `
      <div class="frame-title">
        <span>${frame.name}()</span>
        ${isTop ? '<span class="frame-badge">ACTIVE</span>' : ''}
      </div>
      ${argsHtml}
    `;
    callStackBoxEl.appendChild(frameDiv);
  });
}

function renderScopeVariables(vars) {
  scopeVarsEl.innerHTML = '';
  if (!vars || Object.keys(vars).length === 0) {
    scopeVarsEl.innerHTML = '<div class="var-chip"><span class="var-name">scope: </span><span class="var-val">Empty / Global</span></div>';
    return;
  }

  Object.entries(vars).forEach(([k, v]) => {
    const chip = document.createElement('div');
    chip.className = 'var-chip';
    chip.innerHTML = `<span class="var-name">${k}: </span><span class="var-val">${formatVal(v)}</span>`;
    scopeVarsEl.appendChild(chip);
  });
}

function renderConsole(logs, errorMsg) {
  consoleLogsBoxEl.innerHTML = '';
  if ((!logs || logs.length === 0) && !errorMsg) {
    consoleLogsBoxEl.innerHTML = '<div style="color: #64748b; font-style: italic; padding: 4px;">// output console.log akan muncul di sini...</div>';
    return;
  }

  if (logs) {
    logs.forEach(text => {
      const item = document.createElement('div');
      item.className = 'console-entry';
      item.innerHTML = `<span class="prompt">></span><span>${text}</span>`;
      consoleLogsBoxEl.appendChild(item);
    });
  }

  if (errorMsg) {
    const errItem = document.createElement('div');
    errItem.className = 'console-entry error-entry';
    errItem.innerHTML = `<span class="prompt">❌</span><span>${errorMsg}</span>`;
    consoleLogsBoxEl.appendChild(errItem);
  }

  consoleLogsBoxEl.scrollTop = consoleLogsBoxEl.scrollHeight;
}

function applyStep(index) {
  if (traceSteps.length === 0) return;
  if (index < 0) index = 0;
  if (index >= traceSteps.length) index = traceSteps.length - 1;
  currentStepIndex = index;

  const step = traceSteps[currentStepIndex];

  // 1. Highlight line in Code Viewer
  document.querySelectorAll('.code-line').forEach(el => el.classList.remove('active-line'));
  const activeLineEl = document.getElementById(`line-${step.line}`);
  if (activeLineEl) {
    activeLineEl.classList.add('active-line');
    activeLineEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // 2. Call Stack
  renderCallStack(step.stack || []);

  // 3. Variables Scope
  renderScopeVariables(step.vars);

  // 4. Narrative
  explanationTextEl.innerHTML = step.note || `Mengeksekusi langkah ke-${currentStepIndex + 1}`;

  // 5. Console
  renderConsole(step.logs);

  // 6. Dynamic Visualizer
  renderVisualStage(step);

  // 7. Scrubber and controls
  scrubberSliderEl.max = traceSteps.length - 1;
  scrubberSliderEl.value = currentStepIndex;
  stepCounterBadgeEl.textContent = `Step ${currentStepIndex} / ${traceSteps.length - 1}`;

  btnPrev.disabled = currentStepIndex === 0;
  btnNext.disabled = currentStepIndex === traceSteps.length - 1;

  if (currentStepIndex === traceSteps.length - 1 && isPlaying) {
    stopPlayback();
  }
}

// -------------------------------------------------------------
// PLAYBACK CONTROLS
// -------------------------------------------------------------

function nextStep() {
  if (currentStepIndex < traceSteps.length - 1) {
    applyStep(currentStepIndex + 1);
  }
}

function prevStep() {
  if (currentStepIndex > 0) {
    applyStep(currentStepIndex - 1);
  }
}

function resetExecution() {
  stopPlayback();
  applyStep(0);
}

function startPlayback() {
  isPlaying = true;
  btnPlayPause.textContent = '⏸ Pause';
  btnPlayPause.style.background = '#e11d48';

  const delay = 2600 - parseInt(speedSliderEl.value);
  playTimer = setInterval(() => {
    if (currentStepIndex < traceSteps.length - 1) {
      nextStep();
    } else {
      stopPlayback();
    }
  }, delay);
}

function stopPlayback() {
  isPlaying = false;
  btnPlayPause.textContent = '▶ Play';
  btnPlayPause.style.background = '';
  clearInterval(playTimer);
  playTimer = null;
}

function togglePlayback() {
  if (isPlaying) {
    stopPlayback();
  } else {
    if (currentStepIndex === traceSteps.length - 1) {
      applyStep(0);
    }
    startPlayback();
  }
}

// -------------------------------------------------------------
// RUN & INITIALIZE
// -------------------------------------------------------------

function compileAndVisualize(source) {
  stopPlayback();
  rawSourceCode = source;
  renderCodeLines(rawSourceCode);
  codeEditorAreaEl.value = rawSourceCode;

  const result = runAndTraceCode(rawSourceCode);
  traceSteps = result.steps;

  if (result.error) {
    renderConsole([], `Error Eksekusi: ${result.error}`);
    explanationTextEl.innerHTML = `<span style="color: #ef4444;"><strong>Error:</strong> ${result.error}</span>`;
  }

  applyStep(0);
}

// Event Listeners
btnNext.addEventListener('click', () => {
  stopPlayback();
  nextStep();
});

btnPrev.addEventListener('click', () => {
  stopPlayback();
  prevStep();
});

btnReset.addEventListener('click', resetExecution);
btnPlayPause.addEventListener('click', togglePlayback);

scrubberSliderEl.addEventListener('input', (e) => {
  stopPlayback();
  applyStep(parseInt(e.target.value));
});

speedSliderEl.addEventListener('input', () => {
  if (isPlaying) {
    stopPlayback();
    startPlayback();
  }
});

btnClearConsole.addEventListener('click', () => {
  renderConsole([]);
});

// Toggle Edit Mode
btnToggleEdit.addEventListener('click', () => {
  const isEditing = codeEditorAreaEl.classList.contains('show');
  if (isEditing) {
    // Switch to viewer mode
    codeEditorAreaEl.classList.remove('show');
    codeViewerEl.classList.remove('hide');
    btnToggleEdit.textContent = '✏️ Edit Code';
    compileAndVisualize(codeEditorAreaEl.value);
  } else {
    // Switch to edit mode
    stopPlayback();
    codeEditorAreaEl.classList.add('show');
    codeViewerEl.classList.add('hide');
    btnToggleEdit.textContent = '👁️ View Code';
    codeEditorAreaEl.focus();
  }
});

btnRunCode.addEventListener('click', () => {
  codeEditorAreaEl.classList.remove('show');
  codeViewerEl.classList.remove('hide');
  btnToggleEdit.textContent = '✏️ Edit Code';
  compileAndVisualize(codeEditorAreaEl.value);
});

// Preset selection
presetSelectEl.addEventListener('change', (e) => {
  const key = e.target.value;
  activePresetKey = key;
  if (PRESETS[key]) {
    compileAndVisualize(PRESETS[key].code);
  }
});

// Stage view tabs (Indented Call Tree vs Data Visual)
tabTreeEl.addEventListener('click', () => {
  activeStageView = 'tree';
  tabTreeEl.classList.add('active');
  tabDataEl.classList.remove('active');
  if (traceSteps[currentStepIndex]) {
    renderVisualStage(traceSteps[currentStepIndex]);
  }
});

tabDataEl.addEventListener('click', () => {
  activeStageView = 'data';
  tabDataEl.classList.add('active');
  tabTreeEl.classList.remove('active');
  if (traceSteps[currentStepIndex]) {
    renderVisualStage(traceSteps[currentStepIndex]);
  }
});

// Collapsible Right Sidebar (Stack & Console)
btnToggleSidebarEl.addEventListener('click', () => {
  const isHidden = sidebarPanelEl.classList.toggle('hidden');
  btnToggleSidebarEl.classList.toggle('active-toggle', !isHidden);
});

// Draggable Resizer between Source Code and Call Tree
let isResizingPanels = false;
panelResizerEl.addEventListener('mousedown', (e) => {
  isResizingPanels = true;
  panelResizerEl.classList.add('dragging');
  document.body.style.cursor = 'col-resize';
  e.preventDefault();
});

window.addEventListener('mousemove', (e) => {
  if (!isResizingPanels) return;
  const rect = workspaceEl.getBoundingClientRect();
  const offsetX = e.clientX - rect.left;
  const percent = (offsetX / rect.width) * 100;
  const clamped = Math.max(25, Math.min(72, percent));
  codePanelEl.style.width = `${clamped}%`;
});

window.addEventListener('mouseup', () => {
  if (!isResizingPanels) return;
  isResizingPanels = false;
  panelResizerEl.classList.remove('dragging');
  document.body.style.cursor = '';
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  // Don't trigger shortcuts when typing in editor textarea
  if (document.activeElement === codeEditorAreaEl) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      btnRunCode.click();
    }
    return;
  }

  if (e.key === 'ArrowRight') {
    stopPlayback();
    nextStep();
  } else if (e.key === 'ArrowLeft') {
    stopPlayback();
    prevStep();
  } else if (e.key === ' ') {
    e.preventDefault();
    togglePlayback();
  }
});

// Boot
compileAndVisualize(rawSourceCode);
