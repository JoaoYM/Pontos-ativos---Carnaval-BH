# backend/routes/api_routes.py
from flask import Blueprint, request, jsonify
from core.search_engine import processar_busca_rotas
from services.data_manager import data_manager

api_bp = Blueprint('api', __name__)

@api_bp.route('/status', methods=['GET'])
def status():
    return jsonify({
        "status": "online",
        "msg": "API Mobilidade Carnaval BH ativa 🚍",
        "stats": {
            "paradas_carregadas": len(data_manager.stops) if data_manager.initialized else 0,
            "pontos_bloqueados": len(data_manager.inactive_points)
        }
    })

@api_bp.route('/rotas', methods=['GET'])
def buscar_rotas():
    try:
        lat_orig = float(request.args.get('lat_orig'))
        lon_orig = float(request.args.get('lon_orig'))
        lat_dest = float(request.args.get('lat_dest'))
        lon_dest = float(request.args.get('lon_dest'))
        raio = float(request.args.get('raio', 500))
    except (TypeError, ValueError):
        return jsonify({"erro": "Parâmetros inválidos ou ausentes."}), 400

    # Chama a lógica de negócio isolada
    resultado = processar_busca_rotas(lat_orig, lon_orig, lat_dest, lon_dest, raio)
    
    return jsonify(resultado)