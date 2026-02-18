<div align="center">
  <h1>🚍 Mobilidade Carnaval BH 🎉</h1>
  
  <p>
    <strong>Planejamento inteligente de rotas de ônibus evitando bloqueios de blocos de rua.</strong>
  </p>
</div>

<br />

## 💡 Sobre o Projeto

Durante o Carnaval de Belo Horizonte, centenas de vias são interditadas, tornando aplicativos de mapas tradicionais imprecisos para o transporte público.

O **Mobilidade Carnaval BH** resolve esse problema cruzando dados estáticos oficiais de transporte (**GTFS**) com dados dinâmicos de bloqueios de vias. O sistema calcula quais pontos de ônibus estão acessíveis e sugere as melhores linhas para o usuário se deslocar com segurança, incluindo navegação "Last Mile" a pé.

## ✨ Features Principais

- **📍 Geolocalização & Geocodificação:** Identificação automática da posição do usuário e conversão de endereços (Nominatim/OSM).
- **🚫 Detecção de Bloqueios:** Mapeamento visual de vias interditadas e pontos de ônibus desativados.
- **🧠 Algoritmo de Busca Espacial:** Filtragem inteligente de paradas baseada em Raio Variável e exclusão de zonas de conflito.
- **🚶 Roteamento "Last Mile":** Cálculo de trajeto a pé da origem até o ponto de embarque usando **OSRM API**.
- **🗺️ Integração Nativa:** Visualização clara de Embarque (Verde) e Desembarque (Laranja) e integração direta com **Google Maps** para navegação.

## 🛠 Tech Stack

### Frontend
- **React + TypeScript:** Tipagem estática para robustez.
- **Leaflet (React-Leaflet):** Renderização de mapas interativos e plotagem de milhares de pontos.
- **Material UI:** Interface moderna, responsiva e acessível.

### Backend (Data Engineering)
- **Python & Flask:** API RESTful modularizada.
- **Pandas & NumPy:** Processamento vetorial de arquivos GTFS (milhões de linhas) e cálculos geodésicos (Haversine) de alta performance.
- **Clean Architecture:** Separação em camadas (Routes, Core/UseCases, Services).

## 🧩 Como Funciona (Engenharia)

1. **Ingestão de Dados:** Ao iniciar, o backend baixa e processa o **GTFS** oficial da PBH e faz o *scraping* dos dados de bloqueios (KML/GeoJSON).
2. **Filtragem Espacial:** O sistema carrega os dados em memória (Singleton Pattern) para respostas em milissegundos.
3. **Lógica de Negócio:**
   - Recebe Lat/Lon de Origem e Destino.
   - Aplica filtros de raio (400m a 2km).
   - Remove pontos que colidem com áreas de bloqueio.
   - Realiza a interseção de grafos para encontrar linhas que conectam os pontos válidos restantes.

## 🚀 Instalação e Execução

### Pré-requisitos
- Node.js & npm/yarn
- Python 3.8+

### Backend

```bash
cd backend/bus-carnaval-bh
# Crie seu ambiente virtual
python -m venv venv
source venv/bin/activate  # Linux/Mac
# venv\Scripts\activate   # Windows

# Instale as dependências
pip install -r requirements.txt

# Execute a API
python app.py
