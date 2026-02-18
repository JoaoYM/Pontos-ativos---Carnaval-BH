import requests
import json
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup

# O ID que você conseguiu
MAP_ID = "1MF2KsouUqDsLV8io3KRVhHmLY7SNWs8&femb"
KML_URL = f"https://www.google.com/maps/d/kml?mid={MAP_ID}&forcekml=1"

def kml_to_geojson(kml_content):
    root = ET.fromstring(kml_content)
    # Namespace do KML (o Google usa esse padrão)
    ns = {'kml': 'http://www.opengis.net/kml/2.2'}
    
    geojson = {
        "type": "FeatureCollection",
        "features": []
    }

    # Navegar por todas as pastas e placemarks (marcadores)
    for placemark in root.findall('.//kml:Placemark', ns):
        name = placemark.find('kml:name', ns).text if placemark.find('kml:name', ns) is not None else "Sem nome"
        
        # Extrair descrição (muitas vezes é HTML com a imagem do aviso)
        description_raw = placemark.find('kml:description', ns).text if placemark.find('kml:description', ns) is not None else ""
        
        # Limpar o HTML da descrição para ficar mais leve no JSON (Opcional)
        soup = BeautifulSoup(description_raw, "html.parser")
        description_clean = soup.get_text(separator="\n").strip()
        
        # Extrair coordenadas
        point = placemark.find('.//kml:Point/kml:coordinates', ns)
        if point is not None:
            coords_str = point.text.strip()
            lon, lat, *_ = coords_str.split(',')
            
            feature = {
                "type": "Feature",
                "properties": {
                    "nome": name,
                    "descricao_completa": description_raw, # Mantém o HTML se quiser exibir a imagem no popup
                    "aviso": description_clean,
                    "status": "INATIVO"
                },
                "geometry": {
                    "type": "Point",
                    "coordinates": [float(lon), float(lat)]
                }
            }
            geojson['features'].append(feature)
            print(f"Processado: {name}")

    return geojson

print("⬇️ Baixando dados do Google My Maps...")
response = requests.get(KML_URL)

if response.status_code == 200:
    print("✅ Download concluído! Convertendo para GeoJSON...")
    data = kml_to_geojson(response.content)
    
    output_file = 'pontos_desativados.json'
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    
    print(f"🎉 Sucesso! Arquivo '{output_file}' gerado com {len(data['features'])} pontos.")
else:
    print(f"❌ Erro ao baixar KML: {response.status_code}")