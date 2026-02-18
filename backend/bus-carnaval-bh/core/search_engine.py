import numpy as np
import pandas as pd
from services.data_manager import data_manager
from utils.geo import haversine_np

def filtrar_pontos_inativos_logic(df_pontos):
    """
    Remove paradas que estão muito próximas de um ponto inativo (interdição).
    """
    pontos_inativos = data_manager.inactive_points
    if df_pontos.empty or not pontos_inativos:
        return df_pontos
    
    indices_remover = []
    
    for idx, row in df_pontos.iterrows():
        p_lat, p_lon = row['stop_lat'], row['stop_lon']
        # Itera sobre a lista negra de coordenadas
        for inat_lat, inat_lon in pontos_inativos:
            # Filtro grosso (box de ~50m) para evitar cálculo trigonométrico desnecessário
            if abs(p_lat - inat_lat) < 0.0005 and abs(p_lon - inat_lon) < 0.0005:
                # Filtro fino (Haversine real)
                dist = haversine_np(p_lat, p_lon, inat_lat, inat_lon)
                if dist < 40: # Margem de segurança de 40 metros
                    indices_remover.append(idx)
                    break
    
    return df_pontos.drop(indices_remover)

def processar_busca_rotas(lat_orig, lon_orig, lat_dest, lon_dest, raio):
    """
    Executa a varredura espacial e cruzamento de dados de transporte.
    """
    
    # Acesso aos dados em memória (Singleton)
    stops = data_manager.stops
    stop_times = data_manager.stop_times
    trips = data_manager.trips
    routes = data_manager.routes

    # 1. Copiar dataframe e calcular distâncias para todos os pontos
    df_stops = stops.copy()
    df_stops['dist_orig'] = haversine_np(lat_orig, lon_orig, df_stops['stop_lat'], df_stops['stop_lon'])
    df_stops['dist_dest'] = haversine_np(lat_dest, lon_dest, df_stops['stop_lat'], df_stops['stop_lon'])
    
    # Filtra pelo raio máximo
    paradas_origem_raw = df_stops[df_stops['dist_orig'] <= raio]
    paradas_destino_raw = df_stops[df_stops['dist_dest'] <= raio]

    # 2. Filtrar Inativos (Pontos bloqueados pelo Carnaval)
    paradas_origem_validas = filtrar_pontos_inativos_logic(paradas_origem_raw)
    paradas_destino_validas = filtrar_pontos_inativos_logic(paradas_destino_raw)

    if paradas_origem_validas.empty:
        return {"status": "aviso", "msg": "Nenhum ponto ativo próximo à origem."}
    if paradas_destino_validas.empty:
        return {"status": "aviso", "msg": "Nenhum ponto ativo próximo ao destino."}

    # 3. Cruzamento de Linhas (Lógica de Interseção)
    # Pega os IDs das viagens que passam nesses pontos
    trips_origem = stop_times[stop_times['stop_id'].isin(paradas_origem_validas['stop_id'])]['trip_id'].unique()
    routes_origem = trips[trips['trip_id'].isin(trips_origem)]['route_id'].unique()
    
    trips_destino = stop_times[stop_times['stop_id'].isin(paradas_destino_validas['stop_id'])]['trip_id'].unique()
    routes_destino = trips[trips['trip_id'].isin(trips_destino)]['route_id'].unique()
    
    # Interseção: Quais rotas existem nas duas listas?
    linhas_comuns_ids = np.intersect1d(routes_origem, routes_destino)

    if len(linhas_comuns_ids) == 0:
        return {"status": "sem_direto", "msg": "Sem ônibus direto. Tente aumentar o raio."}

    # 4. Refinar Pontos Sugeridos (EVITAR A MANCHA AZUL)
    # Agora que sabemos as linhas comuns, vamos pegar apenas os pontos dessas linhas
    # que estão mais próximos do usuário.
    
    # Filtra paradas que servem as linhas encontradas
    trips_comuns = trips[trips['route_id'].isin(linhas_comuns_ids)]['trip_id'].unique()
    stops_validos_ids = stop_times[stop_times['trip_id'].isin(trips_comuns)]['stop_id'].unique()
    
    # Seleciona apenas os top 5 pontos mais próximos que servem essas linhas
    sugestao_origem = paradas_origem_validas[paradas_origem_validas['stop_id'].isin(stops_validos_ids)].sort_values('dist_orig').head(5)
    sugestao_destino = paradas_destino_validas[paradas_destino_validas['stop_id'].isin(stops_validos_ids)].sort_values('dist_dest').head(5)

    # 5. Formatar Resultado Final
    info_linhas = routes[routes['route_id'].isin(linhas_comuns_ids)][['route_short_name', 'route_long_name']]
    
    return {
        "status": "sucesso",
        "qtd": len(info_linhas),
        "linhas": info_linhas.to_dict(orient='records'),
        "pontos_sugeridos": {
            "origem": sugestao_origem[['stop_name', 'stop_lat', 'stop_lon', 'dist_orig']].to_dict(orient='records'),
            "destino": sugestao_destino[['stop_name', 'stop_lat', 'stop_lon', 'dist_dest']].to_dict(orient='records')
        }
    }