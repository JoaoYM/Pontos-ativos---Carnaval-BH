import React, { useState } from 'react';
import { 
  Paper, Box, Typography, Stack, TextField, InputAdornment, Button, CircularProgress, 
  Fade, Alert, Chip, Divider, FormControlLabel, Switch, IconButton, Tooltip 
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import DirectionsBusIcon from '@mui/icons-material/DirectionsBus';
import MapIcon from '@mui/icons-material/Map';
import MyLocationIcon from '@mui/icons-material/MyLocation';

interface SearchFormProps {
  originText: string;
  setOriginText: (text: string) => void;
  destText: string;
  setDestText: (text: string) => void;
  handleSearch: () => void;
  loading: boolean;
  statusMsg: { type: 'success' | 'info' | 'warning' | 'error', text: string } | null;
  busOptions: any[];
  showInactivePoints: boolean;
  setShowInactivePoints: (show: boolean) => void;
  onSelectBusLine: (bus: any) => void;
}

const SearchForm: React.FC<SearchFormProps> = ({
  originText, setOriginText,
  destText, setDestText,
  handleSearch,
  loading,
  statusMsg,
  busOptions,
  showInactivePoints, setShowInactivePoints,
  onSelectBusLine
}) => {
  const [locating, setLocating] = useState(false);

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      alert("Seu navegador não suporta geolocalização.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          // Geocodificação Reversa (Lat/Lon -> Endereço) para preencher o input visualmente
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await response.json();
          
          // Pega o nome da rua ou bairro
          const address = data.address.road || data.address.suburb || "Minha Localização Atual";
          setOriginText(address);
        } catch (error) {
          console.error("Erro ao obter endereço:", error);
          setOriginText(`${latitude}, ${longitude}`);
        } finally {
          setLocating(false);
        }
      },
      (error) => {
        console.error("Erro de GPS:", error);
        alert("Não foi possível obter sua localização. Verifique as permissões.");
        setLocating(false);
      }
    );
  };

  return (
    <Box 
      sx={{ 
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, 
        zIndex: 1, display: 'flex', justifyContent: 'center', alignItems: 'flex-start',
        pointerEvents: 'none', p: 2, pt: 4
      }}
    >
      <Paper 
        elevation={6} 
        sx={{ 
          p: 3, borderRadius: 3, width: '100%', maxWidth: '500px', 
          pointerEvents: 'auto', backdropFilter: 'blur(10px)', 
          backgroundColor: 'rgba(255, 255, 255, 0.95)' 
        }}
      >
        <Box sx={{ mb: 2, textAlign: 'center' }}>
          <Typography variant="h5" component="h1" sx={{ fontWeight: 'bold', color: '#1976d2', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
            Mobilidade Carnaval BH <span style={{fontSize: '1.5rem'}}>🎭</span>
          </Typography>
          <Typography variant="body2" color="text.secondary">Planeje sua rota e fuja dos blocos!</Typography>
        </Box>

        <Stack spacing={2}>
          <TextField 
            label="Onde você está?" variant="outlined" size="small" fullWidth 
            value={originText} onChange={(e) => setOriginText(e.target.value)}
            placeholder="Ex: Praça da Liberdade"
            InputProps={{ 
              startAdornment: (<InputAdornment position="start"><LocationOnIcon color="success" /></InputAdornment>),
              endAdornment: (
                <InputAdornment position="end">
                  <Tooltip title="Usar minha localização atual">
                    <IconButton onClick={handleGetLocation} disabled={locating} color="primary">
                      {locating ? <CircularProgress size={20} /> : <MyLocationIcon />}
                    </IconButton>
                  </Tooltip>
                </InputAdornment>
              )
            }}
          />
          <TextField 
            label="Para onde quer ir?" variant="outlined" size="small" fullWidth 
            value={destText} onChange={(e) => setDestText(e.target.value)}
            placeholder="Ex: Mineirão"
            InputProps={{ startAdornment: (<InputAdornment position="start"><LocationOnIcon color="error" /></InputAdornment>) }}
          />
          <Button 
            variant="contained" size="medium" onClick={handleSearch} disabled={loading}
            startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <SearchIcon />}
            sx={{ py: 1, fontWeight: 'bold', textTransform: 'none', fontSize: '1rem' }}
          >
            {loading ? 'Buscando...' : 'Buscar Ônibus'}
          </Button>
        </Stack>

        <Box sx={{ mt: 2 }}>
          {statusMsg && (
            <Fade in={true}>
              <Alert severity={statusMsg.type} sx={{ mb: 2, fontSize: '0.9rem' }}>{statusMsg.text}</Alert>
            </Fade>
          )}
          {busOptions.length > 0 && (
            <Box>
              <Typography variant="caption" display="block" gutterBottom sx={{fontWeight: 'bold'}}>Linhas Sugeridas:</Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, maxHeight: '100px', overflowY: 'auto' }}>
                {busOptions.map((bus, idx) => (
                  <Chip 
                    key={idx} icon={<DirectionsBusIcon fontSize="small" />}
                    label={<Typography variant="caption">{bus.route_short_name}</Typography>} 
                    color="primary" size="small" clickable 
                    onClick={() => onSelectBusLine(bus)}
                  />
                ))}
              </Box>
            </Box>
          )}
        </Box>
        
        <Divider sx={{ my: 2 }} />
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
            <MapIcon fontSize="small" />
            <Typography variant="caption">Opções do Mapa</Typography>
          </Box>
          <FormControlLabel 
              control={<Switch checked={showInactivePoints} onChange={(e) => setShowInactivePoints(e.target.checked)} color="error" size="small" />} 
              label={<Typography variant="caption" color="error" sx={{fontWeight: showInactivePoints ? 'bold' : 'normal'}}>Mostrar bloqueios</Typography>} 
          />
        </Box>
      </Paper>
    </Box>
  );
};

export default SearchForm;