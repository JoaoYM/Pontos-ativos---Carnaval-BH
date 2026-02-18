from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
import json
import os

app = Flask(__name__)
CORS(app)  # Habilita CORS para todas as rotas (permite o React acessar)

# --- CONFIGURAÇÃO E CARREGAMENTO DE DADOS ---
# Carregamos tudo na inicialização para a API ser rápida
print("⏳ Iniciando servidor... Carregando dados GTFS...")

try:
    stops = pd.read_csv('stops.txt', usecols=['stop_id', 'stop_name', 'stop_lat', 'stop_lon'])
    stop_times = pd.read_csv('stop_times.txt', usecols=['trip_id', 'stop_id'])
    trips = pd.read_csv('trips.txt', usecols=['route_id', 'trip_id', 'service_id', 'trip_headsign'])
    routes = pd.read_csv('routes.txt', usecols=['route_id', 'route_short_name', 'route_long_name'])
    
    # Carregar pontos desativados (KML convertido anteriormente)
    with open('pontos_desativados.json', 'r', encoding='utf-8') as f:
        kml_data = json.load(f)
        
    print("✅ Dados carregados com sucesso!")

except FileNotFoundError as e:
    print(f"❌ Erro fatal: Arquivo não encontrado - {e.filename}")
    print("Certifique-se de que os arquivos do GTFS e 'pontos_desativados.json' estão na mesma pasta.")
    exit()

# Preparar lista negra de coordenadas para acesso rápido
pontos_inativos_coords = []
for feature in kml_data['features']:
    # GeoJSON é [lon, lat], mas usaremos lat, lon para cálculo
    lon, lat = feature['geometry']['coordinates']
    pontos_inativos_coords.append((lat, lon))

# --- FUNÇÕES AUXILIARES ---

def haversine_np(lat1, lon1, lat2, lon2):
    """Calcula distância em metros (vetorizado com NumPy)"""
    R = 6371000
    phi1, phi2 = np.radians(lat1), np.radians(lat2)
    dphi = np.radians(lat2 - lat1)
    dlambda = np.radians(lon2 - lon1)
    a = np.sin(dphi/2)**2 + np.cos(phi1)*np.cos(phi2)*np.sin(dlambda/2)**2
    c = 2 * np.arctan2(np.sqrt(a), np.sqrt(1-a))
    return R * c

def filtrar_pontos_inativos(df_pontos):
    """Remove paradas que estão muito próximas (<30m) de um ponto inativo"""
    if df_pontos.empty:
        return df_pontos
    
    indices_remover = []
    # Iteração simples (pode ser otimizada com KDTree para produção, mas serve para MVP)
    for idx, row in df_pontos.iterrows():
        p_lat, p_lon = row['stop_lat'], row['stop_lon']
        for inat_lat, inat_lon in pontos_inativos_coords:
            # Cálculo simplificado de distância euclidiana para filtro rápido antes do haversine preciso
            # 0.0003 graus ~= 30 metros
            if abs(p_lat - inat_lat) < 0.0003 and abs(p_lon - inat_lon) < 0.0003:
                 indices_remover.append(idx)
                 break
    
    return df_pontos.drop(indices_remover)

# --- ROTAS DA API ---

@app.route('/api/status', methods=['GET'])
def status():
    return jsonify({"status": "online", "msg": "API Mobilidade Carnaval BH ativa 🚍"})

@app.route('/api/rotas', methods=['GET'])
def buscar_rotas():
    # 1. Obter parâmetros da URL
    try:
        lat_origem = float(request.args.get('lat_orig'))
        lon_origem = float(request.args.get('lon_orig'))
        lat_destino = float(request.args.get('lat_dest'))
        lon_destino = float(request.args.get('lon_dest'))
        raio = float(request.args.get('raio', 500)) # Padrão 500m
    except (TypeError, ValueError):
        return jsonify({"erro": "Parâmetros inválidos. Envie lat_orig, lon_orig, lat_dest, lon_dest"}), 400

    # 2. Encontrar paradas próximas (Origem e Destino)
    stops['dist_orig'] = haversine_np(lat_origem, lon_origem, stops['stop_lat'], stops['stop_lon'])
    stops['dist_dest'] = haversine_np(lat_destino, lon_destino, stops['stop_lat'], stops['stop_lon'])
    
    paradas_origem = stops[stops['dist_orig'] <= raio].copy()
    paradas_destino = stops[stops['dist_dest'] <= raio].copy()

    # 3. Filtrar Pontos Inativos (A Mágica do Carnaval)
    paradas_origem = filtrar_pontos_inativos(paradas_origem)
    paradas_destino = filtrar_pontos_inativos(paradas_destino)

    if paradas_origem.empty:
        return jsonify({"status": "aviso", "msg": "Nenhum ponto ativo próximo à sua origem."})
    if paradas_destino.empty:
        return jsonify({"status": "aviso", "msg": "Nenhum ponto ativo próximo ao seu destino."})

    # 4. Cruzar Linhas (Quais linhas passam na Origem E no Destino?)
    # Passo A: Pegar viagens que passam na origem
    viagens_origem = stop_times[stop_times['stop_id'].isin(paradas_origem['stop_id'])]['trip_id'].unique()
    rotas_origem = trips[trips['trip_id'].isin(viagens_origem)]['route_id'].unique()
    
    # Passo B: Pegar viagens que passam no destino
    viagens_destino = stop_times[stop_times['stop_id'].isin(paradas_destino['stop_id'])]['trip_id'].unique()
    rotas_destino = trips[trips['trip_id'].isin(viagens_destino)]['route_id'].unique()
    
    # Passo C: Interseção
    linhas_comuns_ids = np.intersect1d(rotas_origem, rotas_destino)

    if len(linhas_comuns_ids) == 0:
        return jsonify({
            "status": "sem_direto",
            "msg": "Não há ônibus direto entre esses pontos (considere baldeação ou aumentar o raio)."
        })

    # 5. Formatar Resposta
    info_linhas = routes[routes['route_id'].isin(linhas_comuns_ids)][['route_short_name', 'route_long_name']]
    resultado_linhas = info_linhas.to_dict(orient='records')
    
    # NOVAS LINHAS: Converter as paradas encontradas para dicionário
    stops_origem = paradas_origem[['stop_name', 'stop_lat', 'stop_lon']].to_dict(orient='records')
    stops_destino = paradas_destino[['stop_name', 'stop_lat', 'stop_lon']].to_dict(orient='records')

    return jsonify({
        "status": "sucesso",
        "qtd": len(resultado_linhas),
        "linhas": resultado_linhas,
        # Enviando os pontos para o mapa desenhar
        "pontos_sugeridos": {
            "origem": stops_origem,
            "destino": stops_destino
        }
    })

if __name__ == '__main__':
    # Roda o servidor na porta 5000
    app.run(debug=True, port=5000)