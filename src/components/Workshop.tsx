import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { formatMoney, plural } from '../format';
import { ITEMS, MACHINES, NODE_H, NODE_W, SINK_POSITIONS, machineLabels, warehouseLabel } from '../sim/data';
import { copyCost, demolishValue, warehouseStockTotal } from '../sim/engine';
import type { MachineState, Point, WarehouseState } from '../sim/types';
import { TONE_CLASS, nodeLine, nodeProgress, nodeStatus, nodeTone, recipeFor } from '../machineView';
import { useGame } from '../store';
import { playSound } from '../sound';
import { IconBuild } from './icons';
import { Inspector } from './Inspector';
import { MachineArt } from './MachineArt';

interface NodeDrag {
  kind: 'machine' | 'warehouse';
  startX: number;
  startY: number;
  zoom: number;
  ids: string[];
  origins: Point[];
}

interface LinkDrag {
  source: string;
  slot?: 0 | 1;
  x: number;
  y: number;
  over: string | null;
}

interface PanDrag {
  startX: number;
  startY: number;
  panX: number;
  panY: number;
}

interface BoxDrag {
  startX: number;
  startY: number;
  base: string[];
}

interface SelectionBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function linksLabel(count: number): string {
  const tens = count % 100;
  const ones = count % 10;
  if (ones === 1 && tens !== 11) return `${count} связь`;
  if (ones >= 2 && ones <= 4 && (tens < 12 || tens > 14)) return `${count} связи`;
  return `${count} связей`;
}

const PORT_TOP = NODE_H * 0.33;
const PORT_BOTTOM = NODE_H * 0.7;
const MIN_ZOOM = 0.4;
const MAX_ZOOM = 2.4;
const ZOOM_STEP = 1.12;

function portOffset(machine: MachineState, slot?: 0 | 1): number {
  if (MACHINES[machine.type].splitter && slot !== undefined) {
    return slot === 0 ? PORT_TOP : PORT_BOTTOM;
  }
  return NODE_H / 2;
}

function routesTo(machine: MachineState, target: string): boolean {
  return machine.outputTarget === target || Boolean(machine.splitTargets?.includes(target));
}

interface GraphNodeProps {
  machine: MachineState;
  label: string;
  selected: boolean;
  canDrop: boolean;
  hovered: boolean;
  onSelect: (id: string) => void;
  onNodeDown: (event: ReactPointerEvent<HTMLElement>, machine: MachineState) => void;
  onNodeMove: (event: ReactPointerEvent<HTMLElement>) => void;
  onNodeUp: (event: ReactPointerEvent<HTMLElement>) => void;
  onLinkStart: (machineId: string, event: ReactPointerEvent<HTMLButtonElement>, slot?: 0 | 1) => void;
}

function GraphNode({
  machine,
  label,
  selected,
  canDrop,
  hovered,
  onSelect,
  onNodeDown,
  onNodeMove,
  onNodeUp,
  onLinkStart,
}: GraphNodeProps) {
  const state = useGame((store) => store.state);
  const status = nodeStatus(machine, state);
  const tone = nodeTone(machine, state);
  const recipe = recipeFor(machine);
  const splitter = Boolean(MACHINES[machine.type].splitter);
  const className = [
    'graph-node',
    `tone-${TONE_CLASS[machine.type]}`,
    selected ? 'selected' : '',
    canDrop ? 'can-drop' : '',
    hovered ? 'drop-hover' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <article
      className={className}
      data-node-id={machine.id}
      title={recipe ? `${label}: ${recipe.name}` : label}
      style={{ left: machine.position.x, top: machine.position.y }}
      tabIndex={0}
      aria-label={`${label}: ${status}`}
      onPointerDown={(event) => onNodeDown(event, machine)}
      onPointerMove={onNodeMove}
      onPointerUp={onNodeUp}
      onPointerCancel={onNodeUp}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect(machine.id);
        }
      }}
    >
      <span className="port port-in" aria-hidden="true" />
      {splitter ? (
        <>
          <button
            type="button"
            className="port port-out port-out-a"
            aria-label={`Первый выход: ${label}`}
            title="Первый выход"
            onPointerDown={(event) => onLinkStart(machine.id, event, 0)}
          />
          <button
            type="button"
            className="port port-out port-out-b"
            aria-label={`Второй выход: ${label}`}
            title="Второй выход"
            onPointerDown={(event) => onLinkStart(machine.id, event, 1)}
          />
        </>
      ) : (
        <button
          type="button"
          className="port port-out"
          aria-label={`Связать выход: ${label}`}
          onPointerDown={(event) => onLinkStart(machine.id, event)}
        />
      )}
      <header>
        <span className="node-name">{label}</span>
        <span className="node-level">{splitter ? '2 вых.' : `Ур. ${machine.level}`}</span>
      </header>
      <span className="node-art" aria-hidden="true">
        <MachineArt kind={machine.type} slice />
      </span>
      <p className="node-line">{nodeLine(machine)}</p>
      <div className="node-foot">
        <span className={`dot ${tone}`} aria-hidden="true" />
        <span className="node-status">{status}</span>
        {machine.xp > 0 && <span className="node-xp">{machine.xp} XP</span>}
      </div>
      <div className="node-progress" aria-hidden="true">
        <span style={{ width: `${nodeProgress(machine)}%` }} />
      </div>
    </article>
  );
}

interface WarehouseNodeProps {
  warehouse: WarehouseState;
  index: number;
  links: number;
  canDrop: boolean;
  hovered: boolean;
  onNodeDown: (event: ReactPointerEvent<HTMLElement>, warehouse: WarehouseState) => void;
  onNodeMove: (event: ReactPointerEvent<HTMLElement>) => void;
  onNodeUp: (event: ReactPointerEvent<HTMLElement>) => void;
}

function WarehouseNode({ warehouse, index, links, canDrop, hovered, onNodeDown, onNodeMove, onNodeUp }: WarehouseNodeProps) {
  const total = warehouseStockTotal(warehouse);
  const top = Object.entries(warehouse.stock)
    .filter(([, count]) => (count ?? 0) > 0)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .slice(0, 2)
    .map(([id, count]) => `${ITEMS[id as keyof typeof ITEMS].name} ${count}`)
    .join(' · ');
  const className = ['graph-node', 'warehouse-node', canDrop ? 'can-drop' : '', hovered ? 'drop-hover' : '']
    .filter(Boolean)
    .join(' ');

  return (
    <article
      className={className}
      data-node-id={warehouse.id}
      style={{ left: warehouse.position.x, top: warehouse.position.y }}
      aria-label={`${warehouseLabel(index)}: ${total} единиц`}
      onPointerDown={(event) => onNodeDown(event, warehouse)}
      onPointerMove={onNodeMove}
      onPointerUp={onNodeUp}
      onPointerCancel={onNodeUp}
    >
      <span className="port port-in" aria-hidden="true" />
      <header>
        <span className="node-name">{warehouseLabel(index)}</span>
        <span className="node-level">{total} ед.</span>
      </header>
      <span className="node-art" aria-hidden="true">
        <MachineArt kind="warehouse" slice />
      </span>
      <p className="node-line">{top || 'Пусто'}</p>
      <div className="node-foot">
        <span className="dot ok" aria-hidden="true" />
        <span className="node-status">Хранилище</span>
        <span className="node-xp">{linksLabel(links)}</span>
      </div>
    </article>
  );
}

function MarketNode({ links, canDrop, hovered }: { links: number; canDrop: boolean; hovered: boolean }) {
  const position = SINK_POSITIONS.market;
  const className = ['graph-node', 'market-node', canDrop ? 'can-drop' : '', hovered ? 'drop-hover' : '']
    .filter(Boolean)
    .join(' ');
  return (
    <article
      className={className}
      data-node-id="market"
      style={{ left: position.x, top: position.y }}
      aria-label={`Продажа: ${linksLabel(links)}`}
    >
      <span className="port port-in" aria-hidden="true" />
      <header>
        <span className="node-name">Продажа</span>
        <span className="node-level">рынок</span>
      </header>
      <span className="node-art" aria-hidden="true">
        <MachineArt kind="market" slice />
      </span>
      <p className="node-line">Мгновенная продажа по цене дня</p>
      <div className="node-foot">
        <span className="dot ok" aria-hidden="true" />
        <span className="node-status">{linksLabel(links)}</span>
      </div>
    </article>
  );
}

export function Workshop() {
  const machines = useGame((store) => store.state.machines);
  const warehouses = useGame((store) => store.state.warehouses);
  const slotLimit = useGame((store) => store.state.slotLimit);
  const setTarget = useGame((store) => store.setOutputTarget);
  const setSplit = useGame((store) => store.setSplitTarget);
  const moveWarehouse = useGame((store) => store.moveWarehouse);
  const setPanel = useGame((store) => store.setPanel);
  const panel = useGame((store) => store.panel);
  const focusId = useGame((store) => store.focusId);
  const clearFocus = useGame((store) => store.clearFocus);
  const labels = machineLabels(machines);

  const viewportRef = useRef<HTMLDivElement>(null);
  const panRef = useRef<Point>({ x: 0, y: 0 });
  const zoomRef = useRef(1);
  const leftDownRef = useRef(false);
  const nodeDragRef = useRef<NodeDrag | null>(null);
  const panDragRef = useRef<PanDrag | null>(null);
  const linkRef = useRef<LinkDrag | null>(null);
  const [pan, setPan] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [panning, setPanning] = useState(false);
  const [draggingNode, setDraggingNode] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectMode, setSelectMode] = useState(false);
  const [box, setBox] = useState<SelectionBox | null>(null);
  const [link, setLink] = useState<LinkDrag | null>(null);
  const linking = link !== null;
  const selected =
    selectedIds.length === 1 ? machines.find((machine) => machine.id === selectedIds[0]) ?? null : null;
  const gameState = useGame((store) => store.state);
  const copySelection = useGame((store) => store.copyMachines);
  const removeMachines = useGame((store) => store.demolishMachines);
  const moveSelected = useGame((store) => store.moveMachines);
  const boxRef = useRef<BoxDrag | null>(null);
  const clipboardRef = useRef<string[]>([]);

  useEffect(() => {
    panRef.current = pan;
    zoomRef.current = zoom;
  }, [pan, zoom]);

  const applyZoom = useCallback((factor: number, anchorX: number, anchorY: number) => {
    const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoomRef.current * factor));
    if (nextZoom === zoomRef.current) return;
    const currentPan = panRef.current;
    const worldX = (anchorX - currentPan.x) / zoomRef.current;
    const worldY = (anchorY - currentPan.y) / zoomRef.current;
    const nextPan = { x: anchorX - worldX * nextZoom, y: anchorY - worldY * nextZoom };
    zoomRef.current = nextZoom;
    panRef.current = nextPan;
    setZoom(nextZoom);
    setPan(nextPan);
  }, []);

  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      if (event.button === 0) leftDownRef.current = true;
    };
    const onUp = (event: PointerEvent) => {
      if (event.button === 0) leftDownRef.current = false;
    };
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onUp, true);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onUp, true);
    };
  }, []);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = viewport.getBoundingClientRect();
      if (leftDownRef.current || event.ctrlKey) {
        const factor = event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP;
        applyZoom(factor, event.clientX - rect.left, event.clientY - rect.top);
        return;
      }
      setPan((current) => ({ x: current.x - event.deltaX, y: current.y - event.deltaY }));
    };
    viewport.addEventListener('wheel', onWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', onWheel);
  }, [applyZoom]);

  useEffect(() => {
    if (!focusId) return;
    const machine = machines.find((item) => item.id === focusId);
    const warehouse = warehouses.find((item) => item.id === focusId);
    const target = machine ?? warehouse;
    const viewport = viewportRef.current;
    if (target && viewport) {
      setPan({
        x: Math.round(viewport.clientWidth / 2 - (target.position.x + NODE_W / 2) * zoomRef.current),
        y: Math.round(viewport.clientHeight / 2 - (target.position.y + NODE_H / 2) * zoomRef.current),
      });
      setSelectedIds(machine ? [machine.id] : []);
    }
    clearFocus();
  }, [focusId, machines, warehouses, clearFocus]);

  useEffect(() => {
    if (!linking) return;

    const onMove = (event: PointerEvent) => {
      const viewport = viewportRef.current;
      const current = linkRef.current;
      if (!viewport || !current) return;
      const rect = viewport.getBoundingClientRect();
      const element = document
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest<HTMLElement>('[data-node-id]');
      const over =
        element && element.dataset.nodeId !== current.source ? (element.dataset.nodeId ?? null) : null;
      const next = {
        ...current,
        x: (event.clientX - rect.left - panRef.current.x) / zoomRef.current,
        y: (event.clientY - rect.top - panRef.current.y) / zoomRef.current,
        over,
      };
      linkRef.current = next;
      setLink(next);
    };

    const onUp = () => {
      const current = linkRef.current;
      if (current?.over) {
        const before = useGame.getState().state;
        const source = before.machines.find((item) => item.id === current.source);
        if (source && MACHINES[source.type].splitter && current.slot !== undefined) {
          setSplit(current.source, current.slot, current.over);
        } else {
          setTarget(current.source, current.over);
        }
        if (useGame.getState().state !== before) playSound('link');
      }
      linkRef.current = null;
      setLink(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [linking, setTarget, setSplit]);

  const onMachineDown = (event: ReactPointerEvent<HTMLElement>, machine: MachineState) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    if (event.shiftKey || selectMode) {
      setSelectedIds((current) =>
        current.includes(machine.id)
          ? current.filter((id) => id !== machine.id)
          : [...current, machine.id],
      );
      return;
    }
    const keepGroup = selectedIds.includes(machine.id) && selectedIds.length > 1;
    const group = keepGroup
      ? machines.filter((item) => selectedIds.includes(item.id))
      : [machine];
    if (!keepGroup) setSelectedIds([machine.id]);
    nodeDragRef.current = {
      kind: 'machine',
      startX: event.clientX,
      startY: event.clientY,
      zoom: zoomRef.current,
      ids: group.map((item) => item.id),
      origins: group.map((item) => ({ ...item.position })),
    };
    setDraggingNode(machine.id);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onWarehouseDown = (event: ReactPointerEvent<HTMLElement>, warehouse: WarehouseState) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    setSelectedIds([]);
    nodeDragRef.current = {
      kind: 'warehouse',
      startX: event.clientX,
      startY: event.clientY,
      zoom: zoomRef.current,
      ids: [warehouse.id],
      origins: [{ ...warehouse.position }],
    };
    setDraggingNode(warehouse.id);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onNodeMove = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = nodeDragRef.current;
    if (!drag) return;
    const dx = (event.clientX - drag.startX) / drag.zoom;
    const dy = (event.clientY - drag.startY) / drag.zoom;
    if (drag.kind === 'warehouse') {
      moveWarehouse(drag.ids[0], { x: drag.origins[0].x + dx, y: drag.origins[0].y + dy });
      return;
    }
    moveSelected(
      drag.ids.map((id, index) => ({
        id,
        position: { x: drag.origins[index].x + dx, y: drag.origins[index].y + dy },
      })),
    );
  };

  const onNodeUp = (event: ReactPointerEvent<HTMLElement>) => {
    if (!nodeDragRef.current) return;
    nodeDragRef.current = null;
    setDraggingNode(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const onCanvasDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest('[data-node-id]') || target.closest('button')) return;
    const viewport = viewportRef.current;
    if (!viewport) return;

    if (event.shiftKey || selectMode) {
      const rect = viewport.getBoundingClientRect();
      const startX = (event.clientX - rect.left - panRef.current.x) / zoomRef.current;
      const startY = (event.clientY - rect.top - panRef.current.y) / zoomRef.current;
      boxRef.current = { startX, startY, base: selectedIds };
      setBox({ x1: startX, y1: startY, x2: startX, y2: startY });
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }

    setSelectedIds([]);
    panDragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      panX: pan.x,
      panY: pan.y,
    };
    setPanning(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onCanvasMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const boxDrag = boxRef.current;
    if (boxDrag) {
      const viewport = viewportRef.current;
      if (!viewport) return;
      const rect = viewport.getBoundingClientRect();
      const x = (event.clientX - rect.left - panRef.current.x) / zoomRef.current;
      const y = (event.clientY - rect.top - panRef.current.y) / zoomRef.current;
      setBox({ x1: boxDrag.startX, y1: boxDrag.startY, x2: x, y2: y });
      const left = Math.min(boxDrag.startX, x);
      const right = Math.max(boxDrag.startX, x);
      const top = Math.min(boxDrag.startY, y);
      const bottom = Math.max(boxDrag.startY, y);
      const inside = machines
        .filter(
          (machine) =>
            machine.position.x + NODE_W >= left &&
            machine.position.x <= right &&
            machine.position.y + NODE_H >= top &&
            machine.position.y <= bottom,
        )
        .map((machine) => machine.id);
      setSelectedIds([...new Set([...boxDrag.base, ...inside])]);
      return;
    }

    const drag = panDragRef.current;
    if (!drag) return;
    setPan({
      x: drag.panX + event.clientX - drag.startX,
      y: drag.panY + event.clientY - drag.startY,
    });
  };

  const onCanvasUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (boxRef.current) {
      boxRef.current = null;
      setBox(null);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      return;
    }
    panDragRef.current = null;
    setPanning(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const startLink = (machineId: string, event: ReactPointerEvent<HTMLButtonElement>, slot?: 0 | 1) => {
    event.preventDefault();
    event.stopPropagation();
    const viewport = viewportRef.current;
    if (!viewport) return;
    const rect = viewport.getBoundingClientRect();
    const current: LinkDrag = {
      source: machineId,
      slot,
      x: (event.clientX - rect.left - panRef.current.x) / zoomRef.current,
      y: (event.clientY - rect.top - panRef.current.y) / zoomRef.current,
      over: null,
    };
    linkRef.current = current;
    setLink(current);
    setSelectedIds([machineId]);
  };

  const selectNode = (id: string) => {
    setSelectedIds((current) => {
      if (!selectMode) return [id];
      return current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id];
    });
  };

  const copyPrice = copyCost(gameState, selectedIds);
  const refundPrice = demolishValue(gameState, selectedIds);
  const slotsLeft = gameState.slotLimit - gameState.machines.length;
  const canCopy =
    selectedIds.length > 0 && copyPrice <= gameState.money && slotsLeft >= selectedIds.length;

  const centerOn = useCallback((ids: string[]) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const picks = useGame.getState().state.machines.filter((machine) => ids.includes(machine.id));
    if (picks.length === 0) return;
    const minX = Math.min(...picks.map((machine) => machine.position.x));
    const maxX = Math.max(...picks.map((machine) => machine.position.x)) + NODE_W;
    const minY = Math.min(...picks.map((machine) => machine.position.y));
    const maxY = Math.max(...picks.map((machine) => machine.position.y)) + NODE_H;
    const scale = zoomRef.current;
    setPan({
      x: Math.round(viewport.clientWidth / 2 - ((minX + maxX) / 2) * scale),
      y: Math.round(viewport.clientHeight / 2 - ((minY + maxY) / 2) * scale),
    });
  }, []);

  const handleCopy = useCallback(
    (ids = selectedIds) => {
      const created = copySelection(ids);
      if (created.length === 0) return;
      setSelectedIds(created);
      centerOn(created);
    },
    [copySelection, centerOn, selectedIds],
  );

  const handleDemolish = useCallback(
    (ids = selectedIds) => {
      if (ids.length === 0) return;
      const refund = demolishValue(useGame.getState().state, ids);
      const title = ids.length === 1 ? 'Разобрать здание' : `Разобрать ${ids.length} зданий`;
      if (!window.confirm(`${title}? Вернётся ${formatMoney(refund)}. Буферы и незавершённые циклы пропадут.`)) {
        return;
      }
      const result = removeMachines(ids);
      if (result.removed > 0) setSelectedIds([]);
    },
    [removeMachines, selectedIds],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.closest('input, select, textarea') || target.isContentEditable)) return;
      const mod = event.ctrlKey || event.metaKey;
      if (mod && event.key.toLowerCase() === 'c') {
        if (selectedIds.length === 0) return;
        clipboardRef.current = [...selectedIds];
        event.preventDefault();
        return;
      }
      if (mod && event.key.toLowerCase() === 'v') {
        if (clipboardRef.current.length === 0) return;
        event.preventDefault();
        handleCopy(clipboardRef.current);
        return;
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (selectedIds.length === 0) return;
        event.preventDefault();
        handleDemolish(selectedIds);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIds, handleCopy, handleDemolish]);

  const resetView = () => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const xs = [
      ...machines.map((machine) => machine.position.x),
      ...warehouses.map((warehouse) => warehouse.position.x),
      SINK_POSITIONS.market.x,
    ];
    const ys = [
      ...machines.map((machine) => machine.position.y),
      ...warehouses.map((warehouse) => warehouse.position.y),
      SINK_POSITIONS.market.y,
    ];
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs.map((x) => x + NODE_W));
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys.map((y) => y + NODE_H));
    const scale = zoomRef.current;
    setPan({
      x: Math.round(viewport.clientWidth / 2 - ((minX + maxX) / 2) * scale),
      y: Math.round(viewport.clientHeight / 2 - ((minY + maxY) / 2) * scale),
    });
  };

  const targetPoint = (target: string): Point | null => {
    if (target === 'market') {
      return { x: SINK_POSITIONS.market.x, y: SINK_POSITIONS.market.y + NODE_H / 2 };
    }
    const warehouse = warehouses.find((entry) => entry.id === target);
    if (warehouse) {
      return { x: warehouse.position.x, y: warehouse.position.y + NODE_H / 2 };
    }
    const destination = machines.find((entry) => entry.id === target);
    return destination ? { x: destination.position.x, y: destination.position.y + NODE_H / 2 } : null;
  };

  const linkPath = (machine: MachineState, target: string, slot?: 0 | 1): string | null => {
    const end = targetPoint(target);
    if (!end) return null;
    const x1 = machine.position.x + NODE_W;
    const y1 = machine.position.y + portOffset(machine, slot);
    const midX = (x1 + end.x) / 2;
    return `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${end.y}, ${end.x} ${end.y}`;
  };

  const paths = machines
    .flatMap((machine) => {
      if (!MACHINES[machine.type].splitter) return [linkPath(machine, machine.outputTarget)];
      const targets = machine.splitTargets ?? [machine.outputTarget, machine.outputTarget];
      return [linkPath(machine, targets[0], 0), linkPath(machine, targets[1], 1)];
    })
    .filter((path): path is string => path !== null);

  const defaultWarehouseId = warehouses[0]?.id;
  const byproductPaths = machines.flatMap((machine) => {
    const recipe = recipeFor(machine);
    if (!recipe?.extraOutputs || Object.keys(recipe.extraOutputs).length === 0) return [];
    if (machine.byproductTarget === machine.outputTarget) return [];
    if (machine.byproductTarget === defaultWarehouseId) return [];
    const path = linkPath(machine, machine.byproductTarget);
    return path ? [path] : [];
  });

  const sourceMachine = link ? machines.find((machine) => machine.id === link.source) : null;
  const ghostPath =
    link && sourceMachine
      ? (() => {
          const x1 = sourceMachine.position.x + NODE_W;
          const y1 = sourceMachine.position.y + portOffset(sourceMachine, link.slot);
          const midX = (x1 + link.x) / 2;
          return `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${link.y}, ${link.x} ${link.y}`;
        })()
      : null;

  const canvasClass = ['canvas-viewport', panning ? 'panning' : '', draggingNode ? 'dragging-node' : '']
    .filter(Boolean)
    .join(' ');
  const marketLinks = machines.filter((machine) => routesTo(machine, 'market')).length;

  return (
    <main className="workshop" aria-label="Цех">
      <div
        className={canvasClass}
        ref={viewportRef}
        style={{
          backgroundPosition: `${pan.x}px ${pan.y}px`,
          backgroundSize: `${26 * zoom}px ${26 * zoom}px, ${130 * zoom}px ${130 * zoom}px, ${130 * zoom}px ${130 * zoom}px`,
        }}
        onPointerDown={onCanvasDown}
        onPointerMove={onCanvasMove}
        onPointerUp={onCanvasUp}
        onPointerCancel={onCanvasUp}
      >
        <svg className="canvas-lines" aria-hidden="true">
          <defs>
            <marker
              id="flow-arrow"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#e8a33d" />
            </marker>
            <marker
              id="flow-arrow-waste"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#5fc48f" />
            </marker>
          </defs>
          <g transform={`translate(${pan.x} ${pan.y}) scale(${zoom})`}>
            {paths.map((path, index) => (
              <path
                key={`${path}-${index}`}
                d={path}
                fill="none"
                stroke="#e8a33d"
                strokeWidth={2}
                strokeOpacity={0.5}
                markerEnd="url(#flow-arrow)"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {byproductPaths.map((path, index) => (
              <path
                key={`waste-${path}-${index}`}
                d={path}
                fill="none"
                stroke="#5fc48f"
                strokeWidth={1.6}
                strokeOpacity={0.42}
                strokeDasharray="5 5"
                markerEnd="url(#flow-arrow-waste)"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {ghostPath && (
              <path
                d={ghostPath}
                fill="none"
                stroke="#f4ba61"
                strokeWidth={2}
                strokeDasharray="6 5"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </g>
        </svg>

        <div
          className="canvas-world"
          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
        >
          {machines.map((machine) => (
            <GraphNode
              key={machine.id}
              machine={machine}
              label={labels[machine.id] ?? MACHINES[machine.type].name}
              selected={selectedIds.includes(machine.id)}
              canDrop={Boolean(link) && link?.source !== machine.id}
              hovered={link?.over === machine.id}
              onSelect={selectNode}
              onNodeDown={onMachineDown}
              onNodeMove={onNodeMove}
              onNodeUp={onNodeUp}
              onLinkStart={startLink}
            />
          ))}

          {warehouses.map((warehouse, index) => (
            <WarehouseNode
              key={warehouse.id}
              warehouse={warehouse}
              index={index}
              links={machines.filter((machine) => routesTo(machine, warehouse.id)).length}
              canDrop={Boolean(link)}
              hovered={link?.over === warehouse.id}
              onNodeDown={onWarehouseDown}
              onNodeMove={onNodeMove}
              onNodeUp={onNodeUp}
            />
          ))}

          <MarketNode links={marketLinks} canDrop={Boolean(link)} hovered={link?.over === 'market'} />

          {box && (
            <div
              className="select-box"
              aria-hidden="true"
              style={{
                left: Math.min(box.x1, box.x2),
                top: Math.min(box.y1, box.y2),
                width: Math.abs(box.x2 - box.x1),
                height: Math.abs(box.y2 - box.y1),
              }}
            />
          )}
        </div>

      </div>

      <div className="canvas-bottom">
        <div className="canvas-info">
          <div className="canvas-title">
            <span className="eyebrow">Цех</span>
            <strong>
              {machines.length} / {slotLimit} зданий
            </strong>
            <span className="muted small">
              {warehouses.length} {plural(warehouses.length, 'склад', 'склада', 'складов')} · {paths.length}{' '}
              {plural(paths.length, 'связь', 'связи', 'связей')} · {Math.round(zoom * 100)}%
            </span>
          </div>
          <span className="canvas-hint">
            ЛКМ + колесо — масштаб · Shift — рамка · Ctrl+C/V — копия · Delete — снос · точка справа — связь
          </span>
        </div>
        <div className="canvas-actions">
          <button
            className={`btn btn-sm ${selectMode ? 'btn-accent' : 'btn-ghost'}`}
            onClick={() => setSelectMode((value) => !value)}
            aria-pressed={selectMode}
            title="Режим выделения: касание добавляет здание в выбор"
          >
            Выделение
          </button>
          <button className="btn btn-sm btn-ghost" onClick={resetView}>
            К центру
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => setPanel('shop')}>
            <IconBuild />
            Построить
          </button>
        </div>
      </div>

      {selectedIds.length > 0 && (selectedIds.length > 1 || selectMode) && (
        <div className="selection-bar" role="status">
          <div className="selection-info">
            <strong>
              {selectedIds.length} {plural(selectedIds.length, 'здание', 'здания', 'зданий')}
            </strong>
            <span className="muted small">
              копия {formatMoney(copyPrice)}
              {slotsLeft < selectedIds.length ? ' · не хватает слотов' : ''}
              {copyPrice > gameState.money ? ' · не хватает денег' : ''}
            </span>
          </div>
          <button className="btn btn-sm btn-primary" onClick={() => handleCopy()} disabled={!canCopy}>
            Копировать · {formatMoney(copyPrice)}
          </button>
          <button
            className="btn btn-sm btn-danger"
            onClick={() => handleDemolish()}
            title="Разобрать выбранное (Delete)"
          >
            Убрать · +{formatMoney(refundPrice)}
          </button>
          <button className="btn btn-sm btn-ghost" onClick={() => setSelectedIds([])}>
            Сбросить
          </button>
        </div>
      )}

      {selected && selectedIds.length === 1 && !panel && !selectMode && (
        <Inspector
          machine={selected}
          labels={labels}
          machines={machines}
          warehouses={warehouses}
          onClose={() => setSelectedIds([])}
        />
      )}
    </main>
  );
}
