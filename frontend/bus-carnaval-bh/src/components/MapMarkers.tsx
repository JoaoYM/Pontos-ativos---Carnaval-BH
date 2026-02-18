import React, { useEffect } from 'react';
import { Marker, Popup, Polyline, useMap, Tooltip } from 'react-leaflet';
import L from 'leaflet';
import { Box, Typography, Divider, Button, Stack } from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning';
import DirectionsBusIcon from '@mui/icons-material/DirectionsBus';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import DirectionsWalkIcon from '@mui/icons-material/DirectionsWalk';
import LaunchIcon from '@mui/icons-material/Launch';
import pointsDesativadosData from '../data/pontos_desativados.json';

// --- Ícones (Tamanhos Aumentados) ---
const iconScale = 1.2; 
const busScale = 0.9;  

// Origem (Usuário) - Verde Escuro
const OriginIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25 * iconScale, 41 * iconScale],
  iconAnchor: [12 * iconScale, 41 * iconScale],
  popupAnchor: [1, -34 * iconScale]
});

// Destino (Usuário) - Vermelho Escuro
const DestIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25 * iconScale, 41 * iconScale],
  iconAnchor: [12 * iconScale, 41 * iconScale],
  popupAnchor: [1, -34 * iconScale]
});

// Ponto de Ônibus - Embarque (Verde Claro/Azul)
const BusBoardingIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25 * busScale, 41 * busScale], // Usando nova escala 0.9
  iconAnchor: [12 * busScale, 41 * busScale],
  popupAnchor: [1, -34 * busScale]
});

// Ponto de Ônibus - Desembarque (Laranja)
const BusAlightingIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25 * busScale, 41 * busScale], // Usando nova escala 0.9
  iconAnchor: [12 * busScale, 41 * busScale],
  popupAnchor: [1, -34 * busScale]
});

// Ícone para Ponto Inativo (X Vermelho)
const InactiveStopIcon = new L.DivIcon({
  className: 'custom-div-icon',
  // Aumentado de 12px para 16px
  html: "<div style='background-color:#d32f2f; width:16px; height:16px; border-radius:50%; border:3px solid white; box-shadow: 0 0 4px rgba(0,0,0,0.4);'></div>",
  iconSize: [16, 16],
  iconAnchor: [8, 8] // Metade do tamanho para centralizar
});

const MapUpdater = ({ center, pointsA, pointsB }: { center: [number, number] | null, pointsA: any[], pointsB: any[] }) => {
  const map = useMap();
  useEffect(() => {
    if (center) map.flyTo(center, 14);
    const allPoints = [...pointsA, ...pointsB];
    if (allPoints && allPoints.length > 0) {
      const bounds = L.latLngBounds(allPoints.map(p => [p.stop_lat, p.stop_lon]));
      if (center) bounds.extend(center);
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [center, pointsA, pointsB, map]);
  return null;
};

interface MapMarkersProps {
  originPos: [number, number] | null;
  destPos: [number, number] | null;
  pointsOrigin: any[];
  pointsDest: any[];
  routeCoordinates: [number, number][];
  showInactive: boolean;
  onSelectStop: (stop: any) => void;
  walkingPath: [number, number][];
}

const MapMarkers: React.FC<MapMarkersProps> = ({
  originPos,
  destPos,
  pointsOrigin,
  pointsDest,
  routeCoordinates,
  showInactive,
  onSelectStop,
  walkingPath
}) => {

  // Função auxiliar para abrir o Google Maps em uma nova aba com rota a pé
  const openGoogleMapsWalking = (lat: number, lon: number) => {
    if (!originPos) return;
    // URL para rota a pé no Google Maps
    const url = `https://www.google.com/maps/dir/?api=1&origin=${originPos[0]},${originPos[1]}&destination=${lat},${lon}&travelmode=walking`;
    window.open(url, '_blank');
  };

  return (
    <>
      <MapUpdater center={originPos} pointsA={pointsOrigin} pointsB={pointsDest} />

      {/* Rota de Ônibus */}
      {routeCoordinates && routeCoordinates.length > 0 && (
        <Polyline positions={routeCoordinates} pathOptions={{ color: '#1976d2', weight: 6, opacity: 0.5 }} />
      )}

      {/* Rota a Pé (Pontilhada) */}
      {walkingPath && walkingPath.length > 0 && (
        <Polyline 
            positions={walkingPath} 
            pathOptions={{ color: '#4caf50', weight: 5, dashArray: '10, 10', opacity: 0.8 }} 
        >
            <Tooltip sticky direction="center">
                Trajeto a pé sugerido
            </Tooltip>
        </Polyline>
      )}

      {/* Marcadores do Usuário */}
      {originPos && <Marker position={originPos} icon={OriginIcon} zIndexOffset={1000}><Popup>Você está aqui</Popup></Marker>}
      {destPos && <Marker position={destPos} icon={DestIcon} zIndexOffset={1000}><Popup>Seu destino</Popup></Marker>}

      {/* Pontos de Embarque */}
      {pointsOrigin.map((stop, idx) => (
        <Marker 
            key={`emb-${idx}`} 
            position={[stop.stop_lat, stop.stop_lon]} 
            icon={BusBoardingIcon}
            eventHandlers={{
                // Ao clicar no marcador, já desenha a rota no mapa interno
                click: () => onSelectStop(stop), 
            }}
        >
          <Popup>
            <Box sx={{ textAlign: 'center', minWidth: '180px' }}>
              <Typography variant="caption" sx={{ fontWeight: 'bold', color: '#1976d2', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                <DirectionsBusIcon fontSize="inherit" /> EMBARQUE AQUI
              </Typography>
              <Divider sx={{ my: 0.5 }} />
              <Typography variant="body2" sx={{fontWeight:'bold'}}>{stop.stop_name}</Typography>
              <Typography variant="caption" color="text.secondary" display="block" sx={{mb: 1}}>
                 Distância: {Math.round(stop.dist_orig)}m
              </Typography>
              
              <Stack direction="column" spacing={1}>
                  {/* Botão para abrir no Google Maps */}
                  <Button 
                    size="small" 
                    variant="contained" 
                    color="success" 
                    fullWidth
                    startIcon={<LaunchIcon />}
                    onClick={() => openGoogleMapsWalking(stop.stop_lat, stop.stop_lon)}
                    sx={{ fontSize: '0.7rem', textTransform: 'none' }}
                  >
                    Navegar (Google Maps)
                  </Button>
                  
                  {/* Botão para ver trajeto interno (redundante ao clique, mas explícito) */}
                  <Button 
                    size="small" 
                    variant="outlined" 
                    color="primary" 
                    fullWidth
                    startIcon={<DirectionsWalkIcon />}
                    onClick={() => onSelectStop(stop)}
                    sx={{ fontSize: '0.7rem', textTransform: 'none' }}
                  >
                    Ver trajeto no mapa
                  </Button>
              </Stack>
            </Box>
          </Popup>
        </Marker>
      ))}

      {/* Pontos de Desembarque */}
      {pointsDest.map((stop, idx) => (
        <Marker key={`des-${idx}`} position={[stop.stop_lat, stop.stop_lon]} icon={BusAlightingIcon}>
          <Popup>
            <Box sx={{ textAlign: 'center', minWidth: '150px' }}>
              <Typography variant="caption" sx={{ fontWeight: 'bold', color: '#ed6c02', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                <LocationOnIcon fontSize="inherit" /> DESÇA AQUI
              </Typography>
              <Divider sx={{ my: 0.5 }} />
              <Typography variant="body2">{stop.stop_name}</Typography>
              <Typography variant="caption" color="text.secondary">Distância: {Math.round(stop.dist_dest)}m</Typography>
            </Box>
          </Popup>
        </Marker>
      ))}

      {/* Pontos Inativos */}
      {showInactive && pointsDesativadosData.features.map((ponto, index) => {
        const [lon, lat] = ponto.geometry.coordinates;
        return (
          <Marker key={`inactive-${index}`} position={[lat, lon]} icon={InactiveStopIcon}>
            <Popup>
              <Box sx={{ textAlign: 'center', p: 0.5 }}>
                <WarningIcon color="error" fontSize="small" />
                <Typography variant="caption" display="block" sx={{ fontWeight: 'bold', color: '#d32f2f' }}>BLOQUEADO</Typography>
                <Typography variant="caption">{ponto.properties.nome}</Typography>
              </Box>
            </Popup>
          </Marker>
        );
      })}
    </>
  );
};

export default MapMarkers;