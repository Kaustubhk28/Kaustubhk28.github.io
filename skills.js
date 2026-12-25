// The skills star map. Each tool is a star, bigger the more places it was used,
// and each job or project is the constellation that joins its tools.
(function () {
  'use strict';

  // Where each tool sits, as [x, y], on a wide screen and on a phone.
  const PLACES = {
    wide: { width: 1080, height: 450, at: {"Alteryx": [44, 50], "ChromaDB": [404, 406], "Claude API": [891, 396], "CloudWatch": [56, 163], "Docker": [364, 155], "DynamoDB": [148, 325], "EventBridge": [121, 402], "FastAPI": [456, 46], "Flask": [1043, 345], "GPT-4": [1043, 90], "GitHub Actions": [670, 211], "JavaScript": [252, 40], "Lambda": [232, 252], "LangChain": [1028, 46], "Ollama": [1039, 410], "PostgreSQL": [799, 356], "Power BI": [132, 56], "Python": [465, 115], "React": [592, 410], "Redis": [711, 402], "S3": [25, 255], "SBERT": [444, 260], "SES": [29, 410], "SQL": [828, 56], "SQL Server": [1024, 207], "Snowflake": [925, 30], "Streamlit": [659, 50], "Tableau": [846, 114], "dbt": [764, 262], "scikit-learn": [566, 300]} },
    tall: { width: 350, height: 640, at: {"Alteryx": [214, 587], "ChromaDB": [305, 502], "Claude API": [64, 56], "CloudWatch": [182, 123], "Docker": [179, 302], "DynamoDB": [222, 245], "EventBridge": [294, 152], "FastAPI": [227, 378], "Flask": [316, 602], "GPT-4": [309, 358], "GitHub Actions": [164, 26], "JavaScript": [195, 520], "Lambda": [277, 198], "LangChain": [61, 337], "Ollama": [312, 556], "PostgreSQL": [52, 101], "Power BI": [144, 602], "Python": [164, 356], "React": [58, 166], "Redis": [250, 26], "S3": [189, 178], "SBERT": [152, 404], "SES": [322, 93], "SQL": [43, 460], "SQL Server": [52, 577], "Snowflake": [48, 410], "Streamlit": [48, 281], "Tableau": [42, 512], "dbt": [134, 212], "scikit-learn": [246, 446]} },
  };

  const WORK = {
    "Starmark Financial": ["Python", "SQL", "Flask", "PostgreSQL", "Claude API", "SBERT", "ChromaDB", "Ollama", "GitHub Actions"],
    "KeelWorks Foundation": ["Python", "FastAPI", "SBERT"],
    "Bridge to Calculus": ["SQL", "Snowflake", "Tableau"],
    "Robokart": ["Python", "JavaScript", "Alteryx", "Power BI"],
    "InterviewTempo": ["Python", "FastAPI", "PostgreSQL", "Redis", "React", "Docker", "GitHub Actions", "Claude API"],
    "Gait recovery": ["Python", "SQL", "dbt", "PostgreSQL", "scikit-learn", "Docker", "GitHub Actions"],
    "Wearable pipeline": ["Python", "FastAPI", "Lambda", "DynamoDB", "S3", "CloudWatch", "Docker"],
    "Stock report": ["Python", "Lambda", "EventBridge", "SES", "DynamoDB", "Docker"],
    "IPL chatbot": ["Python", "SQL", "Snowflake", "LangChain", "GPT-4", "Streamlit"],
    "OTT database": ["SQL", "SQL Server", "Tableau"],
  };

  const SVG = 'http://www.w3.org/2000/svg';
  const root = document.getElementById('skill-map');
  if (!root) return;
  const plate = root.querySelector('.night');
  const picks = root.querySelector('.picks');
  const note = root.querySelector('.note');
  const hint = note.textContent;
  const phone = window.matchMedia('(max-width: 48rem)');
  let picked = '';

  const usedIn = (tool) => Object.keys(WORK).filter((work) => WORK[work].includes(tool));

  function add(parent, tag, attributes, text) {
    const node = document.createElementNS(SVG, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    if (text) node.textContent = text;
    return parent.appendChild(node);
  }

  // The shortest set of lines that joins every tool.
  function join(tools, at) {
    const far = (a, b) => Math.hypot(at[a][0] - at[b][0], at[a][1] - at[b][1]);
    const done = [tools[0]];
    const left = tools.slice(1);
    const lines = [];
    while (left.length) {
      let best = null;
      for (const a of done) for (const b of left) if (!best || far(a, b) < far(...best)) best = [a, b];
      lines.push(best);
      done.push(best[1]);
      left.splice(left.indexOf(best[1]), 1);
    }
    return lines;
  }

  function draw() {
    const { width, height, at } = phone.matches ? PLACES.tall : PLACES.wide;
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('aria-hidden', 'true');
    for (const [work, tools] of Object.entries(WORK)) {
      const group = add(svg, 'g', { class: 'joins', 'data-work': work });
      for (const [a, b] of join(tools, at)) add(group, 'line', { x1: at[a][0], y1: at[a][1], x2: at[b][0], y2: at[b][1] });
    }
    for (const [tool, [x, y]] of Object.entries(at)) {
      const star = add(svg, 'g', { class: 'tool', 'data-tool': tool });
      const size = 2.6 + 1.05 * usedIn(tool).length;
      add(star, 'circle', { class: 'reach', cx: x, cy: y + 8, r: 24 });
      add(star, 'circle', { cx: x, cy: y, r: size.toFixed(1) });
      add(star, 'text', { x, y: y + size + (phone.matches ? 14 : 16) }, tool);
    }
    plate.replaceChildren(svg);
    show();
  }

  function show(tool) {
    const works = tool ? usedIn(tool) : picked ? [picked] : [];
    const lit = new Set(works.flatMap((work) => WORK[work]));
    plate.classList.toggle('choosing', works.length > 0);
    for (const group of plate.querySelectorAll('.joins')) group.classList.toggle('lit', works.includes(group.dataset.work));
    for (const star of plate.querySelectorAll('.tool')) star.classList.toggle('lit', tool ? star.dataset.tool === tool : lit.has(star.dataset.tool));
    for (const button of picks.children) button.setAttribute('aria-pressed', String(button.textContent === picked && !tool));
    note.textContent = tool ? `${tool}: ${works.join(', ')}.` : picked ? `${picked}: ${WORK[picked].join(', ')}.` : hint;
  }

  for (const work of Object.keys(WORK)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = work;
    button.addEventListener('click', () => { picked = picked === work ? '' : work; show(); });
    picks.append(button);
  }

  const toolAt = (event) => event.target.closest('.tool')?.dataset.tool;
  plate.addEventListener('pointerover', (event) => { if (event.pointerType === 'mouse') show(toolAt(event)); });
  plate.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse') show(); });
  plate.addEventListener('click', (event) => show(toolAt(event)));
  // Links in the Experience section that light up that job's constellation.
  for (const link of document.querySelectorAll('a[data-work]')) link.addEventListener('click', () => { picked = link.dataset.work; show(); });
  phone.addEventListener('change', draw);
  root.hidden = false;
  draw();
})();
