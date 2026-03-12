import {
  CELL_EMPTY,
  CELL_WALL,
  CELL_BRICK,
  CELL_BOMB,
  GRID_WIDTH,
  GRID_HEIGHT,
} from '../shared/constants.js';

const MAX_SEARCH_DEPTH = 14;
const ESCAPE_SEARCH_DEPTH = 14;
const DANGER_LOOKAHEAD_S = 1.15;
const MOVE_SAFETY_MARGIN_S = 0.08;
const ESCAPE_STABILITY_S = 0.65;
const MOVE_PLAN_COMMIT_S = 0.7;
const ESCAPE_PLAN_COMMIT_S = 0.9;
const PLAN_REEVALUATE_MARGIN = 18;
const BACKTRACK_PENALTY = 48;

export default class BotAI {
  constructor(botId, engine) {
    this.botId = botId;
    this.engine = engine;
    this.elapsed = 0;
    this.tickCount = 0;
    this.bombCooldown = 0;
    this.previousCellKey = '';
    this.lastCellKey = '';
    this.stuckCount = 0;
    this.recentTrail = [];
    this.movePlan = null;
  }

  update(dt) {
    this.elapsed += dt;
    this.tickCount++;
    this.bombCooldown = Math.max(0, this.bombCooldown - dt);

    const player = this.engine.players.get(this.botId);
    if (!player || !player.alive) return;

    const gx = Math.floor(player.x);
    const gy = Math.floor(player.y);
    const cellKey = `${gx},${gy}`;

    if (cellKey === this.lastCellKey) {
      this.stuckCount++;
    } else {
      this.previousCellKey = this.lastCellKey;
      this.lastCellKey = cellKey;
      this.stuckCount = 0;
      this.pushTrail(cellKey);
      if (this.movePlan?.targetKey === cellKey) {
        this.movePlan = null;
      }
    }

    if (this.stuckCount > 8) {
      this.movePlan = null;
    }

    const context = this.buildContext(player, gx, gy);
    let action = null;

    if (this.shouldFlee(context)) {
      action = this.chooseEscapeAction(context);
    }

    if (!action) {
      action = this.chooseBombAction(context);
    }

    if (!action) {
      action = this.chooseMovementAction(context);
    }

    this.applyAction(player, action);
  }

  buildContext(player, gx, gy) {
    const danger = this.buildDangerMap(player);
    const reachable = this.findReachableCells(player, danger, MAX_SEARCH_DEPTH);
    const currentKey = `${gx},${gy}`;
    const currentDangerTime = danger.cellTimes.get(currentKey) ?? Infinity;
    const powerUps = new Map(
      [...this.engine.powerUps.values()].map((powerUp) => [`${powerUp.x},${powerUp.y}`, powerUp.type]),
    );
    const enemies = [...this.engine.players.values()]
      .filter((candidate) => candidate.id !== this.botId && candidate.alive);

    return {
      player,
      gx,
      gy,
      currentKey,
      moveTime: this.getMoveTime(player),
      currentDangerTime,
      danger,
      reachable,
      powerUps,
      enemies,
    };
  }

  shouldFlee(context) {
    return Number.isFinite(context.currentDangerTime);
  }

  chooseEscapeAction(context) {
    const plannedNode = this.getPlannedNode(context, ['escape']);
    if (plannedNode?.firstStep) {
      return { type: 'move', dir: plannedNode.firstStep };
    }

    const safeNode = this.findBestSafeNode(context, context.danger, {
      minSafeSlack: ESCAPE_STABILITY_S,
      maxDepth: ESCAPE_SEARCH_DEPTH,
      includeCurrent: false,
    });

    if (safeNode?.firstStep) {
      this.setMovePlan('escape', safeNode, ESCAPE_PLAN_COMMIT_S);
      return { type: 'move', dir: safeNode.firstStep };
    }

    const safeNeighbor = this.findBestSafeNeighbor(context);
    if (safeNeighbor) {
      return { type: 'move', dir: safeNeighbor };
    }

    return null;
  }

  chooseBombAction(context) {
    const { player, gx, gy } = context;
    if (this.bombCooldown > 0 || !player.canPlaceBomb()) return null;
    if (player.activeBombs > 0) return null;
    if (this.engine.bombs.some((bomb) => bomb.gx === gx && bomb.gy === gy)) return null;

    const bombScore = this.analyzeBombValue(context, gx, gy, player.bombRange);
    if (bombScore.enemyHits === 0 && bombScore.brickHits === 0) return null;

    const escapePlan = this.findEscapeAfterBomb(context);
    if (!escapePlan?.firstStep) return null;

    const score = bombScore.enemyHits * 260
      + bombScore.brickHits * 32
      + bombScore.hiddenPowerUps * 14
      - this.getTrailPenalty(context.currentKey) * 2;

    let minScore = bombScore.enemyHits > 0 ? 32 : 14;
    if (bombScore.hiddenPowerUps > 0) {
      minScore -= 4;
    }
    if (this.stuckCount > 4) {
      minScore -= 4;
    }
    if (score < minScore) return null;

    this.engine.placeBomb(this.botId);
    this.bombCooldown = bombScore.enemyHits > 0 ? 1.0 : 1.35;
    this.setMovePlan('escape', escapePlan, ESCAPE_PLAN_COMMIT_S);

    return { type: 'move', dir: escapePlan.firstStep };
  }

  chooseMovementAction(context) {
    const plannedNode = this.getPlannedNode(context, ['move']);
    if (plannedNode?.firstStep && this.movePlan?.holdUntil > this.elapsed) {
      return { type: 'move', dir: plannedNode.firstStep };
    }

    const goalNode = this.findBestGoalNode(context);
    let bestNode = goalNode;
    let bestScore = goalNode ? this.scoreGoalNode(context, goalNode) : -Infinity;
    let plannedScore = -Infinity;

    if (plannedNode) {
      plannedScore = this.scoreReachableNode(context, plannedNode) + 8;
      if (plannedScore > bestScore) {
        bestNode = plannedNode;
        bestScore = plannedScore;
      }
    }

    for (const node of context.reachable.values()) {
      if (node.key === context.currentKey) continue;
      const score = this.scoreReachableNode(context, node);
      if (score > bestScore) {
        bestScore = score;
        bestNode = node;
      }
    }

    if (this.shouldHoldPosition(context, bestScore)) {
      this.movePlan = null;
      return { type: 'move', dir: null };
    }

    if (bestNode?.firstStep) {
      if (plannedNode && bestNode.key !== plannedNode.key) {
        const improvement = bestScore - plannedScore;
        if (improvement < PLAN_REEVALUATE_MARGIN) {
          return { type: 'move', dir: plannedNode.firstStep };
        }
      }
      const holdSeconds = Math.max(MOVE_PLAN_COMMIT_S, Math.min(1.6, context.moveTime * Math.max(2, bestNode.steps)));
      this.setMovePlan('move', bestNode, holdSeconds);
      return { type: 'move', dir: bestNode.firstStep };
    }

    this.movePlan = null;
    return this.randomFallbackMove(context);
  }

  findBestGoalNode(context) {
    let bestNode = null;
    let bestScore = -Infinity;

    for (const node of context.reachable.values()) {
      if (node.key === context.currentKey) continue;

      const bombValue = this.analyzeBombValue(context, node.x, node.y, context.player.bombRange);
      const powerUpType = context.powerUps.get(node.key);
      if (!powerUpType
        && bombValue.enemyHits === 0
        && bombValue.brickHits === 0
        && bombValue.hiddenPowerUps === 0) {
        continue;
      }

      const score = this.scoreGoalNode(context, node, bombValue, powerUpType);
      if (score > bestScore) {
        bestScore = score;
        bestNode = node;
      }
    }

    return bestNode;
  }

  scoreGoalNode(context, node, bombValue = null, powerUpType = null) {
    const value = bombValue || this.analyzeBombValue(context, node.x, node.y, context.player.bombRange);
    const itemType = powerUpType || context.powerUps.get(node.key);
    const dangerTime = context.danger.cellTimes.get(node.key) ?? Infinity;

    let score = 0;
    score += value.enemyHits * 280;
    score += value.brickHits * 52;
    score += value.hiddenPowerUps * 16;
    score += this.getPowerUpScore(itemType) * 1.4;
    score -= node.steps * 6;
    if (Number.isFinite(dangerTime)) {
      score -= 120;
    }
    score -= this.getTrailPenalty(node.key) * 4;

    if (node.steps === 1 && node.key === this.previousCellKey) {
      score -= BACKTRACK_PENALTY;
    }

    return score;
  }

  scoreReachableNode(context, node) {
    const bombValue = this.analyzeBombValue(context, node.x, node.y, context.player.bombRange);
    const powerUpType = context.powerUps.get(node.key);
    const dangerTime = context.danger.cellTimes.get(node.key) ?? Infinity;
    const safeSlack = Number.isFinite(dangerTime) ? Math.max(0, dangerTime - node.time) : 5;
    const nearestEnemy = this.getNearestEnemyDistance(context.enemies, node.x, node.y);
    const openness = this.countOpenNeighbors(context.player, node.x, node.y);

    let score = 0;
    score += bombValue.enemyHits * 180;
    score += bombValue.brickHits * 20;
    score += bombValue.hiddenPowerUps * 10;
    score += this.getPowerUpScore(powerUpType);
    score += openness * 6;
    score += Math.max(0, 18 - nearestEnemy * 2.5);
    score += safeSlack * 8;
    score -= node.steps * 7;
    if (Number.isFinite(dangerTime)) {
      score -= 80;
      score -= Math.max(0, 3.5 - dangerTime) * 24;
    }
    score -= this.getTrailPenalty(node.key) * 9;

    if (node.steps === 1 && node.key === this.previousCellKey) {
      score -= BACKTRACK_PENALTY;
    }

    if (this.movePlan?.targetKey === node.key) {
      score += 12;
    }

    if (this.stuckCount > 8 && node.firstStep
      && node.firstStep.dx === 0 && node.firstStep.dy === 0) {
      score -= 20;
    }

    return score;
  }

  shouldHoldPosition(context, bestScore) {
    if (context.danger.cellTimes.size === 0) return false;

    const currentDangerTime = context.danger.cellTimes.get(context.currentKey) ?? Infinity;
    if (Number.isFinite(currentDangerTime)) return false;

    const holdScore = (Number.isFinite(currentDangerTime) ? currentDangerTime * 18 : 90)
      + this.countOpenNeighbors(context.player, context.gx, context.gy) * 12
      - this.getTrailPenalty(context.currentKey) * 2;

    return holdScore >= bestScore;
  }

  analyzeBombValue(context, gx, gy, range) {
    const cells = this.getBlastCells(gx, gy, range);
    let enemyHits = 0;
    let brickHits = 0;
    let hiddenPowerUps = 0;

    for (const cell of cells) {
      if (this.engine.grid.get(cell.x, cell.y) === CELL_BRICK) {
        brickHits++;
        if (this.engine.hiddenPowerUps[`${cell.x},${cell.y}`]) {
          hiddenPowerUps++;
        }
      }

      for (const enemy of context.enemies) {
        const egx = Math.floor(enemy.x);
        const egy = Math.floor(enemy.y);
        if (egx === cell.x && egy === cell.y) {
          enemyHits++;
        }
      }
    }

    return { enemyHits, brickHits, hiddenPowerUps };
  }

  findEscapeAfterBomb(context) {
    const fakeBomb = {
      gx: context.gx,
      gy: context.gy,
      range: context.player.bombRange,
      timer: this.engine.roomConfig.bombFuseMs,
      id: '__fake__',
    };
    const dangerWithBomb = this.buildDangerMap(context.player, [fakeBomb]);

    return this.findBestSafeNode(context, dangerWithBomb, {
      minSafeSlack: ESCAPE_STABILITY_S,
      maxDepth: ESCAPE_SEARCH_DEPTH,
      includeCurrent: false,
      passableBombKeys: new Set([context.currentKey]),
    });
  }

  findBestSafeNode(context, danger, options = {}) {
    const {
      minSafeSlack = 0.8,
      maxDepth = MAX_SEARCH_DEPTH,
      includeCurrent = true,
      passableBombKeys = context.player.passableBombs,
    } = options;

    const reachable = this.findReachableCells(context.player, danger, maxDepth, passableBombKeys);
    let bestNode = null;
    let bestScore = -Infinity;

    for (const node of reachable.values()) {
      if (!includeCurrent && node.key === context.currentKey) continue;

      const dangerTime = danger.cellTimes.get(node.key) ?? Infinity;
      const safeSlack = Number.isFinite(dangerTime) ? dangerTime - node.time : Infinity;
      if (safeSlack < minSafeSlack) continue;

      const openness = this.countOpenNeighbors(context.player, node.x, node.y, passableBombKeys);
      const score = openness * 8
        - node.steps * 4
        - this.getTrailPenalty(node.key) * 6
        + (Number.isFinite(dangerTime) ? safeSlack * 6 : 30);

      if (score > bestScore) {
        bestScore = score;
        bestNode = node;
      }
    }

    return bestNode;
  }

  findBestSafeNeighbor(context) {
    let bestDir = null;
    let bestScore = -Infinity;

    for (const dir of this.getOrderedDirs()) {
      const nx = context.gx + dir.dx;
      const ny = context.gy + dir.dy;
      if (!this.isWalkableCell(nx, ny, context.player.passableBombs)) continue;

      const dangerTime = context.danger.cellTimes.get(`${nx},${ny}`) ?? Infinity;
      const score = (Number.isFinite(dangerTime) ? dangerTime : 5)
        + this.countOpenNeighbors(context.player, nx, ny);

      if (score > bestScore) {
        bestScore = score;
        bestDir = dir;
      }
    }

    return bestDir;
  }

  randomFallbackMove(context) {
    for (const dir of this.getOrderedDirs()) {
      const nx = context.gx + dir.dx;
      const ny = context.gy + dir.dy;
      if (this.isWalkableCell(nx, ny, context.player.passableBombs)) {
        return { type: 'move', dir };
      }
    }

    return { type: 'move', dir: null };
  }

  findReachableCells(player, danger, maxDepth, passableBombKeys = player.passableBombs) {
    const startX = Math.floor(player.x);
    const startY = Math.floor(player.y);
    const startKey = `${startX},${startY}`;
    const moveTime = this.getMoveTime(player);

    const reachable = new Map();
    const queue = [{
      x: startX,
      y: startY,
      key: startKey,
      steps: 0,
      time: 0,
      firstStep: null,
    }];

    reachable.set(startKey, queue[0]);

    while (queue.length > 0) {
      const node = queue.shift();
      if (node.steps >= maxDepth) continue;

      for (const dir of this.getOrderedDirs()) {
        const nx = node.x + dir.dx;
        const ny = node.y + dir.dy;
        const key = `${nx},${ny}`;
        const steps = node.steps + 1;
        const time = node.time + moveTime;

        if (!this.isWalkableCell(nx, ny, passableBombKeys)) continue;
        if (!this.isSafeAtTime(danger, key, time)) continue;

        const existing = reachable.get(key);
        if (existing && existing.time <= time) continue;

        const nextNode = {
          x: nx,
          y: ny,
          key,
          steps,
          time,
          firstStep: node.firstStep || dir,
        };

        reachable.set(key, nextNode);
        queue.push(nextNode);
      }
    }

    return reachable;
  }

  buildDangerMap(player, extraBombs = []) {
    const bombs = [...this.engine.bombs, ...extraBombs];
    const cellTimes = new Map();
    const bombTimes = new Map();

    for (const bomb of bombs) {
      bombTimes.set(bomb.id || `${bomb.gx},${bomb.gy}`, Math.max(0, bomb.timer / 1000));
    }

    let changed = true;
    let guard = 0;
    while (changed && guard < 12) {
      changed = false;
      guard++;

      for (const bomb of bombs) {
        const bombId = bomb.id || `${bomb.gx},${bomb.gy}`;
        const currentTime = bombTimes.get(bombId);
        const blast = this.getBlastCells(bomb.gx, bomb.gy, bomb.range);

        for (const cell of blast) {
          const chain = bombs.find((candidate) => candidate !== bomb && candidate.gx === cell.x && candidate.gy === cell.y);
          if (!chain) continue;

          const chainId = chain.id || `${chain.gx},${chain.gy}`;
          if (currentTime < bombTimes.get(chainId)) {
            bombTimes.set(chainId, currentTime);
            changed = true;
          }
        }
      }
    }

    for (const explosion of this.engine.explosions) {
      for (const cell of explosion.cells) {
        cellTimes.set(`${cell.x},${cell.y}`, 0);
      }
    }

    for (const bomb of bombs) {
      const detonationTime = bombTimes.get(bomb.id || `${bomb.gx},${bomb.gy}`);
      for (const cell of this.getBlastCells(bomb.gx, bomb.gy, bomb.range)) {
        const key = `${cell.x},${cell.y}`;
        const previous = cellTimes.get(key);
        if (previous == null || detonationTime < previous) {
          cellTimes.set(key, detonationTime);
        }
      }
    }

    return { cellTimes };
  }

  getBlastCells(gx, gy, range) {
    const cells = [{ x: gx, y: gy }];
    const dirs = [
      { dx: 1, dy: 0 },
      { dx: -1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 0, dy: -1 },
    ];

    for (const dir of dirs) {
      for (let step = 1; step <= range; step++) {
        const nx = gx + dir.dx * step;
        const ny = gy + dir.dy * step;
        const cell = this.engine.grid.get(nx, ny);
        if (cell === CELL_WALL) break;
        cells.push({ x: nx, y: ny });
        if (cell === CELL_BRICK) break;
      }
    }

    return cells;
  }

  isWalkableCell(x, y, passableBombKeys = new Set()) {
    if (x < 0 || x >= GRID_WIDTH || y < 0 || y >= GRID_HEIGHT) return false;
    const key = `${x},${y}`;
    const cell = this.engine.grid.get(x, y);
    if (cell === CELL_WALL || cell === CELL_BRICK) return false;
    if (cell === CELL_BOMB && !passableBombKeys.has(key)) return false;
    return cell === CELL_EMPTY || cell === CELL_BOMB;
  }

  isSafeAtTime(danger, key, arrivalTime) {
    const dangerTime = danger.cellTimes.get(key);
    if (dangerTime == null) return true;
    return arrivalTime + MOVE_SAFETY_MARGIN_S < dangerTime;
  }

  countOpenNeighbors(player, x, y, passableBombKeys = player.passableBombs) {
    let count = 0;
    for (const dir of this.getOrderedDirs()) {
      if (this.isWalkableCell(x + dir.dx, y + dir.dy, passableBombKeys)) {
        count++;
      }
    }
    return count;
  }

  getNearestEnemyDistance(enemies, x, y) {
    if (enemies.length === 0) return 6;
    let best = Infinity;
    for (const enemy of enemies) {
      const distance = Math.abs(Math.floor(enemy.x) - x) + Math.abs(Math.floor(enemy.y) - y);
      best = Math.min(best, distance);
    }
    return best;
  }

  getPowerUpScore(type) {
    switch (type) {
      case 'bomb':
        return 65;
      case 'flame':
        return 58;
      case 'speed':
        return 50;
      default:
        return 0;
    }
  }

  getMoveTime(player) {
    return Math.max(0.22, 1 / Math.max(2.8, player.speed));
  }

  getPlannedNode(context, modes = []) {
    if (!this.movePlan) return null;
    if (modes.length > 0 && !modes.includes(this.movePlan.mode)) return null;
    if (context.currentKey === this.movePlan.targetKey) {
      this.movePlan = null;
      return null;
    }

    const node = context.reachable.get(this.movePlan.targetKey);
    if (!node?.firstStep) {
      this.movePlan = null;
      return null;
    }

    return node;
  }

  setMovePlan(mode, node, holdSeconds) {
    if (!node?.firstStep) return;
    this.movePlan = {
      mode,
      targetKey: node.key,
      holdUntil: this.elapsed + holdSeconds,
    };
  }

  pushTrail(cellKey) {
    this.recentTrail.push(cellKey);
    if (this.recentTrail.length > 8) {
      this.recentTrail.shift();
    }
  }

  getTrailPenalty(cellKey) {
    let penalty = 0;
    for (let index = 0; index < this.recentTrail.length; index++) {
      if (this.recentTrail[index] === cellKey) {
        penalty += this.recentTrail.length - index;
      }
    }
    return penalty;
  }

  getOrderedDirs() {
    return [
      { dx: 1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 },
      { dx: 0, dy: -1 },
    ];
  }

  applyAction(player, action) {
    if (!action || !action.dir) {
      player.applyInput({ dx: 0, dy: 0, seq: this.tickCount });
      return;
    }

    const dir = this.normalizeMoveDir(player, action.dir);
    player.applyInput({
      dx: dir.dx,
      dy: dir.dy,
      seq: this.tickCount,
    });
  }

  normalizeMoveDir(player, dir) {
    const cellCenterX = Math.floor(player.x) + 0.5;
    const cellCenterY = Math.floor(player.y) + 0.5;
    const alignTolerance = 0.08;

    if (dir.dx !== 0) {
      const offsetY = player.y - cellCenterY;
      if (Math.abs(offsetY) > alignTolerance) {
        return { dx: 0, dy: offsetY > 0 ? -1 : 1 };
      }
    }

    if (dir.dy !== 0) {
      const offsetX = player.x - cellCenterX;
      if (Math.abs(offsetX) > alignTolerance) {
        return { dx: offsetX > 0 ? -1 : 1, dy: 0 };
      }
    }

    return dir;
  }
}
