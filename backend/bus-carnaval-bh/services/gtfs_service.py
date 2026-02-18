import shutil
import requests
import zipfile
import io
import pandas as pd
import os

GTFS_URL = "https://s3.amazonaws.com/mobilibus-uploads/gtfs/GTFSBHTRANS.zip"
TEMP_DIR = "temp_gtfs_data"
ZIP_FILENAME = "gtfs_cache.zip"

def download_and_load_gtfs():
    """
    Downloads GTFS (if not locally cached), extracts, and loads into Pandas.
    """
    
    # 1. Check if ZIP exists locally
    if not os.path.exists(ZIP_FILENAME):
        print("⬇️  Downloading GTFS file from AWS...")
        try:
            response = requests.get(GTFS_URL)
            response.raise_for_status()
            with open(ZIP_FILENAME, 'wb') as f:
                f.write(response.content)
        except Exception as e:
            print(f"❌ Error downloading GTFS: {e}")
            raise e
    else:
        print("📂 Using local GTFS cache (no download).")

    # 2. Extract and Read
    if not os.path.exists(TEMP_DIR):
        os.makedirs(TEMP_DIR)

    try:
        print("📦 Extracting files...")
        with zipfile.ZipFile(ZIP_FILENAME, 'r') as z:
            z.extractall(TEMP_DIR)
        
        print("pandas: Reading CSVs...")

        # Load only necessary columns to save RAM
        stops = pd.read_csv(f'{TEMP_DIR}/stops.txt', usecols=['stop_id', 'stop_name', 'stop_lat', 'stop_lon'])
        stop_times = pd.read_csv(f'{TEMP_DIR}/stop_times.txt', usecols=['trip_id', 'stop_id'])
        trips = pd.read_csv(f'{TEMP_DIR}/trips.txt', usecols=['route_id', 'trip_id', 'service_id', 'trip_headsign'])
        routes = pd.read_csv(f'{TEMP_DIR}/routes.txt', usecols=['route_id', 'route_short_name', 'route_long_name'])

        print("✅ GTFS loaded successfully!")
        
        # Cleanup (Optional)
        shutil.rmtree(TEMP_DIR) 
        
        return stops, stop_times, trips, routes

    except Exception as e:
        print(f"❌ Error processing files: {e}")
        if os.path.exists(ZIP_FILENAME):
            os.remove(ZIP_FILENAME) 
        raise e