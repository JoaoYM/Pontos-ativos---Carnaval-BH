import requests
import xml.etree.ElementTree as ET

# Provided Map ID
MAP_ID = "1MF2KsouUqDsLV8io3KRVhHmLY7SNWs8&femb"
KML_URL = f"https://www.google.com/maps/d/kml?mid={MAP_ID}&forcekml=1"

def fetch_inactive_points():
    """
    Downloads KML from Google My Maps and returns a list of coordinates (lat, lon)
    of inactive points for fast filtering.
    """
    print("📡 Downloading inactive points from Google Maps...")
    try:
        response = requests.get(KML_URL)
        response.raise_for_status()
        
        root = ET.fromstring(response.content)
        ns = {'kml': 'http://www.opengis.net/kml/2.2'}
        
        inactive_points = []
        count = 0

        for placemark in root.findall('.//kml:Placemark', ns):
            # Extract coordinates
            point = placemark.find('.//kml:Point/kml:coordinates', ns)
            if point is not None:
                coords_str = point.text.strip()
                # KML is Lon, Lat, Alt
                lon, lat, *_ = coords_str.split(',')
                # Save as (Lat, Lon) for easier usage
                inactive_points.append((float(lat), float(lon)))
                count += 1
        
        print(f"✅ {count} inactive points mapped.")
        return inactive_points

    except Exception as e:
        print(f"⚠️ Error fetching inactive points: {e}")
        return [] # Return empty list on error