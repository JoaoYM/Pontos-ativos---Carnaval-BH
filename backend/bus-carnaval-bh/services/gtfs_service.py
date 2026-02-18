import shutil
import requests
import zipfile
import io
import pandas as pd
import os

GTFS_URL = "https://s3.amazonaws.com/mobilibus-uploads/gtfs/GTFSBHTRANS.zip"
TEMP_DIR = "temp_gtfs_data"
ZIP_FILENAME = "gtfs_cache.zip" # Nome para salvar o arquivo baixado

def download_and_load_gtfs():
    """
    Baixa o GTFS (se não existir localmente), extrai e carrega no Pandas.
    """
    
    # 1. Verifica se já temos o ZIP baixado para não ir na internet à toa
    if not os.path.exists(ZIP_FILENAME):
        print("⬇️  Baixando arquivo GTFS da AWS...")
        try:
            response = requests.get(GTFS_URL)
            response.raise_for_status()
            # Salva o arquivo localmente
            with open(ZIP_FILENAME, 'wb') as f:
                f.write(response.content)
        except Exception as e:
            print(f"❌ Erro ao baixar GTFS: {e}")
            raise e
    else:
        print("📂 Usando GTFS do cache local (sem download).")

    # 2. Extração e Leitura (igual ao anterior)
    if not os.path.exists(TEMP_DIR):
        os.makedirs(TEMP_DIR)

    try:
        print("📦 Extraindo arquivos...")
        with zipfile.ZipFile(ZIP_FILENAME, 'r') as z:
            z.extractall(TEMP_DIR)
        
        print("pandas: Lendo CSVs...")

        # Carregar apenas colunas necessárias para economizar memória RAM
        stops = pd.read_csv(f'{TEMP_DIR}/stops.txt', usecols=['stop_id', 'stop_name', 'stop_lat', 'stop_lon'])
        stop_times = pd.read_csv(f'{TEMP_DIR}/stop_times.txt', usecols=['trip_id', 'stop_id'])
        trips = pd.read_csv(f'{TEMP_DIR}/trips.txt', usecols=['route_id', 'trip_id', 'service_id', 'trip_headsign'])
        routes = pd.read_csv(f'{TEMP_DIR}/routes.txt', usecols=['route_id', 'route_short_name', 'route_long_name'])

        print("✅ GTFS carregado com sucesso!")
        
        # Limpeza (Opcional): Remover arquivos temporários para economizar espaço
        shutil.rmtree(TEMP_DIR) 
        
        return stops, stop_times, trips, routes

    except Exception as e:
        print(f"❌ Erro ao processar arquivos: {e}")
        # Se o zip estiver corrompido, removemos para baixar de novo na próxima
        if os.path.exists(ZIP_FILENAME):
            os.remove(ZIP_FILENAME) 
        raise e