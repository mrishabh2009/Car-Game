{\rtf1\ansi\ansicpg1252\cocoartf2909
\cocoatextscaling0\cocoaplatform0{\fonttbl\f0\fmodern\fcharset0 Courier;}
{\colortbl;\red255\green255\blue255;\red255\green255\blue255;}
{\*\expandedcolortbl;;\cssrgb\c100000\c100000\c100000;}
\margl1440\margr1440\vieww11520\viewh8400\viewkind0
\deftab720
\pard\pardeftab720\partightenfactor0

\f0\fs26 \cf2 \expnd0\expndtw0\kerning0
\outl0\strokewidth0 \strokec2 \
const canvas = document.getElementById("gameCanvas");\
const ctx = canvas.getContext("2d");\
\
const $ = id => document.getElementById(id);\
\
const W = 1000;\
const H = 700;\
\
let level = 1;\
let score = 1000;\
let collisions = 0;\
let elapsed = 0;\
let running = false;\
let completed = false;\
let lastTime = 0;\
let animationId = null;\
\
const input = \{\
  forward: false,\
  reverse: false,\
  left: false,\
  right: false,\
  brake: false\
\};\
\
let car;\
let obstacles = [];\
let parkedCars = [];\
let cones = [];\
let barriers = [];\
let target;\
\
const levels = [\
  \{\
    start: [145, 550, -Math.PI / 2],\
    target: [690, 125, 110, 75],\
    obstacles: [\
      [300, 220, 55, 180],\
      [450, 430, 170, 40]\
    ],\
    parked: [\
      [130, 180, 0, "#4d88bd"],\
      [250, 180, 0, "#c6c9c2"],\
      [800, 350, Math.PI / 2, "#a9b3a6"],\
      [800, 510, Math.PI / 2, "#bd6a55"]\
    ],\
    cones: [[430, 240], [470, 240], [510, 240]],\
    barriers: [[650, 400, 120, 18]]\
  \},\
  \{\
    start: [140, 570, -Math.PI / 2],\
    target: [760, 150, 110, 75],\
    obstacles: [\
      [300, 150, 40, 220],\
      [440, 390, 160, 35],\
      [580, 250, 45, 120]\
    ],\
    parked: [\
      [130, 180, 0, "#a3b2c2"],\
      [250, 180, 0, "#bf6c55"],\
      [800, 360, Math.PI / 2, "#5286a7"]\
    ],\
    cones: [[450, 190], [500, 190], [550, 190], [600, 190]],\
    barriers: [[660, 460, 130, 18]]\
  \},\
  \{\
    start: [860, 570, Math.PI],\
    target: [120, 120, 110, 75],\
    obstacles: [\
      [330, 120, 45, 250],\
      [500, 370, 180, 40],\
      [720, 180, 40, 150]\
    ],\
    parked: [\
      [850, 180, 0, "#4c84b8"],\
      [720, 180, 0, "#c4c9bd"],\
      [850, 360, Math.PI / 2, "#a86e5c"]\
    ],\
    cones: [[420, 450], [470, 450], [520, 450]],\
    barriers: [[180, 450, 140, 18]]\
  \},\
  \{\
    start: [140, 550, -Math.PI / 2],\
    target: [750, 110, 110, 75],\
    obstacles: [\
      [260, 180, 40, 230],\
      [420, 390, 160, 40],\
      [620, 170, 45, 160],\
      [500, 100, 100, 30]\
    ],\
    parked: [\
      [130, 170, 0, "#c1c8bf"],\
      [850, 300, Math.PI / 2, "#b96c5c"],\
      [850, 450, Math.PI / 2, "#5b8eb7"]\
    ],\
    cones: [[350, 480], [400, 480], [450, 480], [500, 480]],\
    barriers: [[670, 390, 120, 18]]\
  \}\
];\
\
function loadLevel() \{\
  const data = levels[(level - 1) % levels.length];\
\
  car = \{\
    x: data.start[0],\
    y: data.start[1],\
    angle: data.start[2],\
    speed: 0,\
    width: 34,\
    length: 66\
  \};\
\
  target = \{\
    x: data.target[0],\
    y: data.target[1],\
    w: data.target[2],\
    h: data.target[3]\
  \};\
\
  obstacles = data.obstacles.map(o => (\{\
    x: o[0], y: o[1], w: o[2], h: o[3]\
  \}));\
\
  parkedCars = data.parked.map(p => (\{\
    x: p[0], y: p[1], angle: p[2], color: p[3]\
  \}));\
\
  cones = data.cones.map(p => (\{ x: p[0], y: p[1] \}));\
\
  barriers = data.barriers.map(p => (\{\
    x: p[0], y: p[1], w: p[2], h: p[3]\
  \}));\
\
  elapsed = 0;\
  completed = false;\
\
  updateHUD();\
  draw();\
\}\
\
function updateHUD() \{\
  $("level").textContent = String(level).padStart(2, "0");\
  $("score").textContent = score;\
  $("collisions").textContent = String(collisions).padStart(2, "0");\
  $("gear").textContent = Math.abs(car?.speed || 0) < 2\
    ? "P"\
    : car.speed > 0 ? "D" : "R";\
\}\
\
function drawBackground() \{\
  // Asphalt\
  ctx.fillStyle = "#48524c";\
  ctx.fillRect(0, 0, W, H);\
\
  // Subtle asphalt texture\
  ctx.fillStyle = "#ffffff09";\
\
  for (let i = 0; i < 180; i++) \{\
    const x = (i * 137) % W;\
    const y = (i * 239) % H;\
    ctx.fillRect(x, y, 2, 2);\
  \}\
\
  // Outer concrete boundary\
  ctx.fillStyle = "#a6aaa0";\
  ctx.fillRect(0, 0, W, 12);\
  ctx.fillRect(0, 0, 12, H);\
  ctx.fillRect(W - 12, 0, 12, H);\
  ctx.fillRect(0, H - 12, W, 12);\
\
  // Road divider markings\
  ctx.strokeStyle = "#ffffff55";\
  ctx.lineWidth = 3;\
  ctx.setLineDash([24, 20]);\
\
  ctx.beginPath();\
  ctx.moveTo(25, 350);\
  ctx.lineTo(975, 350);\
  ctx.stroke();\
\
  ctx.setLineDash([]);\
\
  // Parking bays\
  ctx.strokeStyle = "#e8e9dcaa";\
  ctx.lineWidth = 3;\
\
  for (let x = 45; x < 950; x += 120) \{\
    ctx.beginPath();\
    ctx.moveTo(x, 25);\
    ctx.lineTo(x, 210);\
    ctx.stroke();\
\
    ctx.beginPath();\
    ctx.moveTo(x, 475);\
    ctx.lineTo(x, 675);\
    ctx.stroke();\
  \}\
\
  // Direction arrows\
  drawArrow(120, 375, 0);\
  drawArrow(870, 375, Math.PI);\
\}\
\
function drawArrow(x, y, angle) \{\
  ctx.save();\
  ctx.translate(x, y);\
  ctx.rotate(angle);\
\
  ctx.strokeStyle = "#d5ddd344";\
  ctx.lineWidth = 4;\
  ctx.beginPath();\
  ctx.moveTo(-18, 0);\
  ctx.lineTo(18, 0);\
  ctx.moveTo(5, -12);\
  ctx.lineTo(18, 0);\
  ctx.lineTo(5, 12);\
  ctx.stroke();\
\
  ctx.restore();\
\}\
\
function drawTarget() \{\
  const t = target;\
\
  ctx.fillStyle = "#d9ff6325";\
  ctx.fillRect(t.x, t.y, t.w, t.h);\
\
  ctx.strokeStyle = "#eaff75";\
  ctx.lineWidth = 4;\
  ctx.setLineDash([13, 8]);\
  ctx.strokeRect(t.x, t.y, t.w, t.h);\
  ctx.setLineDash([]);\
\
  ctx.fillStyle = "#f3ffb4";\
  ctx.font = "bold 24px Arial";\
  ctx.textAlign = "center";\
  ctx.fillText("P", t.x + t.w / 2, t.y + 44);\
\
  ctx.font = "bold 11px Arial";\
  ctx.fillText("PARK HERE", t.x + t.w / 2, t.y + 62);\
\}\
\
function drawCar(x, y, angle, color, isPlayer = false) \{\
  ctx.save();\
  ctx.translate(x, y);\
  ctx.rotate(angle);\
\
  // Shadow\
  ctx.fillStyle = "#0007";\
  ctx.beginPath();\
  ctx.roundRect(-32, -18, 70, 42, 9);\
  ctx.fill();\
\
  // Wheels\
  ctx.fillStyle = "#111514";\
\
  for (const wx of [-20, 19]) \{\
    for (const wy of [-19, 12]) \{\
      ctx.beginPath();\
      ctx.roundRect(wx - 5, wy, 13, 8, 3);\
      ctx.fill();\
    \}\
  \}\
\
  // Main body\
  ctx.fillStyle = color;\
  ctx.beginPath();\
  ctx.roundRect(-33, -16, 66, 32, 9);\
  ctx.fill();\
\
  // Body highlight\
  ctx.fillStyle = "#ffffff28";\
  ctx.fillRect(-22, -13, 43, 3);\
\
  // Windows\
  ctx.fillStyle = "#182c35";\
  ctx.beginPath();\
  ctx.roundRect(-13, -12, 27, 24, 5);\
  ctx.fill();\
\
  // Windshield\
  ctx.fillStyle = "#9fc6d4";\
  ctx.beginPath();\
  ctx.roundRect(6, -11, 7, 22, 3);\
  ctx.fill();\
\
  // Rear window\
  ctx.fillStyle = "#82a9b7";\
  ctx.beginPath();\
  ctx.roundRect(-13, -10, 7, 20, 3);\
  ctx.fill();\
\
  // Front headlights\
  ctx.fillStyle = "#fff4bd";\
  ctx.fillRect(29, -12, 4, 7);\
  ctx.fillRect(29, 5, 4, 7);\
\
  // Rear lights\
  ctx.fillStyle = "#f44d45";\
  ctx.fillRect(-33, -12, 4, 7);\
  ctx.fillRect(-33, 5, 4, 7);\
\
  // Side mirrors\
  ctx.fillStyle = "#d7ded5";\
  ctx.fillRect(2, -19, 8, 4);\
  ctx.fillRect(2, 15, 8, 4);\
\
  // Player vehicle indicator\
  if (isPlayer) \{\
    ctx.strokeStyle = "#d9ff63";\
    ctx.lineWidth = 1.5;\
    ctx.beginPath();\
    ctx.roundRect(-35, -18, 70, 36, 10);\
    ctx.stroke();\
  \}\
\
  ctx.restore();\
\}\
\
function drawObstacle(o) \{\
  ctx.save();\
\
  // Shadow\
  ctx.fillStyle = "#0005";\
  ctx.fillRect(o.x + 5, o.y + 6, o.w, o.h);\
\
  // Concrete barrier\
  ctx.fillStyle = "#b6b9b0";\
  ctx.fillRect(o.x, o.y, o.w, o.h);\
\
  ctx.fillStyle = "#e2e2d9";\
  ctx.fillRect(o.x, o.y, o.w, 5);\
\
  ctx.fillStyle = "#777f76";\
  ctx.fillRect(o.x, o.y + o.h - 5, o.w, 5);\
\
  ctx.restore();\
\}\
\
function drawBarrier(b) \{\
  ctx.save();\
\
  ctx.fillStyle = "#0005";\
  ctx.fillRect(b.x + 5, b.y + 5, b.w, b.h);\
\
  ctx.fillStyle = "#d9ded5";\
  ctx.fillRect(b.x, b.y, b.w, b.h);\
\
  // Red-white stripes\
  ctx.save();\
  ctx.beginPath();\
  ctx.rect(b.x, b.y, b.w, b.h);\
  ctx.clip();\
\
  ctx.fillStyle = "#e66b51";\
\
  for (let x = b.x - b.h; x < b.x + b.w; x += 30) \{\
    ctx.beginPath();\
    ctx.moveTo(x, b.y);\
    ctx.lineTo(x + 12, b.y);\
    ctx.lineTo(x + b.h + 12, b.y + b.h);\
    ctx.lineTo(x + b.h, b.y + b.h);\
    ctx.fill();\
  \}\
\
  ctx.restore();\
\
  ctx.fillStyle = "#666f67";\
  ctx.fillRect(b.x, b.y + b.h - 3, b.w, 5);\
\
  ctx.restore();\
\}\
\
function drawCone(c) \{\
  ctx.save();\
\
  ctx.fillStyle = "#0005";\
  ctx.beginPath();\
  ctx.ellipse(c.x + 4, c.y + 7, 13, 7, 0, 0, Math.PI * 2);\
  ctx.fill();\
\
  ctx.fillStyle = "#ed7c36";\
  ctx.beginPath();\
  ctx.moveTo(c.x, c.y - 14);\
  ctx.lineTo(c.x - 11, c.y + 8);\
  ctx.lineTo(c.x + 11, c.y + 8);\
  ctx.closePath();\
  ctx.fill();\
\
  ctx.fillStyle = "#fff0d5";\
  ctx.fillRect(c.x - 7, c.y - 1, 14, 4);\
\
  ctx.fillStyle = "#eeeeea";\
  ctx.fillRect(c.x - 13, c.y + 8, 26, 5);\
\
  ctx.restore();\
\}\
\
function draw() \{\
  drawBackground();\
  drawTarget();\
\
  obstacles.forEach(drawObstacle);\
  barriers.forEach(drawBarrier);\
  cones.forEach(drawCone);\
\
  parkedCars.forEach(p => \{\
    drawCar(p.x, p.y, p.angle, p.color);\
  \});\
\
  drawCar(car.x, car.y, car.angle, "#d9a84e", true);\
\}\
\
function circleRectCollision(cx, cy, radius, rect) \{\
  const nearestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));\
  const nearestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));\
\
  const dx = cx - nearestX;\
  const dy = cy - nearestY;\
\
  return dx * dx + dy * dy < radius * radius;\
\}\
\
function checkCollision(x, y) \{\
  const radius = 25;\
\
  if (\
    x < 45 || x > W - 45 ||\
    y < 45 || y > H - 45\
  ) return true;\
\
  for (const o of obstacles) \{\
    if (circleRectCollision(x, y, radius, o)) return true;\
  \}\
\
  for (const b of barriers) \{\
    if (circleRectCollision(x, y, radius, b)) return true;\
  \}\
\
  for (const c of cones) \{\
    if (Math.hypot(x - c.x, y - c.y) < 27) return true;\
  \}\
\
  for (const p of parkedCars) \{\
    if (Math.hypot(x - p.x, y - p.y) < 51) return true;\
  \}\
\
  return false;\
\}\
\
function normalizeAngle(angle) \{\
  return Math.atan2(Math.sin(angle), Math.cos(angle));\
\}\
\
function isParked() \{\
  const t = target;\
\
  const inside =\
    car.x > t.x + 36 &&\
    car.x < t.x + t.w - 36 &&\
    car.y > t.y + 18 &&\
    car.y < t.y + t.h - 18;\
\
  const angleDiff = Math.abs(normalizeAngle(car.angle));\
\
  return (\
    inside &&\
    angleDiff < 0.20 &&\
    Math.abs(car.speed) < 8\
  );\
\}\
\
function update(dt) \{\
  if (!running || completed) return;\
\
  elapsed += dt;\
\
  const oldX = car.x;\
  const oldY = car.y;\
\
  // Acceleration\
  if (input.forward) \{\
    car.speed += 145 * dt;\
  \}\
\
  // Reverse\
  if (input.reverse) \{\
    car.speed -= 100 * dt;\
  \}\
\
  // Braking\
  if (input.brake) \{\
    car.speed *= Math.pow(0.04, dt);\
  \}\
\
  // Natural friction\
  car.speed *= Math.pow(0.985, dt * 60);\
\
  // Maximum speeds\
  car.speed = Math.max(-100, Math.min(190, car.speed));\
\
  if (Math.abs(car.speed) < 0.4) \{\
    car.speed = 0;\
  \}\
\
  // Steering\
  let steering = 0;\
\
  if (input.left) steering -= 1;\
  if (input.right) steering += 1;\
\
  const speedFactor = Math.min(1, Math.abs(car.speed) / 35);\
\
  car.angle += steering * 2.2 * dt *\
    Math.sign(car.speed) * speedFactor;\
\
  // Vehicle movement\
  car.x += Math.cos(car.angle) * car.speed * dt;\
  car.y += Math.sin(car.angle) * car.speed * dt;\
\
  // Collision\
  if (checkCollision(car.x, car.y)) \{\
    car.x = oldX;\
    car.y = oldY;\
    car.speed = 0;\
\
    collisions++;\
    score = Math.max(0, score - 100);\
\
    $("collisions").textContent =\
      String(collisions).padStart(2, "0");\
\
    $("score").textContent = score;\
  \}\
\
  // Check parking\
  if (isParked()) \{\
    finishLevel();\
  \}\
\
  updateHUD();\
  draw();\
\
  // Timer\
  const minutes = Math.floor(elapsed / 60);\
  const seconds = Math.floor(elapsed % 60);\
\
  $("timer").textContent =\
    String(minutes).padStart(2, "0") + ":" +\
    String(seconds).padStart(2, "0");\
\}\
\
function finishLevel() \{\
  running = false;\
  completed = true;\
\
  const bonus = Math.max(0, 500 - Math.floor(elapsed) * 5);\
  score += bonus;\
\
  $("score").textContent = score;\
\
  showOverlay(\
    "\uc0\u55356 \u57286 ",\
    "Perfect parking!",\
    `Level $\{level\} completed. Time bonus: $\{bonus\} points.`,\
    level >= 4 ? "PLAY AGAIN" : "NEXT LEVEL"\
  );\
\}\
\
function showOverlay(icon, title, description, buttonText) \{\
  $("overlay").style.display = "flex";\
  $("overlay").innerHTML = `\
    <div class="overlay-card">\
      <div class="overlay-icon">$\{icon\}</div>\
      <div class="eyebrow">PARKR / PARKING SIMULATOR</div>\
      <h2>$\{title\}</h2>\
      <p>$\{description\}</p>\
      <button id="overlayAction" class="primary-button">\
        $\{buttonText\} <span>\uc0\u8594 </span>\
      </button>\
      <div class="overlay-tip">PRECISION IS EVERYTHING</div>\
    </div>\
  `;\
\
  $("overlayAction").addEventListener("click", () => \{\
    if (level >= 4) \{\
      level = 1;\
      score = 1000;\
      collisions = 0;\
    \} else \{\
      level++;\
    \}\
\
    loadLevel();\
    $("overlay").style.display = "none";\
    startGame();\
  \});\
\}\
\
function gameLoop(timestamp) \{\
  if (!running) return;\
\
  const dt = Math.min((timestamp - lastTime) / 1000, 0.04);\
  lastTime = timestamp;\
\
  update(dt);\
\
  if (running) \{\
    animationId = requestAnimationFrame(gameLoop);\
  \}\
\}\
\
function startGame() \{\
  if (running) return;\
\
  running = true;\
  $("overlay").style.display = "none";\
\
  lastTime = performance.now();\
  cancelAnimationFrame(animationId);\
\
  animationId = requestAnimationFrame(gameLoop);\
\}\
\
function resetGame() \{\
  running = false;\
  cancelAnimationFrame(animationId);\
\
  loadLevel();\
\
  $("overlay").style.display = "none";\
  startGame();\
\}\
\
// Keyboard controls\
const keyMap = \{\
  ArrowUp: "forward",\
  w: "forward",\
  W: "forward",\
\
  ArrowDown: "reverse",\
  s: "reverse",\
  S: "reverse",\
\
  ArrowLeft: "left",\
  a: "left",\
  A: "left",\
\
  ArrowRight: "right",\
  d: "right",\
  D: "right",\
\
  " ": "brake"\
\};\
\
window.addEventListener("keydown", e => \{\
  const control = keyMap[e.key];\
\
  if (control) \{\
    input[control] = true;\
    e.preventDefault();\
\
    const key = e.key.toLowerCase();\
    document.querySelectorAll(".key").forEach(el => \{\
      if (el.dataset.key === key) el.classList.add("active");\
    \});\
  \}\
\});\
\
window.addEventListener("keyup", e => \{\
  const control = keyMap[e.key];\
\
  if (control) \{\
    input[control] = false;\
    e.preventDefault();\
\
    const key = e.key.toLowerCase();\
    document.querySelectorAll(".key").forEach(el => \{\
      if (el.dataset.key === key) el.classList.remove("active");\
    \});\
  \}\
\});\
\
// Mobile touch controls\
document.querySelectorAll("[data-control]").forEach(button => \{\
  const control = button.dataset.control;\
\
  button.addEventListener("pointerdown", e => \{\
    e.preventDefault();\
    input[control] = true;\
    button.classList.add("active");\
\
    if (button.setPointerCapture) \{\
      button.setPointerCapture(e.pointerId);\
    \}\
  \});\
\
  const release = () => \{\
    input[control] = false;\
    button.classList.remove("active");\
  \};\
\
  button.addEventListener("pointerup", release);\
  button.addEventListener("pointercancel", release);\
  button.addEventListener("lostpointercapture", release);\
\});\
\
window.addEventListener("blur", () => \{\
  Object.keys(input).forEach(key => input[key] = false);\
  document.querySelectorAll(".drive-button").forEach(b => b.classList.remove("active"));\
  document.querySelectorAll(".key").forEach(b => b.classList.remove("active"));\
\});\
\
// Buttons\
$("startButton").addEventListener("click", startGame);\
$("resetButton").addEventListener("click", resetGame);\
\
// Initial load\
loadLevel();\
}