import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Polyline, Popup, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Typography, Box, Divider } from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning';
import DirectionsBusIcon from '@mui/icons-material/DirectionsBus';
import pointsDesativadosData from '../data/pontos_desativados.json';

// --- Ícones Personalizados ---
const iconScale = 0.8; // Um pouco maiores para melhor visualização

// Ícone para Origem (Verde)
const OriginIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25 * iconScale, 41 * iconScale],
    iconAnchor: [12 * iconScale, 41 * iconScale],
    popupAnchor: [1, -34 * iconScale],
    shadowSize: [41 * iconScale, 41 * iconScale]
});

// Ícone para Destino (Laranja/Vermelho)
const DestIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25 * iconScale, 41 * iconScale],
    iconAnchor: [12 * iconScale, 41 * iconScale],
    popupAnchor: [1, -34 * iconScale],
    shadowSize: [41 * iconScale, 41 * iconScale]
});

// NOVO: Ícone para Ponto Sugerido/Ativo (Azul)
// Usando um ícone de ponto de ônibus padrão do Leaflet (azul)
const ValidStopIcon = new L.Icon({
    iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png', // Ícone azul padrão
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25 * 0.7, 41 * 0.7], // Um pouco menor que os de origem/destino
    iconAnchor: [12 * 0.7, 41 * 0.7],
    popupAnchor: [1, -34 * 0.7],
    shadowSize: [41 * 0.7, 41 * 0.7]
});

// NOVO: Ícone para Ponto Inativo (Vermelho com X - Improvisado com marcador vermelho)
// Para um ícone de "X" real, seria ideal uma imagem customizada.
// Por enquanto, vamos usar o marcador vermelho padrão para diferenciar.
const InactiveStopIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25 * 0.6, 41 * 0.6], // Menor e vermelho
    iconAnchor: [12 * 0.6, 41 * 0.6],
    popupAnchor: [1, -34 * 0.6],
    shadowSize: [41 * 0.6, 41 * 0.6]
});


// Componente para recentralizar o mapa
const MapUpdater = ({ center, points }: { center: [number, number] | null, points: any[] }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
        map.flyTo(center, 15);
    }
    // Lógica opcional: Ajustar o zoom para caber todos os pontos válidos
    if (points.length > 0) {
        const bounds = L.latLngBounds(points.map(p => [p.stop_lat, p.stop_lon]));
        if (center) bounds.extend(center);
        map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [center, points, map]);
  return null;
};

interface MapProps {
  routeCoordinates?: [number, number][];
  routeColor?: string;
  originPos: [number, number] | null;
  destPos: [number, number] | null;
  validStops?: any[];
  showInactive?: boolean;
}

const Map: React.FC<MapProps> = ({ 
  routeCoordinates = [], 
  routeColor = '#1976d2',
  originPos,
  destPos,
  validStops = [],
  showInactive = false
}) => {
  return (
    // O estilo aqui define que o mapa vai ocupar 100% do container pai
    <MapContainer center={[-19.917299, -43.934559]} zoom={13} style={{ height: "100%", width: "100%" }}>
      <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      
      <MapUpdater center={originPos} points={validStops} />

      {/* Marcadores de Origem e Destino */}
      {originPos && <Marker position={originPos} icon={OriginIcon}><Popup>Sua Origem</Popup></Marker>}
      {destPos && <Marker position={destPos} icon={DestIcon}><Popup>Seu Destino</Popup></Marker>}

      {/* Rota */}
      {routeCoordinates.length > 0 && (
        <Polyline positions={routeCoordinates} pathOptions={{ color: routeColor, weight: 6, opacity: 0.6 }} />
      )}

      {/* --- PONTOS VÁLIDOS (Ícones Azuis) --- */}
      {validStops.map((stop, idx) => (
        <Marker
          key={`valid-${idx}`}
          position={[stop.stop_lat, stop.stop_lon]}
          icon={ValidStopIcon}
        >
          <Popup>
            <Box sx={{textAlign: 'center'}}>
               <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, color: '#1976d2' }}>
                 <DirectionsBusIcon fontSize="small" />
                 <Typography variant="caption" sx={{fontWeight:'bold'}}>PONTO SUGERIDO</Typography>
               </Box>
               <Divider sx={{ my: 0.5 }} />
               <Typography variant="body2">{stop.stop_name}</Typography>
            </Box>
          </Popup>
        </Marker>
      ))}

      {/* --- PONTOS INATIVOS (Ícones Vermelhos - Condicional) --- */}
      {showInactive && pointsDesativadosData.features.map((ponto, index) => {
        const [lon, lat] = ponto.geometry.coordinates;
        return (
          <Marker
            key={`inactive-${index}`}
            position={[lat, lon]}
            icon={InactiveStopIcon}
            opacity={0.7} // Um pouco transparente para não poluir tanto
          >
            <Popup>
              <Box sx={{ textAlign: 'center' }}>
                <WarningIcon color="error" fontSize="small" />
                <Typography variant="caption" display="block" sx={{fontWeight:'bold', color: '#d32f2f'}}>PONTO BLOQUEADO</Typography>
                <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>{ponto.properties.nome}</Typography>
              </Box>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
};

export default Map;