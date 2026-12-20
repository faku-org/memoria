import type { EdgeKind, FolderKey } from './types'

const plural = (count: number, one: string, many: string): string =>
  `${count} ${count === 1 ? one : many}`

export const copy = {
  appName: 'Memoria',
  tagline: 'Notas y vínculos de la memoria compartida',
  sectionNav: 'Secciones',
  loading: 'Cargando la memoria…',
  errorTitle: 'No se pudo cargar el grafo',
  errorBody:
    'Verificá que la carpeta de memoria exista en esta máquina y volvé a intentar.',
  retry: 'Reintentar',
  sidebar: {
    hint: 'memoria compartida',
    local: 'Local',
  },
  actions: {
    backToTop: 'Volver arriba',
  },
  nav: {
    explore: 'Explorar',
    overview: 'Panorama',
    grafo: 'Grafo',
    notas: 'Notas',
    actividad: 'Actividad',
    datos: 'Datos',
  },
  folders: {
    root: 'Raíz',
    topics: 'Temas',
    areas: 'Áreas',
    projects: 'Proyectos',
    people: 'Personas',
    index: 'Índices',
    imports: 'Importados',
  } satisfies Record<FolderKey, string>,
  edges: {
    wiki: 'Wikilink',
    link: 'Link markdown',
    ref: 'Referencia .md',
  } satisfies Record<EdgeKind, string>,
  edgeExamples: {
    wiki: '[[nota]]',
    link: '[texto](nota.md)',
    ref: '`nota.md`',
  } satisfies Record<EdgeKind, string>,
  grafo: {
    searchLabel: 'Buscar en el grafo',
    searchPlaceholder: 'Buscar por nombre, ruta o descripción…',
    typesFilter: 'Tipos',
    kindsFilter: 'Vínculos',
    legend: 'Leyenda',
    filtersShow: 'Filtros',
    filtersHide: 'Ocultar filtros',
    legendTitle: 'Leyenda del grafo',
    legendTypes: 'Tipos de nota',
    legendEdges: 'Tipos de vínculo',
    legendKeys: 'Atajos',
    keysHint:
      'Flechas: saltar entre vínculos · Rueda: zoom · Arrastrar: mover · 0: ajustar vista · Esc: cerrar',
    results: (count: number) => plural(count, 'resultado', 'resultados'),
    noResults: (query: string) => `No hay notas que coincidan con “${query}”.`,
    stats: (
      visibleNotes: number,
      totalNotes: number,
      visibleEdges: number,
      totalEdges: number,
    ) =>
      `${visibleNotes} de ${totalNotes} notas · ${visibleEdges} de ${totalEdges} vínculos`,
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
    fit: 'Ajustar vista',
    emptyTitle: 'No hay notas con estos filtros.',
    emptyAction: 'Mostrar todos los tipos',
    tooltipConnections: (count: number) => plural(count, 'vínculo', 'vínculos'),
    canvasLabel: (notes: number, edges: number) =>
      `Grafo de la memoria con ${plural(notes, 'nota visible', 'notas visibles')} y ${plural(edges, 'vínculo visible', 'vínculos visibles')}. Usá las flechas para recorrer vínculos, más y menos para el zoom y cero para ajustar la vista.`,
  },
  detail: {
    close: 'Cerrar detalle',
    connections: 'Vínculos',
    outgoing: 'Salientes',
    incoming: 'Entrantes',
    noConnections: 'Esta nota no tiene vínculos con otras.',
    content: 'Contenido',
    emptyBody: 'La nota no tiene cuerpo.',
    goToGraph: 'Ver en el grafo',
    copyPath: 'Copiar ruta',
    copied: 'Ruta copiada',
    connectionsCount: (count: number) => plural(count, 'vínculo', 'vínculos'),
    updated: (date: string) => `Actualizada ${date}`,
    openNote: (title: string) => `Abrir ${title}`,
    kindList: (kinds: EdgeKind[]) =>
      kinds.map((kind) => copy.edges[kind]).join(', '),
  },
  notas: {
    lead: (count: number) =>
      `${plural(count, 'nota', 'notas')} en la memoria. Elegí una para leerla y ver sus vínculos.`,
    searchLabel: 'Buscar notas',
    searchPlaceholder: 'Buscar por nombre, ruta o descripción…',
    allFolders: 'Todas',
    results: (count: number) => plural(count, 'nota', 'notas'),
    more: (count: number) => `Mostrar ${count} más`,
    noResults: 'Ninguna nota coincide con la búsqueda.',
    clearFilters: 'Limpiar filtros',
  },
  actividad: {
    lead: (count: number) =>
      `${plural(count, 'cambio registrado', 'cambios registrados')} en log.md, del más reciente al más viejo.`,
    empty: 'No hay entradas en log.md.',
    refsLabel: 'Notas mencionadas',
    more: (count: number) => `Mostrar ${count} entradas más`,
  },
  datos: {
    lead: 'Cómo está armada la memoria hoy y de dónde sale el grafo.',
    summary: 'Resumen',
    notes: 'Notas',
    connections: 'Vínculos',
    isolated: 'Sin vínculos',
    generated: (date: string) => `Generado ${date}`,
    source: 'Origen',
    folders: 'Carpetas',
    isolatedTitle: 'Notas sin vínculos',
    isolatedEmpty: 'Todas las notas tienen al menos un vínculo.',
    topTitle: 'Más conectadas',
    recentTitle: 'Actualizadas hace poco',
    howTitle: 'Cómo se arma',
    howBody:
      'El grafo se genera en esta máquina leyendo los .md de la carpeta de memoria: cada nota es un nodo y cada link markdown, wikilink o referencia a un .md es un vínculo. Los datos no se suben a ningún lado y el snapshot no se commitea. En desarrollo, la vista se recarga cuando cambia una nota.',
    generatedBy: 'bun run graph',
    share: (count: number) => `${count}%`,
  },
}
