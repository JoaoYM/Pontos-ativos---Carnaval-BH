# backend/services/data_manager.py
from services.gtfs_service import download_and_load_gtfs
from services.kml_service import fetch_inactive_points

class DataManager:
    _instance = None

    def __init__(self):
        self.stops = None
        self.stop_times = None
        self.trips = None
        self.routes = None
        self.inactive_points = []
        self.initialized = False

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def load_data(self):
        """Carrega os dados pesados para a memória RAM."""
        if self.initialized:
            print("⚡ Dados já carregados.")
            return

        print("🔄 Inicializando DataManager...")
        # 1. Carregar GTFS
        self.stops, self.stop_times, self.trips, self.routes = download_and_load_gtfs()
        
        # 2. Carregar Pontos Inativos
        self.inactive_points = fetch_inactive_points()
        
        self.initialized = True
        print("✅ DataManager pronto!")

# Instância global para ser importada
data_manager = DataManager.get_instance()