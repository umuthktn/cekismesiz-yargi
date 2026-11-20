import veri from '../data/islemler.json';

export { veri };
export const islemBul = (id) => veri.islemler.find((i) => i.id === id);
