import pandas as pd
import json
import os

# --- Configuração ---
# Certifique-se de que os arquivos .txt do GTFS estão na mesma pasta
# Se der erro de arquivo não encontrado, verifique o caminho.

try:
    routes = pd.read_csv('routes.txt')
    trips = pd.read_csv('trips.txt')
    shapes = pd.read_csv('shapes.txt')
    calendar = pd.read_csv('calendar.txt') 
    print("Arquivos GTFS carregados com sucesso.")
except FileNotFoundError as e:
    print(f"Erro: Não encontrei o arquivo {e.filename}. Verifique se baixou o GTFS da PBH.")
    exit()

# 1. Achar o ID da linha 5035
linha_alvo = "5035"
# Filtra ignorando erros caso a linha não exista exatamente com esse nome
try:
    route_info = routes[routes['route_short_name'] == linha_alvo].iloc[0]
    route_id = route_info['route_id']
    print(f"Processando Linha: {linha_alvo} (ID: {route_id})")
except IndexError:
    print(f"Erro: Linha {linha_alvo} não encontrada em routes.txt")
    exit()

# 2. Filtrar serviços de CARNAVAL
# Procura por qualquer serviço que tenha "Carnaval" no nome (case insensitive)
servicos_carnaval = calendar[calendar['service_name'].str.contains('Carnaval', case=False, na=False)]

if servicos_carnaval.empty:
    print("Aviso: Nenhum serviço de 'Carnaval' encontrado em calendar.txt.")
    print("Tentando pegar todos os serviços para teste...")
    ids_servico = calendar['service_id'].unique()
else:
    ids_servico = servicos_carnaval['service_id'].unique()
    print(f"IDs de serviço Carnaval encontrados: {ids_servico}")

# 3. Pegar as viagens (Trips) dessa linha
viagens_carnaval = trips[
    (trips['route_id'] == route_id) & 
    (trips['service_id'].isin(ids_servico))
]

if viagens_carnaval.empty:
    print("Nenhuma viagem encontrada para esses serviços e linha.")
    exit()

# 4. Pegar os Shapes únicos (Ida, Volta, Noturno, etc)
shape_ids = viagens_carnaval['shape_id'].unique()
print(f"Shapes encontrados para desenhar: {shape_ids}")

# 5. Construir o GeoJSON
geojson = {
    "type": "FeatureCollection",
    "features": []
}

for shape_id in shape_ids:
    # Pegar coordenadas ordenadas pela sequência
    pontos = shapes[shapes['shape_id'] == shape_id].sort_values('shape_pt_sequence')
    
    # Identificar o sentido (Headsign) pegando a primeira viagem encontrada
    viagem_exemplo = viagens_carnaval[viagens_carnaval['shape_id'] == shape_id].iloc[0]
    headsign = viagem_exemplo['trip_headsign']
    
    feature = {
        "type": "Feature",
        "properties": {
            "linha": linha_alvo,
            "sentido": headsign,
            "servico": "Carnaval",
            "shape_id": int(shape_id),
            "color": "#FF0000" # Cor vermelha para destaque no mapa
        },
        "geometry": {
            "type": "LineString",
            # GeoJSON Padrão é [Longitude, Latitude]
            "coordinates": pontos[['shape_pt_lon', 'shape_pt_lat']].values.tolist()
        }
    }
    geojson['features'].append(feature)

# --- PASSO FINAL: SALVAR O ARQUIVO ---
nome_arquivo = 'linha_5035_carnaval.json'

with open(nome_arquivo, 'w', encoding='utf-8') as f:
    json.dump(geojson, f, indent=2, ensure_ascii=False)

print(f"\nSucesso! Arquivo '{nome_arquivo}' gerado.")
print("Agora mova este arquivo para a pasta 'src/data' do seu projeto React.")