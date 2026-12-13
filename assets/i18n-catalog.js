// Translations for controlled classifications. Raw values remain the filter and export keys.
const labels = {
  'title': ['Title', 'Título'],
  'abstract': ['Abstract', 'Resumen'],
  'Resumo': ['Abstract', 'Resumen'],
  'methods': ['Methods', 'Métodos'],
  'full_text': ['Full text', 'Texto completo'],
  'repository_record': ['Repository record', 'Registro del repositorio'],
  "Ambiente e riscos": ["Environment and hazards","Medio ambiente y riesgos"],
  "Políticas públicas e direitos": ["Public policy and rights","Políticas públicas y derechos"],
  "Território e sociedade": ["Territory and society","Territorio y sociedad"],
  "Educação e juventude": ["Education and youth","Educación y juventud"],
  "Participação e cultura": ["Participation and culture","Participación y cultura"],
  "Saúde e bem-estar": ["Health and well-being","Salud y bienestar"],
  "Cartografia e métodos": ["Cartography and methods","Cartografía y métodos"],
  "Urbanização e habitação": ["Urban development and housing","Urbanización y vivienda"],
  "Trabalho e economia": ["Work and economy","Trabajo y economía"],
  "Mobilidade e acessibilidade": ["Mobility and accessibility","Movilidad y accesibilidad"],
  "Saneamento e infraestrutura": ["Sanitation and infrastructure","Saneamiento e infraestructura"],
  "Saúde": ["Health","Salud"],
  "Habitação": ["Housing","Vivienda"],
  "Artigo científico": ["Research article","Artículo científico"],
  "Tese ou dissertação": ["Thesis or dissertation","Tesis o tesina"],
  "Capítulo de livro": ["Book chapter","Capítulo de libro"],
  "Dissertação": ["Dissertation","Tesina"],
  "Trabalho em anais": ["Conference proceedings paper","Trabajo en actas"],
  "Preprint": ["Preprint","Preprint"],
  "Protocolo de estudo": ["Study protocol","Protocolo de estudio"],
  "Relatório": ["Report","Informe"],
  "Livro": ["Book","Libro"],
  "Tese de doutorado": ["Doctoral thesis","Tesis doctoral"],
  "Artigo de dados": ["Data paper","Artículo de datos"],
  "Publicação científica": ["Scientific publication","Publicación científica"],
  "Trabalho de conclusão de curso": ["Degree completion project","Trabajo de fin de carrera"],
  "Revisão": ["Review","Revisión"],
  "Nota de pesquisa": ["Research note","Nota de investigación"],
  "Monografia": ["Monograph","Monografía"],
  "Dissertação de mestrado": ["Master’s dissertation","Tesis de maestría"],
  "Tese": ["Thesis","Tesis"],
  "Verbete": ["Reference entry","Entrada de referencia"],
  "Relato de experiência": ["Practice report","Relato de experiencia"],
  "Ensaio": ["Essay","Ensayo"],
  "Entrevista": ["Interview","Entrevista"],
  "Livro organizado": ["Edited volume","Libro colectivo"],
  "Municipal": ["Municipal","Municipal"],
  "Abrangência indeterminada": ["Undetermined scope","Alcance indeterminado"],
  "Indeterminada": ["Undetermined","Indeterminado"],
  "FCU específica": ["Specific FCU","FCU específica"],
  "Estadual": ["Statewide","Estatal"],
  "Regional": ["Regional","Regional"],
  "Nacional": ["National","Nacional"],
  "Múltiplas FCUs": ["Multiple FCUs","Varias FCU"],
  "Metropolitana": ["Metropolitan","Metropolitano"],
  "Não identificada": ["Not identified","Sin identificar"],
  "Qualitativa": ["Qualitative","Cualitativo"],
  "Não se aplica": ["Not applicable","No aplicable"],
  "Métodos mistos": ["Mixed methods","Métodos mixtos"],
  "Quantitativa": ["Quantitative","Cuantitativo"],
  "Conferido na fonte": ["Verified at the source","Verificado en la fuente"],
  "Abrangência documental conferida": ["Documented scope verified","Alcance documental verificado"],
  "FCU oficial vinculada por evidência documental": ["Official FCU linked by documentary evidence","FCU oficial vinculada por evidencia documental"],
  "Vínculos documentais revistos; correspondência FCU parcial": ["Documentary links reviewed, with partial FCU matching","Vínculos documentales revisados, con correspondencia parcial de FCU"],
  "Vínculos documentais revistos; correspondência FCU completa para os locais identificados": ["Documentary links reviewed, with FCU matches for all identified places","Vínculos documentales revisados, con correspondencia de FCU para todos los lugares identificados"],
  "Recorte territorial a confirmar": ["Territorial scope to be confirmed","Alcance territorial por confirmar"],
  "Confirmado documentalmente": ["Confirmed by documentary evidence","Confirmado mediante evidencia documental"],
  "FCU oficial vinculada; cobertura nominal parcial": ["Official FCU linked, with partial coverage of named places","FCU oficial vinculada, con cobertura parcial de los lugares nombrados"],
  "Indeterminado": ["Undetermined","Indeterminado"],
  "Abrangência documental corrigida; município e FCU não identificados na fonte": ["Documented scope corrected, with no municipality or FCU identified in the source","Alcance documental corregido, sin municipio ni FCU identificados en la fuente"],
  "included": ["Included","Incluido"],
  "Incluído no atlas operacional": ["Included in the operational atlas","Incluido en el atlas operativo"],
  "not_formally_screened": ["Not formally screened","Sin selección formal"],
  "Triagem assistida por IA; revisão formal independente pendente": ["AI-assisted screening, with independent formal review pending","Selección asistida por IA, con revisión formal independiente pendiente"],
  "Triagem por título e resumo assistida por IA; revisão formal independente pendente": ["AI-assisted title and abstract screening, with independent formal review pending","Selección de títulos y resúmenes asistida por IA, con revisión formal independiente pendiente"],
  "Acervo histórico; método pendente por fonte insuficiente": ["Historical collection, with method pending due to limited source information","Colección histórica, con método pendiente por información insuficiente en la fuente"],
};
const aliases = {
  'Ambiente e riscos': 'environment environmental hazards risk medioambiente ambiente riesgo riscos',
  'Políticas públicas e direitos': 'policy policies rights politica politicas derecho derechos',
  'Território e sociedade': 'territory territorial society community territorio territorial sociedad comunidad',
  'Educação e juventude': 'education youth school educacion juventud escuela',
  'Participação e cultura': 'participation culture participacion cultura',
  'Saúde e bem-estar': 'health healthcare public health bienestar salud salud publica well-being wellbeing',
  'Cartografia e métodos': 'cartography mapping map methods gis cartografia mapeo mapa metodos sig',
  'Urbanização e habitação': 'urbanization urbanisation housing urban planning urbanizacion vivienda habitacion',
  'Trabalho e economia': 'labor labour work employment economy trabajo empleo economia',
  'Mobilidade e acessibilidade': 'mobility accessibility transport movilidad accesibilidad transporte',
  'Saneamento e infraestrutura': 'sanitation infrastructure water sewerage saneamiento infraestructura agua alcantarillado',
};
export function categoryLabel(value, language) {
  if (!Object.hasOwn(labels, value)) return value;
  if (language === 'en') return labels[value][0];
  if (language === 'es') return labels[value][1];
  if (value === 'title') return 'Título';
  if (value === 'abstract') return 'Resumo';
  if (value === 'methods') return 'Métodos';
  if (value === 'full_text') return 'Texto completo';
  if (value === 'repository_record') return 'Registro no repositório';
  if (value === 'included') return 'Incluído no atlas';
  if (value === 'not_formally_screened') return 'Sem triagem formal';
  return value;
}
export function topicSearchTerms(value) {
  return [value, categoryLabel(value, 'en'), categoryLabel(value, 'es'), Object.hasOwn(aliases, value) ? aliases[value] : ''].filter(Boolean).join(' ');
}
