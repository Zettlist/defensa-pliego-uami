import { useMemo, useState } from 'react';
import Rich, { Hl } from './Rich.jsx';
import Collapsible from './Collapsible.jsx';
import Checklist from './Checklist.jsx';
import Reportes from './Reportes.jsx';
import useFolds from './useFolds.js';
import { IconCheck, IconCollapse, IconExpand, IconExternal, IconLeft, IconRight } from './icons.jsx';
import { ejeLabel, hasAll, hasAny, norm, paras, parseVerificacion, reglamentoItems, reglamentoText, slug, verdictOf } from '../lib.js';

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export function DoneBadge({ className = '' }) {
  return <span className={`done-badge ${className}`}><IconCheck width={13} height={13} />Cumplido</span>;
}

function FoldTools({ folds }) {
  return (
    <div className="fold-tools" role="group" aria-label="Desplegables">
      <button type="button" className="btn btn-quiet" onClick={folds.openAll}><IconExpand />Abrir todo</button>
      <button type="button" className="btn btn-quiet" onClick={folds.closeAll}><IconCollapse />Cerrar todo</button>
    </div>
  );
}

function ViewHead({ e, eyebrow, title, children, headRef, className = '' }) {
  return (
    <header className={`view-head ${className}`}>
      <p className="eyebrow">{eyebrow || `${ejeLabel(e)} · ${e.title}`}</p>
      <h1 className="view-title" tabIndex={-1} ref={headRef}>{title}</h1>
      {children}
    </header>
  );
}

function NoResults({ what }) {
  return <p className="empty">Sin coincidencias en {what} de este eje.</p>;
}

/* ---------------- Cronograma (cronograma.json, arriba del resumen y dentro del punto) ---------------- */

// Un bloque con "punto": "1.1" aplica al pid 1.1 y a sus subpuntos (1.1.a, 1.1.b...).
const croAplica = (c, pid) => !!c.punto && (pid === c.punto || String(pid).startsWith(c.punto + '.'));

function CroResp({ who, terms }) {
  return <span className="reg-resp" title="Responsable"><span className="sr-only">Responsable: </span><Hl text={who} terms={terms} /></span>;
}

function Cronograma({ c, e, terms, n = 0, enPunto = false }) {
  const hid = `cro-h-${n}`;
  const destino = !enPunto && c.punto && e.puntos.find((p) => croAplica(c, p.pid));
  return (
    <section className="cro" aria-labelledby={hid}>
      <header className="cro-h">
        <div>
          {c.punto && (
            destino
              ? <a className="cro-pt" href={`#${e.id}-${slug(destino.pid)}`}>Punto {c.punto}</a>
              : <p className="cro-pt">Punto {c.punto}</p>
          )}
          <h2 id={hid} className="sec-title">{c.titulo || 'Cronograma'}</h2>
          {c.fuente && <p className="sec-sub">{c.fuente}</p>}
        </div>
        {c.roles?.length > 0 && (
          <dl className="cro-roles">
            {c.roles.map((r, i) => (
              <div key={i}><dt>{r.rol}</dt><dd><Hl text={r.quien} terms={terms} /></dd></div>
            ))}
          </dl>
        )}
      </header>

      {c.aviso && <p className="cro-aviso"><Hl text={c.aviso} terms={terms} /></p>}

      {c.pasos?.length > 0 && (
        <ol className="cro-pasos">
          {c.pasos.map((p, i) => (
            <li key={i} className="cro-paso">
              <span className="cro-n" aria-hidden="true">{i + 1}</span>
              <div className="cro-body">
                <p className="cro-t">
                  <Hl text={p.t} terms={terms} />
                  {p.etiqueta && <span className="cro-tag"><Hl text={p.etiqueta} terms={terms} /></span>}
                </p>
                {p.detalle && <Hl as="p" className="cro-det" text={p.detalle} terms={terms} />}
                {p.listas?.length > 0 && (
                  <div className="cro-listas">
                    {p.listas.map((l, j) => (
                      <div key={j} className="cro-lista">
                        <h3>{l.titulo}</h3>
                        <ol type="a">{l.items.map((x, k) => <li key={k}><Hl text={x} terms={terms} /></li>)}</ol>
                      </div>
                    ))}
                  </div>
                )}
                {p.firmantes?.length > 0 && (
                  <div className="cro-firm">
                    <h3>Deben garantizarlo con su firma</h3>
                    <ul>{p.firmantes.map((x, k) => <li key={k}><Hl text={x} terms={terms} /></li>)}</ul>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}

      {c.tabla?.length > 0 && (
        <dl className="cro-tabla">
          {c.tabla.map((x, i) => (
            <div key={i}>
              <dt><Hl text={x.t} terms={terms} /></dt>
              <dd><Hl text={x.d} terms={terms} /></dd>
            </div>
          ))}
        </dl>
      )}

      {c.ruta && <Ruta r={c.ruta} e={e} n={n} terms={terms} />}

      <div className="cro-grid">
        {c.estrategia?.length > 0 && (
          <div className="cro-box reg-blue">
            <h3>Estrategia en la mesa</h3>
            <ul className="reg-list">
              {c.estrategia.map((x, i) => (
                <li key={i} className="reg-item">
                  <span className="reg-t"><Hl text={x.t} terms={terms} />{x.detalle && <Hl className="reg-det" text={x.detalle} terms={terms} />}</span>
                  {x.responsable && <CroResp who={x.responsable} terms={terms} />}
                </li>
              ))}
            </ul>
          </div>
        )}
        {c.contrarespuesta?.length > 0 && (
          <div className="cro-box reg-amber">
            <h3>Contrarespuesta esperada</h3>
            <ul className="reg-list">
              {c.contrarespuesta.map((x, i) => <li key={i} className="reg-item"><span className="reg-t"><Hl text={x} terms={terms} /></span></li>)}
            </ul>
          </div>
        )}
        {c.otros?.length > 0 && (
          <div className="cro-box reg-gray">
            <h3>Otros temas del eje</h3>
            <ul className="reg-list">
              {c.otros.map((x, i) => (
                <li key={i} className="reg-item">
                  <span className="reg-t"><Hl text={x.t} terms={terms} />{x.detalle && <Hl className="reg-det" text={x.detalle} terms={terms} />}</span>
                  {x.responsable && <CroResp who={x.responsable} terms={terms} />}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------------- Ruta de la discusión (diagrama de decisión dentro de un bloque del cronograma) ---------------- */

const RUTA_TIPOS = {
  pregunta: 'Cuestionamiento',
  respuesta: 'Respuesta de autoridades',
  accion: 'Acción a tomar',
  argumento: 'Argumento',
  info: 'Presentación de información',
};

function RutaSig({ sig, ctx }) {
  if (!sig?.length) return null;
  if (sig.length === 1) return <div className="ruta-sig"><RutaNodo x={sig[0]} ctx={ctx} /></div>;
  return (
    <div className="ruta-ramas">
      {sig.map((x, i) => <div key={i} className="ruta-rama"><RutaNodo x={x} ctx={ctx} /></div>)}
    </div>
  );
}

function RutaNodo({ x, ctx }) {
  const dest = x.ir && ctx.preguntas.find((q) => q.id === x.ir);
  return (
    <>
      <div className={`ruta-n ruta-${x.tipo}`}>
        {RUTA_TIPOS[x.tipo] && <span className="ruta-tipo">{RUTA_TIPOS[x.tipo]}</span>}
        <Hl text={x.t} terms={ctx.terms} />
      </div>
      {dest && (
        <button type="button" className="ruta-ir" onClick={() => ctx.ir(dest.id)}>
          <IconRight width={14} height={14} aria-hidden="true" />
          <span>Pasa a: <b>{dest.t}</b></span>
        </button>
      )}
      <RutaSig sig={x.sig} ctx={ctx} />
    </>
  );
}

function Ruta({ r, e, n, terms }) {
  const qid = (id) => `ruta-${n}-${id}`;
  const ir = (id) => {
    const el = document.getElementById(qid(id));
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    el.focus({ preventScroll: true });
  };
  const ctx = { terms, preguntas: r.preguntas || [], ir };
  // Con imagen: "Diagrama" (como lo dibujó el equipo) o "Texto" (se lee mejor en celular y la búsqueda lo resalta).
  const [modo, setModo] = useState(() => (r.imagen && !terms.length && window.matchMedia('(min-width: 761px)').matches ? 'diagrama' : 'texto'));
  const verDiagrama = r.imagen && modo === 'diagrama';
  const link = (pid) => {
    const p = e.puntos.find((q) => q.pid === pid);
    return p ? <a key={pid} href={`#${e.id}-${slug(p.pid)}`}>{pid}</a> : <span key={pid}>{pid}</span>;
  };
  return (
    <div className="ruta">
      {r.orden?.length > 0 && (
        <div className="ruta-orden">
          <h3>Orden de los puntos</h3>
          <ol>{r.orden.map((g, i) => <li key={i}>{[].concat(g).map(link)}</li>)}</ol>
        </div>
      )}
      {r.imagen && (
        <div className="ruta-modo" role="group" aria-label="Forma de ver la ruta">
          <button type="button" aria-pressed={modo === 'diagrama'} onClick={() => setModo('diagrama')}>Diagrama</button>
          <button type="button" aria-pressed={modo === 'texto'} onClick={() => setModo('texto')}>Texto</button>
        </div>
      )}
      {verDiagrama && (
        <figure className="ruta-img">
          <div className="ruta-img-box" tabIndex={0} aria-label="Diagrama; se puede desplazar">
            <img src={r.imagen.src} alt={r.imagen.alt || 'Diagrama de flujo'} loading="lazy" decoding="async" />
          </div>
          <figcaption>
            <a href={r.imagen.src} target="_blank" rel="noopener">Abrir en tamaño completo<IconExternal width={13} height={13} /></a>
            <span>Desplaza el recuadro para recorrerlo. En celular, ábrelo y acerca con dos dedos.</span>
          </figcaption>
        </figure>
      )}
      {!verDiagrama && (
        <ul className="ruta-ley" aria-label="Tipos de recuadro">
          {Object.entries(RUTA_TIPOS).map(([k, v]) => <li key={k} className={`ruta-${k}`}>{v}</li>)}
        </ul>
      )}
      {!verDiagrama && ctx.preguntas.map((q, i) => (
        <section key={q.id} className="ruta-q" id={qid(q.id)} tabIndex={-1} aria-label={`Cuestionamiento ${i + 1}`}>
          <div className="ruta-n ruta-pregunta">
            <span className="ruta-tipo">Cuestionamiento {i + 1}</span>
            <Hl text={q.t} terms={terms} />
          </div>
          <RutaSig sig={q.sig} ctx={ctx} />
        </section>
      ))}
    </div>
  );
}

/* ---------------- Resumen para la mesa ---------------- */

export function Overview({ data, e, ix, terms, headRef }) {
  const searching = terms.length > 0;
  const rows = e.puntos.map((p, i) => ({ p, hit: hasAll(ix.puntos[i].all, terms) })).filter((r) => !searching || r.hit);
  const folds = useFolds(['intro'], hasAny(ix.intro, terms) ? ['intro'] : [], terms.join(' '));

  return (
    <div className="view">
      <ViewHead className="hero" e={e} eyebrow={`Mesa de diálogo · ${data.mesa}`} title={e.full || e.title} headRef={headRef} />

      {e.cronograma?.map((c, i) => <Cronograma key={i} n={i} c={c} e={e} terms={terms} />)}

      <section aria-labelledby="ov-h">
        <div className="sec-head">
          <h2 id="ov-h" className="sec-title">Resumen para la mesa</h2>
          <p className="sec-sub">Cada punto con su mínimo aceptable. Abre un punto para ver el texto completo, la evidencia y la réplica.</p>
        </div>
        {searching && !rows.length && <NoResults what="los puntos" />}
        <ol className="ov-list">
          {rows.map(({ p }, i) => (
            <li key={p.pid} style={{ '--i': i }}>
              <a className={`ov-row ${e.cumplidos?.has(p.pid) ? 'is-done' : ''}`} href={`#${e.id}-${slug(p.pid)}`}>
                <span className="ov-pid">{p.pid}</span>
                <span className="ov-main">
                  <span className="ov-res-w">
                    {e.cumplidos?.has(p.pid) && <DoneBadge />}
                    <Hl className="ov-res" text={p.resumen} terms={terms} />
                  </span>
                  <span className="ov-min">
                    <span className="ov-min-l">Mínimo aceptable</span>
                    {p.minimo
                      ? <Rich as="span" className="ov-min-t" html={p.minimo} terms={terms} />
                      : <span className="ov-min-t muted">Sin mínimo definido para este punto.</span>}
                  </span>
                </span>
                <IconRight className="ov-go" />
              </a>
            </li>
          ))}
        </ol>
      </section>

      {e.intro && (
        <Collapsible title="Fuentes y plazos de esta defensa" open={folds.isOpen('intro')} onToggle={() => folds.toggle('intro')} level={2} className="fold-intro" hit={hasAny(ix.intro, terms)}>
          <Rich className="prose" html={e.intro} terms={terms} />
        </Collapsible>
      )}
    </div>
  );
}

/* ---------------- Punto ---------------- */

const SECTIONS = [
  { k: 'dij', title: 'Lo que dijeron ellos', n: 'nd' },
  { k: 'nor', title: 'Norma que los obliga', n: 'nn' },
  { k: 'rep', title: 'Lo que dirán · réplica' },
  { k: 'cri', title: 'Criterios de éxito' },
];

export function Point({ data, e, ix, idx, terms, mesa, headRef }) {
  const p = e.puntos[idx];
  const f = ix.puntos[idx].f;
  const secs = SECTIONS.filter((s) => p[s.k]);
  const keys = [...(p.grupo?.length ? ['grupo'] : []), ...secs.map((s) => s.k), ...(p.checklist ? ['checklist'] : []), ...(p.reportes ? ['reportes'] : [])];
  const matchKeys = keys.filter((k) => hasAny(f[k], terms));
  const folds = useFolds(keys, matchKeys, terms.join(' '));
  const prev = e.puntos[idx - 1];
  const next = e.puntos[idx + 1];
  const done = e.cumplidos?.has(p.pid);

  return (
    <article className={`view point ${mesa ? 'is-mesa' : ''} ${done ? 'is-done' : ''}`}>
      <ViewHead e={e} eyebrow={`${ejeLabel(e)} · ${e.title} · punto ${idx + 1} de ${e.puntos.length}`} title={
        <><span className="pt-pid">{p.pid}</span><Hl className="pt-res" text={p.resumen} terms={terms} /></>
      } headRef={headRef}>
        <nav className="pt-track" aria-label="Puntos del eje">
          {e.puntos.map((q, j) => (
            <a key={q.pid} href={`#${e.id}-${slug(q.pid)}`} className={`${j === idx ? 'is-cur' : j < idx ? 'is-past' : ''} ${e.cumplidos?.has(q.pid) ? 'is-done' : ''}`}
              aria-label={`Punto ${q.pid}${e.cumplidos?.has(q.pid) ? ' (cumplido)' : ''}`} aria-current={j === idx ? 'page' : undefined} title={`${q.pid} · ${q.resumen}`} />
          ))}
        </nav>
        {done && <p className="done-note"><DoneBadge /> Este punto ya se cumplió. Se conserva como referencia.</p>}
      </ViewHead>

      {!mesa && keys.length > 0 && <FoldTools folds={folds} />}

      {!mesa && p.grupo?.length > 0 && (
        <Collapsible title="Encabezado común del punto" open={folds.isOpen('grupo')} onToggle={() => folds.toggle('grupo')} className="fold-grupo" hit={matchKeys.includes('grupo')}>
          <Rich className="prose grupo" html={paras(p.grupo)} terms={terms} />
        </Collapsible>
      )}

      <section className="exige" aria-labelledby={`ex-${p.pid}`}>
        <h2 className="block-label" id={`ex-${p.pid}`}>Lo que exigimos <span>texto completo del pliego</span></h2>
        <Rich className="exige-text" html={paras(p.exige)} terms={terms} />
      </section>

      <section className="minimo" aria-labelledby={`mn-${p.pid}`}>
        <h2 className="block-label" id={`mn-${p.pid}`}>Mínimo aceptable</h2>
        {p.minimo
          ? <Rich className="minimo-text" html={p.minimo} terms={terms} />
          : <p className="minimo-text muted">Sin mínimo definido para este punto.</p>}
      </section>

      {e.cronograma?.map((c, i) => croAplica(c, p.pid) && <Cronograma key={i} n={i} c={c} e={e} terms={terms} enPunto />)}

      {mesa ? (
        <div className="mesa-blocks">
          {secs.filter((s) => s.k === 'rep' || s.k === 'cri').map((s, i) => (
            <section className={`mesa-block mb-${s.k}`} key={s.k} style={{ '--i': i + 2 }} aria-labelledby={`mb-${s.k}`}>
              <h2 className="block-label" id={`mb-${s.k}`}>{s.title}</h2>
              <Rich className="prose" html={p[s.k]} terms={terms} />
            </section>
          ))}
        </div>
      ) : (
        <div className="folds">
          {secs.map((s, i) => (
            <Collapsible
              key={s.k}
              style={{ '--i': i }}
              title={s.title}
              meta={s.n && p[s.n] != null ? plural(p[s.n], 'cita', 'citas') : null}
              open={folds.isOpen(s.k)}
              onToggle={() => folds.toggle(s.k)}
              level={2}
              hit={matchKeys.includes(s.k)}
              className={`fold-${s.k}`}
            >
              <Rich className="prose" html={p[s.k]} terms={terms} />
            </Collapsible>
          ))}
        </div>
      )}

      {p.checklist && (
        <Checklist checklist={p.checklist} pid={p.pid} data={data}
          open={folds.isOpen('checklist')} onToggle={() => folds.toggle('checklist')} hit={matchKeys.includes('checklist')} />
      )}

      {p.reportes && (
        <Reportes rep={p.reportes} pid={p.pid}
          open={folds.isOpen('reportes')} onToggle={() => folds.toggle('reportes')} hit={matchKeys.includes('reportes')} />
      )}

      <nav className="pager" aria-label="Puntos">
        {prev ? (
          <a className="pager-link" href={`#${e.id}-${slug(prev.pid)}`} rel="prev">
            <span className="pager-dir"><IconLeft />Anterior</span>
            <span className="pager-t"><b>{prev.pid}</b> {prev.resumen}</span>
          </a>
        ) : <a className="pager-link" href={`#${e.id}-inicio`}><span className="pager-dir"><IconLeft />Volver</span><span className="pager-t">Resumen para la mesa</span></a>}
        {next ? (
          <a className="pager-link is-next" href={`#${e.id}-${slug(next.pid)}`} rel="next">
            <span className="pager-dir">Siguiente<IconRight /></span>
            <span className="pager-t"><b>{next.pid}</b> {next.resumen}</span>
          </a>
        ) : <a className="pager-link is-next" href={`#${e.id}-debilidades`}><span className="pager-dir">Siguiente<IconRight /></span><span className="pager-t">Debilidades expuestas</span></a>}
      </nav>
    </article>
  );
}

/* ---------------- Debilidades ---------------- */

export function Debilidades({ e, ix, terms, headRef }) {
  const searching = terms.length > 0;
  const items = e.debilidades.map((c, i) => ({ c, i, hit: hasAll(ix.deb[i].all, terms) })).filter((x) => !searching || x.hit);
  const keys = e.debilidades.map((_, i) => 's' + i);
  const matchKeys = e.debilidades.map((_, i) => (hasAny(ix.deb[i].f.src, terms) ? 's' + i : null)).filter(Boolean);
  const folds = useFolds(keys, matchKeys, terms.join(' '));

  return (
    <div className="view">
      <ViewHead e={e} title="Debilidades expuestas" headRef={headRef}>
        <p className="lead">Lo que la propia respuesta de la autoridad deja al descubierto. Cada tarjeta trae sus fuentes en un desplegable.</p>
      </ViewHead>
      <FoldTools folds={folds} />
      {searching && !items.length && <NoResults what="las debilidades" />}
      <ol className="cards">
        {items.map(({ c, i }) => (
          <li className="card" key={i} style={{ '--i': i }}>
            <p className="card-n">{String(i + 1).padStart(2, '0')}</p>
            <Rich as="h2" className="card-t" html={c.t} terms={terms} />
            <Rich className="card-b prose" html={c.b} terms={terms} />
            {c.src && (
              <Collapsible title="Fuentes" meta={plural((c.src.match(/class="cite/g) || []).length, 'cita', 'citas')} open={folds.isOpen('s' + i)} onToggle={() => folds.toggle('s' + i)} level={3} className="fold-src" hit={matchKeys.includes('s' + i)}>
                <Rich className="prose" html={c.src} terms={terms} />
              </Collapsible>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ---------------- Verificación ---------------- */

export function Verificacion({ e, terms, headRef }) {
  const parsed = useMemo(() => parseVerificacion(e.verificacion), [e.verificacion]);
  const groups = useMemo(() => {
    if (!parsed.rows) return [];
    const m = new Map();
    for (const cells of parsed.rows) {
      const v = verdictOf(cells[parsed.vi]?.text);
      if (!m.has(v.group)) m.set(v.group, { ...v, rows: [] });
      m.get(v.group).rows.push({ cells, v, text: norm(cells.map((c) => c.text).join(' ')) });
    }
    return [...m.values()].sort((a, b) => a.order - b.order);
  }, [parsed]);
  const searching = terms.length > 0;
  const keys = groups.map((g) => g.group);
  const matchKeys = groups.filter((g) => g.rows.some((r) => hasAll(r.text, terms))).map((g) => g.group);
  const folds = useFolds(keys, matchKeys, terms.join(' '));

  return (
    <div className="view">
      <ViewHead e={e} title="Verificación de citas" headRef={headRef} />
      <Rich className="prose verif-intro" html={parsed.intro} terms={terms} />
      {parsed.rows && (
        <>
          <FoldTools folds={folds} />
          {searching && !matchKeys.length && <NoResults what="la verificación" />}
          <div className="folds">
            {groups.map((g, gi) => {
              const rows = searching ? g.rows.filter((r) => hasAll(r.text, terms)) : g.rows;
              if (searching && !rows.length) return null;
              return (
                <Collapsible key={g.group} style={{ '--i': gi }} title={<><span className={`vdot v-${g.cls}`} aria-hidden="true" />{g.group}</>} meta={plural(rows.length, 'cita', 'citas')} open={folds.isOpen(g.group)} onToggle={() => folds.toggle(g.group)} level={2} hit={searching}>
                  <table className="vt">
                    {parsed.head && (
                      <thead><tr>{parsed.head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
                    )}
                    <tbody>
                      {rows.map((r, ri) => (
                        <tr key={ri}>
                          {r.cells.map((c, ci) => (
                            <td key={ci} data-label={parsed.head?.[ci] || ''}>
                              {ci === parsed.vi
                                ? <><span className={`verdict v-${r.v.cls}`}>{r.v.label}</span>{r.v.rest && <span className="verdict-rest"> {r.v.rest}</span>}</>
                                : <Rich as="span" html={c.html} terms={terms} />}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Collapsible>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

/* ---------------- Glosario ---------------- */

export function Glosario({ e, ix, terms, headRef }) {
  const searching = terms.length > 0;
  const keys = e.glosario.map((_, i) => 'g' + i);
  const visible = e.glosario.map((g, i) => {
    const gx = ix.glos[i];
    const headHit = hasAll(gx.head, terms);
    const items = g.items.map((it, j) => ({ it, j })).filter(({ j }) => !searching || headHit || hasAll(gx.items[j], terms));
    return { g, i, items };
  });
  const matchKeys = visible.filter((v) => searching && v.items.length).map((v) => 'g' + v.i);
  const folds = useFolds(keys, matchKeys, terms.join(' '));
  const any = visible.some((v) => v.items.length);

  return (
    <div className="view">
      <ViewHead e={e} title="Glosario" headRef={headRef} />
      <FoldTools folds={folds} />
      {searching && !any && <NoResults what="el glosario" />}
      <div className="folds">
        {visible.map(({ g, i, items }) => {
          if (searching && !items.length) return null;
          return (
            <Collapsible key={i} style={{ '--i': i }} title={<Rich as="span" html={g.g} terms={terms} />} meta={plural(items.length, 'término', 'términos')} open={folds.isOpen('g' + i)} onToggle={() => folds.toggle('g' + i)} level={2} hit={matchKeys.includes('g' + i)}>
              {g.nota && <Rich as="p" className="note" html={g.nota} terms={terms} />}
              <dl className="glos">
                {items.map(({ it, j }) => (
                  <div className="glos-row" key={j}>
                    <Rich as="dt" html={it.t} terms={terms} />
                    <Rich as="dd" html={it.d} terms={terms} />
                  </div>
                ))}
              </dl>
            </Collapsible>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- Advertencias ---------------- */

// Cada advertencia: la primera oración como título (pizarrón) y el resto desplegable (profundización).
function splitFirst(html) {
  if (/<[a-z]/i.test(html)) return { head: html, body: '' };
  const m = html.match(/^(.+?[.:;])\s+(?=[A-ZÁÉÍÓÚÑ"“¿(])/s);
  if (!m || m[1].length > 260) return { head: html, body: '' };
  return { head: m[1], body: html.slice(m[0].length) };
}

export function Advertencias({ e, ix, terms, headRef }) {
  const searching = terms.length > 0;
  const all = useMemo(() => e.advertencias.map((a, i) => ({ i, ...splitFirst(a) })), [e.advertencias]);
  const items = all.filter(({ i }) => !searching || hasAll(ix.adv[i], terms));
  const keys = all.filter((a) => a.body).map((a) => 'a' + a.i);
  const matchKeys = all.filter((a) => a.body && hasAny(norm(a.body), terms)).map((a) => 'a' + a.i);
  const folds = useFolds(keys, matchKeys, terms.join(' '));
  return (
    <div className="view">
      <ViewHead e={e} title="Advertencias" headRef={headRef}>
        <p className="lead">Límites de la evidencia y cuidados al usarla en la mesa.</p>
      </ViewHead>
      {keys.length > 0 && <FoldTools folds={folds} />}
      {searching && !items.length && <NoResults what="las advertencias" />}
      <ol className="adv">
        {items.map(({ i, head, body }) => (
          <li key={i} className="adv-item" style={{ '--i': i }}>
            <span className="adv-n" aria-hidden="true">{i + 1}</span>
            {body ? (
              <Collapsible title={<Rich as="span" html={head} terms={terms} />} open={folds.isOpen('a' + i)} onToggle={() => folds.toggle('a' + i)} level={2} hit={matchKeys.includes('a' + i)} className="fold-adv">
                <Rich className="prose" html={body} terms={terms} />
              </Collapsible>
            ) : (
              <Rich className="prose adv-solo" html={head} terms={terms} />
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ---------------- Reglamento de las mesas (reglamento.json, común a todos los ejes) ---------------- */

const REG_TONE = { azul: 'blue', verde: 'green', ambar: 'amber', gris: 'gray' };

function RegItem({ x, terms }) {
  const searching = terms.length > 0;
  return (
    <li className="reg-item">
      <span className="reg-t">
        <Hl text={x.t} terms={terms} />
        {x.detalle && <Hl className="reg-det" text={x.detalle} terms={terms} />}
      </span>
      {x.responsable && (
        <span className="reg-resp" title="Responsable"><span className="sr-only">Responsable: </span><Hl text={x.responsable} terms={terms} /></span>
      )}
      {x.roles?.length > 0 && (
        <div className="reg-roles">
          {x.roles.map((r, k) => {
            const hit = searching && hasAll(norm([r.nombre, r.descripcion, r.ejemplo].join(' ')), terms);
            return (
              <details key={`${k}-${hit}`} className="reg-rol" open={hit || undefined}>
                <summary><Hl text={r.nombre} terms={terms} /></summary>
                {r.descripcion && <Hl as="p" text={r.descripcion} terms={terms} />}
                {r.ejemplo && <blockquote><span className="reg-ej">Ejemplo</span><Hl as="p" text={`«${r.ejemplo}»`} terms={terms} /></blockquote>}
              </details>
            );
          })}
        </div>
      )}
    </li>
  );
}

export function Reglamento({ data, e, terms, headRef }) {
  const reg = data.reglamento;
  const searching = terms.length > 0;
  // Misma normalización que el índice de búsqueda (lib.js): parte + tarea + detalle + responsable.
  const matches = (x, parte) => !searching || hasAll(norm(reglamentoText({ ...x, parte })), terms);
  const nHits = searching ? reglamentoItems(reg).filter((x) => matches(x, x.parte)).length : 1;

  return (
    <div className="view">
      <ViewHead e={e} eyebrow="Todas las mesas · aplica a todos los ejes" title={reg?.titulo || 'Reglamento de las mesas'} headRef={headRef}>
        {reg?.fuente && <p className="lead">{reg.fuente}</p>}
      </ViewHead>
      {!reg ? <p className="empty">No hay reglamento cargado (falta reglamento.json).</p> : (
        <>
          {searching && !nHits && <p className="empty">Sin coincidencias en el reglamento.</p>}
          <div className="reg-grid">
            {reg.partes.map((p, i) => {
              // Las partes numeradas no llevan "etiqueta"; un bloque con etiqueta (p. ej. Recomendaciones) no cuenta.
              const num = reg.partes.slice(0, i + 1).filter((q) => !q.etiqueta).length;
              const tareas = (p.tareas || []).filter((x) => matches(x, p.titulo));
              const recs = (p.recomendaciones || []).filter((x) => matches(x, p.titulo));
              if (searching && !tareas.length && !recs.length) return null;
              return (
                <section key={p.id || i} className={`reg-parte reg-${REG_TONE[p.color] || 'blue'}`} style={{ '--i': i }} aria-labelledby={`reg-${p.id || i}`}>
                  <header className="reg-h">
                    <span className="reg-n">{p.etiqueta || `Parte ${num}`}</span>
                    <h2 id={`reg-${p.id || i}`}>{p.titulo}</h2>
                  </header>
                  {tareas.length > 0 && <ul className="reg-list">{tareas.map((x, j) => <RegItem key={j} x={x} terms={terms} />)}</ul>}
                  {recs.length > 0 && (
                    <div className="reg-recs">
                      <h3>Recomendaciones</h3>
                      <ul className="reg-list">{recs.map((x, j) => <RegItem key={j} x={x} terms={terms} />)}</ul>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
