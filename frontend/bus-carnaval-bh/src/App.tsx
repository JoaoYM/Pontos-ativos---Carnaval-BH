import React, { useState } from 'react';
import { 
  CssBaseline, 
  Container, 
  Typography, 
  Box, 
  Paper, 
  TextField, 
  Button, 
  Stack, 
  Chip, 
  CircularProgress, 
  Alert, 
  InputAdornment,
  FormControlLabel,
  Switch,
  Fade,
  Divider
} from '@mui/material';

// Ícones
import SearchIcon from '@mui/icons-material/Search';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import DirectionsBusIcon from '@mui/icons-material/DirectionsBus';
import MapIcon from '@mui/icons-material/Map';

// Componentes e Serviços
import Map from './components/Map';
import { getCoordinates } from './services/geocoding';

const RAIOS_DE_BUSCA = [400, 800, 1200, 2000]; 

function App() {
  // --- ESTADOS (Sem alterações na lógica) ---
  const [originText, setOriginText] = useState('');
  const [destText, setDestText] = useState('');
  const [originCoords, setOriginCoords] = useState<[number, number] | null>(null);
  const [destCoords, setDestCoords] = useState<[number, number] | null>(null);
  const [busOptions, setBusOptions] = useState<any[]>([]);
  const [validStops, setValidStops] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'info' | 'warning' | 'error', text: string } | null>(null);
  const [showInactivePoints, setShowInactivePoints] = useState(false);

  // --- LÓGICA DE BUSCA (Sem alterações) ---
  const handleSearch = async () => {
    if (!originText || !destText) {
      setStatusMsg({ type: 'warning', text: "Por favor, preencha a origem e o destino." });
      return;
    }

    setLoading(true);
    setBusOptions([]);
    setValidStops([]);
    setStatusMsg({ type: 'info', text: "Localizando endereços..." });

    try {
      const origemGeo = await getCoordinates(originText);
      const destinoGeo = await getCoordinates(destText);

      if (!origemGeo || !destinoGeo) {
        setLoading(false);
        setStatusMsg({ type: 'error', text: "Endereço não encontrado. Tente ser mais específico (ex: 'Praça Sete, Centro')." });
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
          const pontosMapeados = [
            ...data.pontos_sugeridos.origem,
            ...data.pontos_sugeridos.destino
          ];
          setValidStops(pontosMapeados);
          raioUsado = raio;
          encontrou = true;
          break;
        }
      }

      if (encontrou) {
        const extraInfo = raioUsado > 400 ? ` (Expandimos a busca para ${raioUsado}m devido a bloqueios)` : "";
        setStatusMsg({ type: 'success', text: `Encontramos opções de ônibus${extraInfo}!` });
      } else {
        setStatusMsg({ type: 'warning', text: "Não encontramos ônibus diretos nem expandindo a busca. Tente um local diferente." });
      }

    } catch (error) {
      console.error("Erro:", error);
      setStatusMsg({ type: 'error', text: "Erro ao conectar com o servidor. Verifique se o backend Python está rodando." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <CssBaseline />
      {/* Container Principal: Ocupa toda a altura da tela */}
      <Box sx={{ position: 'relative', height: '100vh', width: '100vw', overflow: 'hidden' }}>
        
        {/* --- CAMADA DO MAPA (Fundo) --- */}
        <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 0 }}>
          <Map 
            originPos={originCoords}
            destPos={destCoords}
            validStops={validStops}
            routeCoordinates={[]} 
            showInactive={showInactivePoints}
          />
        </Box>

        {/* --- CAMADA DO FORMULÁRIO (Frente e Centralizado) --- */}
        <Box 
          sx={{ 
            position: 'absolute', 
            top: 0, left: 0, right: 0, bottom: 0, 
            zIndex: 1, // Fica acima do mapa
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'flex-start', // Alinha no topo para não tampar o mapa todo quando houver resultados
            pointerEvents: 'none', // Permite clicar no mapa através desta camada transparente
            p: 2,
            pt: 4 // Espaço no topo
          }}
        >
          {/* O Paper do formulário reativa os eventos de mouse */}
          <Paper 
            elevation={6} 
            sx={{ 
              p: 3, 
              borderRadius: 3, 
              width: '100%', 
              maxWidth: '500px', // Largura máxima do card
              pointerEvents: 'auto', // Reativa cliques no formulário
              backdropFilter: 'blur(10px)', // Efeito de vidro fosco (opcional, moderno)
              backgroundColor: 'rgba(255, 255, 255, 0.95)' 
            }}
          >
            
            {/* Cabeçalho */}
            <Box sx={{ mb: 2, textAlign: 'center' }}>
              <Typography variant="h5" component="h1" sx={{ fontWeight: 'bold', color: '#1976d2', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                Mobilidade Carnaval BH <span style={{fontSize: '1.5rem'}}>🎭</span>
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Planeje sua rota e fuja dos blocos!
              </Typography>
            </Box>

            {/* Formulário */}
            <Stack spacing={2}>
              <TextField 
                label="Onde você está?" 
                variant="outlined" 
                size="small"
                fullWidth 
                value={originText}
                onChange={(e) => setOriginText(e.target.value)}
                placeholder="Ex: Praça da Liberdade"
                InputProps={{ startAdornment: (<InputAdornment position="start"><LocationOnIcon color="success" /></InputAdornment>) }}
              />
              <TextField 
                label="Para onde quer ir?" 
                variant="outlined" 
                size="small"
                fullWidth 
                value={destText}
                onChange={(e) => setDestText(e.target.value)}
                placeholder="Ex: Mineirão"
                InputProps={{ startAdornment: (<InputAdornment position="start"><LocationOnIcon color="error" /></InputAdornment>) }}
              />
              
              <Button 
                variant="contained" 
                size="medium" 
                onClick={handleSearch}
                disabled={loading}
                startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <SearchIcon />}
                sx={{ py: 1, fontWeight: 'bold', textTransform: 'none', fontSize: '1rem' }}
              >
                {loading ? 'Buscando...' : 'Buscar Ônibus'}
              </Button>
            </Stack>

            {/* Alertas e Resultados */}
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
                        key={idx} 
                        icon={<DirectionsBusIcon fontSize="small" />}
                        label={<Typography variant="caption">{bus.route_short_name}</Typography>} 
                        color="primary" 
                        size="small"
                        clickable 
                        onClick={() => alert(`Detalhes da linha ${bus.route_long_name}`)}
                      />
                    ))}
                  </Box>
                </Box>
              )}
            </Box>
            
            {/* Toggle de Pontos Inativos */}
            <Divider sx={{ my: 2 }} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary' }}>
                <MapIcon fontSize="small" />
                <Typography variant="caption">Opções do Mapa</Typography>
              </Box>
              <FormControlLabel 
                  control={
                      <Switch 
                          checked={showInactivePoints} 
                          onChange={(e) => setShowInactivePoints(e.target.checked)} 
                          color="error"
                          size="small"
                      />
                  } 
                  label={<Typography variant="caption" color="error" sx={{fontWeight: showInactivePoints ? 'bold' : 'normal'}}>Mostrar bloqueios</Typography>} 
              />
            </Box>

          </Paper>
        </Box>
      </Box>
    </>
  );
}

export default App;