import React, { useState } from 'react';
import { CssBaseline, Box } from '@mui/material';
import Map from './components/Map';
import SearchForm from './components/SearchForm';
import { getCoordinates } from './services/geocoding';

const RAIOS_DE_BUSCA = [400, 800, 1200, 2000]; 

function App() {
  const [originText, setOriginText] = useState('');
  const [destText, setDestText] = useState('');
  
  const [originCoords, setOriginCoords] = useState<[number, number] | null>(null);
  const [destCoords, setDestCoords] = useState<[number, number] | null>(null);
  
  const [busOptions, setBusOptions] = useState<any[]>([]);
  const [stopsOrigin, setStopsOrigin] = useState<any[]>([]);
  const [stopsDest, setStopsDest] = useState<any[]>([]);

  // Novo Estado: Rota a Pé
  const [walkingPath, setWalkingPath] = useState<[number, number][]>([]);

  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'info' | 'warning' | 'error', text: string } | null>(null);
  const [showInactivePoints, setShowInactivePoints] = useState(false);

  // --- BUSCA DE ÔNIBUS ---
  const handleSearch = async () => {
    if (!originText || !destText) {
      setStatusMsg({ type: 'warning', text: "Por favor, preencha a origem e o destino." });
      return;
    }

    setLoading(true);
    setBusOptions([]);
    setStopsOrigin([]);
    setStopsDest([]);
    setWalkingPath([]); // Limpa rota anterior
    setStatusMsg({ type: 'info', text: "Localizando endereços..." });

    try {
      // Se o usuário digitou, geocodifica. 
      // OBS: Se o usuário usou o botão de GPS, originText já é um endereço, então funciona igual.
      // O ideal seria guardar as coords do GPS direto, mas para MVP isso funciona.
      const origemGeo = await getCoordinates(originText);
      const destinoGeo = await getCoordinates(destText);

      if (!origemGeo || !destinoGeo) {
        setLoading(false);
        setStatusMsg({ type: 'error', text: "Endereço não encontrado." });
        return;
      }

      setOriginCoords([origemGeo.lat, origemGeo.lon]);
      setDestCoords([destinoGeo.lat, destinoGeo.lon]);

      let encontrou = false;
      let raioUsado = 0;

      for (const raio of RAIOS_DE_BUSCA) {
        setStatusMsg({ type: 'info', text: `Procurando ônibus num raio de ${raio}m...` });
        
        const params = new URLSearchParams({
          lat_orig: origemGeo.lat.toString(),
          lon_orig: origemGeo.lon.toString(),
          lat_dest: destinoGeo.lat.toString(),
          lon_dest: destinoGeo.lon.toString(),
          raio: raio.toString()
        });

        const response = await fetch(`http://localhost:5000/api/rotas?${params}`);
        const data = await response.json();

        if (data.status === 'sucesso' && data.linhas.length > 0) {
          setBusOptions(data.linhas);
          setStopsOrigin(data.pontos_sugeridos.origem);
          setStopsDest(data.pontos_sugeridos.destino);
          raioUsado = raio;
          encontrou = true;
          break; 
        }
      }

      if (encontrou) {
        const extraInfo = raioUsado > 400 ? ` (Expandimos a busca para ${raioUsado}m devido a bloqueios)` : "";
        setStatusMsg({ type: 'success', text: `Encontramos opções de ônibus${extraInfo}!` });
      } else {
        setStatusMsg({ type: 'warning', text: "Não encontramos ônibus diretos nem expandindo a busca." });
      }

    } catch (error) {
      console.error("Erro:", error);
      setStatusMsg({ type: 'error', text: "Erro ao conectar com o servidor." });
    } finally {
      setLoading(false);
    }
  };

  // --- CÁLCULO DE ROTA A PÉ (OSRM) ---
  const handleSelectStop = async (stop: any) => {
    if (!originCoords) return;

    setStatusMsg({ type: 'info', text: `Calculando caminhada até ${stop.stop_name}...` });

    try {
      // OSRM usa Lon,Lat (Leaflet usa Lat,Lon)
      const start = `${originCoords[1]},${originCoords[0]}`;
      const end = `${stop.stop_lon},${stop.stop_lat}`;
      
      const url = `http://router.project-osrm.org/route/v1/walking/${start};${end}?overview=full&geometries=geojson`;
      
      const response = await fetch(url);
      const data = await response.json();

      if (data.routes && data.routes.length > 0) {
        const coordinates = data.routes[0].geometry.coordinates;
        // Converter GeoJSON [lon, lat] para Leaflet [lat, lon]
        const leafletCoords = coordinates.map((coord: number[]) => [coord[1], coord[0]] as [number, number]);
        setWalkingPath(leafletCoords);
        setStatusMsg({ type: 'success', text: `Caminhada de ${Math.round(data.routes[0].duration / 60)} min até o ponto.` });
      }
    } catch (error) {
      console.error("Erro no OSRM:", error);
      // Fallback: Linha reta se a API falhar
      setWalkingPath([originCoords, [stop.stop_lat, stop.stop_lon]]);
      setStatusMsg({ type: 'warning', text: "Rota detalhada indisponível. Mostrando linha reta." });
    }
  };

  return (
    <>
      <CssBaseline />
      <Box sx={{ position: 'relative', height: '100vh', width: '100vw', overflow: 'hidden' }}>
        
        {/* CAMADA DO MAPA */}
        <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 0 }}>
          <Map 
            originPos={originCoords}
            destPos={destCoords}
            pointsOrigin={stopsOrigin}
            pointsDest={stopsDest}
            routeCoordinates={[]} 
            showInactive={showInactivePoints}
            // Novos Props
            onSelectStop={handleSelectStop}
            walkingPath={walkingPath}
          />
        </Box>

        {/* CAMADA DO FORMULÁRIO */}
        <SearchForm 
          originText={originText} setOriginText={setOriginText}
          destText={destText} setDestText={setDestText}
          handleSearch={handleSearch}
          loading={loading}
          statusMsg={statusMsg}
          busOptions={busOptions}
          showInactivePoints={showInactivePoints}
          setShowInactivePoints={setShowInactivePoints}
          onSelectBusLine={(bus) => alert(`Linha ${bus.route_short_name} selecionada (feature futura)`)}
        />
      </Box>
    </>
  );
}

export default App;