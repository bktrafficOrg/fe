export const cartoKey = import.meta.env.VITE_CARTO_BASEMAP_KEY?.trim()
export const voyagerUrl =
  'https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png' +
  (cartoKey ? `?key=${encodeURIComponent(cartoKey)}` : '')
export const voyagerAttribution =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attribution/">CARTO</a>'
export const initialCenter: [number, number] = [10.7769, 106.7009]
