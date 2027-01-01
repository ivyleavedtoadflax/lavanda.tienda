/**
 * Everything about the farm that changes: contact details, products, prices.
 * Edit here, not in the pages.
 *
 * TODO before launch: every value marked TODO is a placeholder.
 */

/** Orders and bookings arrive here. */
export const EMAIL = 'info@lavanda.tienda';

export type Lang = 'es' | 'en';
type T = Record<Lang, string>;

export interface Product {
  name: T;
  description: T;
  /** e.g. { es: '100 g', en: '100 g' }. Leave empty to show "ask us". */
  size?: T;
  /** e.g. '8 €'. Leave empty to show "ask us". */
  price?: string;
}

// TODO: sizes and prices.
export const products: Product[] = [
  {
    name: { es: 'Flor de lavanda en bolsa', en: 'Lavender flowers in a bag' },
    description: {
      es: 'Flor seca de nuestra lavanda, cortada y embolsada en la finca.',
      en: 'Dried flowers from our own lavender, cut and bagged on the farm.',
    },
  },
];

/** Fabrics on the Lavanda page. `id` is the letter in the reference: LV-A1. */
export const fabrics = [
  {
    id: 'A',
    name: { es: 'Algodón blanco', en: 'White cotton' },
    detail: { es: 'Tejido liso y tupido, con cinta negra.', en: 'Smooth, close weave, with a black ribbon.' },
  },
  {
    id: 'B',
    name: { es: 'Rústica natural', en: 'Rustic natural' },
    detail: { es: 'Trama gruesa en color natural, con cordón de algodón.', en: 'Coarse weave in a natural colour, with a cotton cord.' },
  },
  {
    id: 'C',
    name: { es: 'Gasa fina', en: 'Fine gauze' },
    detail: { es: 'Ligera y algo transparente, con hilo blanco.', en: 'Light and slightly see-through, with white string.' },
  },
] as const;

/** Card labels. `id` ends the reference: LV-A0 has no label, LV-A-P is the customer's own design. */
export const labels = [
  { id: '0', kind: 'none', name: { es: 'Sin etiqueta', en: 'No label' } },
  { id: '1', kind: 'hotel', name: { es: 'Hotel o alojamiento', en: 'Hotel or guesthouse' } },
  { id: '2', kind: 'boda', name: { es: 'Boda o evento', en: 'Wedding or event' } },
  { id: '-P', kind: 'own', name: { es: 'Tu propio diseño', en: 'Your own design' } },
] as const;

/**
 * Prices per bag in euros, by reference. Each row is [from this quantity, price per bag],
 * smallest quantity first, e.g. 'LV-A1': [[10, 0], [50, 0], [100, 0]] with real prices.
 * A reference with no rows shows "Precio a consultar".
 */
export const prices: Record<string, [from: number, each: number][]> = {
  'LV-A0': [],
  'LV-A1': [],
  'LV-A2': [],
  'LV-A-P': [],
  'LV-B0': [],
  'LV-B1': [],
  'LV-B2': [],
  'LV-B-P': [],
  'LV-C0': [],
  'LV-C1': [],
  'LV-C2': [],
  'LV-C-P': [],
};

export const experience = {
  // TODO: price per person, duration, group size, dates.
  price: undefined as string | undefined,
};

export function mailto(subject: string, body = ''): string {
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
