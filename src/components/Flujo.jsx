import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Hl } from './Rich.jsx';

/*
  Diagrama de flujo de la "ruta de la discusión" (cronograma.json → ruta.preguntas).
  Se arma solo a partir del JSON: cada recuadro baja a sus respuestas; las ramas se abren en columnas.
  Los saltos ("ir") se dibujan como flechas punteadas: hacia un cuestionamiento posterior bajan por
  un carril debajo del diagrama; hacia uno anterior (regresar) suben por un carril a la derecha.
  Animación: los recuadros aparecen por nivel y las flechas se trazan; al pasar el cursor o tocar un
  recuadro se resalta su camino desde el cuestionamiento.
*/

const NW = 184;          // ancho de cada recuadro
const GX = 24;           // separación entre columnas
const PITCH = NW + GX;
const VG = 36;           // espacio vertical entre recuadros (ahí va la flecha)
const PAD = 16;
const TOP = 40;          // espacio arriba para la flecha de regreso
const BUS = 14;          // separación entre carriles de saltos
const GAPQ = 56;         // espacio antes del siguiente cuestionamiento
const PASO = 110;        // ms entre niveles de la animación

function aplanar(preguntas) {
  const items = [];
  const byId = {};
  preguntas.forEach((q, k) => {
    const walk = (x, id, parent, depth, tipo) => {
      const it = { id, parent, depth, k, tipo, t: x.t, ir: x.ir, kids: [] };
      items.push(it);
      byId[id] = it;
      if (parent) byId[parent].kids.push(id);
      (x.sig || []).forEach((y, i) => walk(y, `${id}.${i}`, id, depth + 1, y.tipo));
    };
    walk(q, `q${k}`, null, 0, 'pregunta');
  });
  const hojas = (id) => {
    const it = byId[id];
    it.leaves = it.kids.length ? it.kids.reduce((s, c) => s + hojas(c), 0) : 1;
    return it.leaves;
  };
  preguntas.forEach((_, k) => hojas(`q${k}`));
  const qIndex = Object.fromEntries(preguntas.map((q, k) => [q.id, k]));
  const colocar = (id, start) => {
    const it = byId[id];
    it.col = start + it.leaves / 2;
    let s = start;
    for (const c of it.kids) { colocar(c, s); s += byId[c].leaves; }
  };
  preguntas.forEach((q, k) => {
    const root = byId[`q${k}`];
    let start = 0;
    // Un cuestionamiento al que se llega desde otro queda debajo de quienes lo llaman.
    const refs = items.filter((it) => it.k < k && it.ir === q.id);
    if (refs.length) start = Math.max(0, refs.reduce((s, r) => s + r.col, 0) / refs.length - root.leaves / 2);
    colocar(root.id, start);
  });
  // Retraso de la animación: por nivel, y cada cuestionamiento después del anterior.
  let base = 0;
  preguntas.forEach((_, k) => {
    const qs = items.filter((it) => it.k === k);
    qs.forEach((it) => { it.d = (base + it.depth) * PASO; });
    base += Math.max(...qs.map((it) => it.depth)) + 2;
  });
  return { items, byId, qIndex, nq: preguntas.length };
}

function medir(flat, alturas) {
  const { items, byId, qIndex, nq } = flat;
  const pos = {};
  const bus = {};
  let y0 = TOP;
  let fondo = TOP;
  const derecha = PAD + Math.max(...items.map((it) => it.col + it.leaves / 2)) * PITCH - GX / 2;
  for (let k = 0; k < nq; k++) {
    const qs = items.filter((it) => it.k === k);
    for (const it of qs) {
      const p = it.parent && pos[it.parent];
      pos[it.id] = { x: PAD + it.col * PITCH, y: p ? p.y + p.h + VG : y0, h: alturas[it.id] || 56 };
    }
    const bottom = Math.max(...qs.map((it) => pos[it.id].y + pos[it.id].h));
    const destinos = [...new Set(qs.filter((it) => it.ir && qIndex[it.ir] != null).map((it) => it.ir))];
    destinos.forEach((d, i) => { bus[`${k}:${d}`] = bottom + 22 + i * BUS; });
    fondo = bottom + 22 + destinos.length * BUS;
    y0 = fondo + GAPQ;
  }

  const edges = [];
  for (const it of items) {
    if (!it.parent) continue;
    const P = pos[it.parent];
    const C = pos[it.id];
    const solo = byId[it.parent].kids.length === 1;
    const pb = P.y + P.h;
    const d = solo
      ? `M${P.x},${pb} V${C.y}`
      : `M${P.x},${pb} V${pb + VG / 2} H${C.x} V${C.y}`;
    edges.push({ key: `${it.parent}>${it.id}`, d, to: it.id, from: it.parent, salto: false, delay: it.d - 60 });
  }
  const carriles = [];
  for (const it of items) {
    if (!it.ir || qIndex[it.ir] == null) continue;
    const tk = qIndex[it.ir];
    const T = pos[`q${tk}`];
    const S = pos[it.id];
    const by = bus[`${it.k}:${it.ir}`];
    let d;
    if (tk > it.k) {
      d = `M${S.x},${S.y + S.h} V${by} H${T.x} V${T.y}`;
    } else {
      if (!carriles.includes(it.ir)) carriles.push(it.ir);
      const lx = derecha + 18 + carriles.indexOf(it.ir) * 12;
      d = `M${S.x},${S.y + S.h} V${by} H${lx} V${T.y - 18} H${T.x} V${T.y}`;
    }
    edges.push({ key: `${it.id}>q${tk}`, d, to: `q${tk}`, from: it.id, salto: true, delay: it.d + 150 });
  }
  const W = Math.ceil(derecha + 18 + carriles.length * 12 + PAD);
  const H = Math.ceil(fondo + PAD);
  return { pos, edges, W, H };
}

export default function Flujo({ preguntas, tipos, terms }) {
  const uid = useId().replace(/:/g, '');
  const flat = useMemo(() => aplanar(preguntas), [preguntas]);
  const [alturas, setAlturas] = useState({});
  const [ancho, setAncho] = useState(0);
  const [on, setOn] = useState(false);
  const [foco, setFoco] = useState(null);
  const [fijo, setFijo] = useState(null);
  const boxRef = useRef(null);
  const nodos = useRef({});

  const { pos, edges, W, H } = useMemo(() => medir(flat, alturas), [flat, alturas]);

  // Alturas reales de cada recuadro (cambian con las fuentes y el resaltado de búsqueda).
  const tomarAlturas = () => {
    const nuevas = {};
    let cambio = false;
    for (const [id, el] of Object.entries(nodos.current)) {
      if (!el) continue;
      nuevas[id] = el.offsetHeight;
      if (nuevas[id] !== alturas[id]) cambio = true;
    }
    if (cambio) setAlturas(nuevas);
  };
  useLayoutEffect(tomarAlturas);
  useEffect(() => {
    const ro = new ResizeObserver(() => {
      tomarAlturas();
      if (boxRef.current) setAncho(boxRef.current.clientWidth);
    });
    if (boxRef.current) ro.observe(boxRef.current);
    Object.values(nodos.current).forEach((el) => el && ro.observe(el));
    return () => ro.disconnect();
  });

  // La animación empieza cuando el diagrama entra en pantalla.
  useEffect(() => {
    const el = boxRef.current;
    if (!el || on) return undefined;
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { setOn(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, [on]);

  // Camino resaltado: del cuestionamiento al recuadro activo (y el salto que sale de él).
  const activo = fijo || foco;
  const camino = useMemo(() => {
    if (!activo) return null;
    const s = new Set();
    for (let id = activo; id; id = flat.byId[id]?.parent) s.add(id);
    const ir = flat.byId[activo]?.ir;
    if (ir != null && flat.qIndex[ir] != null) s.add(`q${flat.qIndex[ir]}`);
    return s;
  }, [activo, flat]);
  const enCamino = (e) => camino && camino.has(e.to) && camino.has(e.from) && (!e.salto || e.from === activo);

  const escala = ancho ? Math.min(1, Math.max(0.86, ancho / W)) : 1;

  return (
    <div className="flujo-wrap">
      <div className="flujo-box" ref={boxRef} onKeyDown={(ev) => { if (ev.key === 'Escape') { setFijo(null); setFoco(null); } }}>
        <div style={{ width: W * escala, height: H * escala, position: 'relative' }}>
          <div className={`flujo ${on ? 'is-on' : ''} ${camino ? 'has-foco' : ''}`} style={{ width: W, height: H, transform: `scale(${escala})` }}>
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
              <defs>
                <marker id={`${uid}-a`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path className="flujo-ah" d="M0,0 L10,5 L0,10 z" />
                </marker>
                <marker id={`${uid}-b`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path className="flujo-ah is-path" d="M0,0 L10,5 L0,10 z" />
                </marker>
              </defs>
              {edges.map((e) => {
                const p = enCamino(e);
                return (
                  <path key={e.key} d={e.d} pathLength={e.salto ? undefined : 1}
                    className={`flujo-e ${e.salto ? 'is-salto' : 'is-arbol'} ${p ? 'is-path' : ''}`}
                    style={{ '--d': `${Math.max(0, e.delay)}ms` }}
                    markerEnd={`url(#${uid}-${p ? 'b' : 'a'})`} />
                );
              })}
              {edges.filter(enCamino).map((e) => <path key={`f-${e.key}`} d={e.d} className="flujo-flow" />)}
            </svg>
            {flat.items.map((it) => {
              const p = pos[it.id];
              const n = it.tipo === 'pregunta' ? it.k + 1 : 0;
              return (
                <div key={it.id} ref={(el) => { nodos.current[it.id] = el; }}
                  className={`flujo-n ruta-n ruta-${it.tipo} ${camino && !camino.has(it.id) ? 'is-dim' : ''} ${activo === it.id ? 'is-cur' : ''}`}
                  style={{ left: p.x - NW / 2, top: p.y, width: NW, '--d': `${it.d}ms` }}
                  tabIndex={0} role="button" aria-pressed={fijo === it.id}
                  onMouseEnter={() => setFoco(it.id)} onMouseLeave={() => setFoco(null)}
                  onFocus={() => setFoco(it.id)} onBlur={() => setFoco(null)}
                  onClick={() => setFijo((f) => (f === it.id ? null : it.id))}
                  onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); setFijo((f) => (f === it.id ? null : it.id)); } }}>
                  {n > 0 && <span className="ruta-tipo">Cuestionamiento {n}</span>}
                  {n === 0 && tipos[it.tipo] && <span className="sr-only">{tipos[it.tipo]}: </span>}
                  <Hl text={it.t} terms={terms} />
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <p className="flujo-nota">Pasa el cursor o toca un recuadro para seguir su camino. Las flechas punteadas saltan a otro cuestionamiento.</p>
    </div>
  );
}
