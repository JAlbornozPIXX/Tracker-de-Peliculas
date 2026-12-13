// Los dos temas de la app. Cada color se nombra por lo que hace, no por cómo se
// ve, para que las pantallas no tengan que saber en qué tema están. Los textos
// de ambos temas cumplen un contraste de al menos 4,5:1 sobre su fondo.

export type ColorScheme = 'dark' | 'light';

export const darkColors = {
  // Fondos
  background: '#0B0B0F',
  surface: '#15131A', // tarjetas, paneles y filas
  surfacePressed: '#1C1822',
  input: '#17151D', // campos, chips y botones secundarios
  inputPressed: '#211D28',
  overlay: '#1C1822', // diálogos, hojas y menús
  bar: '#29262F', // barra inferior y aviso flotante
  active: '#403B47', // chip, pestaña o filtro elegido
  backdrop: 'rgba(0,0,0,0.6)',

  // Bordes
  border: '#292431',
  borderSubtle: '#27222D',
  borderStrong: '#47414D',
  borderDashed: '#5B4A66',

  // Texto
  text: '#F4F4F5',
  textSoft: '#D5D0D8',
  textSecondary: '#A1A1AA',
  textMuted: '#8F8795',
  placeholder: '#8F8795',

  // Morado de la app
  accent: '#B94DFF', // indicadores, bordes activos y barras de avance
  accentText: '#D78CFF', // texto e iconos morados
  accentFill: '#A83BDD', // botones principales
  accentFillDisabled: '#432653',
  onAccent: '#FFFFFF',
  disabledOpacity: 0.4, // botones principales sin usar

  // Morado del acceso (inicio de sesión y registro)
  primary: '#7C3AED',
  primaryPressed: '#6D28D9',
  link: '#8B5CF6',

  // Paneles destacados: bienvenida y Ruleta
  highlight: '#24102D',
  highlightPressed: '#2D1438',
  highlightBorder: '#4D1E61',
  highlightTitle: '#FFFFFF',
  highlightCopy: '#C9B6D3',

  // Carátulas y avatar
  poster: '#21172A',
  posterBorder: '#432653',
  posterMark: '#9F43D4',
  avatar: '#25212D',
  avatarBorder: '#4A315C',
  avatarInitial: '#D6A5FF',

  // Estados
  danger: '#F87171',
  dangerSurface: '#2A1416',
  dangerSurfaceSoft: 'rgba(248,113,113,0.12)',
  dangerBorder: '#5C2A2E',
  success: '#4ADE80',
  successSurface: '#12261A',
  successBorder: '#24502F',
  warningSurface: '#2A2112',
  warningBorder: '#5C4520',
  warningText: '#C9B48A',
  gold: '#E8B64C',
  pendingSurface: 'rgba(251,191,36,0.1)',
  pendingBorder: '#A16207',
  pendingDot: '#FBBF24',
  pendingText: '#FCD34D',

  // Etiquetas de estado de los retos
  status: {
    active: { text: '#D78CFF', background: 'rgba(185,77,255,0.12)', border: '#6B2C8F' },
    completed: { text: '#4ADE80', background: 'rgba(74,222,128,0.1)', border: '#166534' },
    expired: { text: '#F87171', background: 'rgba(248,113,113,0.1)', border: '#7F1D1D' },
  },

  // Estrellas
  star: '#D78CFF',
  starGold: '#FFD700',
  starGoldSurface: 'rgba(255,215,0,0.08)',
  starOutline: '#47414D',

  // Gráficos: heat va del día sin vistas al día con más vistas, y heatText es
  // el número del día sobre cada tono.
  chartLine: '#C770FF',
  chartGrid: '#27222D',
  chartAxis: '#3A3342',
  heat: ['#211D28', '#4A2363', '#6E2C94', '#9A3BCB', '#C770FF'],
  heatText: ['#D5D0D8', '#D5D0D8', '#D5D0D8', '#FFFFFF', '#1A0D21'],

  // Papel cuadriculado del inicio de sesión
  gridLine: 'rgba(255,255,255,0.05)',
};

export type ThemeColors = typeof darkColors;

export const lightColors: ThemeColors = {
  background: '#F7F5FA',
  surface: '#FFFFFF',
  surfacePressed: '#F1EDF6',
  input: '#FFFFFF',
  inputPressed: '#EFEAF5',
  overlay: '#FFFFFF',
  bar: '#FFFFFF',
  active: '#EEE2FA',
  backdrop: 'rgba(28,24,35,0.45)',

  border: '#DCD5E4',
  borderSubtle: '#E5E0EC',
  borderStrong: '#CFC6DA',
  borderDashed: '#B69BCB',

  text: '#1C1823',
  textSoft: '#3B3445',
  textSecondary: '#544D5E',
  textMuted: '#6A6274',
  placeholder: '#6F6879',

  accent: '#9227CB',
  accentText: '#7A1DB3',
  accentFill: '#8E24C4',
  // En claro, el mismo morado atenuado con opacidad: más pálido el texto blanco no se lee.
  accentFillDisabled: '#8E24C4',
  onAccent: '#FFFFFF',
  // Sobre fondo claro, con 0.4 el texto blanco casi no se distingue.
  disabledOpacity: 0.55,

  primary: '#7C3AED',
  primaryPressed: '#6D28D9',
  link: '#6D28D9',

  highlight: '#F3E8FC',
  highlightPressed: '#EAD8F9',
  highlightBorder: '#DBBDEF',
  highlightTitle: '#2A0F3A',
  highlightCopy: '#58446A',

  poster: '#ECE3F4',
  posterBorder: '#D5C0E6',
  posterMark: '#8A2BC2',
  avatar: '#ECE3F4',
  avatarBorder: '#CBAFE0',
  avatarInitial: '#7A1DB3',

  danger: '#BE1F26',
  dangerSurface: '#FCEBEC',
  dangerSurfaceSoft: 'rgba(190,31,38,0.08)',
  dangerBorder: '#EFB7BA',
  success: '#17713A',
  successSurface: '#E4F5EA',
  successBorder: '#A6D8B8',
  warningSurface: '#FFF4D9',
  warningBorder: '#E9C77F',
  warningText: '#6B4F17',
  gold: '#855700',
  pendingSurface: '#FFF3D6',
  pendingBorder: '#D4982A',
  pendingDot: '#C97D07',
  pendingText: '#7C4A03',

  status: {
    active: { text: '#7A1DB3', background: 'rgba(142,36,196,0.09)', border: '#D3AEEE' },
    completed: { text: '#17713A', background: '#E4F5EA', border: '#A6D8B8' },
    expired: { text: '#BE1F26', background: '#FCEBEC', border: '#EFB7BA' },
  },

  star: '#8E24C4',
  starGold: '#B7791F',
  starGoldSurface: 'rgba(183,121,31,0.1)',
  starOutline: '#8F859D',

  chartLine: '#8E24C4',
  chartGrid: '#E5E0EC',
  chartAxis: '#CAC2D6',
  heat: ['#EDE9F1', '#E2C5F4', '#C78CEB', '#9B3FCF', '#6F1A9E'],
  heatText: ['#2A2233', '#2A2233', '#2A2233', '#FFFFFF', '#FFFFFF'],

  gridLine: 'rgba(28,24,35,0.07)',
};

export const themes: Record<ColorScheme, ThemeColors> = { dark: darkColors, light: lightColors };
