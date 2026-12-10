/**
 * ============================================================================
 * MUNDO DEL PARQUE CENTRAL INTERACTIVO (Renderizado 2.5D + Colisiones + A*)
 * ============================================================================
 * Recrea el parque tradicional andino aislado:
 * - Fachada clásica de iglesia verde claro y blanca al norte
 * - Caminos de adoquín terracota/rojizo concéntricos y diagonales
 * - Gran fuente circular escalonada con chorros de agua animados
 * - Bustos sobre pedestales de ladrillo, glorieta con techo arqueado
 * - Decenas de palmeras de cera altas con sombras proyectadas y balanceo
 * - Arbustos geométricos podados (redondos, cónicos, triangulares amarillos/verdes)
 *   y un gran pino/abeto central
 * - Bancas clásicas, farolas de luz cálida y jardineras con flores
 */

class ParkWorld {
  constructor(config) {
    this.config = config;
    this.width = 1600;
    this.height = 1720;
    this.cx = 800;
    this.cy = 920; // Centro exacto de la fuente

    // Grilla de colisión para movimiento y pathfinding A*
    this.cellSize = 20;
    this.cols = Math.ceil(this.width / this.cellSize);
    this.rows = Math.ceil(this.height / this.cellSize);
    this.grid = new Uint8Array(this.cols * this.rows); // 0 = caminable, 1 = bloqueado

    // Entidades del parque
    this.palms = [];
    this.topiaries = [];
    this.benches = [];
    this.lamps = [];
    this.busts = [];
    this.flowerbeds = [];
    this.obstacles = []; // Círculos y rectángulos sólidos para colisión suave

    // Zonas interactivas unificadas
    this.interactables = [];

    this._buildLayout();
    this._buildCollisionGrid();
    this.groundCanvas = this._renderStaticGround();
  }

  _buildLayout() {
    const cx = this.cx;
    const cy = this.cy;

    // 1. Jardineras angulares con flores de colores
    this.flowerbeds = [
      // Alrededor de la plaza central (entre anillos y diagonales)
      { x: 525, y: 690, rx: 46, ry: 26, angle: -0.55, colors: ["#f43f5e", "#fbbf24", "#fda4af", "#fff"] },
      { x: 1075, y: 690, rx: 46, ry: 26, angle: 0.55, colors: ["#ec4899", "#fde047", "#c084fc", "#fff"] },
      { x: 525, y: 1150, rx: 46, ry: 26, angle: 0.55, colors: ["#fb7185", "#facc15", "#f472b6", "#fff"] },
      { x: 1075, y: 1150, rx: 46, ry: 26, angle: -0.55, colors: ["#ef4444", "#fb923c", "#f9a8d4", "#fff"] },
      // Jardineras laterales
      { x: 250, y: 745, rx: 44, ry: 28, angle: 0.15, colors: ["#f43f5e", "#fde047", "#a855f7", "#fff"] },
      { x: 1350, y: 745, rx: 44, ry: 28, angle: -0.15, colors: ["#ec4899", "#fbbf24", "#38bdf8", "#fff"] },
      { x: 250, y: 1095, rx: 44, ry: 28, angle: -0.15, colors: ["#fb7185", "#fde047", "#f472b6", "#fff"] },
      { x: 1350, y: 1095, rx: 44, ry: 28, angle: 0.15, colors: ["#ef4444", "#fbbf24", "#c084fc", "#fff"] },
      // Jardineras norte cerca de la glorieta
      { x: 530, y: 395, rx: 52, ry: 24, angle: 0, colors: ["#f43f5e", "#fda4af", "#fde047", "#fff"] },
      { x: 1070, y: 395, rx: 52, ry: 24, angle: 0, colors: ["#ec4899", "#fbcfe8", "#fbbf24", "#fff"] },
      // Jardineras sur
      { x: 600, y: 1455, rx: 55, ry: 26, angle: 0.18, colors: ["#f43f5e", "#fde047", "#f9a8d4", "#fff"] },
      { x: 1000, y: 1455, rx: 55, ry: 26, angle: -0.18, colors: ["#ec4899", "#fbbf24", "#c084fc", "#fff"] },
    ];

    // 2. Palmeras de cera altas y esbeltas (28 palmeras repartidas por todo el parque)
    const palmPositions = [
      // Cuadrante Noroeste
      [235, 375, 1.05], [385, 370, 0.96], [230, 520, 1.12], [445, 515, 1.0],
      [285, 650, 0.92], [585, 555, 1.06],
      // Cuadrante Noreste
      [1365, 375, 1.08], [1215, 370, 0.95], [1370, 520, 1.1], [1155, 515, 0.98],
      [1315, 650, 0.94], [1015, 555, 1.05],
      // Flanco Oeste y Este
      [215, 830, 1.04], [215, 1010, 1.08], [1385, 830, 1.02], [1385, 1010, 1.1],
      // Cuadrante Suroeste
      [230, 1240, 1.06], [395, 1295, 0.96], [260, 1465, 1.12], [475, 1470, 1.0],
      [605, 1280, 1.02], [470, 810, 0.95],
      // Cuadrante Sureste
      [1370, 1240, 1.08], [1205, 1295, 0.98], [1340, 1465, 1.1], [1125, 1470, 0.97],
      [995, 1280, 1.04], [1130, 810, 0.96],
    ];
    this.palms = palmPositions.map(([x, y, scale], idx) => ({
      id: `palm-${idx}`,
      x,
      y,
      scale,
      trunkHeight: (118 + (idx % 4) * 14) * scale,
      leanX: ((idx % 2 === 0 ? 1 : -1) * (4 + (idx % 3) * 3)),
      phase: idx * 0.73,
      fronds: 9 + (idx % 3),
    }));

    // 3. Árboles y arbustos podados geométricamente + Gran Pino/Abeto central
    this.topiaries = [
      // GRAN PINO / ABETO (destacado en el cuadrante oeste-sur)
      { x: 435, y: 1110, type: "pine", r: 44, colR: 20 },
      // Pino complementario elegante en el cuadrante noreste
      { x: 1175, y: 725, type: "pine_medium", r: 34, colR: 16 },

      // Arbustos triangulares amarillos-dorados y verdes (sello distintivo del parque)
      { x: 350, y: 470, type: "tri_yellow", r: 22, colR: 13 },
      { x: 390, y: 615, type: "tri_green", r: 23, colR: 14 },
      { x: 1250, y: 470, type: "tri_yellow", r: 22, colR: 13 },
      { x: 1210, y: 615, type: "tri_green", r: 23, colR: 14 },
      { x: 365, y: 1215, type: "tri_yellow", r: 24, colR: 14 },
      { x: 1235, y: 1215, type: "tri_yellow", r: 24, colR: 14 },
      { x: 675, y: 1455, type: "tri_yellow", r: 21, colR: 13 },
      { x: 925, y: 1455, type: "tri_yellow", r: 21, colR: 13 },
      { x: 630, y: 450, type: "tri_yellow", r: 20, colR: 12 },
      { x: 970, y: 450, type: "tri_yellow", r: 20, colR: 12 },

      // Árboles cónicos (cipreses podados)
      { x: 480, y: 345, type: "cone", r: 22, colR: 12 },
      { x: 1120, y: 345, type: "cone", r: 22, colR: 12 },
      { x: 325, y: 825, type: "cone", r: 23, colR: 13 },
      { x: 1275, y: 825, type: "cone", r: 23, colR: 13 },
      { x: 325, y: 1015, type: "cone", r: 23, colR: 13 },
      { x: 1275, y: 1015, type: "cone", r: 23, colR: 13 },
      { x: 545, y: 1390, type: "cone", r: 22, colR: 12 },
      { x: 1055, y: 1390, type: "cone", r: 22, colR: 12 },

      // Arbustos redondos podados (esféricos densos)
      { x: 500, y: 605, type: "round", r: 24, colR: 15 },
      { x: 1100, y: 605, type: "round", r: 24, colR: 15 },
      { x: 500, y: 1235, type: "round", r: 24, colR: 15 },
      { x: 1100, y: 1235, type: "round", r: 24, colR: 15 },
      { x: 385, y: 745, type: "round_gold", r: 19, colR: 12 },
      { x: 1215, y: 745, type: "round_gold", r: 19, colR: 12 },
      { x: 265, y: 1365, type: "round", r: 23, colR: 14 },
      { x: 1335, y: 1365, type: "round", r: 23, colR: 14 },
      { x: 695, y: 550, type: "round_gold", r: 18, colR: 11 },
      { x: 905, y: 550, type: "round_gold", r: 18, colR: 11 },
      { x: 695, y: 1295, type: "round", r: 19, colR: 12 },
      { x: 905, y: 1295, type: "round", r: 19, colR: 12 },
    ];

    // 4. Bancas clásicas de metal y madera (todas sentables e interactivas)
    this.benches = [
      // 4 bancas en la plaza central mirando a la fuente
      {
        id: "banca-norte",
        x: 720,
        y: 715,
        facing: "down",
        orientation: "h",
        label: "Banca de la Fuente",
        startPhotoIndex: 1,
        openTab: "gallery",
      },
      {
        id: "banca-sur",
        x: 880,
        y: 1125,
        facing: "up",
        orientation: "h",
        label: "Banca de las Manos",
        startPhotoIndex: 1,
        openTab: "letter",
      },
      {
        id: "banca-oeste",
        x: 590,
        y: 920,
        facing: "right",
        orientation: "v",
        label: "Banca de los Recuerdos",
        startPhotoIndex: 3,
        openTab: "gallery",
      },
      {
        id: "banca-este",
        x: 1010,
        y: 920,
        facing: "left",
        orientation: "v",
        label: "Banca del Cariño",
        startPhotoIndex: 4,
        openTab: "letter",
      },
      // 2 bancas en el paseo de la glorieta
      {
        id: "banca-glorieta-w",
        x: 640,
        y: 350,
        facing: "down",
        orientation: "h",
        label: "Banca Musical Oeste",
        startPhotoIndex: 0,
        openTab: "gallery",
      },
      {
        id: "banca-glorieta-e",
        x: 960,
        y: 350,
        facing: "down",
        orientation: "h",
        label: "Banca Musical Este",
        startPhotoIndex: 5,
        openTab: "gallery",
      },
    ];

    // 5. Farolas clásicas de luz cálida
    this.lamps = [
      // Anillo alrededor de la fuente
      { x: 680, y: 800 }, { x: 920, y: 800 },
      { x: 680, y: 1040 }, { x: 920, y: 1040 },
      // Avenida norte (hacia la glorieta e iglesia)
      { x: 735, y: 545 }, { x: 865, y: 545 },
      { x: 650, y: 445 }, { x: 950, y: 445 },
      // Avenida sur (incluye la farola interactiva especial)
      { x: 735, y: 1235 }, { x: 865, y: 1235 },
      { x: 800, y: 1335, special: true },
      { x: 735, y: 1530 }, { x: 865, y: 1530 },
      // Avenidas este-oeste y diagonales
      { x: 425, y: 865 }, { x: 425, y: 975 },
      { x: 1175, y: 865 }, { x: 1175, y: 975 },
      { x: 455, y: 615 }, { x: 1145, y: 615 },
      { x: 455, y: 1225 }, { x: 1145, y: 1225 },
    ];

    // 6. Bustos y monumentos sobre pedestales de ladrillo (4 alrededor de la fuente)
    this.busts = this.config.carteles.filter((c) => c.tipo === "busto");

    // 7. Construir lista de obstáculos sólidos
    // Fuente central
    this.obstacles.push({ type: "circle", x: cx, y: cy, r: 98 });
    // Glorieta / Templete (cuerpo trasero/columnas, dejando libre los escalones sur)
    this.obstacles.push({ type: "circle", x: 800, y: 372, r: 68 });
    // Bustos
    this.busts.forEach((b) => {
      this.obstacles.push({ type: "circle", x: b.x, y: b.y, r: 22 });
    });
    // Farola especial sur
    this.obstacles.push({ type: "circle", x: 800, y: 1335, r: 12 });
    // Troncos de palmeras (radio compacto para poder caminar cerca de ellas)
    this.palms.forEach((p) => {
      this.obstacles.push({ type: "circle", x: p.x, y: p.y, r: 10 });
    });
    // Árboles y arbustos podados
    this.topiaries.forEach((t) => {
      this.obstacles.push({ type: "circle", x: t.x, y: t.y, r: t.colR });
    });
    // Bancas (colisión compacta para poder sentarse justo al frente)
    this.benches.forEach((b) => {
      if (b.orientation === "h") {
        this.obstacles.push({ type: "rect", x: b.x - 28, y: b.y - 10, w: 56, h: 18 });
      } else {
        this.obstacles.push({ type: "rect", x: b.x - 10, y: b.y - 26, w: 20, h: 52 });
      }
    });

    // 8. Construir lista maestra de puntos interactivos
    this.interactables = [
      // LA FUENTE CENTRAL
      {
        id: "fuente-central",
        type: "fountain",
        x: cx,
        y: cy,
        approachX: cx,
        approachY: cy + 122,
        radius: 148,
        icon: "✨",
        buttonLabel: "Pedir deseo",
        badgeText: "Fuente de Deseos",
      },
      // LA GLORIETA / TEMPLETE
      {
        id: "glorieta-templete",
        type: "glorieta",
        x: 800,
        y: 385,
        approachX: 800,
        approachY: 468,
        radius: 118,
        icon: "🎶",
        buttonLabel: "Ir a la Glorieta",
        badgeText: "Glorieta Musical",
      },
      // BANCAS DEL PARQUE
      ...this.benches.map((b) => ({
        id: b.id,
        type: "bench",
        x: b.x,
        y: b.y,
        approachX:
          b.facing === "down" ? b.x : b.facing === "up" ? b.x : b.facing === "right" ? b.x + 28 : b.x - 28,
        approachY:
          b.facing === "down" ? b.y + 26 : b.facing === "up" ? b.y - 26 : b.y,
        radius: 66,
        icon: "💌",
        buttonLabel: "Sentarse juntos",
        badgeText: b.label,
        benchData: b,
      })),
      // CARTELES / BUSTOS / FAROLA
      ...this.config.carteles.map((c) => ({
        id: c.id,
        type: "plaque",
        x: c.x,
        y: c.y,
        approachX: c.x,
        approachY: c.y + 38,
        radius: 68,
        icon: "📜",
        buttonLabel: "Leer recuerdo",
        badgeText: c.etiqueta,
        plaqueData: c,
      })),
      // LOS 5 CORAZONES ESCONDIDOS
      ...this.config.tesoros.map((t, idx) => ({
        id: t.id,
        type: "heart",
        x: t.x,
        y: t.y,
        approachX: t.x,
        approachY: t.y + 10,
        radius: 62,
        icon: "💖",
        buttonLabel: `Recoger Corazón #${idx + 1}`,
        badgeText: `Corazón #${idx + 1}`,
        heartData: t,
        heartIndex: idx,
        collected: false,
      })),
      // COFRE FINAL (Oculto hasta juntar los 5 corazones)
      {
        id: "cofre-final",
        type: "gift",
        x: 800,
        y: 640,
        approachX: 800,
        approachY: 685,
        radius: 82,
        icon: "🎁",
        buttonLabel: "Abrir Regalo Final",
        badgeText: "Cofre del Amor",
        unlocked: false,
        opened: false,
      },
    ];
  }

  // ---- Colisiones y grilla A* ----
  _isPointInBounds(x, y, margin = 0) {
    // Interior del seto/reja ornamental del parque (debajo de la iglesia al norte)
    return (
      x >= 132 + margin &&
      x <= this.width - 132 - margin &&
      y >= 268 + margin &&
      y <= this.height - 130 - margin
    );
  }

  isWalkable(x, y, playerRadius = 14) {
    if (!this._isPointInBounds(x, y, playerRadius)) return false;

    for (let i = 0; i < this.obstacles.length; i++) {
      const o = this.obstacles[i];
      if (o.type === "circle") {
        const dx = x - o.x;
        const dy = y - o.y;
        const minD = o.r + playerRadius;
        if (dx * dx + dy * dy < minD * minD) return false;
      } else if (o.type === "rect") {
        const closestX = Math.max(o.x, Math.min(x, o.x + o.w));
        const closestY = Math.max(o.y, Math.min(y, o.y + o.h));
        const dx = x - closestX;
        const dy = y - closestY;
        if (dx * dx + dy * dy < playerRadius * playerRadius) return false;
      }
    }
    return true;
  }

  _buildCollisionGrid() {
    const cs = this.cellSize;
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const wx = c * cs + cs * 0.5;
        const wy = r * cs + cs * 0.5;
        this.grid[r * this.cols + c] = this.isWalkable(wx, wy, 12) ? 0 : 1;
      }
    }
  }

  findNearestWalkable(tx, ty) {
    const clampedX = Math.max(150, Math.min(this.width - 150, tx));
    const clampedY = Math.max(285, Math.min(this.height - 150, ty));
    if (this.isWalkable(clampedX, clampedY, 13)) {
      return { x: clampedX, y: clampedY };
    }
    // Búsqueda radial creciente
    for (let rad = 16; rad <= 180; rad += 14) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 10) {
        const nx = clampedX + Math.cos(a) * rad;
        const ny = clampedY + Math.sin(a) * rad;
        if (this.isWalkable(nx, ny, 13)) {
          return { x: nx, y: ny };
        }
      }
    }
    return { x: this.cx, y: this.cy + 150 };
  }

  /**
   * Pathfinding A* rápido sobre la grilla del parque para el control Touch-to-Move
   */
  findPath(startX, startY, goalX, goalY) {
    const cs = this.cellSize;
    const cols = this.cols;
    const rows = this.rows;

    const safeGoal = this.findNearestWalkable(goalX, goalY);
    const sc = Math.max(0, Math.min(cols - 1, Math.floor(startX / cs)));
    const sr = Math.max(0, Math.min(rows - 1, Math.floor(startY / cs)));
    const gc = Math.max(0, Math.min(cols - 1, Math.floor(safeGoal.x / cs)));
    const gr = Math.max(0, Math.min(rows - 1, Math.floor(safeGoal.y / cs)));

    if (sc === gc && sr === gr) {
      return [{ x: safeGoal.x, y: safeGoal.y }];
    }

    const total = cols * rows;
    const gScore = new Float32Array(total);
    gScore.fill(1e9);
    const fScore = new Float32Array(total);
    fScore.fill(1e9);
    const cameFrom = new Int32Array(total);
    cameFrom.fill(-1);
    const closed = new Uint8Array(total);
    const inOpen = new Uint8Array(total);

    const startIdx = sr * cols + sc;
    const goalIdx = gr * cols + gc;

    const heap = [startIdx];
    gScore[startIdx] = 0;
    fScore[startIdx] = Math.hypot(gc - sc, gr - sr);
    inOpen[startIdx] = 1;

    const dirs = [
      [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
      [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414],
    ];

    let iterations = 0;
    const maxIter = 3500;

    while (heap.length > 0 && iterations++ < maxIter) {
      // Extraer nodo con menor fScore
      let bestPos = 0;
      let bestF = fScore[heap[0]];
      for (let i = 1; i < heap.length; i++) {
        const f = fScore[heap[i]];
        if (f < bestF) {
          bestF = f;
          bestPos = i;
        }
      }
      const current = heap[bestPos];
      heap[bestPos] = heap[heap.length - 1];
      heap.pop();
      inOpen[current] = 0;

      if (current === goalIdx) {
        // Reconstruir ruta
        const raw = [];
        let cur = current;
        while (cur !== -1 && cur !== startIdx) {
          const r = Math.floor(cur / cols);
          const c = cur % cols;
          raw.push({ x: c * cs + cs * 0.5, y: r * cs + cs * 0.5 });
          cur = cameFrom[cur];
        }
        raw.reverse();
        if (raw.length > 0) {
          raw[raw.length - 1] = { x: safeGoal.x, y: safeGoal.y };
        }
        // Suavizado ligero (saltar puntos colineales)
        const smooth = [];
        for (let i = 0; i < raw.length; i++) {
          if (i === 0 || i === raw.length - 1 || i % 2 === 1) {
            smooth.push(raw[i]);
          }
        }
        return smooth;
      }

      closed[current] = 1;
      const cr = Math.floor(current / cols);
      const cc = current % cols;

      for (let d = 0; d < dirs.length; d++) {
        const nc = cc + dirs[d][0];
        const nr = cr + dirs[d][1];
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        const nIdx = nr * cols + nc;
        if (closed[nIdx] || this.grid[nIdx] === 1) continue;

        // Evitar cruzar esquinas bloqueadas en diagonal
        if (dirs[d][0] !== 0 && dirs[d][1] !== 0) {
          if (this.grid[cr * cols + nc] === 1 || this.grid[nr * cols + cc] === 1) continue;
        }

        const tentativeG = gScore[current] + dirs[d][2];
        if (tentativeG < gScore[nIdx]) {
          cameFrom[nIdx] = current;
          gScore[nIdx] = tentativeG;
          fScore[nIdx] = tentativeG + Math.hypot(gc - nc, gr - nr);
          if (!inOpen[nIdx]) {
            heap.push(nIdx);
            inOpen[nIdx] = 1;
          }
        }
      }
    }

    return [{ x: safeGoal.x, y: safeGoal.y }];
  }

  // ============================================================================
  // RENDERIZADO ESTÁTICO EN CANVAS OFFSCREEN (60 FPS fluidos en móviles)
  // ============================================================================
  _renderStaticGround() {
    const canvas = document.createElement("canvas");
    canvas.width = this.width;
    canvas.height = this.height;
    const ctx = canvas.getContext("2d");

    // 1. Fondo exterior suave (isla del parque rodeada de vegetación difuminada)
    const outerGrad = ctx.createRadialGradient(
      this.cx, this.cy, 400,
      this.cx, this.cy, 1150
    );
    outerGrad.addColorStop(0, "#4f7a4a");
    outerGrad.addColorStop(0.75, "#3a5f3b");
    outerGrad.addColorStop(1, "#27412c");
    ctx.fillStyle = outerGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // 2. Base de césped verde andino dentro del recinto del parque
    ctx.save();
    this._roundedRect(ctx, 112, 244, this.width - 224, this.height - 354, 42);
    ctx.fillStyle = "#5c9452";
    ctx.fill();
    ctx.clip();

    // Textura orgánica de césped con manchas cálidas y briznas sutiles
    for (let i = 0; i < 140; i++) {
      const gx = 120 + ((i * 211) % (this.width - 240));
      const gy = 250 + ((i * 337) % (this.height - 370));
      const gr = 35 + (i % 5) * 18;
      ctx.fillStyle = i % 2 === 0 ? "rgba(116, 175, 92, 0.28)" : "rgba(63, 114, 58, 0.22)";
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Pequeños puntitos de trébol y briznas
    ctx.fillStyle = "rgba(167, 218, 128, 0.35)";
    for (let i = 0; i < 650; i++) {
      const bx = 130 + ((i * 193 + 47) % (this.width - 260));
      const by = 260 + ((i * 271 + 83) % (this.height - 390));
      ctx.fillRect(bx, by, 2, 4);
      ctx.fillRect(bx + 3, by + 1, 2, 3);
    }

    // 3. PATRÓN DE ADOQUÍN ROJIZO / TERRACOTA (inspirado en el parque y fotos/2.jpeg)
    const brickPattern = this._createTerracottaBrickPattern();
    this._drawParkPathways(ctx, brickPattern);

    // 4. Bordes de piedra y barandillas ornamentales bajas alrededor de los jardines
    this._drawLowRailings(ctx);

    // 5. Jardineras angulares con flores coloridas
    this.flowerbeds.forEach((fb) => this._drawFlowerbed(ctx, fb));

    ctx.restore();

    // 6. Seto ornamental y reja de hierro forjado perimetral (isla explorable)
    this._drawPerimeterFenceAndHedge(ctx);

    // 7. Fachada de la Iglesia Clásica Verde Claro / Blanca (Límite norte visual)
    this._drawChurchFacade(ctx);

    // 8. Escalones de ladrillo base de la fuente central (parte estática)
    this._drawFountainBaseSteps(ctx);

    return canvas;
  }

  _createTerracottaBrickPattern() {
    const pCanvas = document.createElement("canvas");
    pCanvas.width = 96;
    pCanvas.height = 64;
    const pCtx = pCanvas.getContext("2d");

    // Mortero cálido entre adoquines
    pCtx.fillStyle = "#8a5a4d";
    pCtx.fillRect(0, 0, 96, 64);

    const palette = [
      "#be6755", "#c97461", "#b15948", "#ce866d",
      "#a65041", "#c56b58", "#d2967c", "#b8604f",
    ];
    const bw = 24;
    const bh = 16;
    let idx = 0;

    for (let row = 0; row < 4; row++) {
      const offset = (row % 2) * (bw / 2);
      for (let col = -1; col < 5; col++) {
        const x = col * bw + offset;
        const y = row * bh;
        const color = palette[(idx * 7 + row * 3) % palette.length];
        idx++;

        pCtx.fillStyle = color;
        pCtx.fillRect(x + 1, y + 1, bw - 2, bh - 2);

        // Sutil bisel de luz superior e inferior
        pCtx.fillStyle = "rgba(255, 232, 212, 0.16)";
        pCtx.fillRect(x + 1, y + 1, bw - 2, 2);
        pCtx.fillStyle = "rgba(58, 22, 16, 0.16)";
        pCtx.fillRect(x + 1, y + bh - 3, bw - 2, 2);
      }
    }

    return pCtx.createPattern(pCanvas, "repeat");
  }

  _drawParkPathways(ctx, brickPattern) {
    const cx = this.cx;
    const cy = this.cy;

    // Primero pintamos el borde crema/terracota claro (sardinel) y luego el adoquín
    const drawAllPaths = (extraWidth) => {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Paseo perimetral interior
      this._roundedRect(
        ctx,
        148 - extraWidth / 2,
        276 - extraWidth / 2,
        this.width - 296 + extraWidth,
        this.height - 420 + extraWidth,
        34
      );
      ctx.lineWidth = 60 + extraWidth;
      ctx.stroke();

      // Explanada norte (frente a la iglesia y alrededor de la glorieta)
      ctx.beginPath();
      ctx.ellipse(800, 392, 182 + extraWidth / 2, 110 + extraWidth / 2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eje principal Norte-Sur
      ctx.beginPath();
      ctx.moveTo(cx, 255);
      ctx.lineTo(cx, this.height - 145);
      ctx.lineWidth = 94 + extraWidth;
      ctx.stroke();

      // Eje principal Este-Oeste
      ctx.beginPath();
      ctx.moveTo(150, cy);
      ctx.lineTo(this.width - 150, cy);
      ctx.lineWidth = 84 + extraWidth;
      ctx.stroke();

      // 4 Avenidas Diagonales emblemáticas del parque
      const diagCoords = [
        [175, 305, this.width - 175, this.height - 170],
        [this.width - 175, 305, 175, this.height - 170],
      ];
      ctx.lineWidth = 68 + extraWidth;
      diagCoords.forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });

      // Anillo concéntrico exterior (sendero circular)
      ctx.beginPath();
      ctx.arc(cx, cy, 425, 0, Math.PI * 2);
      ctx.lineWidth = 68 + extraWidth;
      ctx.stroke();

      // Gran Plaza Circular Central (alrededor de la fuente)
      ctx.beginPath();
      ctx.arc(cx, cy, 248 + extraWidth / 2, 0, Math.PI * 2);
      ctx.fill();

      // Pequeños senderos de acceso hacia los rincones de los corazones
      ctx.lineWidth = 40 + extraWidth;
      const nooks = [
        [330, 550, 415, 575],
        [1270, 560, 1185, 575],
        [310, 1130, 395, 1110],
        [1290, 1150, 1200, 1110],
      ];
      nooks.forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });
    };

    // Sombra suave del borde de piedra sobre el césped
    ctx.save();
    ctx.strokeStyle = "rgba(35, 62, 32, 0.35)";
    ctx.fillStyle = "rgba(35, 62, 32, 0.35)";
    drawAllPaths(18);
    ctx.restore();

    // Bordillo de piedra clara / ladrillo claro
    ctx.save();
    ctx.strokeStyle = "#e2cbb8";
    ctx.fillStyle = "#e2cbb8";
    drawAllPaths(11);
    ctx.restore();

    // Superficie de adoquín terracota
    ctx.save();
    ctx.strokeStyle = brickPattern;
    ctx.fillStyle = brickPattern;
    drawAllPaths(0);
    ctx.restore();

    // Detalle ornamental concéntrico en la plaza central (anillos decorativos de piedra clara)
    ctx.save();
    ctx.strokeStyle = "rgba(245, 228, 206, 0.55)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 238, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(245, 228, 206, 0.38)";
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.arc(cx, cy, 185, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Adoquín claro alrededor de la plazoleta de la Glorieta
    ctx.save();
    ctx.strokeStyle = "rgba(245, 228, 206, 0.5)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(800, 392, 170, 98, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _drawLowRailings(ctx) {
    // Pequeñas barandillas ornamentales bajas decorativas en los bordes del anillo medio
    ctx.save();
    ctx.strokeStyle = "#334139";
    ctx.lineWidth = 2.6;
    const cx = this.cx;
    const cy = this.cy;

    // Arcos cortos de barandilla en 8 sectores
    const segments = [
      [0.24, 0.58], [0.98, 1.32], [1.82, 2.16], [2.56, 2.9],
      [3.38, 3.72], [4.12, 4.46], [4.96, 5.3], [5.7, 6.04],
    ];
    segments.forEach(([a1, a2]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 386, a1, a2);
      ctx.stroke();

      // Postecitos de la barandilla
      for (let a = a1; a <= a2 + 0.01; a += (a2 - a1) / 4) {
        const px = cx + Math.cos(a) * 386;
        const py = cy + Math.sin(a) * 386;
        ctx.fillStyle = "#222e28";
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.restore();
  }

  _drawFlowerbed(ctx, fb) {
    ctx.save();
    ctx.translate(fb.x, fb.y);
    ctx.rotate(fb.angle);

    // Sombra
    ctx.fillStyle = "rgba(25, 48, 22, 0.3)";
    this._angularBedPath(ctx, fb.rx + 4, fb.ry + 4);
    ctx.fill();

    // Borde de ladrillo angular
    ctx.fillStyle = "#b85d4c";
    this._angularBedPath(ctx, fb.rx, fb.ry);
    ctx.fill();
    ctx.strokeStyle = "#e8d2be";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Tierra oscura y follaje interior
    ctx.fillStyle = "#3f6e38";
    this._angularBedPath(ctx, fb.rx - 6, fb.ry - 5);
    ctx.fill();

    // Hojas y flores coloridas
    const count = 26;
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const fx = Math.cos(i * 2.4) * (fb.rx - 14) * (0.35 + (i % 4) * 0.2);
      const fy = Math.sin(i * 1.9) * (fb.ry - 10) * (0.4 + (i % 3) * 0.24);
      // Hojita
      ctx.fillStyle = i % 2 === 0 ? "#2d6a36" : "#4b9144";
      ctx.beginPath();
      ctx.arc(fx, fy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      // Flor
      ctx.fillStyle = fb.colors[i % fb.colors.length];
      ctx.beginPath();
      ctx.arc(fx + 1, fy - 1, 3.6 + (t > 0.5 ? 0.6 : 0), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(fx + 1, fy - 1, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _angularBedPath(ctx, rx, ry) {
    ctx.beginPath();
    ctx.moveTo(-rx, 0);
    ctx.lineTo(-rx * 0.68, -ry);
    ctx.lineTo(rx * 0.68, -ry);
    ctx.lineTo(rx, 0);
    ctx.lineTo(rx * 0.68, ry);
    ctx.lineTo(-rx * 0.68, ry);
    ctx.closePath();
  }

  _drawPerimeterFenceAndHedge(ctx) {
    const left = 104;
    const right = this.width - 104;
    const top = 242;
    const bottom = this.height - 108;

    // Seto espeso perimetral (múltiples círculos de follaje)
    const drawHedgeLine = (x1, y1, x2, y2) => {
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const steps = Math.ceil(dist / 22);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const hx = x1 + (x2 - x1) * t;
        const hy = y1 + (y2 - y1) * t;
        const r = 18 + ((i * 7) % 6);

        ctx.fillStyle = "rgba(18, 38, 22, 0.38)";
        ctx.beginPath();
        ctx.arc(hx + 4, hy + 5, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = i % 2 === 0 ? "#2d5f34" : "#38723e";
        ctx.beginPath();
        ctx.arc(hx, hy, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(124, 186, 98, 0.45)";
        ctx.beginPath();
        ctx.arc(hx - 4, hy - 4, r * 0.52, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    // Lados Oeste, Este, Sur, y extremos del Norte (a los lados de la iglesia)
    drawHedgeLine(left, top, left, bottom);
    drawHedgeLine(right, top, right, bottom);
    drawHedgeLine(left, bottom, right, bottom);
    drawHedgeLine(left, top, 415, top);
    drawHedgeLine(1185, top, right, top);

    // Reja ornamental de hierro forjado por el interior del seto
    ctx.save();
    ctx.strokeStyle = "#26332d";
    ctx.lineWidth = 3.5;

    const drawIronFence = (x1, y1, x2, y2) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      const dist = Math.hypot(x2 - x1, y2 - y1);
      const pillars = Math.floor(dist / 95);
      for (let i = 0; i <= pillars; i++) {
        const t = i / Math.max(1, pillars);
        const px = x1 + (x2 - x1) * t;
        const py = y1 + (y2 - y1) * t;
        // Pilar de piedra ornamental
        ctx.fillStyle = "#dfd2c0";
        ctx.fillRect(px - 6, py - 6, 12, 12);
        ctx.strokeStyle = "#8a7866";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px - 6, py - 6, 12, 12);
        ctx.strokeStyle = "#26332d";
        ctx.lineWidth = 3.5;
      }
    };

    drawIronFence(left + 16, top + 14, left + 16, bottom - 14);
    drawIronFence(right - 16, top + 14, right - 16, bottom - 14);
    drawIronFence(left + 16, bottom - 14, right - 16, bottom - 14);
    drawIronFence(left + 16, top + 14, 420, top + 14);
    drawIronFence(1180, top + 14, right - 16, top + 14);

    // Arco ornamental de entrada sur (solo decorativo, mantiene el parque cerrado)
    ctx.fillStyle = "#dfd2c0";
    ctx.fillRect(740, bottom - 26, 16, 26);
    ctx.fillRect(844, bottom - 26, 16, 26);
    ctx.strokeStyle = "#26332d";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(800, bottom - 22, 52, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
  }

  _drawChurchFacade(ctx) {
    // Fachada clásica de iglesia verde pastel claro y blanca (límite norte visual)
    ctx.save();
    const x0 = 420;
    const w = 760;
    const baseY = 232;

    // Sombra proyectada al suelo del parque
    ctx.fillStyle = "rgba(28, 42, 34, 0.28)";
    ctx.fillRect(x0 - 10, baseY - 2, w + 20, 26);

    // Escalinata de piedra blanca frente a la iglesia
    for (let s = 0; s < 3; s++) {
      ctx.fillStyle = s % 2 === 0 ? "#ebe5da" : "#dfd7c9";
      ctx.fillRect(x0 + 95 - s * 10, baseY - 2 + s * 6, w - 190 + s * 20, 7);
    }

    // Cuerpo principal verde menta/salvia claro clásico
    const wallGrad = ctx.createLinearGradient(0, 70, 0, baseY);
    wallGrad.addColorStop(0, "#d7ebde");
    wallGrad.addColorStop(1, "#bdd9c7");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(x0 + 80, 96, w - 160, baseY - 96);

    // Frisos y cornisas blancas neoclásicas
    ctx.fillStyle = "#faf8f3";
    ctx.fillRect(x0 + 74, 92, w - 148, 12);
    ctx.fillRect(x0 + 74, 152, w - 148, 8);
    ctx.fillRect(x0 + 74, baseY - 12, w - 148, 12);

    // Frontón triangular central blanco/verde claro
    ctx.beginPath();
    ctx.moveTo(645, 95);
    ctx.lineTo(800, 36);
    ctx.lineTo(955, 95);
    ctx.closePath();
    ctx.fillStyle = "#e8f3ec";
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#faf8f3";
    ctx.stroke();

    // Cruz dorada sobre el frontón central
    ctx.strokeStyle = "#d9a441";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(800, 12);
    ctx.lineTo(800, 38);
    ctx.moveTo(790, 22);
    ctx.lineTo(810, 22);
    ctx.stroke();

    // Reloj / rosetón clásico en el frontón
    ctx.fillStyle = "#faf8f3";
    ctx.beginPath();
    ctx.arc(800, 74, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7ea38c";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = "#4b6355";
    ctx.beginPath();
    ctx.moveTo(800, 74);
    ctx.lineTo(800, 65);
    ctx.moveTo(800, 74);
    ctx.lineTo(807, 77);
    ctx.stroke();

    // Columnas blancas clásicas
    const colXs = [560, 625, 690, 750, 850, 910, 975, 1040];
    colXs.forEach((cx) => {
      ctx.fillStyle = "#faf8f3";
      ctx.fillRect(cx - 7, 102, 14, baseY - 114);
      ctx.fillStyle = "rgba(116, 150, 128, 0.24)";
      ctx.fillRect(cx + 3, 102, 4, baseY - 114);
      // Capitel
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 10, 100, 20, 7);
    });

    // Tres puertas arqueadas clásicas de madera oscura
    const doors = [
      { x: 800, w: 54, h: 66 },
      { x: 658, w: 36, h: 52 },
      { x: 942, w: 36, h: 52 },
    ];
    doors.forEach((d) => {
      // Marco blanco
      ctx.fillStyle = "#faf8f3";
      ctx.beginPath();
      ctx.arc(d.x, baseY - d.h + d.w / 2, d.w / 2 + 5, Math.PI, 0);
      ctx.lineTo(d.x + d.w / 2 + 5, baseY);
      ctx.lineTo(d.x - d.w / 2 - 5, baseY);
      ctx.closePath();
      ctx.fill();

      // Madera cálida
      ctx.fillStyle = "#5c3b28";
      ctx.beginPath();
      ctx.arc(d.x, baseY - d.h + d.w / 2, d.w / 2, Math.PI, 0);
      ctx.lineTo(d.x + d.w / 2, baseY);
      ctx.lineTo(d.x - d.w / 2, baseY);
      ctx.closePath();
      ctx.fill();

      // División central de puerta
      ctx.strokeStyle = "#3e2618";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(d.x, baseY - d.h + 4);
      ctx.lineTo(d.x, baseY);
      ctx.stroke();
    });

    // Ventanas arqueadas superiores
    [658, 800, 942].forEach((wx) => {
      ctx.fillStyle = "#faf8f3";
      ctx.beginPath();
      ctx.arc(wx, 126, 13, Math.PI, 0);
      ctx.lineTo(wx + 13, 146);
      ctx.lineTo(wx - 13, 146);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#7a9e9a";
      ctx.beginPath();
      ctx.arc(wx, 126, 9, Math.PI, 0);
      ctx.lineTo(wx + 9, 143);
      ctx.lineTo(wx - 9, 143);
      ctx.closePath();
      ctx.fill();
    });

    // Dos torres campanario simétricas (izquierda y derecha)
    [x0 + 48, x0 + w - 48].forEach((tx) => {
      // Base de torre
      ctx.fillStyle = "#c9e2d2";
      ctx.fillRect(tx - 46, 56, 92, baseY - 56);
      ctx.strokeStyle = "#faf8f3";
      ctx.lineWidth = 5;
      ctx.strokeRect(tx - 46, 56, 92, baseY - 56);

      // Cornisas blancas de torre
      ctx.fillStyle = "#faf8f3";
      ctx.fillRect(tx - 52, 54, 104, 10);
      ctx.fillRect(tx - 50, 122, 100, 8);
      ctx.fillRect(tx - 50, 178, 100, 8);

      // Arco del campanario con campana dorada
      ctx.fillStyle = "#5f7a6d";
      ctx.beginPath();
      ctx.arc(tx, 86, 17, Math.PI, 0);
      ctx.lineTo(tx + 17, 118);
      ctx.lineTo(tx - 17, 118);
      ctx.closePath();
      ctx.fill();

      // Campana
      ctx.fillStyle = "#d9a441";
      ctx.beginPath();
      ctx.arc(tx, 94, 8, Math.PI, 0);
      ctx.lineTo(tx + 10, 105);
      ctx.lineTo(tx - 10, 105);
      ctx.closePath();
      ctx.fill();

      // Cúpula verde claro / blanca
      ctx.fillStyle = "#b5d4c1";
      ctx.beginPath();
      ctx.arc(tx, 54, 34, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#faf8f3";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Cruz dorada en la cúpula
      ctx.strokeStyle = "#d9a441";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tx, 6);
      ctx.lineTo(tx, 24);
      ctx.moveTo(tx - 7, 13);
      ctx.lineTo(tx + 7, 13);
      ctx.stroke();
    });

    ctx.restore();
  }

  _drawFountainBaseSteps(ctx) {
    const cx = this.cx;
    const cy = this.cy;

    // Escalones circulares de ladrillo alrededor de la fuente
    const tiers = [
      { r: 124, fill: "#b25947", stroke: "#d99d83" },
      { r: 110, fill: "#c66c58", stroke: "#ebd1be" },
      { r: 96, fill: "#d7d0c4", stroke: "#f4efe6" },
    ];
    tiers.forEach((t) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, t.r, 0, Math.PI * 2);
      ctx.fillStyle = t.fill;
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = t.stroke;
      ctx.stroke();
      ctx.restore();
    });
  }

  _roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // ============================================================================
  // RENDERIZADO DINÁMICO POR FRAME (Fuente animada, Palmeras, Glorieta, Luces)
  // ============================================================================
  drawGroundAndShadows(ctx, time, ambientMode) {
    // 1. Mapa base pre-renderizado
    ctx.drawImage(this.groundCanvas, 0, 0);

    // 2. Sombras largas proyectadas en el suelo de las palmeras (se mecen con el viento)
    const shadowAlpha = ambientMode === "night" ? 0.14 : ambientMode === "sunset" ? 0.24 : 0.2;
    const sunDx = ambientMode === "sunset" ? 0.95 : 0.65;
    const sunDy = ambientMode === "sunset" ? 0.35 : 0.45;

    ctx.save();
    ctx.strokeStyle = `rgba(22, 34, 24, ${shadowAlpha})`;
    ctx.fillStyle = `rgba(22, 34, 24, ${shadowAlpha})`;
    ctx.lineCap = "round";

    for (let i = 0; i < this.palms.length; i++) {
      const p = this.palms[i];
      const sway = Math.sin(time * 1.35 + p.phase) * 7;
      const sx = p.x + p.trunkHeight * sunDx + sway;
      const sy = p.y + p.trunkHeight * sunDy + sway * 0.3;

      ctx.lineWidth = 6 * p.scale;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.quadraticCurveTo(
        (p.x + sx) * 0.5,
        (p.y + sy) * 0.5 - 6,
        sx,
        sy
      );
      ctx.stroke();

      // Sombra estrellada de la copa en el suelo
      ctx.beginPath();
      for (let f = 0; f < 6; f++) {
        const ang = (f / 6) * Math.PI * 2 + sway * 0.015;
        ctx.moveTo(sx, sy);
        ctx.ellipse(
          sx + Math.cos(ang) * 18 * p.scale,
          sy + Math.sin(ang) * 12 * p.scale,
          17 * p.scale,
          5 * p.scale,
          ang,
          0,
          Math.PI * 2
        );
      }
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Dibuja la Gran Fuente Central escalonada con agua y chorros animados
   */
  drawFountain(ctx, time) {
    const cx = this.cx;
    const cy = this.cy;

    ctx.save();
    // Borde de piedra exterior del estanque
    ctx.beginPath();
    ctx.arc(cx, cy, 88, 0, Math.PI * 2);
    ctx.fillStyle = "#dfd9ce";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#b5aca0";
    ctx.stroke();

    // Agua turquesa cristalina del estanque
    const waterGrad = ctx.createRadialGradient(cx - 12, cy - 12, 10, cx, cy, 80);
    waterGrad.addColorStop(0, "#7ee8fa");
    waterGrad.addColorStop(0.55, "#38bdf8");
    waterGrad.addColorStop(1, "#0284c7");
    ctx.beginPath();
    ctx.arc(cx, cy, 78, 0, Math.PI * 2);
    ctx.fillStyle = waterGrad;
    ctx.fill();

    // Ondas concéntricas animadas en el agua
    for (let w = 0; w < 3; w++) {
      const prog = (time * 0.55 + w / 3) % 1;
      const r = 24 + prog * 52;
      ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - prog) * 0.55})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Nivel intermedio escalonado de piedra (con leve elevación 2.5D hacia arriba)
    const midY = cy - 8;
    ctx.fillStyle = "rgba(12, 74, 110, 0.28)";
    ctx.beginPath();
    ctx.arc(cx, cy + 2, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e8e3d9";
    ctx.beginPath();
    ctx.arc(cx, midY, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#c0b6a8";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#5eead4";
    ctx.beginPath();
    ctx.arc(cx, midY, 36, 0, Math.PI * 2);
    ctx.fill();

    // Copa superior y remate de piedra
    const topY = cy - 22;
    ctx.fillStyle = "#f2eee7";
    ctx.beginPath();
    ctx.arc(cx, topY, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#beb4a6";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.arc(cx, topY - 4, 8, 0, Math.PI * 2);
    ctx.fill();

    // 8 Chorros parabólicos animados cayendo desde el centro hacia el estanque
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + Math.sin(time * 0.4) * 0.06;
      const endX = cx + Math.cos(ang) * 60;
      const endY = cy + Math.sin(ang) * 56;
      const ctrlX = cx + Math.cos(ang) * 32;
      const ctrlY = topY - 24 + Math.sin(ang) * 14;

      ctx.strokeStyle = "rgba(224, 247, 255, 0.78)";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx, topY - 6);
      ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
      ctx.stroke();

      // Gotitas brillantes viajando por cada chorro
      const t = (time * 1.8 + i * 0.37) % 1;
      const mt = 1 - t;
      const px = mt * mt * cx + 2 * mt * t * ctrlX + t * t * endX;
      const py = mt * mt * (topY - 6) + 2 * mt * t * ctrlY + t * t * endY;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(px, py, 2.3, 0, Math.PI * 2);
      ctx.fill();

      // Espuma donde cae el chorro
      const splashR = 4 + Math.sin(time * 6 + i * 2) * 2;
      ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
      ctx.beginPath();
      ctx.arc(endX, endY, splashR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pluma central vertical brillante
    const plumeH = 26 + Math.sin(time * 7) * 4;
    const plumeGrad = ctx.createLinearGradient(cx, topY - 6, cx, topY - 6 - plumeH);
    plumeGrad.addColorStop(0, "rgba(255,255,255,0.95)");
    plumeGrad.addColorStop(1, "rgba(186,230,253,0.1)");
    ctx.strokeStyle = plumeGrad;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx, topY - 6);
    ctx.lineTo(cx, topY - 6 - plumeH);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Dibuja La Glorieta / Templete (base y escenario + techo arqueado curvo)
   */
  drawGlorietaBase(ctx, time, isMusicPlaying) {
    const x = 800;
    const y = 385;
    ctx.save();

    // Sombra suave
    ctx.fillStyle = "rgba(22, 34, 24, 0.28)";
    ctx.beginPath();
    ctx.ellipse(x, y + 10, 88, 56, 0, 0, Math.PI * 2);
    ctx.fill();

    // Escalones de acceso hacia el sur
    for (let s = 0; s < 3; s++) {
      ctx.fillStyle = s % 2 === 0 ? "#c8715d" : "#b55d4b";
      ctx.fillRect(x - 38 - s * 4, y + 36 + s * 7, 76 + s * 8, 8);
      ctx.strokeStyle = "#ebd7c5";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x - 38 - s * 4, y + 36 + s * 7, 76 + s * 8, 8);
    }

    // Plataforma elevada del escenario
    ctx.fillStyle = "#e6dccb";
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 78, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#b8a892";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Piso de madera cálida del templete
    ctx.fillStyle = "#b88456";
    ctx.beginPath();
    ctx.ellipse(x, y - 4, 68, 40, 0, 0, Math.PI * 2);
    ctx.fill();

    // Barandilla ornamental alrededor de la plataforma (excepto entrada sur)
    ctx.strokeStyle = "#f7f3eb";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(x, y - 4, 72, 43, 0, Math.PI * 0.68, Math.PI * 2.32);
    ctx.stroke();

    // Tocadiscos vintage en el centro del escenario
    ctx.fillStyle = "#5a3825";
    ctx.fillRect(x - 20, y - 16, 40, 22);
    ctx.strokeStyle = "#d9a441";
    ctx.lineWidth = 1.8;
    ctx.strokeRect(x - 20, y - 16, 40, 22);

    // Disco de vinilo girando
    ctx.save();
    ctx.translate(x - 4, y - 6);
    ctx.rotate(isMusicPlaying ? time * 3.5 : 0);
    ctx.fillStyle = "#18181b";
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f43f5e";
    ctx.beginPath();
    ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 6.8, 0, 1.4);
    ctx.stroke();
    ctx.restore();

    // Notas musicales flotando si suena la música
    if (isMusicPlaying) {
      for (let n = 0; n < 3; n++) {
        const prog = (time * 0.6 + n * 0.33) % 1;
        const nx = x + Math.sin(time * 3 + n * 2.1) * 26;
        const ny = y - 18 - prog * 54;
        ctx.fillStyle = `rgba(251, 113, 133, ${1 - prog})`;
        ctx.font = "bold 16px sans-serif";
        ctx.fillText(n % 2 === 0 ? "♪" : "♫", nx, ny);
      }
    }

    // Columnas blancas que sostienen el techo arqueado
    const colAngles = [Math.PI * 0.78, Math.PI * 1.15, Math.PI * 1.5, Math.PI * 1.85, Math.PI * 2.22];
    colAngles.forEach((a) => {
      const cx = x + Math.cos(a) * 65;
      const cy = y - 4 + Math.sin(a) * 38;
      ctx.fillStyle = "#faf7f0";
      ctx.fillRect(cx - 4, cy - 52, 8, 52);
      ctx.fillStyle = "#d6ccbc";
      ctx.fillRect(cx + 1, cy - 52, 3, 52);
    });

    ctx.restore();
  }

  /**
   * Techo arqueado/curvo de La Glorieta (se dibuja en la capa superior para profundidad)
   */
  drawGlorietaRoof(ctx, time, ambientMode) {
    const x = 800;
    const y = 385;
    ctx.save();

    // Bóveda / techo arqueado curvo de estilo clásico andino
    const roofGrad = ctx.createLinearGradient(x - 84, y - 92, x + 84, y - 24);
    roofGrad.addColorStop(0, "#cfe5d7");
    roofGrad.addColorStop(0.5, "#f8f4ea");
    roofGrad.addColorStop(1, "#a7cbb5");

    ctx.beginPath();
    ctx.moveTo(x - 82, y - 44);
    ctx.quadraticCurveTo(x, y - 118, x + 82, y - 44);
    ctx.quadraticCurveTo(x, y - 22, x - 82, y - 44);
    ctx.closePath();
    ctx.fillStyle = roofGrad;
    ctx.fill();

    // Ribete terracota y dorado del techo arqueado
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#b85d4c";
    ctx.stroke();

    // Costillas curvas ornamentales del techo
    ctx.strokeStyle = "rgba(120, 155, 134, 0.45)";
    ctx.lineWidth = 2;
    [-42, 0, 42].forEach((ox) => {
      ctx.beginPath();
      ctx.moveTo(x + ox, y - 34);
      ctx.quadraticCurveTo(x + ox * 0.4, y - 82, x, y - 83);
      ctx.stroke();
    });

    // Remate ornamental dorado en la cima
    ctx.fillStyle = "#eab308";
    ctx.beginPath();
    ctx.arc(x, y - 84, 6, 0, Math.PI * 2);
    ctx.fill();

    // Guirnalda de lucecitas cálidas colgando del arco frontal
    const lightBoost = ambientMode === "day" ? 0.55 : 1;
    for (let i = -3; i <= 3; i++) {
      const lx = x + i * 21;
      const ly = y - 36 + Math.abs(i) * -1.8 + Math.sin(i * 0.7) * 2;
      const pulse = 0.75 + 0.25 * Math.sin(time * 3.5 + i);

      ctx.fillStyle = `rgba(254, 240, 138, ${0.28 * lightBoost * pulse})`;
      ctx.beginPath();
      ctx.arc(lx, ly, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#fef9c3";
      ctx.beginPath();
      ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Dibuja un arbusto o árbol podado geométricamente (o el gran pino central)
   */
  drawTopiary(ctx, t, time) {
    ctx.save();
    const sway = Math.sin(time * 1.4 + t.x * 0.02) * 1.4;

    // Sombra suave en el suelo
    ctx.fillStyle = "rgba(20, 42, 20, 0.28)";
    ctx.beginPath();
    ctx.ellipse(t.x + 5, t.y + 6, t.r * 0.95, t.r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();

    if (t.type === "pine" || t.type === "pine_medium") {
      // Gran Pino / Abeto en capas exuberantes
      const scale = t.type === "pine" ? 1 : 0.78;
      // Tronco
      ctx.fillStyle = "#5c3d28";
      ctx.fillRect(t.x - 7 * scale, t.y - 10 * scale, 14 * scale, 18 * scale);

      const layers = [
        { dy: -12, rx: 44, ry: 28, c: "#1e4d2b" },
        { dy: -32, rx: 36, ry: 24, c: "#255f34" },
        { dy: -52, rx: 27, ry: 20, c: "#2d733e" },
        { dy: -69, rx: 18, ry: 15, c: "#3b8a4b" },
        { dy: -82, rx: 9, ry: 9, c: "#52a35d" },
      ];
      layers.forEach((L, idx) => {
        const lx = t.x + sway * (idx * 0.35);
        const ly = t.y + L.dy * scale;
        ctx.fillStyle = L.c;
        ctx.beginPath();
        const spikes = 10;
        for (let s = 0; s < spikes * 2; s++) {
          const ang = (s / (spikes * 2)) * Math.PI * 2;
          const mult = s % 2 === 0 ? 1.06 : 0.82;
          const px = lx + Math.cos(ang) * L.rx * scale * mult;
          const py = ly + Math.sin(ang) * L.ry * scale * mult;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      });
    } else if (t.type === "tri_yellow" || t.type === "tri_green") {
      // Arbusto triangular podado (amarillo-dorado o verde esmeralda)
      const isYellow = t.type === "tri_yellow";
      ctx.fillStyle = isYellow ? "#8a6d1c" : "#1f4e29";
      ctx.beginPath();
      ctx.moveTo(t.x + sway, t.y - t.r * 1.9);
      ctx.lineTo(t.x + t.r * 1.05, t.y + 4);
      ctx.lineTo(t.x - t.r * 1.05, t.y + 4);
      ctx.closePath();
      ctx.fill();

      // Cara iluminada del triángulo
      ctx.fillStyle = isYellow ? "#d4b73b" : "#3a8345";
      ctx.beginPath();
      ctx.moveTo(t.x + sway, t.y - t.r * 1.9);
      ctx.lineTo(t.x + t.r * 0.2, t.y + 4);
      ctx.lineTo(t.x - t.r * 1.05, t.y + 4);
      ctx.closePath();
      ctx.fill();

      // Destello superior cálido
      ctx.fillStyle = isYellow ? "#f2de6d" : "#67b863";
      ctx.beginPath();
      ctx.moveTo(t.x + sway, t.y - t.r * 1.85);
      ctx.lineTo(t.x - t.r * 0.1, t.y - t.r * 0.5);
      ctx.lineTo(t.x - t.r * 0.72, t.y - t.r * 0.35);
      ctx.closePath();
      ctx.fill();
    } else if (t.type === "cone") {
      // Ciprés cónico podado
      ctx.fillStyle = "#5c3d28";
      ctx.fillRect(t.x - 4, t.y - 6, 8, 12);

      const grad = ctx.createLinearGradient(t.x - t.r, t.y - t.r * 2, t.x + t.r, t.y);
      grad.addColorStop(0, "#55a858");
      grad.addColorStop(0.55, "#2d6e37");
      grad.addColorStop(1, "#1b4523");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(t.x + sway, t.y - t.r * 2.35);
      ctx.quadraticCurveTo(t.x + t.r * 1.05, t.y - 4, t.x, t.y + 2);
      ctx.quadraticCurveTo(t.x - t.r * 1.05, t.y - 4, t.x + sway, t.y - t.r * 2.35);
      ctx.fill();
    } else {
      // Arbusto esférico / redondo podado
      const isGold = t.type === "round_gold";
      ctx.fillStyle = "#5c3d28";
      ctx.fillRect(t.x - 4, t.y - 4, 8, 10);

      const grad = ctx.createRadialGradient(
        t.x - t.r * 0.35, t.y - t.r * 0.9, 3,
        t.x, t.y - t.r * 0.55, t.r * 1.15
      );
      if (isGold) {
        grad.addColorStop(0, "#ebe06c");
        grad.addColorStop(0.6, "#b4aa34");
        grad.addColorStop(1, "#6b6e22");
      } else {
        grad.addColorStop(0, "#70bd66");
        grad.addColorStop(0.58, "#35783d");
        grad.addColorStop(1, "#1e4d26");
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(t.x + sway * 0.5, t.y - t.r * 0.55, t.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Dibuja una banca clásica de madera y hierro forjado
   */
  drawBench(ctx, b) {
    ctx.save();
    ctx.translate(b.x, b.y);

    // Sombra
    ctx.fillStyle = "rgba(25, 28, 22, 0.28)";
    if (b.orientation === "h") {
      ctx.fillRect(-30, -3, 60, 18);
    } else {
      ctx.fillRect(-10, -28, 22, 58);
    }

    if (b.orientation === "h") {
      // Patas de hierro
      ctx.fillStyle = "#27272a";
      ctx.fillRect(-26, -12, 5, 22);
      ctx.fillRect(21, -12, 5, 22);

      // Respaldo (arriba si mira abajo, abajo si mira arriba)
      const backY = b.facing === "down" ? -14 : 4;
      const seatY = b.facing === "down" ? -4 : -8;

      // Tablones de madera del asiento
      ctx.fillStyle = "#a16236";
      ctx.fillRect(-28, seatY, 56, 10);
      ctx.fillStyle = "#c07a47";
      ctx.fillRect(-28, seatY + 1, 56, 4);

      // Respaldo
      ctx.fillStyle = "#7c4722";
      ctx.fillRect(-29, backY, 58, 8);
      ctx.fillStyle = "#9a5b30";
      ctx.fillRect(-29, backY + 1, 58, 3);

      // Apoyabrazos oscuros
      ctx.fillStyle = "#18181b";
      ctx.fillRect(-30, -10, 4, 18);
      ctx.fillRect(26, -10, 4, 18);
    } else {
      // Banca vertical (mirando izquierda o derecha)
      ctx.fillStyle = "#27272a";
      ctx.fillRect(-10, -26, 20, 5);
      ctx.fillRect(-10, 21, 20, 5);

      const backX = b.facing === "right" ? -12 : 4;
      const seatX = b.facing === "right" ? -4 : -8;

      ctx.fillStyle = "#a16236";
      ctx.fillRect(seatX, -26, 11, 52);
      ctx.fillStyle = "#c07a47";
      ctx.fillRect(seatX + 2, -26, 4, 52);

      ctx.fillStyle = "#7c4722";
      ctx.fillRect(backX, -27, 8, 54);

      ctx.fillStyle = "#18181b";
      ctx.fillRect(-11, -28, 22, 4);
      ctx.fillRect(-11, 24, 22, 4);
    }
    ctx.restore();
  }

  /**
   * Dibuja un busto / monumento con pedestal de ladrillo y placa
   */
  drawBust(ctx, b) {
    ctx.save();
    ctx.translate(b.x, b.y);

    // Sombra
    ctx.fillStyle = "rgba(24, 26, 20, 0.3)";
    ctx.beginPath();
    ctx.ellipse(3, 8, 24, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Escalón base de ladrillo
    ctx.fillStyle = "#a85242";
    ctx.fillRect(-21, -6, 42, 18);
    ctx.strokeStyle = "#e3c5b0";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-21, -6, 42, 18);

    // Pedestal de piedra clara
    ctx.fillStyle = "#e7e1d6";
    ctx.fillRect(-13, -28, 26, 28);
    ctx.fillStyle = "#cfc7b9";
    ctx.fillRect(4, -28, 9, 28);

    // Placa dorada con fecha
    ctx.fillStyle = "#d4a238";
    ctx.fillRect(-8, -17, 16, 10);
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(-6, -15, 12, 2);
    ctx.fillRect(-5, -11, 10, 2);

    // Busto clásico de bronce encima
    ctx.fillStyle = "#4d5952";
    ctx.beginPath();
    ctx.ellipse(0, -32, 11, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5f6e65";
    ctx.beginPath();
    ctx.arc(0, -43, 8, 0, Math.PI * 2);
    ctx.fill();
    // Brillo sutil
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.beginPath();
    ctx.arc(-2.5, -45, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Dibuja una farola clásica de luz cálida
   */
  drawLamp(ctx, l, time, ambientMode) {
    ctx.save();
    ctx.translate(l.x, l.y);

    // Sombra en el suelo
    ctx.fillStyle = "rgba(22, 25, 22, 0.25)";
    ctx.beginPath();
    ctx.ellipse(4, 3, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base y poste de hierro oscuro
    ctx.fillStyle = "#262f2b";
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#2a3430";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -48);
    ctx.stroke();

    // Cartelito romántico si es la farola especial
    if (l.special) {
      ctx.fillStyle = "#7c4722";
      ctx.fillRect(-16, -24, 32, 11);
      ctx.strokeStyle = "#f5d08a";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-16, -24, 32, 11);
    }

    // Farol superior con vidrio cálido
    const flicker = 0.92 + 0.08 * Math.sin(time * 4 + l.x);
    const glowStrength = ambientMode === "night" ? 0.55 : ambientMode === "sunset" ? 0.36 : 0.16;

    const halo = ctx.createRadialGradient(0, -52, 3, 0, -52, ambientMode === "night" ? 72 : 44);
    halo.addColorStop(0, `rgba(254, 240, 138, ${glowStrength * flicker})`);
    halo.addColorStop(0.5, `rgba(251, 191, 36, ${glowStrength * 0.4 * flicker})`);
    halo.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, -52, ambientMode === "night" ? 72 : 44, 0, Math.PI * 2);
    ctx.fill();

    // Cuerpo de la linterna
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(0, -52, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1f2925";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Sombrerito clásico de la farola
    ctx.fillStyle = "#1f2925";
    ctx.beginPath();
    ctx.moveTo(-9, -56);
    ctx.lineTo(0, -64);
    ctx.lineTo(9, -56);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  /**
   * Dibuja los troncos esbeltos y copas elevadas de las palmeras de cera
   * (se dibuja en la capa superior para dar sensación realista de altura 2.5D)
   */
  drawPalmCanopies(ctx, time, camCenterX, camCenterY, playerX, playerY) {
    for (let i = 0; i < this.palms.length; i++) {
      const p = this.palms[i];
      const sway = Math.sin(time * 1.35 + p.phase) * 7.5;

      // Efecto parallax suave: la copa se eleva y se desplaza según la cámara
      const parX = (p.x - camCenterX) * 0.085 + p.leanX + sway;
      const parY = -p.trunkHeight + (p.y - camCenterY) * 0.05;
      const topX = p.x + parX;
      const topY = p.y + parY;

      // Si el jugador está justo debajo de la copa, hacerla suavemente translúcida
      const distPlayer = Math.hypot(playerX - topX, playerY - topY);
      const alpha = distPlayer < 65 ? 0.58 : 0.96;

      ctx.save();
      ctx.globalAlpha = alpha;

      // Tronco alto, esbelto y anillado característico de la palmera de cera
      const midX = (p.x + topX) * 0.5 + p.leanX * 0.35;
      const midY = (p.y + topY) * 0.5;

      ctx.strokeStyle = "#c8bfb2";
      ctx.lineWidth = 7.5 * p.scale;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.quadraticCurveTo(midX, midY, topX, topY);
      ctx.stroke();

      // Sombra lateral del tronco
      ctx.strokeStyle = "rgba(82, 72, 60, 0.35)";
      ctx.lineWidth = 3 * p.scale;
      ctx.beginPath();
      ctx.moveTo(p.x + 2, p.y);
      ctx.quadraticCurveTo(midX + 2, midY, topX + 1.5, topY);
      ctx.stroke();

      // Anillos sutiles del tronco
      ctx.strokeStyle = "rgba(110, 98, 84, 0.32)";
      ctx.lineWidth = 1.2;
      for (let t = 0.15; t < 0.92; t += 0.12) {
        const mt = 1 - t;
        const rx = mt * mt * p.x + 2 * mt * t * midX + t * t * topX;
        const ry = mt * mt * p.y + 2 * mt * t * midY + t * t * topY;
        ctx.beginPath();
        ctx.moveTo(rx - 3.5 * p.scale, ry);
        ctx.lineTo(rx + 3.5 * p.scale, ry);
        ctx.stroke();
      }

      // Copa verde frondosa de hojas arqueadas meciéndose con la brisa
      const fronds = p.fronds;
      for (let f = 0; f < fronds; f++) {
        const baseAngle = (f / fronds) * Math.PI * 2 + Math.sin(time * 1.5 + p.phase + f) * 0.06;
        const len = (36 + (f % 2) * 8) * p.scale;
        const fx = topX + Math.cos(baseAngle) * len;
        const fy = topY + Math.sin(baseAngle) * len * 0.78 + 8 * p.scale;
        const ctrlX = topX + Math.cos(baseAngle) * (len * 0.55);
        const ctrlY = topY + Math.sin(baseAngle) * (len * 0.42) - 10 * p.scale;

        // Hoja principal
        ctx.strokeStyle = f % 2 === 0 ? "#2e7d3b" : "#3f9646";
        ctx.lineWidth = 6.2 * p.scale;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(topX, topY);
        ctx.quadraticCurveTo(ctrlX, ctrlY, fx, fy);
        ctx.stroke();

        // Brillo cálido en la nervadura
        ctx.strokeStyle = "#76c465";
        ctx.lineWidth = 2.1 * p.scale;
        ctx.beginPath();
        ctx.moveTo(topX, topY);
        ctx.quadraticCurveTo(ctrlX, ctrlY - 1, fx, fy);
        ctx.stroke();
      }

      // Centro de la copa
      ctx.fillStyle = "#5c7a36";
      ctx.beginPath();
      ctx.arc(topX, topY, 5.5 * p.scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  /**
   * Dibuja un corazón/carta escondido brillante en los jardines
   */
  drawHiddenHeart(ctx, item, time) {
    if (item.collected) return;
    const bob = Math.sin(time * 3.4 + item.heartIndex * 1.3) * 5;
    const pulse = 0.85 + 0.15 * Math.sin(time * 4.5 + item.heartIndex);
    const x = item.x;
    const y = item.y + bob;

    ctx.save();
    // Aura cálida brillante para ayudar a descubrirlo entre los arbustos
    const glow = ctx.createRadialGradient(x, y - 8, 2, x, y - 8, 30 * pulse);
    glow.addColorStop(0, "rgba(251, 113, 133, 0.65)");
    glow.addColorStop(0.55, "rgba(253, 224, 71, 0.25)");
    glow.addColorStop(1, "rgba(251, 113, 133, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - 8, 30 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Sombra pequeña en el suelo
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath();
    ctx.ellipse(x, item.y + 8, 10, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Corazón vectorial tierno con borde blanco
    ctx.translate(x, y - 8);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "#f43f5e";
    ctx.strokeStyle = "#fff1f2";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.bezierCurveTo(-15, -2, -13, -15, 0, -6);
    ctx.bezierCurveTo(13, -15, 15, -2, 0, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brillo blanco
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath();
    ctx.arc(-4.5, -5.5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Dibuja el Cofre del Amor (Regalo Final) cuando se recolectan los 5 corazones
   */
  drawFinalChest(ctx, item, time) {
    if (!item.unlocked) return;
    const x = item.x;
    const y = item.y;
    const pulse = 0.85 + 0.15 * Math.sin(time * 3.8);

    ctx.save();
    // Rayos dorados de celebración detrás del cofre
    const aura = ctx.createRadialGradient(x, y - 12, 6, x, y - 12, 58 * pulse);
    aura.addColorStop(0, "rgba(254, 240, 138, 0.85)");
    aura.addColorStop(0.5, "rgba(244, 63, 94, 0.32)");
    aura.addColorStop(1, "rgba(254, 240, 138, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, y - 12, 58 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Sombra
    ctx.fillStyle = "rgba(20, 14, 10, 0.35)";
    ctx.beginPath();
    ctx.ellipse(x, y + 10, 28, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base del cofre romántico
    ctx.fillStyle = "#9f1239";
    this._roundedRect(ctx, x - 24, y - 14, 48, 24, 6);
    ctx.fill();
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Tapa del cofre (abierta si ya fue abierto)
    ctx.fillStyle = item.opened ? "#be123c" : "#e11d48";
    const lidY = item.opened ? y - 34 : y - 26;
    this._roundedRect(ctx, x - 26, lidY, 52, 15, 7);
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Cerradura en forma de corazón dorado
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(x, y - 8, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e11d48";
    ctx.font = "bold 9px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("♥", x, y - 7.5);

    ctx.restore();
  }
}

window.ParkWorld = ParkWorld;
