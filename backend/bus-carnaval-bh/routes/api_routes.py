from flask import Blueprint, request, jsonify
from core.search_engine import process_route_search
from services.data_manager import data_manager

api_bp = Blueprint('api', __name__)

@api_bp.route('/status', methods=['GET'])
def status():
    return jsonify({
        "status": "online",
        "msg": "Mobilidade Carnaval BH API active 🚍",
        "stats": {
            "stops_loaded": len(data_manager.stops) if data_manager.initialized else 0,
            "blocked_points": len(data_manager.inactive_points)
        }
    })

@api_bp.route('/routes', methods=['GET'])
def search_routes():
    try:
        lat_orig = float(request.args.get('lat_orig'))
        lon_orig = float(request.args.get('lon_orig'))
        lat_dest = float(request.args.get('lat_dest'))
        lon_dest = float(request.args.get('lon_dest'))
        radius = float(request.args.get('radius', 500))
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid or missing parameters."}), 400

    # Call isolated business logic
    result = process_route_search(lat_orig, lon_orig, lat_dest, lon_dest, radius)
    
    return jsonify(result)