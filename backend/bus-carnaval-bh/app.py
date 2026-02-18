# backend/app.py
from flask import Flask
from flask_cors import CORS
from services.data_manager import data_manager
from routes.api_routes import api_bp

# 1. Configuração do App
app = Flask(__name__)
CORS(app)

# 2. Inicialização dos Dados (Singleton)
# Isso garante que o GTFS é carregado antes de aceitar requisições
data_manager.load_data()

# 3. Registro das Rotas (Blueprints)
app.register_blueprint(api_bp, url_prefix='/api')

if __name__ == '__main__':
    print("🚀 Servidor rodando na porta 5000")
    app.run(debug=True, port=5000)