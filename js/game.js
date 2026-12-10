/**
 * ============================================================================
 * MOTOR PRINCIPAL DEL VIDEOJUEGO - "Un paseo por nuestro lugar especial"
 * ============================================================================
 * Controla:
 * - Bucle 60 FPS, cámara suave adaptada a pantalla vertical (mobile-first)
 * - Joystick virtual + Touch-to-Move con A* + Teclado (WASD / Flechas)
 * - Personajes animados (Chica, Chico, Chibi personalizable + Pareja + Perrito)
 * - Partículas románticas (pétalos, corazones, luciérnagas y fuegos artificiales)
 * - Modales interactivos (Fuente, Glorieta, Bancas, 5 Corazones, Carteles, Cofre Final)
 */

(function () {
  "use strict";

  // Fallback para navegadores móviles antiguos sin CanvasRenderingContext2D.roundRect
  if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const rad = Math.min(r || 0, w / 2, h / 2);
      this.moveTo(x + rad, y);
      this.arcTo(x + w, y, x + w, y + h, rad);
      this.arcTo(x + w, y + h, x, y + h, rad);
      this.arcTo(x, y + h, x, y, rad);
      this.arcTo(x, y, x + w, y, rad);
      this.closePath();
      return this;
    };
  }

  const CONFIG = window.GAME_CONFIG;
  const audio = new window.AudioEngine(CONFIG);
  const world = new window.ParkWorld(CONFIG);

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // Estado general del juego
  const state = {
    started: false,
    time: 0,
    ambientMode: "day", // "day" | "sunset" | "night"
    avatarType: "chica", // "chica" | "chico" | "chibi"
    chibiHair: "#4a2c2a",
    chibiOutfit: "#ec4899",
    companionMode: "both", // "partner" | "dog" | "both"
    collectedHearts: new Set(),
    giftUnlocked: false,
    fireworksTimer: 0,
    compassTarget: null,
    compassTimer: 0,
    modalOpen: false,
    quizIndex: 0,
    quizScore: 0,
    quizFinished: false,
    galleryIndex: 0,
    letterOpened: false,
  };

  // Jugador principal (inicia en el paseo sur mirando hacia la fuente)
  const player = {
    x: 800,
    y: 1175,
    vx: 0,
    vy: 0,
    speed: 175,
    facing: "up", // "up" | "down" | "left" | "right"
    walkPhase: 0,
    moving: false,
    sittingBench: null,
    path: [],
    pendingInteract: null,
    tapMarker: null,
    trail: [],
  };

  // Pareja compañera que camina a tu lado
  const partner = {
    x: 834,
    y: 1185,
    facing: "up",
    walkPhase: 0,
    moving: false,
    sittingBench: null,
    heartCooldown: 3.5,
  };

  // Perrito tierno que trota feliz detrás
  const dog = {
    x: 766,
    y: 1205,
    facing: "up",
    walkPhase: 0,
    moving: false,
  };

  // Cámara con seguimiento suave
  const camera = {
    x: player.x,
    y: player.y - 60,
    zoom: 1,
  };

  // Partículas ambientales y efectos especiales
  const ambientParticles = [];
  const effectParticles = [];
  const fireworks = [];

  // Controles de entrada
  const keys = {};
  const joystick = {
    active: false,
    pointerId: null,
    dx: 0,
    dy: 0,
    maxDist: 42,
  };

  // Referencias al DOM
  const dom = {
    startScreen: document.getElementById("startScreen"),
    hud: document.getElementById("hud"),
    controls: document.getElementById("mobileControls"),
    heartCount: document.getElementById("heartCount"),
    heartPill: document.getElementById("heartPill"),
    musicBtn: document.getElementById("musicToggleBtn"),
    ambientBtn: document.getElementById("ambientBtn"),
    volumePopover: document.getElementById("volumePopover"),
    volumeSlider: document.getElementById("volumeSlider"),
    muteBtn: document.getElementById("muteBtn"),
    interactBtn: document.getElementById("interactBtn"),
    interactIcon: document.getElementById("interactIcon"),
    interactText: document.getElementById("interactText"),
    joyBase: document.getElementById("joystickBase"),
    joyKnob: document.getElementById("joystickKnob"),
    modalOverlay: document.getElementById("modalOverlay"),
    modalCard: document.getElementById("modalCard"),
    modalBody: document.getElementById("modalBody"),
    modalCloseBtn: document.getElementById("modalCloseBtn"),
    toast: document.getElementById("toast"),
    chibiCustomizer: document.getElementById("chibiCustomizer"),
  };

  // ============================================================================
  // INICIALIZACIÓN Y DIMENSIONADO RESPONSIVO MOBILE-FIRST
  // ============================================================================
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    canvas.style.width = `${viewW}px`;
    canvas.style.height = `${viewH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Zoom cómodo para celulares verticales y escritorios
    const minSide = Math.min(viewW, viewH);
    if (minSide < 420) {
      camera.zoom = 0.86;
    } else if (minSide < 640) {
      camera.zoom = 0.96;
    } else {
      camera.zoom = 1.08;
    }
  }

  function initAmbientParticles() {
    ambientParticles.length = 0;
    for (let i = 0; i < 42; i++) {
      ambientParticles.push({
        x: Math.random() * world.width,
        y: Math.random() * world.height,
        vx: 10 + Math.random() * 14,
        vy: 6 + Math.random() * 10,
        size: 3.5 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 2.2,
        kind: i % 5 === 0 ? "heart" : "petal",
        color: ["#fda4af", "#fbcfe8", "#fde68a", "#f9a8d4", "#fecdd3"][i % 5],
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  // ============================================================================
  // INTERFAZ DE INICIO Y CONFIGURACIÓN DEL AVATAR
  // ============================================================================
  function bindStartScreen() {
    document.getElementById("startTitle").textContent = CONFIG.meta.titulo;
    document.getElementById("startSubtitle").textContent = CONFIG.meta.subtitulo;
    document.getElementById("startMessage").textContent = CONFIG.meta.mensajeBienvenida;
    document.getElementById("startSign").textContent = CONFIG.meta.firma;

    // Selección de avatar
    document.querySelectorAll("[data-avatar]").forEach((btn) => {
      btn.addEventListener("click", () => {
        audio.playClick();
        state.avatarType = btn.dataset.avatar;
        document.querySelectorAll("[data-avatar]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        dom.chibiCustomizer.classList.toggle("hidden", state.avatarType !== "chibi");
      });
    });

    // Colores del modo Chibi personalizable
    document.querySelectorAll("[data-hair]").forEach((dot) => {
      dot.addEventListener("click", () => {
        audio.playClick();
        state.chibiHair = dot.dataset.hair;
        document.querySelectorAll("[data-hair]").forEach((d) => d.classList.remove("active"));
        dot.classList.add("active");
      });
    });
    document.querySelectorAll("[data-outfit]").forEach((dot) => {
      dot.addEventListener("click", () => {
        audio.playClick();
        state.chibiOutfit = dot.dataset.outfit;
        document.querySelectorAll("[data-outfit]").forEach((d) => d.classList.remove("active"));
        dot.classList.add("active");
      });
    });

    // Selección de acompañante
    document.querySelectorAll("[data-companion]").forEach((btn) => {
      btn.addEventListener("click", () => {
        audio.playClick();
        state.companionMode = btn.dataset.companion;
        document.querySelectorAll("[data-companion]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
      });
    });

    // Botón principal CON música (desbloquea audio en móviles)
    document.getElementById("btnStartMusic").addEventListener("click", async () => {
      audio.unlock();
      audio.playClick();
      await audio.playMusic();
      startGame();
    });

    // Botón alternativo sin música inicial
    document.getElementById("btnStartSilent").addEventListener("click", () => {
      audio.unlock();
      audio.playClick();
      startGame();
    });
  }

  function startGame() {
    state.started = true;
    dom.startScreen.classList.add("fade-out");
    setTimeout(() => {
      dom.startScreen.style.display = "none";
    }, 520);
    dom.hud.classList.remove("hidden");
    dom.controls.classList.remove("hidden");
    showToast("✨ Explora el parque, acércate a los recuerdos y encuentra los 5 corazones 💖", 4800);
  }

  // ============================================================================
  // HUD, SONIDO, AMBIENTE Y BRÚJULA DE CORAZONES
  // ============================================================================
  function bindHUD() {
    dom.volumeSlider.value = audio.volume;

    dom.musicBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      audio.playClick();
      dom.volumePopover.classList.toggle("hidden");
    });

    document.addEventListener("pointerdown", (e) => {
      if (!dom.volumePopover.contains(e.target) && e.target !== dom.musicBtn) {
        dom.volumePopover.classList.add("hidden");
      }
    });

    dom.muteBtn.addEventListener("click", () => {
      audio.toggleMusic();
      audio.playClick();
    });

    dom.volumeSlider.addEventListener("input", (e) => {
      audio.setVolume(parseFloat(e.target.value));
    });

    audio.onChange((st) => {
      dom.musicBtn.textContent = st.playing && !st.muted ? "🎵" : "🔇";
      dom.muteBtn.textContent = st.playing && !st.muted ? "⏸️ Pausar música" : "▶️ Reproducir música";
      updateInlinePlayers(st);
    });

    // Alternar iluminación del parque (Día cálido -> Atardecer -> Noche romántica)
    dom.ambientBtn.addEventListener("click", () => {
      audio.playClick();
      const order = ["day", "sunset", "night"];
      const next = order[(order.indexOf(state.ambientMode) + 1) % order.length];
      state.ambientMode = next;
      const labels = {
        day: { icon: "☀️", msg: "☀️ Mañana soleada en el parque" },
        sunset: { icon: "🌅", msg: "🌅 Atardecer dorado y farolas encendidas" },
        night: { icon: "🌙", msg: "🌙 Noche romántica con luciérnagas y farolas" },
      };
      dom.ambientBtn.textContent = labels[next].icon;
      showToast(labels[next].msg, 2400);
    });

    // Tocar el contador de corazones activa una pista / brújula hacia el corazón más cercano
    dom.heartPill.addEventListener("click", () => {
      audio.playClick();
      const uncollected = world.interactables.filter((i) => i.type === "heart" && !i.collected);
      if (uncollected.length > 0) {
        let closest = uncollected[0];
        let bestD = Infinity;
        uncollected.forEach((h) => {
          const d = Math.hypot(h.x - player.x, h.y - player.y);
          if (d < bestD) {
            bestD = d;
            closest = h;
          }
        });
        state.compassTarget = { x: closest.x, y: closest.y, icon: "💖" };
        state.compassTimer = 7.5;
        showToast(`🧭 Pista: busca cerca de "${closest.heartData.zona}"`, 3800);
      } else {
        const chest = world.interactables.find((i) => i.type === "gift");
        state.compassTarget = { x: chest.x, y: chest.y, icon: "🎁" };
        state.compassTimer = 8;
        showToast("🎁 ¡Todos los corazones reunidos! El Cofre del Amor te espera al norte de la fuente ✨", 4200);
      }
    });

    // Botón grande de Interactuar
    dom.interactBtn.addEventListener("click", () => {
      const target = getNearestInteractable();
      if (target) {
        triggerInteraction(target);
      }
    });

    // Cerrar modal
    dom.modalCloseBtn.addEventListener("click", closeModal);
    dom.modalOverlay.addEventListener("click", (e) => {
      if (e.target === dom.modalOverlay) closeModal();
    });
  }

  let toastTimer = null;
  function showToast(text, duration = 3200) {
    dom.toast.textContent = text;
    dom.toast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dom.toast.classList.remove("visible");
    }, duration);
  }

  // ============================================================================
  // CONTROLES TÁCTILES (JOYSTICK VIRTUAL + TOUCH-TO-MOVE) Y TECLADO
  // ============================================================================
  function bindControls() {
    // --- Joystick Virtual ---
    const updateJoy = (clientX, clientY) => {
      const rect = dom.joyBase.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > joystick.maxDist) {
        dx = (dx / dist) * joystick.maxDist;
        dy = (dy / dist) * joystick.maxDist;
      }
      dom.joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      joystick.dx = dx / joystick.maxDist;
      joystick.dy = dy / joystick.maxDist;

      // Cancelar pathfinding si el jugador usa el joystick
      if (dist > 6) {
        player.path = [];
        player.pendingInteract = null;
        player.tapMarker = null;
        standUpFromBench();
      }
    };

    const resetJoy = () => {
      joystick.active = false;
      joystick.pointerId = null;
      joystick.dx = 0;
      joystick.dy = 0;
      dom.joyKnob.style.transform = "translate(0px, 0px)";
    };

    dom.joyBase.addEventListener("pointerdown", (e) => {
      if (!state.started || state.modalOpen) return;
      e.preventDefault();
      e.stopPropagation();
      audio.unlock();
      joystick.active = true;
      joystick.pointerId = e.pointerId;
      dom.joyBase.setPointerCapture(e.pointerId);
      updateJoy(e.clientX, e.clientY);
    });

    dom.joyBase.addEventListener("pointermove", (e) => {
      if (!joystick.active || e.pointerId !== joystick.pointerId) return;
      e.preventDefault();
      updateJoy(e.clientX, e.clientY);
    });

    dom.joyBase.addEventListener("pointerup", (e) => {
      if (e.pointerId === joystick.pointerId) resetJoy();
    });
    dom.joyBase.addEventListener("pointercancel", resetJoy);

    // --- Touch-to-Move sobre el Canvas ---
    canvas.addEventListener("pointerdown", (e) => {
      if (!state.started || state.modalOpen || joystick.active) return;
      audio.unlock();
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      // Convertir coordenadas de pantalla a coordenadas del mundo
      const wx = (sx - viewW / 2) / camera.zoom + camera.x;
      const wy = (sy - viewH / 2) / camera.zoom + camera.y;

      standUpFromBench();

      // Comprobar si tocó directamente un punto interactivo
      let tappedItem = null;
      for (const item of world.interactables) {
        if (item.type === "heart" && item.collected) continue;
        if (item.type === "gift" && !item.unlocked) continue;
        const hitR = item.type === "fountain" ? 105 : item.type === "glorieta" ? 85 : 44;
        if (Math.hypot(wx - item.x, wy - item.y) <= hitR) {
          tappedItem = item;
          break;
        }
      }

      if (tappedItem) {
        // Si ya está suficientemente cerca, interactuar de inmediato
        if (Math.hypot(player.x - tappedItem.x, player.y - tappedItem.y) <= tappedItem.radius) {
          triggerInteraction(tappedItem);
          return;
        }
        // Si no, caminar hasta el punto de aproximación y luego abrirlo
        player.path = world.findPath(player.x, player.y, tappedItem.approachX, tappedItem.approachY);
        player.pendingInteract = tappedItem;
        player.tapMarker = { x: tappedItem.x, y: tappedItem.y, timer: 1.1 };
      } else {
        const dest = world.findNearestWalkable(wx, wy);
        player.path = world.findPath(player.x, player.y, dest.x, dest.y);
        player.pendingInteract = null;
        player.tapMarker = { x: dest.x, y: dest.y, timer: 0.9 };
      }
    });

    // --- Teclado para PC ---
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && state.modalOpen) {
        closeModal();
        return;
      }
      if (!state.started || state.modalOpen) return;
      keys[e.key.toLowerCase()] = true;

      if (e.key === " " || e.key.toLowerCase() === "e" || e.key === "Enter") {
        const target = getNearestInteractable();
        if (target) {
          e.preventDefault();
          triggerInteraction(target);
        }
      }
    });

    window.addEventListener("keyup", (e) => {
      keys[e.key.toLowerCase()] = false;
    });
  }

  function standUpFromBench() {
    if (player.sittingBench) {
      const b = player.sittingBench;
      player.x = b.approachX;
      player.y = b.approachY;
      player.sittingBench = null;
      partner.sittingBench = null;
    }
  }

  // ============================================================================
  // LÓGICA DE ACTUALIZACIÓN (MOVIMIENTO, COMPAÑEROS, PARTÍCULAS, FUEGOS)
  // ============================================================================
  function update(dt) {
    state.time += dt;

    if (state.compassTimer > 0) {
      state.compassTimer = Math.max(0, state.compassTimer - dt);
    }

    if (state.started && !state.modalOpen) {
      updatePlayer(dt);
    }
    updateCompanions(dt);
    updateCamera(dt);
    updateInteractButton();
    updateParticles(dt);
    updateFireworks(dt);
  }

  function updatePlayer(dt) {
    let mx = joystick.dx;
    let my = joystick.dy;

    if (keys["arrowup"] || keys["w"]) my -= 1;
    if (keys["arrowdown"] || keys["s"]) my += 1;
    if (keys["arrowleft"] || keys["a"]) mx -= 1;
    if (keys["arrowright"] || keys["d"]) mx += 1;

    const manualMag = Math.hypot(mx, my);
    if (manualMag > 0.1) {
      standUpFromBench();
      player.path = [];
      player.pendingInteract = null;
      const clampedMag = Math.min(1, manualMag);
      mx = (mx / manualMag) * clampedMag;
      my = (my / manualMag) * clampedMag;
    } else if (player.path.length > 0 && !player.sittingBench) {
      const next = player.path[0];
      const dx = next.x - player.x;
      const dy = next.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 10) {
        player.path.shift();
        if (player.path.length === 0 && player.pendingInteract) {
          const item = player.pendingInteract;
          player.pendingInteract = null;
          if (Math.hypot(player.x - item.x, player.y - item.y) <= item.radius + 24) {
            triggerInteraction(item);
          }
        }
      } else {
        mx = dx / dist;
        my = dy / dist;
      }
    }

    if (player.sittingBench) {
      player.moving = false;
      return;
    }

    const moving = Math.hypot(mx, my) > 0.08;
    player.moving = moving;

    if (moving) {
      const stepX = mx * player.speed * dt;
      const stepY = my * player.speed * dt;

      // Deslizamiento suave contra obstáculos (separa X e Y)
      if (world.isWalkable(player.x + stepX, player.y, 13)) {
        player.x += stepX;
      }
      if (world.isWalkable(player.x, player.y + stepY, 13)) {
        player.y += stepY;
      }

      if (Math.abs(mx) > Math.abs(my)) {
        player.facing = mx > 0 ? "right" : "left";
      } else {
        player.facing = my > 0 ? "down" : "up";
      }
      player.walkPhase += dt * 11;

      // Guardar rastro para la pareja y el perrito
      const last = player.trail[0];
      if (!last || Math.hypot(player.x - last.x, player.y - last.y) > 8) {
        player.trail.unshift({ x: player.x, y: player.y, facing: player.facing });
        if (player.trail.length > 36) player.trail.pop();
      }
    } else {
      player.walkPhase = 0;
    }

    if (player.tapMarker) {
      player.tapMarker.timer -= dt;
      if (player.tapMarker.timer <= 0) player.tapMarker = null;
    }
  }

  function updateCompanions(dt) {
    const showPartner = state.companionMode === "partner" || state.companionMode === "both";
    const showDog = state.companionMode === "dog" || state.companionMode === "both";

    // Pareja siguiendo con cariño
    if (showPartner && !partner.sittingBench) {
      const targetPt = player.trail[4] || { x: player.x + 28, y: player.y + 8 };
      const dx = targetPt.x - partner.x;
      const dy = targetPt.y - partner.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 22) {
        const spd = Math.min(player.speed * 0.96, dist * 4.5);
        partner.x += (dx / dist) * spd * dt;
        partner.y += (dy / dist) * spd * dt;
        partner.moving = true;
        partner.walkPhase += dt * 10.5;
        partner.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
      } else {
        partner.moving = false;
        partner.walkPhase = 0;
        partner.facing = player.facing;
      }

      // Pequeño corazón flotante ocasional cuando están quietos juntitos
      partner.heartCooldown -= dt;
      if (!player.moving && partner.heartCooldown <= 0 && state.started) {
        partner.heartCooldown = 4.2 + Math.random() * 3.5;
        spawnFloatingHeart((player.x + partner.x) / 2, Math.min(player.y, partner.y) - 34);
      }
    } else if (partner.sittingBench) {
      partner.heartCooldown -= dt;
      if (partner.heartCooldown <= 0) {
        partner.heartCooldown = 1.4;
        spawnFloatingHeart((player.x + partner.x) / 2, player.y - 34);
      }
    }

    // Perrito tierno trotando detrás
    if (showDog) {
      const trailIdx = showPartner ? 9 : 5;
      const targetPt = player.trail[trailIdx] || { x: player.x - 30, y: player.y + 18 };
      const dx = targetPt.x - dog.x;
      const dy = targetPt.y - dog.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 20) {
        const spd = Math.min(player.speed * 1.05, dist * 5);
        dog.x += (dx / dist) * spd * dt;
        dog.y += (dy / dist) * spd * dt;
        dog.moving = true;
        dog.walkPhase += dt * 15;
        dog.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
      } else {
        dog.moving = false;
        dog.walkPhase = 0;
      }
    }
  }

  function updateCamera(dt) {
    // En la pantalla de inicio, hace una panorámica romántica suave alrededor de la fuente
    let targetX = player.x;
    let targetY = player.y - 18;
    if (!state.started) {
      targetX = world.cx + Math.cos(state.time * 0.22) * 140;
      targetY = world.cy - 90 + Math.sin(state.time * 0.18) * 120;
    }

    const lerp = 1 - Math.exp(-6.5 * dt);
    camera.x += (targetX - camera.x) * lerp;
    camera.y += (targetY - camera.y) * lerp;

    // Limitar cámara dentro del mapa del parque
    const halfW = (viewW / 2) / camera.zoom;
    const halfH = (viewH / 2) / camera.zoom;
    if (world.width > halfW * 2) {
      camera.x = Math.max(halfW, Math.min(world.width - halfW, camera.x));
    } else {
      camera.x = world.width / 2;
    }
    if (world.height > halfH * 2) {
      camera.y = Math.max(halfH, Math.min(world.height - halfH, camera.y));
    } else {
      camera.y = world.height / 2;
    }
  }

  function getNearestInteractable() {
    let best = null;
    let bestDist = Infinity;
    for (const item of world.interactables) {
      if (item.type === "heart" && item.collected) continue;
      if (item.type === "gift" && !item.unlocked) continue;
      const d = Math.hypot(player.x - item.x, player.y - item.y);
      if (d <= item.radius && d < bestDist) {
        bestDist = d;
        best = item;
      }
    }
    return best;
  }

  function updateInteractButton() {
    if (!state.started || state.modalOpen) {
      dom.interactBtn.classList.remove("visible");
      return;
    }
    const target = getNearestInteractable();
    if (target) {
      dom.interactIcon.textContent = target.icon;
      dom.interactText.textContent = target.buttonLabel;
      dom.interactBtn.classList.add("visible");
    } else {
      dom.interactBtn.classList.remove("visible");
    }
  }

  // ---- Partículas ambientales, corazones y fuegos artificiales digitales ----
  function spawnFloatingHeart(x, y) {
    effectParticles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 16,
      vy: -28 - Math.random() * 18,
      life: 1.5,
      maxLife: 1.5,
      size: 8 + Math.random() * 4,
      kind: "heart",
      color: Math.random() > 0.4 ? "#fb7185" : "#f43f5e",
    });
  }

  function spawnBurst(x, y, count = 24, colors = ["#fb7185", "#fde047", "#f472b6", "#ffffff"]) {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const spd = 45 + Math.random() * 110;
      effectParticles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        life: 0.9 + Math.random() * 0.65,
        maxLife: 1.55,
        size: 5 + Math.random() * 5,
        kind: i % 3 === 0 ? "heart" : "spark",
        color: colors[i % colors.length],
        gravity: 90,
      });
    }
  }

  function launchFirework() {
    const sx = camera.x + (Math.random() - 0.5) * Math.min(viewW * 0.78, 520);
    const sy = camera.y - 40 + (Math.random() - 0.5) * Math.min(viewH * 0.52, 340);
    const palettes = [
      ["#fb7185", "#fda4af", "#fff1f2"],
      ["#fde047", "#fbbf24", "#fef9c3"],
      ["#c084fc", "#f472b6", "#fce7f3"],
      ["#38bdf8", "#a5f3fc", "#ffffff"],
    ];
    const pal = palettes[Math.floor(Math.random() * palettes.length)];
    const heartShape = Math.random() > 0.45;
    const count = heartShape ? 32 : 38;

    audio.playFirework();
    for (let i = 0; i < count; i++) {
      let vx, vy;
      if (heartShape) {
        const t = (i / count) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        vx = hx * 6.8;
        vy = hy * 6.8;
      } else {
        const ang = (i / count) * Math.PI * 2;
        const spd = 70 + Math.random() * 95;
        vx = Math.cos(ang) * spd;
        vy = Math.sin(ang) * spd;
      }
      fireworks.push({
        x: sx,
        y: sy,
        vx,
        vy,
        life: 1.25 + Math.random() * 0.45,
        maxLife: 1.7,
        color: pal[i % pal.length],
        size: 2.8 + Math.random() * 2.2,
      });
    }
  }

  function updateParticles(dt) {
    for (const p of ambientParticles) {
      p.x += (p.vx + Math.sin(state.time * 1.3 + p.phase) * 9) * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      if (p.x > world.width + 20) p.x = -20;
      if (p.y > world.height + 20) p.y = -20;
    }

    for (let i = effectParticles.length - 1; i >= 0; i--) {
      const p = effectParticles[i];
      p.life -= dt;
      if (p.life <= 0) {
        effectParticles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.gravity) p.vy += p.gravity * dt;
    }
  }

  function updateFireworks(dt) {
    if (state.fireworksTimer > 0) {
      state.fireworksTimer -= dt;
      if (Math.random() < dt * 2.3) {
        launchFirework();
      }
    }
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const f = fireworks[i];
      f.life -= dt;
      if (f.life <= 0) {
        fireworks.splice(i, 1);
        continue;
      }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vx *= 0.975;
      f.vy = f.vy * 0.975 + 42 * dt;
    }
  }

  // ============================================================================
  // INTERACCIONES Y MODALES FLOTANTES ROMÁNTICOS
  // ============================================================================
  function triggerInteraction(item) {
    audio.unlock();
    player.path = [];
    player.pendingInteract = null;

    if (item.type === "fountain") {
      audio.playClick();
      openFountainModal();
    } else if (item.type === "glorieta") {
      audio.playClick();
      openGlorietaModal();
    } else if (item.type === "bench") {
      audio.playBench();
      sitOnBench(item.benchData);
      openBenchModal(item.benchData);
    } else if (item.type === "plaque") {
      audio.playClick();
      openPlaqueModal(item.plaqueData);
    } else if (item.type === "heart") {
      collectHeart(item);
    } else if (item.type === "gift") {
      openFinalGiftModal(item);
    }
  }

  function sitOnBench(bench) {
    player.sittingBench = { ...bench, approachX: player.x, approachY: player.y };
    const showPartner = state.companionMode === "partner" || state.companionMode === "both";

    if (bench.orientation === "h") {
      player.x = bench.x - 11;
      player.y = bench.y + (bench.facing === "down" ? 1 : -4);
      player.facing = bench.facing;
      if (showPartner) {
        partner.sittingBench = bench;
        partner.x = bench.x + 11;
        partner.y = player.y;
        partner.facing = bench.facing;
      }
    } else {
      player.x = bench.x + (bench.facing === "right" ? 1 : -1);
      player.y = bench.y - 10;
      player.facing = bench.facing;
      if (showPartner) {
        partner.sittingBench = bench;
        partner.x = player.x;
        partner.y = bench.y + 10;
        partner.facing = bench.facing;
      }
    }
    spawnBurst(bench.x, bench.y - 14, 14);
  }

  function openModal(html) {
    state.modalOpen = true;
    dom.modalBody.innerHTML = html;
    dom.modalOverlay.classList.add("open");
    dom.modalCard.scrollTop = 0;
  }

  function closeModal() {
    audio.playClick();
    state.modalOpen = false;
    dom.modalOverlay.classList.remove("open");
    standUpFromBench();
  }

  function renderPhotoHtml(src, alt, rotar) {
    if (rotar === -90) {
      return `<div class="photo-rot-wrap"><img src="${encodeURI(src)}" alt="${alt}" class="rot-ccw" /></div>`;
    }
    return `<img src="${encodeURI(src)}" alt="${alt}" />`;
  }

  // ---- 1. MODAL DE LA FUENTE CENTRAL ----
  function openFountainModal() {
    const f = CONFIG.fuente;
    const wishesHtml = f.deseosPredefinidos
      .map(
        (d, i) => `
        <button class="wish-btn" data-wish-idx="${i}">
          <span>✨</span><span>${d.texto}</span>
        </button>`
      )
      .join("");

    openModal(`
      <div class="modal-badge">⛲ Fuente de los Deseos</div>
      <h2 class="modal-title">${f.pregunta}</h2>
      <div class="polaroid-frame">
        ${renderPhotoHtml(f.foto, "Recuerdo juntos", f.rotar)}
        <p class="polaroid-caption">${f.fotoPie}</p>
      </div>
      <div class="wish-list">${wishesHtml}</div>
      <form class="custom-wish-form" id="customWishForm">
        <input type="text" id="customWishInput" maxlength="90" placeholder="O escribe tu propio deseo secreto..." />
        <button type="submit" class="btn-primary-sm">Lanzar moneda 🪙</button>
      </form>
      <div id="wishResult" class="wish-result hidden"></div>
    `);

    const showWishEffect = (message) => {
      audio.playWish();
      spawnBurst(world.cx, world.cy - 20, 32, ["#38bdf8", "#fde047", "#fb7185", "#ffffff"]);
      const box = document.getElementById("wishResult");
      box.innerHTML = `<div class="wish-sparkle">💫 ¡Plin! Moneda lanzada al agua</div><p>${message}</p>`;
      box.classList.remove("hidden");
      box.scrollIntoView({ behavior: "smooth", block: "nearest" });
    };

    dom.modalBody.querySelectorAll("[data-wish-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.wishIdx);
        showWishEffect(f.deseosPredefinidos[idx].respuesta);
      });
    });

    document.getElementById("customWishForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const val = document.getElementById("customWishInput").value.trim();
      if (!val) return;
      showWishEffect(`Tu deseo "${val}" ahora brilla en el fondo de nuestra fuente. Ojalá se nos cumpla muy pronto ✨💖`);
      document.getElementById("customWishInput").value = "";
    });
  }

  // ---- 2. MODAL DE LA GLORIETA / TEMPLETE ----
  function openGlorietaModal() {
    const g = CONFIG.glorieta;
    const song = CONFIG.audio.cancionPrincipal;
    const st = audio.getState();

    const renderQuiz = () => {
      if (state.quizFinished) {
        return `
          <div class="quiz-box quiz-done">
            <div class="quiz-trophy">🏆💖</div>
            <h3>${g.recompensaFinal}</h3>
            <p class="quiz-score">Puntuación: ${state.quizScore} / ${g.preguntas.length}</p>
            <button class="btn-soft" id="btnRetryQuiz">Volver a jugar 🎶</button>
          </div>
        `;
      }
      const q = g.preguntas[state.quizIndex];
      const opts = q.opciones
        .map(
          (o, idx) => `
          <button class="quiz-opt" data-opt="${idx}">${o.texto}</button>
        `
        )
        .join("");

      return `
        <div class="quiz-box">
          <div class="quiz-progress">Pregunta ${state.quizIndex + 1} de ${g.preguntas.length}</div>
          <p class="quiz-question">${q.pregunta}</p>
          <div class="quiz-options">${opts}</div>
          <div id="quizFeedback" class="quiz-feedback hidden"></div>
        </div>
      `;
    };

    openModal(`
      <div class="modal-badge">🎶 Templete Musical</div>
      <h2 class="modal-title">${g.titulo}</h2>
      <p class="modal-desc">${g.subtitulo}</p>

      <div class="turntable-card">
        <div class="vinyl-disc ${st.playing ? "spinning" : ""}" data-vinyl>
          <span class="vinyl-label">♥</span>
        </div>
        <div class="track-info">
          <div class="track-title">${song.titulo}</div>
          <div class="track-artist">${song.artista}</div>
          <button class="btn-primary-sm" data-play-toggle>
            ${st.playing ? "⏸️ Pausar canción" : "▶️ Sonar en la Glorieta"}
          </button>
        </div>
      </div>

      <p class="modal-subtext">${g.intro}</p>
      <div id="quizContainer">${renderQuiz()}</div>
    `);

    bindPlayButtonsInModal();
    bindQuizHandlers(renderQuiz);
  }

  function bindQuizHandlers(renderQuiz) {
    const container = document.getElementById("quizContainer");
    if (!container) return;

    const retry = document.getElementById("btnRetryQuiz");
    if (retry) {
      retry.addEventListener("click", () => {
        audio.playClick();
        state.quizIndex = 0;
        state.quizScore = 0;
        state.quizFinished = false;
        container.innerHTML = renderQuiz();
        bindQuizHandlers(renderQuiz);
      });
      return;
    }

    const q = CONFIG.glorieta.preguntas[state.quizIndex];
    container.querySelectorAll("[data-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.opt);
        const opt = q.opciones[idx];
        const fb = document.getElementById("quizFeedback");

        container.querySelectorAll("[data-opt]").forEach((b) => (b.disabled = true));
        if (opt.correcta) {
          btn.classList.add("correct");
          state.quizScore++;
          audio.playCorrect();
          spawnBurst(800, 380, 22);
          fb.innerHTML = `<p>💖 ${q.mensajeAcierto}</p>`;
        } else {
          btn.classList.add("wrong");
          audio.playWrong();
          fb.innerHTML = `<p>💭 ${q.mensajeFallo}</p>`;
        }
        fb.classList.remove("hidden");

        const nextBtn = document.createElement("button");
        nextBtn.className = "btn-primary-sm";
        nextBtn.style.marginTop = "10px";
        nextBtn.textContent =
          state.quizIndex < CONFIG.glorieta.preguntas.length - 1 ? "Siguiente pista ➜" : "Ver resultado ✨";
        nextBtn.addEventListener("click", () => {
          audio.playClick();
          if (state.quizIndex < CONFIG.glorieta.preguntas.length - 1) {
            state.quizIndex++;
          } else {
            state.quizFinished = true;
            audio.playHeart();
            spawnBurst(800, 380, 36);
          }
          container.innerHTML = renderQuiz();
          bindQuizHandlers(renderQuiz);
        });
        fb.appendChild(nextBtn);
      });
    });
  }

  // ---- 3. MODAL DE LAS BANCAS (Carta de Amor + 1 foto exclusiva sin repetir) ----
  function openBenchModal(bench) {
    const carta = CONFIG.bancas.cartaDeAmor;
    const foto = CONFIG.bancas.fotoExclusiva;

    openModal(`
      <div class="modal-badge">🪑 ${bench.label}</div>
      <h2 class="modal-title">Sentados juntitos en el parque 💕</h2>

      <div class="tab-bar">
        <button class="tab-btn active" data-tab="letter">💌 Carta de amor</button>
        <button class="tab-btn" data-tab="photo">📸 Un detallito más</button>
      </div>

      <div id="tabLetter">
        <div class="letter-paper">
          <h3>${carta.titulo}</h3>
          <p class="letter-greeting">${carta.saludo}</p>
          ${carta.parrafos.map((p) => `<p>${p}</p>`).join("")}
          <p class="letter-sign">${carta.despedida}</p>
        </div>
      </div>

      <div id="tabPhoto" class="hidden">
        <div class="polaroid-frame">
          ${renderPhotoHtml(foto.src, foto.titulo, foto.rotar)}
          <div class="carousel-meta" style="margin-top:8px;">
            <span class="car-date">${foto.etiqueta}</span>
            <h3 class="car-title">${foto.titulo}</h3>
            <p class="car-desc">${foto.dedicatoria}</p>
          </div>
        </div>
      </div>
    `);

    dom.modalBody.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        audio.playClick();
        const tab = btn.dataset.tab;
        dom.modalBody.querySelectorAll("[data-tab]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById("tabLetter").classList.toggle("hidden", tab !== "letter");
        document.getElementById("tabPhoto").classList.toggle("hidden", tab !== "photo");
      });
    });
  }

  // ---- 4. MODAL DE BUSTOS / FAROLAS / CARTELES ----
  function openPlaqueModal(plaque) {
    openModal(`
      <div class="modal-badge">📜 ${plaque.etiqueta}</div>
      <div class="date-ribbon">📅 ${plaque.fecha}</div>
      <h2 class="modal-title">${plaque.titulo}</h2>
      <div class="polaroid-frame">
        ${renderPhotoHtml(plaque.foto, plaque.titulo, plaque.rotar)}
      </div>
      <p class="modal-story">${plaque.texto}</p>
    `);
  }

  // ---- 5. RECOLECCIÓN DE LOS 5 CORAZONES ESCONDIDOS ----
  function collectHeart(item) {
    item.collected = true;
    state.collectedHearts.add(item.id);
    audio.playHeart();
    spawnBurst(item.x, item.y - 10, 34);

    const count = state.collectedHearts.size;
    dom.heartCount.textContent = `${count} / ${CONFIG.tesoros.length}`;
    dom.heartPill.classList.remove("bump");
    void dom.heartPill.offsetWidth;
    dom.heartPill.classList.add("bump");

    const allDone = count >= CONFIG.tesoros.length;
    if (allDone && !state.giftUnlocked) {
      state.giftUnlocked = true;
      const chest = world.interactables.find((i) => i.type === "gift");
      if (chest) {
        chest.unlocked = true;
        state.compassTarget = { x: chest.x, y: chest.y, icon: "🎁" };
        state.compassTimer = 14;
      }
    }

    const data = item.heartData;
    openModal(`
      <div class="modal-badge">💖 Tesoro ${count} de ${CONFIG.tesoros.length}</div>
      <h2 class="modal-title">${data.titulo}</h2>
      <div class="polaroid-frame">
        ${renderPhotoHtml(data.foto, data.titulo, data.rotar)}
        <p class="polaroid-caption">📍 ${data.zona}</p>
      </div>
      <p class="modal-story">${data.mensaje}</p>
      ${
        allDone
          ? `<div class="unlock-banner">
              🎁 <strong>¡Encontraste los 5 corazones!</strong><br/>
              Se acaba de desbloquear el <b>Cofre del Amor</b> al norte de la fuente central. ¡Ve a abrir tu regalo final! ✨
            </div>`
          : `<p class="hint-small">Te faltan ${CONFIG.tesoros.length - count} corazones escondidos por los jardines del parque ✨</p>`
      }
    `);
  }

  // ---- 6. REGALO FINAL (COFRE DEL AMOR + UNIÓN DE LOS 5 TESOROS + CARTA + REPRODUCTOR) ----
  function openFinalGiftModal(chestItem) {
    chestItem.opened = true;
    audio.playOpenGift();
    state.fireworksTimer = 18;
    state.galleryIndex = 0;
    launchFirework();
    setTimeout(launchFirework, 450);
    setTimeout(launchFirework, 950);

    // Activar nuestra canción si aún no está sonando
    if (!audio.getState().playing) {
      audio.playMusic();
    }

    const r = CONFIG.regaloFinal;
    const song = CONFIG.audio.cancionPrincipal;
    const st = audio.getState();
    const tesoros = CONFIG.tesoros;

    openModal(`
      <div class="modal-badge gold">🎆 Regalo Final Desbloqueado</div>
      <h2 class="modal-title">${r.titulo}</h2>
      <p class="modal-desc">${r.subtitulo}</p>

      <div id="envelopeStage" class="envelope-stage ${state.letterOpened ? "opened" : ""}">
        <button class="envelope-btn" id="openEnvelopeBtn">
          <div class="envelope-flap"></div>
          <div class="envelope-seal">❤️</div>
          <div class="envelope-label">${r.mensajeSobre}</div>
        </button>

        <div class="final-letter-card" id="finalLetterCard">
          <h3>${r.cartaTitulo}</h3>
          ${r.cartaCuerpo.map((p) => `<p>${p}</p>`).join("")}
          <p class="letter-sign">${r.firma}</p>
        </div>
      </div>

      <div class="gift-player">
        <div class="gift-player-top">
          <div class="vinyl-disc sm ${st.playing ? "spinning" : ""}" data-vinyl>
            <span class="vinyl-label">♥</span>
          </div>
          <div class="gift-player-meta">
            <div class="track-title">${song.titulo}</div>
            <div class="track-artist">${song.artista} · Nuestra canción</div>
          </div>
          <button class="btn-circle" data-play-toggle>${st.playing ? "⏸" : "▶"}</button>
        </div>
        <div class="gift-seek-row">
          <span data-time-cur>${formatTime(st.currentTime)}</span>
          <input type="range" min="0" max="${Math.max(1, st.duration || 100)}" value="${st.currentTime}" step="0.5" data-seek />
          <span data-time-dur>${formatTime(st.duration)}</span>
        </div>
      </div>

      <div class="treasure-union-box">
        <div class="treasure-union-title">${r.tituloUnionTesoros || "✨ Unión de los 5 Tesoros"}</div>
        <div class="carousel-wrap" id="treasureCarousel">
          <div class="carousel-stage" id="treasureStage"></div>
          <div class="carousel-meta">
            <span class="car-date" id="trZone"></span>
            <h3 class="car-title" id="trTitle"></h3>
            <p class="car-desc" id="trDesc"></p>
          </div>
          <div class="car-dots" id="trDots"></div>
        </div>
      </div>

      <button class="btn-primary-full" id="btnWatchFireworks">
        🎆 Admirar los fuegos artificiales en el parque
      </button>
    `);

    const envStage = document.getElementById("envelopeStage");
    document.getElementById("openEnvelopeBtn").addEventListener("click", () => {
      audio.playHeart();
      state.letterOpened = true;
      envStage.classList.add("opened");
      launchFirework();
      setTimeout(launchFirework, 400);
    });

    // Carrusel deslizable de la unión de los 5 tesoros
    const updateTreasureSlide = () => {
      const item = tesoros[state.galleryIndex];
      const stageEl = document.getElementById("treasureStage");
      stageEl.innerHTML = `
        ${renderPhotoHtml(item.foto, item.titulo, item.rotar)}
        <button class="car-arrow prev" id="trPrev" aria-label="Anterior">‹</button>
        <button class="car-arrow next" id="trNext" aria-label="Siguiente">›</button>
      `;
      document.getElementById("trZone").textContent = `💖 Tesoro ${state.galleryIndex + 1} de ${tesoros.length} · ${item.zona}`;
      document.getElementById("trTitle").textContent = item.titulo;
      document.getElementById("trDesc").textContent = item.mensaje;

      document.getElementById("trPrev").addEventListener("click", () => stepTreasure(-1));
      document.getElementById("trNext").addEventListener("click", () => stepTreasure(1));

      const dots = document.getElementById("trDots");
      dots.innerHTML = tesoros
        .map(
          (_, i) => `<button class="car-dot ${i === state.galleryIndex ? "active" : ""}" data-tr="${i}"></button>`
        )
        .join("");
      dots.querySelectorAll("[data-tr]").forEach((d) => {
        d.addEventListener("click", () => {
          audio.playClick();
          state.galleryIndex = Number(d.dataset.tr);
          updateTreasureSlide();
        });
      });
    };

    const stepTreasure = (delta) => {
      audio.playClick();
      state.galleryIndex = (state.galleryIndex + delta + tesoros.length) % tesoros.length;
      updateTreasureSlide();
    };

    let touchStartX = 0;
    const carEl = document.getElementById("treasureCarousel");
    carEl.addEventListener("touchstart", (e) => {
      touchStartX = e.touches[0].clientX;
    }, { passive: true });
    carEl.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 42) {
        stepTreasure(dx < 0 ? 1 : -1);
      }
    }, { passive: true });

    updateTreasureSlide();

    document.getElementById("btnWatchFireworks").addEventListener("click", () => {
      state.fireworksTimer = 14;
      closeModal();
      showToast("🎆 ¡Disfruta los fuegos artificiales en nuestro parque! ❤️", 4000);
    });

    bindPlayButtonsInModal();
  }

  function bindPlayButtonsInModal() {
    dom.modalBody.querySelectorAll("[data-play-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        audio.toggleMusic();
      });
    });
    const seek = dom.modalBody.querySelector("[data-seek]");
    if (seek) {
      seek.addEventListener("input", (e) => {
        audio.seek(parseFloat(e.target.value));
      });
    }
  }

  function updateInlinePlayers(st) {
    dom.modalBody.querySelectorAll("[data-vinyl]").forEach((el) => {
      el.classList.toggle("spinning", st.playing);
    });
    dom.modalBody.querySelectorAll("[data-play-toggle]").forEach((btn) => {
      if (btn.classList.contains("btn-circle")) {
        btn.textContent = st.playing ? "⏸" : "▶";
      } else {
        btn.textContent = st.playing ? "⏸️ Pausar canción" : "▶️ Sonar en la Glorieta";
      }
    });
    const seek = dom.modalBody.querySelector("[data-seek]");
    if (seek && st.duration > 0) {
      seek.max = st.duration;
      seek.value = st.currentTime;
    }
    const tCur = dom.modalBody.querySelector("[data-time-cur]");
    const tDur = dom.modalBody.querySelector("[data-time-dur]");
    if (tCur) tCur.textContent = formatTime(st.currentTime);
    if (tDur) tDur.textContent = formatTime(st.duration);
  }

  function formatTime(sec) {
    if (!sec || !isFinite(sec)) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  }

  // ============================================================================
  // RENDERIZADO DE PERSONAJES CHIBI TIERNOS Y PERRITO
  // ============================================================================
  function getCharacterPalette(role) {
    if (role === "player") {
      if (state.avatarType === "chica") {
        return { style: "chica", hair: "#2b1d1c", skin: "#fbd4b4", top: "#f8fafc", pants: "#60a5fa", shoes: "#78350f", cap: false };
      }
      if (state.avatarType === "chico") {
        return { style: "chico", hair: "#1f1c1d", skin: "#f4c7a3", top: "#1e293b", pants: "#18181b", shoes: "#f8fafc", cap: true };
      }
      return { style: "chibi", hair: state.chibiHair, skin: "#fbd4b4", top: state.chibiOutfit, pants: "#334155", shoes: "#f8fafc", cap: false };
    }
    // Pareja complementaria
    if (state.avatarType === "chico") {
      return { style: "chica", hair: "#2b1d1c", skin: "#fbd4b4", top: "#fff1f2", pants: "#60a5fa", shoes: "#78350f", cap: false };
    }
    return { style: "chico", hair: "#1f1c1d", skin: "#f4c7a3", top: "#1e293b", pants: "#18181b", shoes: "#f8fafc", cap: true };
  }

  function drawChibiCharacter(ctx, entity, palette, time, isPlayer) {
    const bob = entity.moving ? Math.abs(Math.sin(entity.walkPhase)) * 3.8 : Math.sin(time * 2.5) * 0.9;
    const legSwing = entity.moving ? Math.sin(entity.walkPhase) * 4.5 : 0;
    const sitting = Boolean(entity.sittingBench);

    ctx.save();
    ctx.translate(entity.x, entity.y);

    // Sombra suave bajo los pies
    ctx.fillStyle = "rgba(18, 22, 18, 0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 3, 12, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Anillo sutil bajo el jugador principal
    if (isPlayer && state.started) {
      ctx.strokeStyle = "rgba(251, 113, 133, 0.48)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 3, 15, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.translate(0, sitting ? -2 : -bob);

    // Piernas y zapatitos
    if (!sitting) {
      ctx.fillStyle = palette.pants;
      ctx.fillRect(-6, -10 + legSwing * 0.45, 5, 9);
      ctx.fillRect(1, -10 - legSwing * 0.45, 5, 9);

      ctx.fillStyle = palette.shoes;
      ctx.fillRect(-6.5, -2 + legSwing * 0.45, 6, 3.5);
      ctx.fillRect(0.5, -2 - legSwing * 0.45, 6, 3.5);
    } else {
      ctx.fillStyle = palette.pants;
      ctx.fillRect(-6.5, -6, 13, 6);
      ctx.fillStyle = palette.shoes;
      ctx.fillRect(-6, -1, 4.5, 3);
      ctx.fillRect(1.5, -1, 4.5, 3);
    }

    // Cabello largo trasero (chica)
    if (palette.style === "chica") {
      ctx.fillStyle = palette.hair;
      ctx.beginPath();
      ctx.ellipse(0, -18, 12, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Torso / suéter
    ctx.fillStyle = palette.top;
    ctx.beginPath();
    ctx.roundRect(-8.5, -21, 17, 13, 5);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.16)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Bracitos con balanceo al caminar
    ctx.fillStyle = palette.top;
    ctx.beginPath();
    ctx.roundRect(-11.5, -19 - legSwing * 0.35, 4, 9, 2);
    ctx.roundRect(7.5, -19 + legSwing * 0.35, 4, 9, 2);
    ctx.fill();

    // Cabeza chibi redondita
    ctx.fillStyle = palette.skin;
    ctx.beginPath();
    ctx.arc(0, -29, 10.5, 0, Math.PI * 2);
    ctx.fill();

    // Flequillo / peinado frontal
    ctx.fillStyle = palette.hair;
    ctx.beginPath();
    ctx.arc(0, -31.5, 10.8, Math.PI * 0.98, Math.PI * 2.02);
    ctx.fill();

    if (palette.style === "chica") {
      // Mechones laterales largos
      ctx.fillRect(-11, -31, 4.2, 14);
      ctx.fillRect(6.8, -31, 4.2, 14);
    } else if (palette.cap) {
      // Gorra negra estilosa con estrellita (como en las fotos!)
      ctx.fillStyle = "#18181b";
      ctx.beginPath();
      ctx.arc(0, -32.5, 11.2, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(-12, -33.5, 24, 3.2);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "7px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("★", 5, -35);
    }

    // Carita (cuando no mira de espaldas)
    if (entity.facing !== "up") {
      const lookX = entity.facing === "left" ? -2.2 : entity.facing === "right" ? 2.2 : 0;
      const blinking = Math.sin(time * 0.9 + (isPlayer ? 0 : 1.7)) > 0.975;

      // Mejillas rosadas
      ctx.fillStyle = "rgba(244, 114, 182, 0.45)";
      ctx.beginPath();
      ctx.ellipse(-5 + lookX, -26.2, 2.3, 1.3, 0, 0, Math.PI * 2);
      ctx.ellipse(5 + lookX, -26.2, 2.3, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ojos tiernos
      ctx.fillStyle = "#1e1b18";
      if (blinking) {
        ctx.fillRect(-5 + lookX, -28.5, 3, 1.2);
        ctx.fillRect(2 + lookX, -28.5, 3, 1.2);
      } else {
        ctx.beginPath();
        ctx.arc(-3.5 + lookX, -28.5, 1.65, 0, Math.PI * 2);
        ctx.arc(3.5 + lookX, -28.5, 1.65, 0, Math.PI * 2);
        ctx.fill();
        // Brillito en los ojos
        ctx.fillStyle = "#fff";
        ctx.fillRect(-4.1 + lookX, -29.5, 1, 1);
        ctx.fillRect(2.9 + lookX, -29.5, 1, 1);
      }

      // Sonrisita
      ctx.strokeStyle = "#7c2d12";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(lookX, -25.8, 2.1, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawCuteDog(ctx, d, time) {
    const hop = d.moving ? Math.abs(Math.sin(d.walkPhase)) * 3.5 : 0;
    const wag = Math.sin(time * (d.moving ? 18 : 9)) * 4;
    const flip = d.facing === "left" ? -1 : 1;

    ctx.save();
    ctx.translate(d.x, d.y);

    // Sombra
    ctx.fillStyle = "rgba(18, 22, 18, 0.24)";
    ctx.beginPath();
    ctx.ellipse(0, 2, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -hop);
    ctx.scale(flip, 1);

    // Colita moviéndose feliz
    ctx.strokeStyle = "#d99b52";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-7, -7);
    ctx.quadraticCurveTo(-12, -12, -10 + wag * 0.4, -15);
    ctx.stroke();

    // Patitas
    ctx.fillStyle = "#c98942";
    ctx.fillRect(-6, -4, 3, 5);
    ctx.fillRect(3, -4, 3, 5);

    // Cuerpo pachoncito
    ctx.fillStyle = "#ebb773";
    ctx.beginPath();
    ctx.ellipse(0, -7, 8.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Collar rojo con corazón
    ctx.fillStyle = "#e11d48";
    ctx.fillRect(2, -10, 4, 6);

    // Cabecita
    ctx.fillStyle = "#f2c685";
    ctx.beginPath();
    ctx.arc(6, -12, 6, 0, Math.PI * 2);
    ctx.fill();

    // Orejita caída
    ctx.fillStyle = "#b57435";
    ctx.beginPath();
    ctx.ellipse(3, -11, 2.6, 4.5, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Ojito y naricita
    ctx.fillStyle = "#1c1917";
    ctx.beginPath();
    ctx.arc(8.2, -13, 1.2, 0, Math.PI * 2);
    ctx.arc(11.2, -11.5, 1.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // ============================================================================
  // RENDERIZADO PRINCIPAL FRAME A FRAME
  // ============================================================================
  function render() {
    ctx.clearRect(0, 0, viewW, viewH);

    ctx.save();
    // Transformación de cámara
    ctx.translate(viewW / 2, viewH / 2);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    // 1. Suelo pre-renderizado + sombras dinámicas de las palmeras
    world.drawGroundAndShadows(ctx, state.time, state.ambientMode);

    // 2. Indicador de destino Touch-to-Move
    if (player.tapMarker) {
      const p = player.tapMarker;
      const prog = 1 - p.timer / 0.9;
      ctx.save();
      ctx.strokeStyle = `rgba(251, 113, 133, ${Math.max(0, 1 - prog)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 8 + prog * 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Cola de entidades ordenadas por coordenada Y (profundidad RPG 2.5D)
    const drawList = [];

    // Fuente central
    drawList.push({
      y: world.cy,
      draw: () => world.drawFountain(ctx, state.time),
    });

    // Base de la Glorieta
    drawList.push({
      y: 388,
      draw: () => world.drawGlorietaBase(ctx, state.time, audio.getState().playing),
    });

    // Arbustos y árboles podados
    world.topiaries.forEach((t) => {
      drawList.push({ y: t.y, draw: () => world.drawTopiary(ctx, t, state.time) });
    });

    // Bancas
    world.benches.forEach((b) => {
      drawList.push({ y: b.y, draw: () => world.drawBench(ctx, b) });
    });

    // Bustos
    world.busts.forEach((b) => {
      drawList.push({ y: b.y, draw: () => world.drawBust(ctx, b) });
    });

    // Farolas
    world.lamps.forEach((l) => {
      drawList.push({ y: l.y, draw: () => world.drawLamp(ctx, l, state.time, state.ambientMode) });
    });

    // Corazones escondidos y Cofre Final
    world.interactables.forEach((item) => {
      if (item.type === "heart" && !item.collected) {
        drawList.push({ y: item.y, draw: () => world.drawHiddenHeart(ctx, item, state.time) });
      } else if (item.type === "gift" && item.unlocked) {
        drawList.push({ y: item.y, draw: () => world.drawFinalChest(ctx, item, state.time) });
      }
    });

    // Personajes
    const showPartner = state.companionMode === "partner" || state.companionMode === "both";
    const showDog = state.companionMode === "dog" || state.companionMode === "both";

    drawList.push({
      y: player.y + (player.sittingBench ? 4 : 0),
      draw: () => drawChibiCharacter(ctx, player, getCharacterPalette("player"), state.time, true),
    });
    if (showPartner) {
      drawList.push({
        y: partner.y + (partner.sittingBench ? 4 : 0),
        draw: () => drawChibiCharacter(ctx, partner, getCharacterPalette("partner"), state.time, false),
      });
    }
    if (showDog) {
      drawList.push({
        y: dog.y,
        draw: () => drawCuteDog(ctx, dog, state.time),
      });
    }

    drawList.sort((a, b) => a.y - b.y);
    for (let i = 0; i < drawList.length; i++) {
      drawList[i].draw();
    }

    // 4. Capa superior: Techo arqueado de la Glorieta y copas altas de las 28 palmeras
    world.drawGlorietaRoof(ctx, state.time, state.ambientMode);
    world.drawPalmCanopies(ctx, state.time, camera.x, camera.y, player.x, player.y);

    // 5. Burbujas flotantes sutiles sobre zonas interactivas cercanas
    if (state.started) {
      drawFloatingIndicators(ctx);
    }

    // 6. Pétalos, corazones ambientales y luciérnagas
    drawAmbientParticles(ctx);

    // 7. Efectos de partículas y fuegos artificiales
    drawEffectParticles(ctx);
    drawFireworks(ctx);

    // 8. Filtro atmosférico cálido (Atardecer o Noche romántica)
    drawAmbientOverlay(ctx);

    ctx.restore();

    // 9. Flecha brújula en pantalla si el usuario tocó el contador de corazones
    if (state.started && state.compassTarget && state.compassTimer > 0) {
      drawCompassPointer(ctx);
    }
  }

  function drawFloatingIndicators(ctx) {
    const nearest = getNearestInteractable();
    for (const item of world.interactables) {
      if (item.type === "heart" && item.collected) continue;
      if (item.type === "gift" && !item.unlocked) continue;
      if (item.type === "bench" && item !== nearest) continue; // Evitar saturar en bancas lejanas

      const dist = Math.hypot(player.x - item.x, player.y - item.y);
      const showDist = item.type === "gift" ? 900 : item.type === "heart" ? 260 : 280;
      if (dist > showDist) continue;

      const isActive = item === nearest;
      const bob = Math.sin(state.time * 4 + item.x) * 4;
      const yOffset = item.type === "fountain" ? -68 : item.type === "glorieta" ? -96 : -48;
      const bx = item.x;
      const by = item.y + yOffset + bob;

      ctx.save();
      ctx.globalAlpha = isActive ? 1 : Math.max(0.35, 1 - dist / showDist);
      ctx.fillStyle = isActive ? "#fff1f2" : "rgba(255, 255, 255, 0.88)";
      ctx.strokeStyle = isActive ? "#f43f5e" : "#e2c3b4";
      ctx.lineWidth = isActive ? 2.5 : 1.5;

      const pillW = isActive ? 38 : 30;
      const pillH = isActive ? 32 : 26;
      ctx.beginPath();
      ctx.roundRect(bx - pillW / 2, by - pillH / 2, pillW, pillH, 14);
      ctx.fill();
      ctx.stroke();

      ctx.font = `${isActive ? 17 : 14}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.icon, bx, by + 1);
      ctx.restore();
    }
  }

  function drawAmbientParticles(ctx) {
    ctx.save();
    for (const p of ambientParticles) {
      if (state.ambientMode === "night") {
        // Luciérnagas doradas románticas en la noche
        const glow = 0.45 + 0.55 * Math.sin(state.time * 4 + p.phase);
        ctx.fillStyle = `rgba(254, 240, 138, ${glow * 0.85})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(254, 240, 138, ${glow * 0.22})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Pétalos y corazoncitos suaves con el viento
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.78;
        if (p.kind === "heart") {
          const s = p.size * 0.55;
          ctx.beginPath();
          ctx.moveTo(0, s);
          ctx.bezierCurveTo(-s * 1.6, -s * 0.4, -s * 1.2, -s * 1.7, 0, -s * 0.6);
          ctx.bezierCurveTo(s * 1.2, -s * 1.7, s * 1.6, -s * 0.4, 0, s);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawEffectParticles(ctx) {
    ctx.save();
    for (const p of effectParticles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.kind === "heart") {
        ctx.save();
        ctx.translate(p.x, p.y);
        const s = p.size * 0.55;
        ctx.beginPath();
        ctx.moveTo(0, s);
        ctx.bezierCurveTo(-s * 1.6, -s * 0.4, -s * 1.3, -s * 1.7, 0, -s * 0.6);
        ctx.bezierCurveTo(s * 1.3, -s * 1.7, s * 1.6, -s * 0.4, 0, s);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawFireworks(ctx) {
    if (fireworks.length === 0) return;
    ctx.save();
    for (const f of fireworks) {
      const alpha = Math.max(0, f.life / f.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = alpha * 0.35;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.size * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawAmbientOverlay(ctx) {
    if (state.ambientMode === "day") return;
    ctx.save();
    if (state.ambientMode === "sunset") {
      ctx.fillStyle = "rgba(244, 114, 90, 0.14)";
      ctx.fillRect(0, 0, world.width, world.height);
    } else if (state.ambientMode === "night") {
      ctx.fillStyle = "rgba(18, 24, 54, 0.42)";
      ctx.fillRect(0, 0, world.width, world.height);
    }
    ctx.restore();
  }

  function drawCompassPointer(ctx) {
    const t = state.compassTarget;
    const dx = t.x - player.x;
    const dy = t.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 110) {
      state.compassTimer = 0;
      return;
    }
    const ang = Math.atan2(dy, dx);
    const r = Math.min(viewW, viewH) * 0.32;
    const cx = viewW / 2 + Math.cos(ang) * r;
    const cy = viewH / 2 + Math.sin(ang) * r;

    ctx.save();
    ctx.translate(cx, cy);
    const pulse = 0.9 + 0.14 * Math.sin(state.time * 6);
    ctx.scale(pulse, pulse);

    ctx.fillStyle = "rgba(255, 241, 242, 0.95)";
    ctx.strokeStyle = "#f43f5e";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Punta de flecha hacia el objetivo
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = "#f43f5e";
    ctx.beginPath();
    ctx.moveTo(27, 0);
    ctx.lineTo(18, -7);
    ctx.lineTo(18, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.font = "16px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(t.icon, 0, 1);
    ctx.restore();
  }

  // ============================================================================
  // BUCLE PRINCIPAL 60 FPS
  // ============================================================================
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Arranque
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  initAmbientParticles();
  bindStartScreen();
  bindHUD();
  bindControls();
  requestAnimationFrame(loop);
})();
