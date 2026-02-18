// src/services/geocoding.ts

interface GeoResult {
  lat: number;
  lon: number;
  display_name: string;
}

export const getCoordinates = async (address: string): Promise<GeoResult | null> => {
  try {
    // Forçamos "Belo Horizonte" para evitar resultados em outras cidades
    const query = `${address}, Belo Horizonte, MG, Brazil`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`;

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'CarnavalBH-App/1.0' // Boa prática para não ser bloqueado pelo Nominatim
      }
    });

    const data = await response.json();

    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lon: parseFloat(data[0].lon),
        display_name: data[0].display_name
      };
    }
    return null;
  } catch (error) {
    console.error("Erro no geocoding:", error);
    return null;
  }
};