/**
 * Calcula la calificación (en cuartos de estrella) a partir de la estrella
 * presionada y la posición horizontal del toque dentro de ella.
 * Siempre devuelve al menos un cuarto de la estrella tocada (0,25..5,00).
 *
 * Al activarla con TalkBack o con el teclado no hay toque ni posición: se
 * pone la estrella entera.
 */
export function ratingFromPress(starIndex: number, locationX: number | undefined, starSize: number): number {
  const touched = locationX != null && Number.isFinite(locationX);
  const quarter = touched ? Math.min(4, Math.max(1, Math.ceil((locationX / starSize) * 4))) : 4;
  const next = starIndex + quarter * 0.25;
  return Math.round(next * 100) / 100;
}
