import React from 'react';
import { MapContainer, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import MapMarkers from './MapMarkers';

interface MapProps {
  originPos: [number, number] | null;
  destPos: [number, number] | null;
  pointsOrigin?: any[];
  pointsDest?: any[];
  routeCoordinates?: [number, number][];
  showInactive?: boolean;
  onSelectStop: (stop: any) => void;
  walkingPath?: [number, number][];
}

const Map: React.FC<MapProps> = (props) => {
  return (
    <MapContainer center={[-19.917299, -43.934559]} zoom={13} style={{ height: "100%", width: "100%" }}>
      <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <MapMarkers {...props} walkingPath={props.walkingPath || []} />
    </MapContainer>
  );
};

export default Map;