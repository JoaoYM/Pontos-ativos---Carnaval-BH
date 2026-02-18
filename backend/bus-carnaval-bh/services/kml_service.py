import requests
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup

# ID do Mapa fornecido
MAP_ID = "1MF2KsouUqDsLV8io3KRVhHmLY7SNWs8&femb"
KML_URL = f"https://www.google.com/maps/d/kml?mid={MAP_ID}&forcekml=1"

def fetch_inactive_points():
    """
    Baixa o KML do Google My Maps e retorna uma lista de coordenadas (lat, lon)
    dos pontos inativos para filtragem rápida.
    """
    print("📡 Baixando pontos inativos do Google Maps...")
    try:
        response = requests.get(KML_URL)
        response.raise_for_status()
        
        root = ET.fromstring(response.content)
        ns = {'kml': 'http://www.opengis.net/kml/2.2'}
        
        pontos_inativos = []
        count = 0

        for placemark in root.findall('.//kml:Placemark', ns):
            # Extrair coordenadas
            point = placemark.find('.//kml:Point/kml:coordinates', ns)
            if point is not None:
                coords_str = point.text.strip()
                # KML é Lon, Lat, Alt
                lon, lat, *_ = coords_str.split(',')
                # Salvamos como (Lat, Lon) para facilitar o uso no Pandas depois
                pontos_inativos.append((float(lat), float(lon)))
                count += 1
        
        print(f"✅ {count} pontos inativos mapeados.")
        return pontos_inativos

    except Exception as e:
        print(f"⚠️ Erro ao buscar pontos inativos: {e}")
        return [] # Retorna lista vazia em caso de erro para não quebrar o app